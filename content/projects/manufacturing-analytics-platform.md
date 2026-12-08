---
title: "Enterprise Manufacturing Analytics Platform"
repo: "https://github.com/NeerajRawatDataAnalyst/manufacturing-analytics-platform"
summary: "Reference architecture for plant analytics: OEE, downtime Pareto, predictive maintenance with MLflow, and inventory and supply-chain KPIs across Fabric, Databricks and Azure Data Factory, with tests on synthetic data."
category: "Flagship - Manufacturing"
order: 3
stack: ["Microsoft Fabric", "Databricks", "Azure Data Factory", "MLflow", "scikit-learn", "Power BI", "Tableau"]
kpis: ["OEE (Availability x Performance x Quality)", "Unplanned Downtime", "MTBF / MTTR", "Failure-prediction PR-AUC"]
---
## Executive Summary

A reference architecture and working demo for multi-plant manufacturing analytics. Hybrid ingestion (ADF
self-hosted IR in the plant DMZ, IoT Edge to Fabric Real-Time Intelligence) feeds a Databricks Delta medallion;
the gold star schema is served through OneLake to Power BI in Direct Lake mode and to Tableau via Fabric Warehouse
views — **one copy of data, one metric contract**. A predictive-maintenance model (Databricks Feature Engineering +
MLflow, champion/challenger) scores failure risk 48 h ahead.

