---
title: "Executive KPI Design Framework"
date: "2026-11-28"
summary: "A repeatable framework for designing executive KPIs that hold up under scrutiny: start from the business question, build a KPI tree, document every metric with a standard template, and govern definitions in the semantic layer."
tags: ["KPI Design", "Executive Reporting", "Power BI", "DAX", "Data Governance"]
---

Most executive dashboards fail for reasons that have nothing to do with visuals. A number on the page means something slightly different from the same number in a finance pack. A metric goes up while the business gets worse. A target appears that nobody agreed to. After years of building executive reporting, I have found that the design work that matters happens before anyone opens Power BI: deciding which questions the page answers, how each number is defined, who owns it, and how changes are controlled. This article describes the framework I use. All numbers in it are illustrative examples, not results from any real organization.

## Start from the business question, not the data

A KPI is an answer to a recurring business question. If you cannot state the question in one sentence, the metric is not ready. Compare:

- Weak: "Show revenue."
- Strong: "Are we on track to hit this quarter's revenue plan, and if not, which segment is behind?"

The strong version tells you the comparison (actual versus plan), the time frame (quarter to date), and the first drill path (segment).
Run a short working session with each executive sponsor and capture three to five questions they ask every week or month. Those questions become the top of the KPI tree.

## Build a KPI tree

A KPI tree decomposes an outcome into the drivers that explain it. It keeps the executive page focused on a few outcome metrics while giving managers a path to the operational levers underneath.

```text
Net Revenue (outcome, lagging)
├── New Customer Revenue
│   ├── Qualified Leads            (leading)
│   ├── Lead-to-Customer Conversion %
│   └── Average First Order Value
└── Existing Customer Revenue
    ├── Active Customers           (leading)
    ├── Retention Rate %
    └── Revenue per Active Customer
```

Each node should multiply or add to its parent in a way you can actually compute. If a node cannot be tied mathematically to its parent, move it to a supporting view.

## Leading versus lagging indicators

Lagging indicators (revenue, margin, churn) tell you what happened. They are what the board cares about, but by the time they move, the quarter is often over. Leading indicators (pipeline coverage, qualified leads, active users, on-time delivery) move earlier and give management time to act.

A good executive page pairs them: each lagging outcome sits next to one or two leading drivers that predict it. If you can only show lagging metrics, the page is a report card, not a management tool.

## Avoid vanity metrics

A vanity metric goes up easily and does not change a decision. Typical signs:

- It only ever increases (cumulative sign-ups, total page views since launch).
- It has no target and no owner.
- Nobody can name an action they would take if it dropped by 20 percent.

Replace cumulative counts with rates or period values (active customers this month, conversion rate), and ask the decision test for every candidate: "If this moves, what will we do differently?"

## Use a KPI definition template

Every KPI on an executive page gets a written definition, stored where analysts and stakeholders can find it, and kept in sync with the semantic model. This is the template I use, filled in with an illustrative example:

| Field | Example: Gross Margin % |
|---|---|
| Name | Gross Margin % |
| Business question | Are we protecting profitability as volume grows? |
| Formula | (Net Revenue - Cost of Goods Sold) / Net Revenue |
| Grain | Order line, aggregated to day, month, quarter |
| Source fields | `fact_sales.net_amount`, `fact_sales.cogs_amount` |
| Filters | Exclude test orders, internal transfers and cancelled orders |
| Date driver | Invoice date, local business time zone |
| Owner | VP Finance (definition); analytics team (implementation) |
| Target | 32% per quarter (illustrative) |
| Refresh cadence | Daily by 07:00, after the overnight load |
| Known caveats | Returns are booked in the month received, not the month sold |

The "Filters" and "Date driver" rows prevent most disputes. Two teams rarely disagree about the formula; they disagree about whether cancelled orders count and which date a sale belongs to.

## Keep definitions in one semantic layer

Once defined, a KPI should be implemented exactly once, in the shared semantic model (Power BI, Looker or similar), and every report should reuse that measure. Report-level calculations that redefine a KPI are how two dashboards end up showing different revenue figures.

Practical conventions:

- Base measures (`Net Revenue`, `COGS`) are built on curated columns, not on raw source logic repeated in each measure.
- Derived measures (`Gross Margin %`, variances) reference base measures, never columns directly.
- Measures are organized in display folders that mirror the KPI tree, and each has a description copied from the definition template.

## Targets, variance and trend

An executive number without context invites the question "Is that good?". Every headline KPI should show three things: the actual value, the variance to target, and the trend.

```dax
Net Revenue =
SUM ( fact_sales[net_amount] )

Revenue Target =
SUM ( fact_target[target_amount] )

Revenue Var to Target =
[Net Revenue] - [Revenue Target]

Revenue Var to Target % =
DIVIDE ( [Revenue Var to Target], [Revenue Target] )

Net Revenue PY =
CALCULATE ( [Net Revenue], SAMEPERIODLASTYEAR ( dim_date[date] ) )

Net Revenue YoY % =
DIVIDE ( [Net Revenue] - [Net Revenue PY], [Net Revenue PY] )

Revenue Status =
VAR v = [Revenue Var to Target %]
RETURN
    SWITCH (
        TRUE (),
        ISBLANK ( v ), BLANK (),
        v >= 0, "On track",
        v >= -0.05, "At risk",
        "Behind"
    )
```

A few details to get right. Targets are usually set at a coarser grain (month by segment) than actuals (order line), so the target table should relate to the date and segment dimensions at that grain and must not be filtered by order-level attributes. `SAMEPERIODLASTYEAR` requires a contiguous, marked date table. And the status thresholds (here, within 5 percent counts as "at risk") are business decisions that belong in the definition template, not choices the developer makes alone.

For trend, a small line or column chart of the last 13 months, with the target as a reference line, communicates more than any gauge.

## Layout of an executive one-page

A layout that works consistently:

1. **Header row:** title, data-as-of timestamp, and the main slicers (period, business unit). The as-of timestamp is not optional; it answers "Is this current?" before anyone asks.
2. **KPI band:** four to six cards for the outcome metrics, each showing actual, variance to target with a status color, and YoY.
3. **Driver section:** one visual per outcome showing its leading drivers from the KPI tree.
4. **Trend section:** 13-month trends with targets for the two or three metrics the sponsor watches most.
5. **Exceptions:** a short table of segments, regions or products furthest behind target, linked by drill-through to detail pages.

Keep color for meaning (status and variance), use one accent for the selected period, and remove anything that does not answer one of the agreed business questions.

## Governance and change control

KPIs change: the business redefines an active customer, finance moves to a new cost allocation, a product line is reclassified. Treat these as controlled changes:

- Every KPI definition has a named business owner who approves changes.
- Changes go through the same version control and pull request process as the semantic model, with the definition document updated in the same change.
- Material definition changes are announced, dated on the report ("definition updated on" note), and, where possible, restated historically so trends remain comparable.
- Before release, run a before-and-after comparison of the affected KPIs across key slices, and document which values changed and why.

## Key takeaways

- Start from three to five recurring business questions and decompose them into a KPI tree.
- Pair each lagging outcome with leading indicators that give management time to act.
- Drop metrics that fail the decision test, especially cumulative counts with no target.
- Document every KPI with a standard template; filters and date drivers prevent most disputes.
- Implement each KPI once in the semantic layer and reuse it everywhere.
- Show actual, variance to target and trend together, with a visible data-as-of timestamp.
- Govern definition changes with owners, version control and before-and-after validation.
