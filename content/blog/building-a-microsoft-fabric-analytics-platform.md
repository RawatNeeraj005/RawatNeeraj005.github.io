---
title: "Building a Microsoft Fabric Analytics Platform"
date: "2026-09-07"
summary: "A practical blueprint for a Fabric analytics platform: workspace layout, medallion lakehouses, idempotent incremental merges, data quality gates, Direct Lake models and Git-based deployment."
tags: ["Microsoft Fabric", "Lakehouse", "Data Engineering"]
---

Microsoft Fabric puts ingestion, storage, transformation, semantic modeling and reporting under one capacity and one storage layer. That is convenient, and it also makes it easy to build something that works in a demo and breaks under real change. This article describes the design I reach for when building a Fabric platform for production reporting. It draws on production work on B2B SaaS reporting and reference builds on public datasets. The goal is a platform that stays correct when source schemas drift, reruns safely, and can be promoted between environments without hand edits.

## Workspaces and environments

Treat workspaces as both the security boundary and the deployment unit. A layout that scales well:

- One workspace per layer per environment, for example `ws_data_dev`, `ws_data_test`, `ws_data_prod` for lakehouses, notebooks and pipelines, and `ws_bi_dev` / `ws_bi_prod` for semantic models and reports.
- Separate data engineering from BI so report authors never need write access to lakehouses.
- Never let a DEV notebook write to a PROD lakehouse. Parameterize the lakehouse ID or attach the default lakehouse per environment, and resolve it at runtime.

Splitting by layer also lets you put engineering and interactive BI on different capacities if contention appears.

## OneLake, lakehouse and warehouse

OneLake is the single logical store behind every Fabric item. Lakehouse tables and Warehouse tables are both Delta Parquet underneath, so the choice is about the engine and the authoring experience, not the file format.

| Need | Lakehouse | Warehouse |
| --- | --- | --- |
| Primary authoring | PySpark, Spark SQL | T-SQL |
| Semi-structured and file data | Strong | Limited |
| Multi-table transactions | No | Yes |
| SQL read access | SQL analytics endpoint (read-only) | Full read/write |

My default is lakehouses for bronze and silver, because Spark handles JSON, schema drift and large merges well, and either a lakehouse or a warehouse for gold depending on whether the team that owns the gold layer is more comfortable in PySpark or T-SQL. Shortcuts let a BI workspace read gold tables without copying data.

## Medallion layers

```mermaid
flowchart LR
    A[Source systems] --> B[Bronze: raw landed files and tables]
    B --> C[Silver: typed, deduplicated, conformed]
    C --> D[Gold: star schema facts and dimensions]
    D --> E[Direct Lake semantic model]
    E --> F[Power BI reports]
```

- **Bronze** keeps source data as close to the original as possible, plus load metadata (`_ingested_at`, `_source_file`, `_batch_id`). Append-only. This is your replay buffer when a downstream bug needs a rebuild.
- **Silver** applies types, deduplication, standard column names and business keys. One row per business entity version.
- **Gold** is modeled for consumption: facts at a declared grain, conformed dimensions, surrogate keys, and only the columns reports need.

## Incremental merge by business key and content hash

The most valuable pattern in the silver layer is an idempotent merge: compare each incoming row to the current row by business key, and only update when a hash of the business columns has changed. Reruns become no-ops, and you avoid rewriting files that did not change.

```python
from pyspark.sql import functions as F
from delta.tables import DeltaTable

business_key = ["order_id"]
tracked_cols = ["customer_id", "status", "order_total", "updated_at"]

incoming = (
    spark.read.table("bronze.orders")
    .withColumn(
        "row_hash",
        F.sha2(F.concat_ws("||", *[F.coalesce(F.col(c).cast("string"), F.lit("<null>"))
                                    for c in tracked_cols]), 256),
    )
    .dropDuplicates(business_key + ["row_hash"])
)

spark.conf.set("spark.databricks.delta.schema.autoMerge.enabled", "true")

target = DeltaTable.forName(spark, "silver.orders")
(
    target.alias("t")
    .merge(incoming.alias("s"), "t.order_id = s.order_id")
    .whenMatchedUpdateAll(condition="t.row_hash <> s.row_hash")
    .whenNotMatchedInsertAll()
    .execute()
)
```

A few details matter here:

- Coalesce nulls to a sentinel before hashing. `concat_ws` skips nulls, so `("a", null)` and `(null, "a")` would otherwise hash the same.
- Deduplicate the source before the merge. Delta raises an error when more than one source row matches the same target row.
- Schema auto-merge lets new source columns flow into silver without a code change. Verify the behavior on your runtime version (`MERGE ... WITH SCHEMA EVOLUTION` is the newer syntax), and remember that downstream `SELECT *` consumers will pick up those columns silently.

## Surrogate keys

