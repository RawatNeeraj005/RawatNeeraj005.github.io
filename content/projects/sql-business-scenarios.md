---
title: "SQL Business Scenarios"
repo: "sql-business-scenarios"
summary: "Twenty business questions answered in tested SQL: cohort retention, funnel conversion, running totals, gaps and islands, slowly changing dimensions, deduplication and more."
category: "SQL"
order: 6
diagram: "enterprise-reporting-platform.svg"
stack: ["SQL", "SQLite", "DuckDB", "T-SQL notes", "Python test runner"]
kpis: ["Cohort retention", "Funnel conversion", "Running revenue", "Month-over-month growth", "Top-N per group"]
---

## Executive Summary

A library of twenty realistic business scenarios, each with the question as a stakeholder would ask it, the assumptions, a SQL solution, expected output on the included synthetic data, and notes on dialect differences. A Python runner executes every query against SQLite and checks the result, so each solution is verified rather than illustrative.

## Business Problem

Most SQL examples show syntax, not judgement. Real analytics questions arrive ambiguous ("how many active customers did we have?") and the hard part is pinning the definition, the grain and the edge cases. This repository shows that thinking alongside the query.

## Architecture

```mermaid
flowchart LR
  A[Seeded generator] --> B[(SQLite sample database)]
  B --> C[scenarios/*.sql]
  C --> D[Python test runner]
  D --> E[Pass / fail report]
```

## Data Engineering Design

- A seeded Python script builds a small e-commerce and subscription schema: customers, orders, order items, products, subscriptions, events and an employee hierarchy.
- Each scenario folder has `question.md`, `solution.sql` and `expected.csv`.
- The runner executes `solution.sql`, compares output with `expected.csv`, and fails on any difference.
- Dialect notes cover T-SQL, Spark SQL and BigQuery where syntax differs (date functions, `QUALIFY`, `TOP` versus `LIMIT`).

## Data Model

| Table | Grain |
|---|---|
| `customers` | One customer |
| `orders` | One order |
| `order_items` | One line in an order |
| `products` | One product |
| `subscriptions` | One subscription period per customer (start, end) |
| `events` | One web or app event |
| `employees` | One employee with manager id |

## Implementation

1. `python scripts/build_sample_db.py` creates `data/sample.db`.
2. `python scripts/run_scenarios.py` runs all twenty and prints a pass/fail table.
3. Open any `scenarios/NN-*/question.md` to read the question and assumptions before the SQL.

### The twenty scenarios

1. Monthly active customers with a precise "active" definition
2. Month-over-month revenue growth with `LAG`
3. Running total and 7-day moving average of revenue
4. Top 3 products per category by revenue
5. Monthly cohort retention matrix
6. Funnel conversion from view to cart to purchase
7. Customers who bought A but never B
8. First and most recent order per customer
9. Gaps and islands: consecutive active days
10. Subscription churn and reactivation
11. Deduplicating records with `ROW_NUMBER`
12. Slowly changing dimension type 2 point-in-time lookup
13. Recursive org chart with depth and path
14. Pareto: products contributing 80% of revenue
15. Median and percentiles without vendor functions
16. Sessionizing events with a 30-minute timeout
17. Year-over-year comparison with missing months filled from a calendar
18. Basket analysis: product pairs bought together
19. Customer RFM scoring with `NTILE`
20. Data-quality audit: orphans, duplicates and nulls in one report

```sql
-- Scenario 5: cohort retention (SQLite)
WITH firsts AS (
  SELECT customer_id, MIN(DATE(order_date, 'start of month')) AS cohort_month
  FROM orders GROUP BY customer_id
),
activity AS (
  SELECT DISTINCT o.customer_id, f.cohort_month,
         (CAST(STRFTIME('%Y', o.order_date) AS INT) - CAST(STRFTIME('%Y', f.cohort_month) AS INT)) * 12
       + (CAST(STRFTIME('%m', o.order_date) AS INT) - CAST(STRFTIME('%m', f.cohort_month) AS INT)) AS month_n
  FROM orders o JOIN firsts f USING (customer_id)
)
SELECT cohort_month, month_n, COUNT(*) AS customers
FROM activity
GROUP BY cohort_month, month_n
ORDER BY cohort_month, month_n;
```

## KPIs

The scenarios produce standard analytics KPIs with explicit definitions: active customers, MoM growth, retention by cohort month, funnel step conversion, churn and reactivation rates, Pareto share and RFM segments. Each `question.md` states the definition used.

## Business Impact

Decisions enabled and target outcomes, not measured results.

- **Decision enabled:** a reusable, tested reference for analysts writing the same patterns under deadline.
- **Target outcome:** fewer definition disputes, because every query states its assumptions.

## Lessons Learned

- Write the definition before the query; most wrong answers come from an unstated assumption.
- A calendar table fixes most "missing month" bugs.
- Test queries against expected output, especially window functions near period boundaries.
