---
title: "Enterprise AWS Data Platform"
repo: "https://github.com/NeerajRawatDataAnalyst/aws-enterprise-data-platform"
summary: "Reference architecture for a governed AWS lakehouse for lending portfolio and risk analytics: S3, Glue, Iceberg, Step Functions, Redshift Serverless, Athena and Lake Formation, provisioned with Terraform and covered by CI on synthetic data."
category: "Flagship - AWS"
order: 4
stack: ["AWS S3", "AWS Glue", "Apache Iceberg", "Step Functions", "Redshift Serverless", "Athena", "Lake Formation", "Terraform"]
kpis: ["Outstanding Balance", "30+ Days-Past-Due Rate", "Net Charge-off Rate", "Data-quality Pass Rate"]
---
## Executive Summary

A financial-services lender (personal, auto, small-business and home-equity loans) needs one governed source for **portfolio and credit-risk analytics**: outstanding balance, 30+/90+ delinquency, roll rates, vintage loss curves, net charge-offs and profitability. This repository is a **reference architecture with working demo code**: Terraform for the AWS estate, PySpark jobs for Glue and EMR Serverless built on one shared module, Step Functions orchestration, Redshift serving DDL with RLS, and a **local runner** that reproduces the curated→analytics logic in pandas + DuckDB on synthetic data so every KPI can be checked without an AWS account.

It doubles as the portfolio's **Financial Performance & Risk Analytics** use case. One-page version: [`executive-summary/EXECUTIVE_SUMMARY.md`](https://github.com/NeerajRawatDataAnalyst/aws-enterprise-data-platform/blob/main/executive-summary/EXECUTIVE_SUMMARY.md).

## Business Challenge

| Pain point | Consequence |
|---|---|
| Finance and risk compute "30+ DQ" and "NCO" differently | Month-end reconciliation breaks; credibility of the risk pack |
| Servicing tape re-deliveries and corrupt rows are fixed by hand | Late packs (≈ BD 8), silent double-counting |
| Raw PII copied into analyst workspaces | Privacy exposure, audit findings |
| Roll rates & vintages built in spreadsheets | No history, no backtesting, no drill-down |
| Restatements cannot be explained | "What did the committee see on the 5th?" is unanswerable |
| Two BI tools (Power BI, Tableau) with separate logic | Conflicting numbers in the same meeting |

## Solution Architecture