Gold dimensions should carry integer surrogate keys so facts join on narrow, stable columns and so you can represent "unknown" members explicitly. The key point is stability: a full reload must not renumber existing members, or every downstream fact and any cached report state breaks.

```python
from pyspark.sql import Window

dim = spark.read.table("gold.dim_customer")
max_key = dim.agg(F.coalesce(F.max("customer_sk"), F.lit(0))).first()[0]

new_members = (
    spark.read.table("silver.customers").select("customer_id", "customer_name", "segment")
    .join(dim.select("customer_id"), "customer_id", "left_anti")
    .withColumn("customer_sk",
                F.row_number().over(Window.orderBy("customer_id")) + F.lit(max_key))
)
new_members.write.mode("append").saveAsTable("gold.dim_customer")
```

Seed every dimension with a `-1` "Unknown" row, and map unmatched fact keys to it rather than leaving them null. Blank keys on the one-side of a relationship cause subtle counting errors in the semantic model.

## Data quality gates

Run checks between layers and fail the pipeline before bad data reaches gold. Keep them declarative so they are easy to review:

```python
checks = {
    "no_null_keys": "SELECT COUNT(*) FROM silver.orders WHERE order_id IS NULL",
    "unique_keys": """SELECT COUNT(*) FROM (SELECT order_id FROM silver.orders
                      GROUP BY order_id HAVING COUNT(*) > 1)""",
    "orphan_customers": """SELECT COUNT(*) FROM silver.orders o
                           LEFT ANTI JOIN silver.customers c ON o.customer_id = c.customer_id""",
}
failures = {name: spark.sql(sql).first()[0] for name, sql in checks.items()}
failures = {k: v for k, v in failures.items() if v > 0}
if failures:
    raise ValueError(f"Data quality checks failed: {failures}")
```

Separate hard failures (null keys, duplicates) from warnings (an unusual row-count drop), and log every result to a `dq_results` table.

## Pipeline orchestration

Data Factory pipelines in Fabric orchestrate notebooks, copy activities and semantic model refreshes. Keep the pipeline thin and the logic in notebooks:

```json
{
  "name": "pl_daily_load",
  "activities": [
    { "name": "Bronze", "type": "TridentNotebook",
      "typeProperties": { "parameters": { "mode": { "value": "incremental", "type": "string" } } } },
    { "name": "Silver", "type": "TridentNotebook",
      "dependsOn": [ { "activity": "Bronze", "dependencyConditions": ["Succeeded"] } ] },
    { "name": "Gold", "type": "TridentNotebook",
      "dependsOn": [ { "activity": "Silver", "dependencyConditions": ["Succeeded"] } ] }
  ]
}
```

This is an illustrative, trimmed definition. In practice I also pass a table list for targeted reruns and add a failure path that sends a notification.

## Direct Lake semantic model

Direct Lake models read Delta tables from OneLake directly into the VertiPaq engine, so you get import-like query speed without scheduled data copies. To get the most from it:

- Keep gold tables V-Order optimized and compact small files regularly (`OPTIMIZE`), since file layout affects how quickly columns load into memory.
- Model only what reports need. Every column you expose may be paged into memory.
- Understand fallback. Direct Lake models built on the SQL analytics endpoint can fall back to DirectQuery when a table exceeds capacity guardrails or the query touches a SQL view. Decide explicitly whether fallback is allowed, because a silent fallback changes performance dramatically.
- Ship schema changes in lockstep: a model column that references a gold column not yet produced by the pipeline will fail the refresh.

## Git integration and deployment

Connect each DEV workspace to a branch in Azure DevOps or GitHub. Notebooks, pipelines and semantic models (as TMDL) are stored as text, so changes get reviewed in pull requests like any other code. Promotion options:

- **Deployment pipelines** move content DEV to TEST to PROD, with deployment rules to swap lakehouse connections per stage.
- **Branch per environment** with workspaces synced to `main` or release branches, which suits teams that already run Git-based release flows.

Whichever you choose, never edit PROD items directly in the browser; workspace-to-Git drift causes many "it worked yesterday" incidents.

## Capacity considerations

Everything in Fabric draws from one capacity's compute units. Spark jobs, refreshes and interactive report queries compete. Practical habits:

- Schedule heavy loads outside business hours and stagger pipelines rather than starting them all on the hour.
- Use the Capacity Metrics app to find the items that dominate usage before buying a larger SKU.
- Throttle bulk validation queries against production models.

## Key takeaways

- Separate workspaces by layer and environment, and never let DEV write to PROD.
- Use lakehouses for bronze and silver; choose lakehouse or warehouse for gold based on the owning team's skills.
- Make silver merges idempotent with a business key plus content hash.
- Keep surrogate keys stable across reloads and map unknowns to a `-1` member.
- Gate each layer with logged data quality checks.
- Treat Direct Lake fallback, Git drift and capacity contention as design decisions, not afterthoughts.