Everything that can run locally does: a deterministic generator (3 plants, 12 lines, 40 machines, 12 months),
OEE library, ML training, DuckDB star schema with KPI queries and 18 DQ checks, and 57 pytest tests.
One-page CIO/CDO view: [`executive-summary/EXECUTIVE_SUMMARY.md`](https://github.com/NeerajRawatDataAnalyst/manufacturing-analytics-platform/blob/main/executive-summary/EXECUTIVE_SUMMARY.md).

## Business Challenge

| Pain point | Consequence |
|---|---|
| MES, SCADA/IoT, ERP and CMMS data in separate silos | No single answer to "where do we lose capacity and what does it cost?" |
| Manual, inconsistent downtime logging | Pareto analysis untrustworthy; CI effort aimed at the wrong losses |
| OEE computed differently per site (often by averaging percentages) | Plants cannot be compared; numbers argued about, not acted on |
| Poor inventory visibility | Shortages found when a line is already starved; buffer stock used as insurance |
| Calendar-based maintenance | Failures between PM intervals; PM spent on healthy machines |
| Executives receive spreadsheets days late | Decisions on stale, unreconciled data |

## Solution Architecture

```mermaid
flowchart LR
    subgraph Plant["Plant (Purdue L0-L3)"]
        SCADA["SCADA / historian"]
        MES["MES SQL"]
        CMMS["CMMS"]
    end
    subgraph DMZ["IT/OT DMZ (L3.5)"]
        EDGE["IoT Edge (OPC UA)"]
        SHIR["Self-hosted IR"]
    end
    ERP["ERP"]
    subgraph Cloud["Azure + Microsoft Fabric"]
        EH["Event Hubs -> Eventstream"]
        KQL["Eventhouse (KQL)"]
        ADF["Azure Data Factory"]
        LND["ADLS landing"]
        DBX["Databricks: Delta medallion, features, MLflow"]
        OL["OneLake: shortcuts + lh_gold"]
        WH["Fabric Warehouse gold views"]
        PBI["Power BI (Direct Lake)"]
        TAB["Tableau"]
        RTD["Real-Time Dashboard + Activator"]
    end
    SCADA --> EDGE --> EH --> KQL --> RTD
    MES --> SHIR --> ADF --> LND
    CMMS --> SHIR
    ERP --> ADF
    LND --> DBX --> OL
    OL --> PBI
    OL --> WH --> TAB
```

- **Hot path (seconds):** OPC UA telemetry -> Event Hubs -> Eventstream -> Eventhouse; `series_decompose_anomalies` + Activator alerts.
- **Warm path (15-60 min):** watermark copies via ADF SHIR -> Auto Loader Bronze -> Silver (DQ) -> Gold star -> features -> batch risk scoring.
- **Serving:** OneLake shortcuts expose Databricks gold to Fabric; Direct Lake model for Power BI; Warehouse views for Tableau.
- Six architecture views (Business, Solution, Data, ETL, Analytics, Security): [`architecture/README.md`](https://github.com/NeerajRawatDataAnalyst/manufacturing-analytics-platform/blob/main/architecture/README.md).

## Demo Results (measured on synthetic data)

All numbers below were **measured** by the code in this repo on the synthetic dataset (seed 42, calendar 2025) and are
stored in [`dashboard-screenshots/metrics.json`](https://github.com/NeerajRawatDataAnalyst/manufacturing-analytics-platform/blob/main/dashboard-screenshots/metrics.json). They demonstrate the method; they
are not claims about any real plant.

**OEE (ratio of sums over 29,397 machine-shifts)**

| Scope | Availability | Performance | Quality | OEE |
|---|---|---|---|---|
| All plants | 94.27% | 85.19% | 97.88% | **78.61%** |
| P1 Precision Machining | 94.58% | 86.03% | 98.00% | 79.74% |
| P2 Stamping & Assembly | 94.58% | 85.65% | 97.91% | 79.31% |
| P3 Packaging | 93.16% | 82.83% | 97.62% | 75.32% |

- TEEP 49.1%; schedule adherence 93.8%; scrap rate 2.31%; best line L04 83.1%, worst L12 74.5%.
- Losses: availability 0.75M min, performance 1.83M min, quality 0.22M min — performance (slow cycles + minor stops) is the biggest bucket.
- Downtime Pareto: changeover 48.6% of unplanned minutes; top 3 (changeover, jams, material shortage) 73.8%.
- Reliability: 271 failures, MTBF 761.7 run-hours, MTTR 4.35 h.
- Average-of-percentages anti-pattern gives 78.58% vs 78.61% here (balanced shifts hide the error; the hand-computed test shows 60% vs 84% when shift lengths differ).
- Cost of losses (synthetic rates): downtime 37.6M, scrap 8.6M currency units.

**Predictive maintenance** (failure within 48 h; train Jan-Jul, validation Aug-Sep, test Oct-Dec with 48 h embargo; 55,924 test running-hours, 4.6% positive)

| Model | PR-AUC | Precision | Recall | F1 |
|---|---|---|---|---|
| HistGradientBoosting, `class_weight="balanced"` (threshold 0.734 from validation) | **0.738** | 0.911 | 0.646 | 0.756 |
| Baseline: vibration z-score rule | 0.293 | 0.328 | 0.590 | — |

Event level: 73 test failures; 75.3% alerted within the 48 h before failure (100% of failures with a degradation
precursor, 0% of sudden trips); median first-alert lead 38.9 h; 2.9 false-alert hours per 1,000 running hours.
Synthetic degradation is cleaner than real sensor data — expect lower precision in a real plant.

**Production forecast** (daily good units, test Oct-Dec)

| Model | MAPE | WAPE |
|---|---|---|
| Linear regression on MPS planned minutes + day-of-week | **4.8%** | **4.6%** |
| Seasonal naive (t-7) | 6.4% | 14.8% |
| Holt-Winters additive | 9.6% | 17.0% |

**Engineering:** 57 pytest tests pass; 18 DQ checks (all BLOCK pass, `sensor_physical_range` WARN flags the 182 injected
glitches); `sample-data/` 7.6 MB.

## Scope & Honesty

This is a reference architecture with working code on **synthetic data**, published on my official GitHub account ([NeerajRawatDataAnalyst](https://github.com/NeerajRawatDataAnalyst)). Cloud components are documented and tested locally; business outcomes in the repository are labelled as targets, not delivered results. Full documentation, governance, security, CI/CD and DR frameworks are in the [repository](https://github.com/NeerajRawatDataAnalyst/manufacturing-analytics-platform).