```mermaid
flowchart LR
    SRC["Producers: servicing, LOS, CRM, collections, treasury"] -->|"CSV + _manifest.json"| RAW[("S3 raw zone")]
    RAW -->|"Object Created"| EB["EventBridge"]
    EB --> LMB["Lambda ingest_validator"]
    LMB -->|"contract violation"| SNS["SNS alerts"]
    LMB -->|"StartExecution"| SFN["Step Functions"]
    SFN --> G1["Glue raw_to_curated"]
    G1 --> CUR[("S3 curated - Iceberg")]
    SFN --> G2["Glue curated_to_analytics"]
    SFN -->|"BACKFILL"| EMR["EMR Serverless"]
    G2 --> ANA[("S3 analytics - Iceberg")]
    EMR --> ANA
    SFN --> DQ["Glue Data Quality gate"]
    SFN --> RS["Redshift Serverless MVs + RLS"]
    ANA -->|"Spectrum"| RS
    ANA --> ATH["Athena + time travel"]
    LF["Glue Catalog + Lake Formation LF-tags"] -.-> G1
    LF -.-> G2
    LF -.-> RS
    LF -.-> ATH
    RS --> PBI["Power BI"]
    RS --> TAB["Tableau"]
    SFN -->|"Catch"| SNS
```
- **Ingest is contract-first:** producers write data files, then a manifest. The Lambda validates path, source, schema version, column set, row counts, object size and SSE-KMS before any compute is spent ([`lambda/ingest_validator`](https://github.com/NeerajRawatDataAnalyst/aws-enterprise-data-platform/blob/main/lambda/ingest_validator/handler.py)).
- **Orchestration** ([`stepfunctions/lakehouse_pipeline.asl.json`](https://github.com/NeerajRawatDataAnalyst/aws-enterprise-data-platform/blob/main/stepfunctions/lakehouse_pipeline.asl.json)): Glue raw→curated → Glue curated→analytics (or EMR Serverless backfill) → Glue DQ ruleset → Redshift `sp_refresh_marts()` → EventBridge `LakehouseRefreshCompleted`. Every task retries with backoff and catches to SNS.
- **Shared Spark module:** `python/lending_core/spark_marts.py` is shipped once as `lending_core.zip`; the Glue job and the EMR job are ~40-line wrappers, so both runtimes produce identical tables.

All six diagrams (business, solution, data, ETL, analytics, security): [`architecture/README.md`](https://github.com/NeerajRawatDataAnalyst/aws-enterprise-data-platform/blob/main/architecture/README.md).

## Demo Results (measured on synthetic data)

Measured by `python/run_local_pipeline.py` on the synthetic sample data (seed 42); raw values in [`dashboard-screenshots/metrics.json`](https://github.com/NeerajRawatDataAnalyst/aws-enterprise-data-platform/blob/main/dashboard-screenshots/metrics.json) (`"measured": true`). AWS-side numbers (Glue runtimes, RPU, cost) were **not** measured — no AWS deployment was made.

| Area | Measured result |
|---|---|
| Pipeline volumes | 140,436 raw payment rows → **12** rows quarantined, **698** duplicates removed → 139,726 curated loan-months; 6,000 loans, 5,400 borrowers, 247 recoveries |
| Data quality | **12 / 12** checks passed (incl. raw-PII-absent, balance roll-forward, charge-off policy) |
| Portfolio as of Sep-2026 | Outstanding **$94.91 M**, 3,403 active accounts; peak $123.37 M in Jan-2026 (book in runoff, originations stop Dec-2025) |
| Delinquency | 30+ DQ **1.37 %**, 90+ DQ **0.43 %**; by product 30+ DQ: PL 2.61 %, AUTO 1.87 %, HEL 1.34 %, SBL 0.46 % |
| Losses & profitability (T12M) | Annualized NCO **2.22 %**, NIM **8.43 %**, risk-adjusted margin **6.21 %**, recovery rate 30.8 % |
| Roll rates (trailing 6 m, balance-weighted) | Current→1-29 1.39 %, 1-29→30-59 29.1 %, 30-59→60-89 48.4 %, 60-89→90+ 71.3 %, 90+→CO 49.8 % |
| Vintages (cum. net loss @ MOB 24) | Loose-underwriting vintages 2022Q3 4.81 %, 2023Q1 5.21 % vs 2024Q2 1.56 % — planted signal recovered |
| Forecast backtest (6 m, roll-rate runoff) | Gross charge-off error **7.7 %**, ending-balance error **1.0 %**; next 12 m projected gross CO $2.04 M |
| Risk drivers | Grade E ever-60 rate 13.7 % (lift 2.9×); DTI 45 %+ lift 1.9× |
| Anomalies | 11 of 528 branch-months flagged; planted BR07 disruption (Mar–May 2026) detected only in **Jun-2026** (rule lags the event — see learnings) |
| Definition parity | pandas vs DuckDB SQL max abs diff ≤ **3.1e-7** (balances) and ≤ 1e-15 (rates); vintage rows 504 = 504 |
| Local runtime | 3.2 s end-to-end (raw→curated 1.3 s, DuckDB marts 0.65 s) on a laptop |
| Tests | `pytest`: **76 passed** |

## Scope & Honesty

This is a reference architecture with working code on **synthetic data**, published on my official GitHub account ([NeerajRawatDataAnalyst](https://github.com/NeerajRawatDataAnalyst)). Cloud components are documented and tested locally; business outcomes in the repository are labelled as targets, not delivered results. Full documentation, governance, security, CI/CD and DR frameworks are in the [repository](https://github.com/NeerajRawatDataAnalyst/aws-enterprise-data-platform).
