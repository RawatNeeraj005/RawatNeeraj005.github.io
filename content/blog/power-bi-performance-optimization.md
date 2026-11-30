---
title: "Power BI Performance Optimization"
date: "2026-10-05"
summary: "A measurement-first approach to slow Power BI reports: find the bottleneck with Performance Analyzer and DAX Studio, then fix the model, the DAX and the report layout in that order."
tags: ["Power BI", "DAX", "Performance", "DAX Studio"]
---

When a Power BI report is slow, the temptation is to rewrite the DAX that looks the most complicated. That is often the wrong place to start. Slowness can come from the model (too many high-cardinality columns), from the DAX (row-by-row iteration that the storage engine cannot optimize), from the report (too many visuals firing queries at once), or from the data source (DirectQuery or Direct Lake fallback). This article describes the workflow I follow: measure first, identify which layer is responsible, then fix that layer. It draws on production work on B2B SaaS reporting and reference models on public data. Any thresholds below are rules of thumb, not measured results.

## Step 1: Measure with Performance Analyzer

Open Performance Analyzer in Power BI Desktop (View, Performance Analyzer), start recording and refresh visuals. For each visual you get three timings:

- **DAX query**: time for the engine to return results.
- **Visual display**: time for the visual to render.
- **Other**: time spent waiting, often behind other visuals in the queue.

How to read it:

- High DAX query time points to model or measure problems. Copy the query and take it to DAX Studio.
- High visual display time points to visuals with too many data points, complex custom visuals or heavy conditional formatting.
- High "Other" across many visuals usually means the page simply has too many visuals competing for the same query slots.

Test with a cold cache (clear it in DAX Studio, or reopen the file) so you are not measuring cached results.

## Step 2: Server timings in DAX Studio

Paste the captured query into DAX Studio, enable Server Timings and run it. The split that matters is between the **formula engine (FE)** and the **storage engine (SE)**:

- The storage engine is multithreaded and fast. It scans compressed columns and returns data caches.
- The formula engine is single-threaded. It handles logic the storage engine cannot, such as complex iterations and some context transitions.

Patterns to look for:

- Many SE queries with small row counts, often in the hundreds or more, suggest the formula engine is driving an iteration and issuing one storage query per row. That is a sign of row-by-row logic that should be rewritten.
- A large FE share of total time means the logic is not being pushed down to the storage engine.
- A single SE query that materializes millions of rows indicates an expensive intermediate result, often from `FILTER` over a whole table or a high-cardinality `SUMMARIZE`.

## Step 3: Inspect the model with VertiPaq Analyzer

In DAX Studio, View Metrics runs VertiPaq Analyzer against the model. Sort columns by total size. The usual offenders:

- High-cardinality text columns: GUIDs, free-text comments, URLs.
- Datetime columns with seconds precision where only the date is used.
- Unused columns imported "just in case."
- Calculated columns on large fact tables that could have been computed upstream.

## Fixing the model

### Reduce cardinality

Cardinality, not row count, drives most of the memory footprint, because VertiPaq compresses columns with dictionary and run-length encoding.

- Remove columns no report uses. This is the cheapest optimization there is.
- Split datetime into a date column and, if needed, a time column rounded to the minute or hour.
- Replace text keys with integer surrogate keys.
- Round decimals to the precision the business uses.

```sql
-- Upstream in the gold layer: split and round before the model ever sees it
SELECT
    CAST(order_ts AS DATE)              AS order_date,
    DATEPART(HOUR, order_ts)            AS order_hour,
    customer_sk,
    ROUND(net_amount, 2)                AS net_amount
FROM gold.fact_orders;
```

### Avoid bidirectional filters

Bidirectional relationships force the engine to propagate filters both ways and can create ambiguous paths. Replace them with single-direction relationships and use `CROSSFILTER` inside the specific measure that needs it.

### Aggregations

For large DirectQuery or composite models, user-defined aggregation tables let common summary queries hit a small import table while detail queries go to the source. Build an aggregation at the grain most visuals use (for example date, product category and region), map it with Manage Aggregations, and confirm hits in DAX Studio. For pure import or Direct Lake models, a pre-aggregated gold table plus well-designed measures often achieves the same thing with less complexity.

