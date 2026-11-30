---
title: "Drillable P&L and Forecast Variance"
project: "financial-performance-analytics"
order: 5
summary: "Replacing a static monthly P&L deck with a finance model that explains margin movement and forecast variance by product and region."
---

## Problem

Finance closes the month and publishes a static P&L deck. When gross margin moves, leaders cannot see whether price, mix or cost drove it, and forecast versus actual is maintained in a separate spreadsheet that does not tie out.

## Approach

- Costed every sale at the standard cost in effect on the order date, so historical margin is never restated.
- Kept forecast and operating expenses at their natural month grain and related them through a month key.
- Documented the operating-expense allocation rule in a view, because it is where reviews ask the most questions.

## Solution

- A T-SQL finance star schema on AdventureWorks with product and territory hierarchies and a conformed date dimension.
- A Power BI semantic model with calculation groups for time intelligence and variance to forecast.
- Report pages for the P&L summary, margin analysis, and product and regional performance with variance to forecast.
- Reconciliation tests comparing model totals with SQL totals.

## Outcome (expected)

Targets, not measured results.

- Margin movement explained by mix versus cost before the close review.
- Sales management focused on territories behind forecast.
- One forecast-versus-actual definition shared by finance and sales.
