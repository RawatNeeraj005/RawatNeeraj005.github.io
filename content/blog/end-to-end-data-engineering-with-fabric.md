---
title: "End-to-End Data Engineering with Fabric"
date: "2026-11-16"
summary: "A reference design for a production-grade Microsoft Fabric pipeline, from metadata-driven ingestion through bronze, silver and gold layers to Warehouse views, with data quality, idempotency, monitoring and CI/CD built in from the start."
tags: ["Microsoft Fabric", "Data Engineering", "PySpark", "Delta Lake", "Medallion Architecture"]
---

Microsoft Fabric puts ingestion, Spark, a SQL warehouse, semantic models and Power BI on one capacity and one storage layer (OneLake). That removes a lot of integration work, but it does not remove the engineering decisions that make a pipeline trustworthy: how you track what was loaded, how you handle duplicates and late changes, how you rerun a failed day without double counting, and how a change moves from development to production. This article lays out the design I use as a reference for Fabric projects. The code is illustrative and generic; adapt names and paths to your environment.

## Architecture at a glance

```mermaid
flowchart LR
    SRC[Source systems<br/>SQL, APIs, files] --> PL[Data Factory pipeline<br/>metadata-driven Copy]
    CTRL[(Control table)] --> PL
    PL --> BRZ[Bronze Lakehouse<br/>raw + ingestion metadata]
    BRZ --> SLV[Silver Lakehouse<br/>cleansed, deduplicated, conformed]
    SLV --> DQ{Data quality checks}
    DQ -- fail --> QUA[(Quarantine tables)]
    DQ -- pass --> GLD[Gold Lakehouse<br/>star schema]
    GLD --> WH[Warehouse<br/>T-SQL views]
    GLD --> SM[Semantic model<br/>Direct Lake]
    SM --> PBI[Power BI reports]
    PL -. run log .-> MON[Monitoring and alerts]
```

Each layer has a single responsibility. Bronze preserves what arrived. Silver makes it correct. Gold makes it easy to query. Keeping those responsibilities separate is what makes reruns and backfills safe.

## Metadata-driven ingestion

Hard-coding one pipeline per source table does not scale past a dozen tables. Instead, keep a control table that describes every source, and have one parameterized pipeline loop over it.

```sql
CREATE TABLE ctl.source_tables (
    source_id          INT           NOT NULL,
    source_system      VARCHAR(50)   NOT NULL,
    source_object      VARCHAR(200)  NOT NULL,
    target_table       VARCHAR(200)  NOT NULL,
    load_type          VARCHAR(20)   NOT NULL,   -- 'full' or 'incremental'
    watermark_column   VARCHAR(100)  NULL,
    last_watermark     DATETIME2(6)  NULL,
    business_key       VARCHAR(400)  NOT NULL,   -- comma-separated
    is_active          BIT           NOT NULL
);
```

The pipeline uses a Lookup activity to read active rows, a ForEach to iterate, and a Copy activity whose source query is built from the row:

```json
{
  "name": "CopySourceToBronze",
  "type": "Copy",
  "policy": { "retry": 3, "retryIntervalInSeconds": 120, "timeout": "0.02:00:00" },
  "typeProperties": {
    "source": {
      "type": "SqlServerSource",
      "sqlReaderQuery": {
        "value": "@if(equals(item().load_type,'incremental'), concat('SELECT * FROM ', item().source_object, ' WHERE ', item().watermark_column, ' > ''', item().last_watermark, ''''), concat('SELECT * FROM ', item().source_object))",
        "type": "Expression"
      }
    },
    "sink": { "type": "ParquetSink" }
  }
}
```

The Copy activity lands Parquet files in the bronze Lakehouse `Files` area under a run-specific folder. Only after the downstream notebook succeeds does a final activity advance `last_watermark`. Advancing the watermark before processing is the most common cause of silently lost data.

Never store connection strings or credentials in the control table or pipeline JSON. Use Fabric connections backed by a managed identity or a secret store such as Azure Key Vault.

## Bronze: land raw data with lineage

