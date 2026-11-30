---
title: "Enterprise Transportation Analytics Platform"
repo: "fabric-transportation-analytics"
summary: "A Microsoft Fabric medallion lakehouse feeding a Warehouse, a Direct Lake semantic model and Power BI reporting on trip revenue, driver performance and fleet utilization."
category: "Microsoft Fabric - Power BI"
order: 1
diagram: "fabric-analytics-platform.svg"
stack: ["Microsoft Fabric", "Lakehouse", "PySpark", "Delta Lake", "Data Factory", "Fabric Warehouse", "T-SQL", "Power BI", "DAX", "TMDL"]
kpis: ["Revenue", "Profit", "Trip Count", "Driver Performance", "Vehicle Utilization", "Revenue per Trip", "Peak Demand Hours"]
---

## Executive Summary

An end-to-end reference platform for a ride or fleet operator built entirely on Microsoft Fabric. Trip, driver, vehicle and fare data land in a Lakehouse, move through bronze, silver and gold layers in PySpark, publish to a Fabric Warehouse for SQL consumers, and serve a Direct Lake semantic model that drives an executive Power BI report. The project is a portfolio reference implementation built on a public Kaggle trip dataset, with a small seeded synthetic sample in the repository so every notebook and query runs without credentials.

## Business Problem

Operations, finance and fleet teams each keep their own spreadsheets. Revenue is reported from fare exports, utilization from telematics extracts and driver performance from a separate HR view, so the three rarely reconcile. Leadership cannot answer basic questions with confidence:

- Which hours and zones drive revenue, and are we staffed for them?
- Which vehicles sit idle while demand goes unmet?
- How do drivers compare on revenue, trips and completion rate once you normalize for hours worked?

The goal is one governed model with one definition of each KPI, refreshed daily, that all three teams read from.

## Architecture

```mermaid
flowchart LR
  A[Trip, fare, driver, vehicle files] --> B[Data Factory pipeline]
  B --> C[(Bronze: raw Delta)]
  C --> D[(Silver: cleansed, conformed)]
  D --> E[(Gold: star schema)]
  E --> F[Fabric Warehouse views]
  E --> G[Direct Lake semantic model]
  G --> H[Power BI executive report]
  F --> I[SQL consumers]
```

- **Workspaces:** separate DEV and PROD workspaces connected to Git, promoted with a deployment pipeline.
- **Storage:** one Lakehouse per layer in OneLake; the Warehouse reads gold through shortcuts rather than copies.
- **Orchestration:** a Data Factory pipeline runs ingestion, then silver and gold notebooks, then data-quality checks, then a semantic model refresh, with failure notifications at each step.

## Data Engineering Design

- **Bronze** stores files as-is in Delta with ingestion metadata: `_source_file`, `_ingested_at`, `_batch_id`. Nothing is dropped, so any downstream bug can be replayed.
- **Silver** casts types, standardizes timestamps to UTC, removes exact duplicates, and rejects trips with negative distance, zero duration or drop-off before pick-up into a quarantine table with a reason code.
- **Incremental merge:** silver tables merge by business key plus a SHA-256 content hash of the non-key columns, so unchanged rows are skipped and changed rows update in place. Schema evolution is enabled on the merge so new source columns flow through without manual DDL.
- **Gold** builds conformed dimensions with stable surrogate keys (existing keys are preserved; new members get the next value) and an `Unknown` member at key -1 so facts never point at a blank.
- **Idempotency:** every notebook can be re-run for the same batch without creating duplicates, which makes backfills a parameter change rather than a project.

```python
# Silver merge by business key + content hash (simplified)
from pyspark.sql import functions as F
from delta.tables import DeltaTable

hash_cols = [c for c in src.columns if c not in ("trip_id",)]
src = src.withColumn("row_hash", F.sha2(F.concat_ws("||", *[F.col(c).cast("string") for c in hash_cols]), 256))

target = DeltaTable.forName(spark, "silver.trips")
(target.alias("t")
   .merge(src.alias("s"), "t.trip_id = s.trip_id")
   .whenMatchedUpdateAll(condition="t.row_hash <> s.row_hash")
   .whenNotMatchedInsertAll()
   .execute())
```

## Data Model

A star schema at **one row per completed trip**:

| Table | Grain | Key columns |
|---|---|---|
| `fact_trip` | One completed trip | `trip_key`, `date_key`, `time_key`, `driver_key`, `vehicle_key`, `pickup_zone_key`, `dropoff_zone_key` |
| `fact_vehicle_day` | One vehicle per calendar day | `vehicle_key`, `date_key`, available hours, in-service hours |
| `dim_date` | Calendar day (conformed) | `date_key`, fiscal and ISO attributes |
| `dim_time` | Minute of day | hour, day part, peak flag |
| `dim_driver` | Driver | tenure band, home zone |
| `dim_vehicle` | Vehicle | type, capacity, age band |
| `dim_zone` | Pick-up / drop-off zone (role-playing) | borough, service area |

Pick-up and drop-off use one `dim_zone` table with an inactive relationship for drop-off, activated with `USERELATIONSHIP` in the measures that need it.

## Implementation

1. Clone the repository and run `python scripts/generate_sample.py` to build the seeded synthetic sample in `data/sample/`.
2. Create a Fabric workspace, connect it to the repository folder `fabric/` with Git integration, and sync.
3. Upload the sample files (or the full Kaggle download) to the bronze Lakehouse `Files/landing/` folder.
4. Run the pipeline `pl_transport_daily` with `mode=full` once, then `mode=incremental` afterwards.
5. Run `warehouse/views.sql` against the Warehouse to create reporting views.
6. Open the semantic model, confirm Direct Lake mode, and publish the report from `powerbi/`.
7. Run `tests/dq_checks.py` to validate row counts and key integrity between layers.

## KPIs

| KPI | Definition |
|---|---|
| Revenue | `SUM(fact_trip[fare_amount] + fact_trip[surcharges])` excluding refunded trips |
| Profit | Revenue minus driver payout minus variable vehicle cost |
| Trip Count | `COUNTROWS(fact_trip)` for completed trips |
| Revenue per Trip | `DIVIDE([Revenue], [Trip Count])` |
| Driver Performance | Revenue per active driver hour, with completion rate shown alongside |
| Vehicle Utilization | `DIVIDE(SUM(in_service_hours), SUM(available_hours))` from `fact_vehicle_day` |
| Peak Demand Hours | Hours of day whose trip count is in the top quintile for the selected period |

```dax
Vehicle Utilization % =
DIVIDE (
    SUM ( fact_vehicle_day[in_service_hours] ),
    SUM ( fact_vehicle_day[available_hours] )
)
```

## Business Impact

This section describes the decisions the platform enables and target outcomes; no results are claimed.

- **Decision enabled:** align driver shifts and vehicle availability to peak demand hours by zone.
- **Decision enabled:** identify persistently under-utilized vehicles for redeployment or retirement.
- **Target outcome:** finance, operations and fleet reconcile to one revenue figure in the monthly review.
- **Target outcome:** daily refresh replaces manual spreadsheet consolidation.

## Lessons Learned

- Decide the fact grain before writing any transformation; a trip-level and a vehicle-day fact answer different questions and should not be forced into one table.
- Content-hash merges keep incremental runs fast and make re-runs safe, but the hash column list must be reviewed whenever the schema changes.
- An explicit `Unknown` dimension member prevents blank keys from silently inflating distinct counts in DAX.
- Direct Lake is fast when the gold tables are well partitioned and compacted; check for fallback to DirectQuery after every model change.
