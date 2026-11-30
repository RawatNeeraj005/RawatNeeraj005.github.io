---
title: "Looker Modeling Fundamentals"
date: "2026-11-02"
summary: "A practical tour of LookML for engineers who want a semantic layer that stays correct as it grows: views, explores, joins, symmetric aggregates, PDTs, row-level access and a Git-based workflow, built on a GA4-style events dataset."
tags: ["Looker", "LookML", "Semantic Layer"]
---

Looker is often described as a BI tool, but most of its value sits one layer down, in LookML: a version-controlled modeling language that turns SQL tables into a governed set of dimensions, measures and join paths. Get the model right and every dashboard, scheduled report and ad hoc exploration inherits the same definitions. Get it wrong and you get the classic symptoms of a weak semantic layer: inflated sums, three versions of "active users" and business users who no longer trust the numbers. This article walks through the fundamentals I check first on any Looker project, using a GA4-style web analytics dataset (events, sessions, users, conversions, revenue) as the running example.

## How a LookML project is organized

A LookML project is a Git repository with three kinds of objects:

- **Views** describe one table or derived table: its dimensions, measures and primary key.
- **Models** declare a database connection, include view files and define explores.
- **Explores** are the entry points users query from. Each explore starts at a base view and declares the joins that are allowed from it.

A common layout keeps views in `views/`, one model file per subject area, and shared logic such as datagroups in a separate include:

```lookml
# web_analytics.model.lkml
connection: "analytics_warehouse"

include: "/views/**/*.view.lkml"
include: "/datagroups.lkml"

explore: sessions {
  label: "Web Sessions"
  persist_with: daily_etl

  join: users {
    type: left_outer
    relationship: many_to_one
    sql_on: ${sessions.user_pseudo_id} = ${users.user_pseudo_id} ;;
  }

  join: events {
    type: left_outer
    relationship: one_to_many
    sql_on: ${sessions.session_key} = ${events.session_key} ;;
  }
}
```

## Dimensions, measures and dimension groups

Dimensions are row-level attributes that become `GROUP BY` columns. Measures are aggregates. Keeping that line clean is the first discipline in LookML: if a field needs `SUM` or `COUNT`, it is a measure; if it describes a row, it is a dimension.

Time fields should almost always be a `dimension_group`, which generates a family of timeframes from one column:

```lookml
# views/events.view.lkml
view: events {
  sql_table_name: analytics.events_flat ;;

  dimension: event_id {
    primary_key: yes
    hidden: yes
    type: string
    sql: ${TABLE}.event_id ;;
  }

  dimension: session_key {
    hidden: yes
    type: string
    sql: CONCAT(${TABLE}.user_pseudo_id, '-', CAST(${TABLE}.ga_session_id AS STRING)) ;;
  }

  dimension_group: event {
    type: time
    timeframes: [raw, time, date, week, month, quarter, year, hour_of_day, day_of_week]
    sql: TIMESTAMP_MICROS(${TABLE}.event_timestamp) ;;
  }

  dimension: event_name {
    type: string
    sql: ${TABLE}.event_name ;;
  }

  dimension: is_conversion {
    type: yesno
    sql: ${event_name} IN ('purchase', 'generate_lead') ;;
  }

  dimension: purchase_revenue {
    hidden: yes
    type: number
    sql: ${TABLE}.purchase_revenue_usd ;;
  }

  measure: event_count {
    type: count
  }

  measure: conversions {
    type: count
    filters: [is_conversion: "yes"]
  }

  measure: total_revenue {
    type: sum
    sql: ${purchase_revenue} ;;
    value_format_name: usd
  }
}
```

Two habits worth noting. Measures reference dimensions (`${purchase_revenue}`) rather than raw columns, so a change to the column mapping happens in one place. And filtered measures (`filters: [is_conversion: "yes"]`) are preferable to `CASE` expressions buried in `sql:`, because Looker can reason about them and they read clearly in the generated SQL.

## Primary keys, fanout and symmetric aggregates

The sessions explore above joins `events` with `relationship: one_to_many`. That join fans out: one session row becomes many rows. A naive `SUM(sessions.engaged_seconds)` would be multiplied by the number of events in each session.

Looker solves this with **symmetric aggregates**. When a join can fan out and every view involved has a `primary_key`, Looker rewrites `SUM` and `AVG` measures to aggregate distinct primary keys, so the session-level total stays correct even with events joined in. Three rules keep this working:

1. Every view has a unique, non-null `primary_key`. If the table has no natural key, build one (as `session_key` does above) and test its uniqueness.
2. `relationship` is declared accurately. Declaring `many_to_one` on a join that is really `one_to_many` silently disables the protection.
3. `count_distinct` measures need no rewrite, which is why user counts are usually safe; sums and averages are where fanout bites.