Bronze tables should look like the source plus a small, consistent set of ingestion columns. These columns are what make auditing and replay possible later.

```python
# COMMAND ----------
from pyspark.sql import functions as F

# Parameter cell: run_id, source_object, source_system, target_table are passed by the pipeline
landing_path = f"Files/landing/{source_object}/{run_id}/"

df = (spark.read.parquet(landing_path)
      .withColumn("_ingested_at_utc", F.current_timestamp())
      .withColumn("_source_system", F.lit(source_system))
      .withColumn("_source_file", F.input_file_name())
      .withColumn("_pipeline_run_id", F.lit(run_id)))

(df.write.format("delta")
   .mode("append")
   .option("mergeSchema", "true")
   .saveAsTable(f"bronze.{target_table}"))
```

Bronze is append-only. Do not clean or deduplicate here; if a transformation bug is found later, you want the original rows available to rebuild silver.

## Silver: cleanse, deduplicate, conform, merge

Silver applies type casting, trimming, standardized codes and deduplication, then upserts into a Delta table keyed on the business key. A content hash over the non-key columns lets the merge skip rows that have not actually changed, which keeps Delta history small and downstream change detection accurate.

```python
# COMMAND ----------
from pyspark.sql import Window
from delta.tables import DeltaTable

key_cols = ["customer_id"]
value_cols = ["customer_name", "email_domain", "country_code", "segment", "updated_at"]

latest = Window.partitionBy(*key_cols).orderBy(F.col("updated_at").desc(),
                                               F.col("_ingested_at_utc").desc())

src = (spark.table("bronze.customers")
       .filter(F.col("_pipeline_run_id") == run_id)
       .withColumn("customer_id", F.trim("customer_id"))
       .withColumn("country_code", F.upper(F.trim("country_code")))
       .withColumn("_rn", F.row_number().over(latest))
       .filter("_rn = 1").drop("_rn")
       .withColumn("_row_hash", F.sha2(F.concat_ws("||",
                    *[F.coalesce(F.col(c).cast("string"), F.lit("~")) for c in value_cols]), 256))
       .withColumn("_silver_updated_at_utc", F.current_timestamp()))

target = DeltaTable.forName(spark, "silver.customers")
(target.alias("t")
   .merge(src.alias("s"), " AND ".join(f"t.{k} = s.{k}" for k in key_cols))
   .whenMatchedUpdateAll(condition="t._row_hash <> s._row_hash")
   .whenNotMatchedInsertAll()
   .execute())
```

Two details matter. The `coalesce` to a sentinel value stops `NULL` columns from collapsing different rows to the same hash. And deduplicating before the merge is mandatory: Delta MERGE fails if more than one source row matches the same target row.

## Data quality and quarantine

Checks run on each batch before it is promoted to gold. Rows that fail are written to a quarantine table with the rule that failed, and the run either continues or stops depending on severity.

```python
# COMMAND ----------
rules = {
    "customer_id_not_null": F.col("customer_id").isNotNull(),
    "country_code_valid":   F.length("country_code") == 2,
    "email_domain_present": F.col("email_domain").isNotNull(),
}

checked = src
for name, cond in rules.items():
    checked = checked.withColumn(f"_dq_{name}", cond)

failed_expr = " OR ".join(f"NOT _dq_{n}" for n in rules)
bad = checked.filter(failed_expr)
bad.write.format("delta").mode("append").saveAsTable("quarantine.customers")

fail_ratio = bad.count() / max(checked.count(), 1)
if fail_ratio > 0.05:   # threshold is illustrative; set per table
    raise ValueError(f"DQ failure ratio {fail_ratio:.2%} exceeds threshold")
```

Hard failures (null keys, broken referential integrity) should stop the run. Soft failures (an unexpected category value) should quarantine and alert, so one bad row does not block a whole day of reporting.

## Gold: star schema with stable surrogate keys

Gold holds conformed dimensions and facts. Surrogate keys decouple the model from source keys and support history, but they must be **stable**: a dimension rebuilt from scratch that renumbers its keys breaks every fact row and any saved report filter. Assign keys only to new business keys and merge the rest.

