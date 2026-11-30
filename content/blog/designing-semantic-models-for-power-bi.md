---
title: "Designing Semantic Models for Power BI"
date: "2026-09-21"
summary: "How to design Power BI semantic models that stay correct and maintainable: grain, star schema, role-playing dates, blank-key traps, calculation groups, RLS and TMDL in source control."
tags: ["Power BI", "Semantic Model", "DAX", "Data Modeling"]
---

Most Power BI problems that look like DAX problems are really modeling problems. A measure that returns the wrong total, a slicer that filters nothing, or a card that disagrees with a table visual usually traces back to an unclear grain, an ambiguous relationship, or a blank key. This article covers the modeling decisions I make up front on any semantic model intended for executive and operational reporting, drawn from production work on B2B SaaS reporting and from reference models I build on public data.

## Start with the grain

Before creating a single table, write down the grain of every fact table in one sentence: "one row per order line," "one row per subscription per day." If you cannot state it, the table is not ready to model.

Grain drives everything downstream:

- Which dimensions can attach to the fact (a product dimension cannot attach to an order-header fact).
- Whether a count means rows, distinct entities or something else.
- Whether two facts can be compared directly or need a shared dimension.

When two processes have different grains, model them as two fact tables that share conformed dimensions. Do not merge them into one wide table to save a relationship.

## Star schema, not snowflake or flat

A star schema is the shape the VertiPaq engine and the DAX language are designed around. Facts hold keys and numeric columns; dimensions hold descriptive attributes.

- Flatten snowflaked dimensions (product to subcategory to category) into one dimension table during the gold build. Each hop is another relationship for filters to travel.
- Avoid one giant flat table. It inflates storage, makes distinct counts expensive, and makes it impossible to filter two facts with one slicer.
- Keep surrogate integer keys on relationships. They compress better than text business keys.

## A conformed date dimension

Every model needs one date table, marked as a date table, with a contiguous range covering all fact dates. Build it in the gold layer or in DAX, but build it once and reuse it everywhere.

```dax
Date =
VAR MinYear = YEAR ( MIN ( Sales[OrderDate] ) )
VAR MaxYear = YEAR ( MAX ( Sales[OrderDate] ) )
RETURN
    ADDCOLUMNS (
        CALENDAR ( DATE ( MinYear, 1, 1 ), DATE ( MaxYear, 12, 31 ) ),
        "Year", YEAR ( [Date] ),
        "Month Number", MONTH ( [Date] ),
        "Month", FORMAT ( [Date], "MMM yyyy" ),
        "Quarter", "Q" & QUARTER ( [Date] ),
        "Is Weekend", WEEKDAY ( [Date], 2 ) > 5
    )
```

Set `Month` to sort by `Month Number` (or a year-month integer), and hide the date columns on fact tables so report authors always filter through the date dimension.

## Relationships: single direction by default

Use one-to-many relationships with single-direction filtering from dimension to fact. Bidirectional filters introduce ambiguity when multiple paths exist, slow queries, and can expose data across RLS boundaries.

When you genuinely need a dimension filtered by a fact (for example, a slicer that should only list customers with sales), handle it in the measure or the visual filter rather than the relationship:

```dax
Customers With Sales =
CALCULATE (
    COUNTROWS ( Customer ),
    CROSSFILTER ( Sales[CustomerKey], Customer[CustomerKey], BOTH )
)
```

This scopes the bidirectional behavior to one calculation instead of the whole model.

## Role-playing dates with USERELATIONSHIP

Facts often have several dates: order date, ship date, due date. Create one active relationship (usually the date the business reports on by default) and inactive relationships for the rest. Activate them per measure:

```dax
Sales Amount = SUM ( Sales[SalesAmount] )

Sales Amount by Ship Date =
CALCULATE (
    [Sales Amount],
    USERELATIONSHIP ( Sales[ShipDateKey], 'Date'[DateKey] )
)
```

This keeps one date slicer working for every measure. The alternative, duplicating the date table per role, is reasonable when users need to slice by two dates at once (orders placed in March and shipped in April), but it multiplies the number of date slicers and confuses casual users.

## Measure tables and naming

Put measures in a dedicated, empty table (often named `_Measures`) or in the fact table they summarize, and be consistent. Then organize with display folders:

