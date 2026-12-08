---
title: "Modern Data Platform on Microsoft Fabric"
repo: "https://github.com/NeerajRawatDataAnalyst/fabric-modern-data-platform"
summary: "Reference architecture for an enterprise data platform on Microsoft Fabric: OneLake medallion lakehouse, Warehouse, Real-Time Intelligence, a Direct Lake semantic model and deployment pipelines, with working code and tests on synthetic data."
category: "Flagship - Microsoft Fabric"
order: 1
stack: ["Microsoft Fabric", "OneLake", "PySpark", "Delta Lake", "T-SQL", "KQL", "DAX", "TMDL", "Deployment Pipelines"]
kpis: ["Net Revenue vs Budget", "Gross Margin %", "Pipeline Success Rate", "Data Freshness SLA"]
---
## Executive Summary

This repository is a **reference architecture and solution blueprint** for consolidating a retail enterprise's three divisions (Retail Sales, Supply Chain, Finance) on Microsoft Fabric. It contains the Fabric artefacts as text (PySpark notebooks, Data Factory pipeline JSON, Warehouse T-SQL with RLS/OLS, KQL for Eventhouse, a TMDL Direct Lake model, CI/CD workflow) **and** a local pandas/DuckDB twin of the medallion that reproduces the same business rules on synthetic data, so reviewers can run the whole pipeline and the tests without a Fabric capacity.

On the synthetic data set, the local run ingests 108,340 Bronze rows, quarantines 478 rows that break data contracts (99.55% Silver pass rate), maintains a Type 2 customer dimension, and builds a star schema whose 17 Gold expectations and 10 SQL checks all pass. A one-page CIO/CDO brief is in [`executive-summary/EXECUTIVE_SUMMARY.md`](https://github.com/NeerajRawatDataAnalyst/fabric-modern-data-platform/blob/main/executive-summary/EXECUTIVE_SUMMARY.md).

## Business Challenge

| Division | Today (typical pattern) | Consequence |
|---|---|---|
| Retail Sales | Nightly ERP extracts to spreadsheets, POS data in a separate system | Revenue differs by report; no intraday view |
| Supply Chain | Inventory snapshots dropped as CSV; chiller sensors not connected to analytics | Stock-outs and cold-chain breaches found after the fact |
| Finance | Budget in files, actuals re-keyed | Slow close, budget variance at the wrong grain |
| IT / Data | Point-to-point jobs, no tests, no lineage | Every change is risky; nobody can prove a number is right or fresh |

Design goals: one copy of data in OneLake, automated quality gates before anything is published, history-correct reporting (SCD2), sub-minute streaming insight, governed self-service and controlled releases.

## Solution Architecture

```mermaid
flowchart LR
    subgraph Sources
        ERP["SQL Server ERP"]
        CSV["CSV drops (inventory, budget)"]
        EVT["POS / IoT events"]
    end
    subgraph Fabric["Microsoft Fabric (F64)"]
        DF["Data Factory pipeline (watermark copy)"]
        ES["Eventstream"]
        BR["lh_bronze"]
        SI["lh_silver"]
        GO["lh_gold"]
        NB["Spark notebooks 01-04"]
        WH["Warehouse wh_gold"]
        EH["Eventhouse (KQL)"]
        SM["Direct Lake semantic model"]
        PBI["Power BI reports"]
        ACT["Data Activator"]
    end
    PV["Purview"]
    GH["GitHub + deployment pipelines"]
    ERP -- "gateway" --> DF --> BR
    CSV --> BR
    EVT --> ES --> EH
    EH -- "OneLake availability" --> BR
    BR --> NB --> SI --> NB --> GO
    GO --> WH
    GO --> SM --> PBI
    EH --> PBI
    EH --> ACT
    PV -. "catalog, labels, lineage" .-> GO
    GH -. "Dev, Test, Prod" .-> Fabric
```

Batch data is orchestrated by one Data Factory pipeline ([`fabric/pipelines/`](https://github.com/NeerajRawatDataAnalyst/fabric-modern-data-platform/blob/main/fabric/pipelines/README.md)); streaming events go through Eventstream into Eventhouse for real-time analytics and are exposed to the batch medallion through OneLake availability, so they are ingested once. All six architecture views (business, solution, data, ETL, analytics, security) are in [`architecture/README.md`](https://github.com/NeerajRawatDataAnalyst/fabric-modern-data-platform/blob/main/architecture/README.md).

## Demo Results (measured on synthetic data)

Measured by `python/local_medallion.py` and `pytest` on the synthetic data (run date 2026-01-05). Timings are wall-clock on a laptop and vary by machine. Pipeline and capacity statistics in `metrics.json -> simulated` come from **simulated** telemetry and are not listed here as results.

| Measure | Result |
|---|---|
| Sample data generated (deterministic seed) | 10 files, 9.84 MB |
| Rows by layer | Bronze 108,340 · Silver 107,001 (+478 quarantined) · Gold 93,629 |
| Duplicates removed | 511 sales lines, 40 customer rows, 100 streaming events |
| Quarantined (error rules) | 473 sales lines (top rules: SO-R02 missing customer 136, SO-R03 bad quantity 101), 5 customers |
| Silver DQ pass rate | 99.55% overall (sales 98.61%) |
| SCD2 (second extract, 810 rows) | 200 new customers, 400 new versions / 400 expired, 150 Type 1 updates, 60 unchanged -> 4,600 versions |
| Gold expectations / SQL checks | 17/17 PASS / 10/10 PASS |
| Revenue reconciliation Gold vs Silver | within USD 1.00 (G11 PASS) |
| Streaming sample | 380 late arrivals > 5 min (1.9%), 5,886 store-hours aggregated, 9 cold-chain readings > 8 C |
| Local runtime | Bronze 1.57 s · Silver 2.62 s · Gold 0.19 s · DQ 0.03 s · DuckDB load + SQL checks 0.62 s |
| DuckDB KPI view query | 23.5 ms (region revenue over `vw_sales_monthly`) |
| Tests | **45 passed** (DQ rules, SCD2, KPI aggregates, ops analytics, Fabric artefact integrity); notebook lint clean |

The Fabric artefacts themselves (notebooks, pipeline, T-SQL, KQL, TMDL) have **not** been executed against a Fabric capacity in this repo; they are statically validated by tests (syntax, metadata, activity dependencies, parameter references, model/DDL consistency).

## Scope & Honesty

This is a reference architecture with working code on **synthetic data**, published on my official GitHub account ([NeerajRawatDataAnalyst](https://github.com/NeerajRawatDataAnalyst)). Cloud components are documented and tested locally; business outcomes in the repository are labelled as targets, not delivered results. Full documentation, governance, security, CI/CD and DR frameworks are in the [repository](https://github.com/NeerajRawatDataAnalyst/fabric-modern-data-platform).