```lookml
# views/sessions.view.lkml (excerpt)
dimension: session_key {
  primary_key: yes
  type: string
  sql: ${TABLE}.session_key ;;
}

dimension_group: session_start {
  type: time
  timeframes: [raw, date, week, month]
  sql: ${TABLE}.session_start ;;
}

dimension: country {
  type: string
  sql: ${TABLE}.country ;;
}

dimension: is_converted {
  type: yesno
  sql: ${TABLE}.is_converted = 1 ;;
}

measure: sessions {
  type: count
}

measure: total_engaged_seconds {
  type: sum
  sql: ${TABLE}.engaged_seconds ;;
}

measure: users {
  type: count_distinct
  sql: ${TABLE}.user_pseudo_id ;;
}

measure: converted_sessions {
  type: count
  filters: [is_converted: "yes"]
}

measure: total_session_revenue {
  type: sum
  sql: ${TABLE}.session_revenue ;;
  value_format_name: usd
}

measure: session_conversion_rate {
  type: number
  sql: 1.0 * ${converted_sessions} / NULLIF(${sessions}, 0) ;;
  value_format_name: percent_1
}
```

## Derived tables, PDTs and datagroups

GA4-style exports are event-grained, but most questions are session-grained. Rather than rebuilding sessions in every query, define a **derived table**. If it is expensive, make it **persistent** (a PDT) and tie its rebuild to a datagroup that fires when upstream data actually changes:

```lookml
# datagroups.lkml
datagroup: daily_etl {
  sql_trigger: SELECT MAX(loaded_at) FROM analytics.etl_load_log ;;
  max_cache_age: "24 hours"
}
```

```lookml
view: sessions {
  derived_table: {
    datagroup_trigger: daily_etl
    sql:
      SELECT
        CONCAT(user_pseudo_id, '-', CAST(ga_session_id AS STRING)) AS session_key,
        user_pseudo_id,
        ANY_VALUE(geo_country)                                    AS country,
        MIN(TIMESTAMP_MICROS(event_timestamp))                    AS session_start,
        SUM(engagement_time_msec) / 1000                          AS engaged_seconds,
        MAX(CASE WHEN event_name = 'purchase' THEN 1 ELSE 0 END)  AS is_converted,
        SUM(COALESCE(purchase_revenue_usd, 0))                    AS session_revenue
      FROM analytics.events_flat
      GROUP BY 1, 2 ;;
  }
}
```

Use an ephemeral derived table when it is cheap and must always be current; use a PDT when it is expensive and a known freshness boundary is acceptable. For very large event tables, consider incremental PDTs (`increment_key` and `increment_offset`) or, better, move the session build upstream into the warehouse transformation layer and let Looker read a plain table.

## Row-level access with user attributes

Access control belongs in the model, not in each dashboard. User attributes hold per-user values (region, tenant, brand), and `access_filter` applies them to every query on an explore:

```lookml
explore: sessions {
  access_filter: {
    field: sessions.country
    user_attribute: allowed_country
  }
}
```

A user whose `allowed_country` is `Canada` can only ever see Canadian sessions, regardless of the filters they pick. Pair this with `required_access_grants` for field-level hiding (for example, revenue visible only to a finance group) and test it by sudoing as a restricted user before every release.

## Refinements and extends

Two mechanisms let you reuse LookML without copying it:

- **Extends** creates a new object that inherits from an existing one. It suits variants, such as a `sessions_marketing` explore that adds campaign joins to a base explore.
- **Refinements** (`view: +sessions`) modify an existing object in place. They suit layering, such as adding business-specific measures on top of a generated or vendor-supplied view without editing it.

```lookml
view: +sessions {
  measure: revenue_per_session {
    type: number
    sql: ${total_session_revenue} / NULLIF(${sessions}, 0) ;;
    value_format_name: usd
  }
}
```

Refinements apply in include order, so keep them in a clearly named file and avoid refining the same field in several places.

## LookML dashboards, validation and Git workflow

User-defined dashboards are fine for exploration, but executive dashboards benefit from being **LookML dashboards**: defined as code, reviewed in pull requests and promoted with the model.

```lookml
- dashboard: web_overview
  title: Web Overview
  layout: newspaper
  elements:
  - name: sessions_trend
    title: Sessions by Week
    explore: sessions
    type: looker_line
    fields: [sessions.session_start_week, sessions.sessions]
    sorts: [sessions.session_start_week]
```

Before merging any change, run three checks in Development Mode:

1. **LookML Validator** for syntax and reference errors.
2. **Content Validator** to find saved Looks and dashboards that reference a renamed or removed field. Renaming `total_revenue` without this check breaks content silently.
3. **Data tests** (`test:` blocks) that assert known facts, such as the primary key being unique.

The Git workflow itself is standard: each developer works on a personal branch in Development Mode, opens a pull request, and the merge to the production branch deploys. Enabling "pull requests required" in project settings is worth the small friction.

## Key takeaways

- Treat LookML as the single definition of every metric; dashboards should only arrange fields, never redefine them.
- Give every view a tested primary key and declare join relationships honestly, or symmetric aggregates cannot protect you from fanout.
- Use `dimension_group` for time and filtered measures for conditional counts.
- Persist expensive derived tables with datagroups tied to real data loads, and push heavy transformations upstream when possible.
- Enforce row-level security with `access_filter` and user attributes, and verify it by testing as a restricted user.
- Run the Content Validator before every merge that renames or removes fields.
