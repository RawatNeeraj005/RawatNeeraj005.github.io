---
title: "Looker Marketing Analytics"
repo: "looker-marketing-analytics"
summary: "A LookML semantic layer on Google Analytics-style event data for acquisition, funnel and channel economics: users, sessions, conversions, revenue, ROAS, CAC and multi-touch attribution."
category: "Looker - LookML"
order: 8
diagram: "marketing-analytics-platform.svg"
stack: ["Looker", "LookML", "BigQuery SQL", "SQL", "Python", "dbt-style staging"]
kpis: ["Users", "Sessions", "Conversion Rate", "Revenue", "ROAS", "CAC", "Funnel Drop-off", "Attributed Revenue"]
---

## Executive Summary

A Looker reference implementation that models web analytics events and campaign spend into explores marketers can use without writing SQL. The LookML project defines sessions, users, conversions and revenue once, adds channel spend for ROAS and CAC, and compares last-click, first-click, linear and position-based attribution. It uses a public Google Analytics sample dataset structure; the repository ships a synthetic sample with the same columns so the SQL can be tested locally.

## Business Problem

Marketing reports disagree with finance and with each other. One dashboard counts users, another counts sessions, a third credits all revenue to the last paid click. The questions are:

- Which channels and campaigns acquire customers at an acceptable cost?
- Where in the funnel do visitors drop off, by device and channel?
- How does channel credit change under different attribution models?

## Architecture

```mermaid
flowchart LR
  A[GA events export] --> B[Staging SQL: sessions, events]
  S[Ad spend by channel and day] --> B
  B --> C[Derived tables: sessions, conversions, touchpoints]
  C --> D[LookML views and explores]
  D --> E[Marketing overview dashboard]
  D --> F[Funnel and attribution dashboards]
```

## Data Engineering Design

- **Sessionization:** sessions are keyed by `user_pseudo_id` plus `ga_session_id`; events are rolled up into a session table with landing page, source/medium, device and conversion flags.
- **Spend:** a daily channel spend table conformed to the same channel grouping as sessions, so ROAS and CAC join on date and channel.
- **Touchpoints:** a persistent derived table builds the ordered list of sessions before each conversion within a 30-day lookback; attribution weights are computed in SQL.
- **Caching:** PDTs rebuild on a datagroup triggered by the max event date, so dashboards never show half-loaded days.
- **Access:** an `access_filter` on a `region` user attribute shows how row-level restriction works in Looker.

```lookml
view: sessions {
  sql_table_name: analytics.sessions ;;

  dimension: session_key { primary_key: yes  hidden: yes  sql: ${TABLE}.session_key ;; }
  dimension: channel     { type: string  sql: ${TABLE}.channel_group ;; }
  dimension: device      { type: string  sql: ${TABLE}.device_category ;; }
  dimension_group: session_start {
    type: time
    timeframes: [date, week, month, quarter]
    sql: ${TABLE}.session_start_ts ;;
  }

  measure: sessions { type: count }
  measure: users    { type: count_distinct  sql: ${TABLE}.user_pseudo_id ;; }
  measure: conversions { type: sum  sql: ${TABLE}.is_conversion ;; }
  measure: conversion_rate {
    type: number  value_format_name: percent_2
    sql: 1.0 * ${conversions} / NULLIF(${sessions}, 0) ;;
  }
}
```

## Data Model

| View | Grain | Joined in explore |
|---|---|---|
| `sessions` | One session | Base view of `marketing` explore |
| `conversions` | One purchase event | `many_to_one` from conversions to sessions |
| `channel_spend` | Channel per day | Joined on date and channel; measures use symmetric aggregates |
| `touchpoints` | One session in a conversion path | Base of `attribution` explore |
| `funnel_steps` | One session with step flags | Base of `funnel` explore |

Primary keys are declared on every view so Looker's symmetric aggregates keep spend correct when it joins to many sessions.

## Implementation

1. `python scripts/generate_sample.py` builds synthetic `events.csv` and `spend.csv`.
2. `python scripts/test_sql.py` runs the staging and attribution SQL in DuckDB and checks results.
3. In BigQuery (or another Looker-supported warehouse) load the GA sample or your export and run `sql/staging/*.sql`.
4. Create a Looker project from this repository, set the connection name in `marketing.model.lkml`, and validate LookML.
5. Run the content validator, then import the LookML dashboards from `dashboards/`.

## KPIs

| KPI | Definition |
|---|---|
| Users | Distinct `user_pseudo_id` in the period |
| Sessions | Distinct session keys |
| Conversions | Purchase events |
| Conversion Rate | Conversions divided by sessions |
| Revenue | Sum of purchase revenue |
| ROAS | Attributed revenue divided by spend, per channel |
| CAC | Spend divided by new customers acquired, per channel |
| Funnel Drop-off | Share of sessions reaching step N that do not reach step N+1 |
| Attributed Revenue | Revenue credited to a channel under the selected model (last-click, first-click, linear, position-based 40/20/40) |

## Business Impact

Decisions enabled and target outcomes, not measured results.

- **Decision enabled:** reallocate spend between channels using ROAS and CAC under an agreed attribution model.
- **Decision enabled:** prioritize funnel fixes at the step and device with the largest drop-off.
- **Target outcome:** marketing and finance use the same revenue and conversion definitions from one LookML model.
- **Target outcome:** analysts stop rebuilding sessionization in ad hoc SQL.

## Lessons Learned

- Declare primary keys on every view; symmetric aggregates depend on them.
- Attribution is a business choice, so show models side by side and let the business pick the default.
- Keep heavy logic in PDTs with datagroups, not in dimension SQL evaluated per query.
- Refinements keep generated or shared views untouched while the project adds business logic on top.