- `01 Sales`, `02 Margin`, `03 Customers`, `99 Helpers`
- Prefix hidden helper measures (for example `_Base Sales`) and hide them.
- Use business names with spaces in the semantic layer (`Gross Margin %`), not `gm_pct`.
- Write a description on every visible measure. It shows as a tooltip in the field list and in Copilot and Q&A contexts.

## Blank keys and DISTINCTCOUNT

Blank keys are one of the most common causes of totals that do not reconcile.

- If a fact row has a key that does not exist in the dimension, the engine adds a virtual blank row to the dimension. Visuals show a "(Blank)" member, and dimension-level totals may not add up to the grand total.
- `DISTINCTCOUNT` counts blank as a value. If some orders have no customer key, `DISTINCTCOUNT ( Sales[CustomerKey] )` overstates the customer count by one.

```dax
Active Customers = DISTINCTCOUNTNOBLANK ( Sales[CustomerKey] )
```

The better fix is upstream: map unmatched keys to an explicit `-1` "Unknown" member in the gold layer so the blank row never appears and the unknown bucket is visible and explainable. Also remember that `TREATAS` matches blank to blank, which can quietly join unrelated rows when you use it to build virtual relationships.

## Calculation groups

Calculation groups remove the explosion of time-intelligence variants (`Sales YTD`, `Margin YTD`, `Units YTD`, and so on). Define the transformation once and apply it to any measure:

```dax
-- Calculation group: Time Intelligence, column: Period
-- Item: Current
SELECTEDMEASURE ()

-- Item: YTD
CALCULATE ( SELECTEDMEASURE (), DATESYTD ( 'Date'[Date] ) )

-- Item: Prior Year
CALCULATE ( SELECTEDMEASURE (), SAMEPERIODLASTYEAR ( 'Date'[Date] ) )

-- Item: YoY %
VAR Curr = SELECTEDMEASURE ()
VAR Prev = CALCULATE ( SELECTEDMEASURE (), SAMEPERIODLASTYEAR ( 'Date'[Date] ) )
RETURN DIVIDE ( Curr - Prev, Prev )
```

Use format string expressions so `YoY %` displays as a percentage while the base measure keeps its currency format. Be aware that calculation groups affect every measure in scope, including ratio measures where "YTD of a ratio" may need a different definition than "ratio of YTD values." Test them explicitly.

## Row-level security design

Design RLS around a single security dimension rather than filters on every fact:

- Create a `UserAccess` table mapping user principal names to an entity key (region, account, tenant).
- Relate it to the entity dimension, which in turn filters the facts.
- Apply one role filter on `UserAccess`:

```dax
[UserPrincipalName] = USERPRINCIPALNAME ()
```

Checklist for RLS that holds up:

- Every fact table must be reachable from the secured dimension, or it will show unfiltered data. Audit this, because new fact tables are often added without the security path.
- Dimension tables that list entity names (for slicers) also need securing, or users can see the names of entities they cannot access.
- Avoid bidirectional relationships on the security path unless you enable "apply security filter in both directions" deliberately.
- Test with "View as role" and with a real test account, not only as an admin.

## TMDL and source control

Store the model as TMDL (Tabular Model Definition Language) in a Power BI Project or via Fabric Git integration. Each table, measure and role becomes readable text:

```tmdl
table Sales
    measure 'Sales Amount' = SUM ( Sales[SalesAmount] )
        formatString: \$#,0
        displayFolder: 01 Sales
        description: Net sales amount after discounts.

    column OrderDateKey
        dataType: int64
        isHidden
        sourceColumn: OrderDateKey
```

Benefits are concrete: pull request review of DAX changes, diffs that show exactly which measure changed, and the ability to roll back. Ship model changes in the same release as the pipeline changes that produce new columns, so a refresh never references a missing column.

## Key takeaways

- State the grain of every fact before modeling.
- Use a star schema with surrogate keys and one conformed date table.
- Default to single-direction relationships; scope bidirectional behavior to measures.
- Handle multiple dates with inactive relationships and `USERELATIONSHIP`.
- Eliminate blank keys upstream and use `DISTINCTCOUNTNOBLANK` where blanks can occur.
- Use calculation groups for time intelligence, and test ratio measures carefully.
- Secure every fact and every name-bearing dimension in RLS.
- Keep the model in TMDL under source control and review changes like code.