```python
# COMMAND ----------
dim = DeltaTable.forName(spark, "gold.dim_customer")
max_sk = spark.table("gold.dim_customer").agg(F.coalesce(F.max("customer_sk"), F.lit(0))).first()[0]

new_keys = (spark.table("silver.customers").alias("s")
            .join(spark.table("gold.dim_customer").alias("d"), "customer_id", "left_anti")
            .withColumn("customer_sk", F.row_number().over(Window.orderBy("customer_id")) + max_sk))

new_keys.select("customer_sk", "customer_id", "customer_name", "country_code", "segment") \
        .write.format("delta").mode("append").saveAsTable("gold.dim_customer")
```

Every fact joins to a single conformed date dimension, generated once and shared by all subject areas:

```python
# COMMAND ----------
dates = (spark.sql("SELECT explode(sequence(to_date('2018-01-01'), to_date('2030-12-31'))) AS date")
         .withColumn("date_key", F.date_format("date", "yyyyMMdd").cast("int"))
         .withColumn("year", F.year("date"))
         .withColumn("quarter", F.quarter("date"))
         .withColumn("month", F.month("date"))
         .withColumn("month_name", F.date_format("date", "MMMM"))
         .withColumn("is_weekend", F.dayofweek("date").isin(1, 7)))
dates.write.format("delta").mode("overwrite").saveAsTable("gold.dim_date")
```

## Warehouse views for SQL consumers

Analysts and downstream tools often prefer T-SQL. A Fabric Warehouse in the same workspace can query the gold Lakehouse through its SQL analytics endpoint with three-part names, so you can publish curated views without copying data:

```sql
CREATE VIEW reporting.v_sales_by_customer_month AS
SELECT
    d.[year],
    d.[month],
    c.segment,
    c.country_code,
    SUM(f.net_amount)               AS net_sales,
    COUNT(DISTINCT f.order_id)      AS orders
FROM lh_gold.dbo.fact_sales     AS f
JOIN lh_gold.dbo.dim_date       AS d ON d.date_key = f.order_date_key
JOIN lh_gold.dbo.dim_customer   AS c ON c.customer_sk = f.customer_sk
GROUP BY d.[year], d.[month], c.segment, c.country_code;
```

## Orchestration, idempotency and backfills

A pipeline is idempotent when running it twice for the same input produces the same result. The design above gets there by construction: bronze rows carry a run ID, silver merges on business key and hash, gold assigns keys only to new members, and the watermark advances only at the end. Practical rules:

- Set retries with backoff on Copy and notebook activities for transient failures, but never retry a step that is not idempotent.
- Parameterize the window (`start_date`, `end_date`) so a backfill is the same pipeline with different arguments, not a separate script.
- Prefer incremental runs; reserve full reloads for schema or key changes, and plan them deliberately.

## Monitoring and alerts

Write one row per activity to a run-log table (pipeline, table, run ID, rows read, rows written, rows quarantined, duration, status). Use pipeline failure paths or Data Activator to alert a channel on failure, and add a freshness check that alerts when a gold table's latest load is older than its agreed SLA.
## CI/CD and environment separation

Use separate DEV, TEST and PROD workspaces. Connect DEV to Git (Azure DevOps or GitHub) so notebooks, pipelines and semantic models are versioned and reviewed through pull requests. Promote with Fabric deployment pipelines, using deployment rules to rebind Lakehouse and connection references per stage, so production never points at development data. Keep secrets out of the repository entirely.

## Key takeaways

- Drive ingestion from a control table, and advance watermarks only after downstream processing succeeds.
- Keep bronze append-only with ingestion metadata columns; it is your replay source.
- Deduplicate before merging, and merge on business key plus content hash.
- Quarantine bad rows with the failed rule recorded; stop only on hard failures.
- Keep surrogate keys stable and share one conformed date dimension.
- Design for idempotent reruns and parameterized backfills, monitor freshness as well as failures, and promote through Git and deployment pipelines.