## Fixing the DAX

### Use variables

Variables evaluate once and make intent clear. They also prevent the same expression from being evaluated multiple times.

```dax
Margin % =
VAR Revenue = [Sales Amount]
VAR Cost = [Total Cost]
RETURN
    DIVIDE ( Revenue - Cost, Revenue )
```

### Filter columns, not tables

`FILTER` over an entire table forces the engine to materialize that table, including every column involved in its expanded relationships. Filter on the column you need instead.

```dax
-- Slower: iterates the whole Sales table
High Value Sales =
CALCULATE ( [Sales Amount], FILTER ( Sales, Sales[NetAmount] > 1000 ) )

-- Faster: a simple column predicate the storage engine can resolve
High Value Sales =
CALCULATE ( [Sales Amount], Sales[NetAmount] > 1000 )
```

When the condition needs more than one column, filter a minimal column set: `FILTER ( ALL ( Sales[NetAmount], Sales[Quantity] ), ... )`.

### Use KEEPFILTERS deliberately

A boolean filter in `CALCULATE` replaces existing filters on that column. If a user has already sliced to "Red" and your measure filters `Product[Color] = "Blue"`, the result shows Blue sales regardless of the slicer. `KEEPFILTERS` intersects instead:

```dax
Blue Sales (respecting slicers) =
CALCULATE ( [Sales Amount], KEEPFILTERS ( Product[Color] = "Blue" ) )
```

This is a correctness tool as much as a performance one.

### Watch iterators over high-cardinality tables

`SUMX` over a fact table is fine when the expression is simple arithmetic on columns of that table. It becomes expensive when each row triggers a context transition (calling a measure inside the iterator). Where possible, iterate over a smaller table, such as the distinct values of a dimension key, or move row-level arithmetic into a gold column.

## Fixing refresh

### Incremental refresh

For large import tables, define `RangeStart` and `RangeEnd` datetime parameters and filter the source query with them:

```m
let
    Source = Sql.Database(ServerName, DatabaseName),
    Orders = Source{[Schema = "gold", Item = "fact_orders"]}[Data],
    Filtered = Table.SelectRows(Orders,
        each [order_date] >= RangeStart and [order_date] < RangeEnd)
in
    Filtered
```

Use `>=` on one boundary and `<` on the other so rows are never loaded into two partitions. Confirm the filter folds to the source; if it does not, every partition refresh reads the full table. A typical policy keeps several years of history and refreshes only the most recent days, with "detect data changes" on a reliable last-modified column.

### Direct Lake fallback

Direct Lake models avoid scheduled import refreshes, but on the SQL analytics endpoint they can fall back to DirectQuery when a query uses a SQL view, when RLS is defined in the warehouse, or when table size exceeds the capacity's guardrails. Fallback is usually much slower. Check for it in DAX Studio (DirectQuery events appear in server timings) and consider setting the model's fallback behavior to Direct Lake only during testing so problems surface as errors rather than as slow pages. Keep gold Delta tables compacted and V-Order optimized so column loading stays fast.

## Fixing the report

- **Visual count per page.** Each visual sends at least one query. A rule of thumb I use is to keep a page to roughly a dozen data-bound visuals and move detail to drill-through pages.
- **Cards.** Several single-number cards can often be one multi-row card or a new card visual with multiple values, which reduces query count.
- **Slicers.** High-cardinality slicers (thousands of customer names) are slow to populate; use search-enabled slicers on a dimension, or a filter pane.
- **Tables.** Avoid default-on visuals that show every row of a fact table. Use Top N or drill-through.
- **Interactions.** Turn off cross-highlighting between visuals where it adds no analytical value.

## Key takeaways

- Measure before changing anything: Performance Analyzer first, then DAX Studio server timings.
- Read the FE/SE split to know whether the problem is model, DAX or report.
- Use VertiPaq Analyzer to find and remove high-cardinality and unused columns.
- Prefer column predicates over `FILTER` on tables, use variables, and apply `KEEPFILTERS` where slicer intersection is intended.
- Use incremental refresh with folding filters, and watch Direct Lake fallback.
- Limit visuals per page and push detail to drill-through.
