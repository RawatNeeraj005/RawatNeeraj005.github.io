---
title: "Aligning Fleet Capacity to Demand on Microsoft Fabric"
project: "fabric-transportation-analytics"
order: 1
summary: "How a single Fabric lakehouse and Direct Lake model lets operations, finance and fleet teams agree on revenue, utilization and peak demand."
---

## Problem

A fleet operator's operations, finance and fleet teams each report from their own extracts. Revenue comes from fare exports, utilization from telematics files and driver performance from an HR view. The numbers rarely reconcile, so the weekly review spends its time arguing about which figure is right instead of deciding where to put drivers and vehicles.

## Approach

- Agreed the questions first: when and where demand peaks, which vehicles sit idle, and how drivers compare once hours worked are taken into account.
- Fixed two fact grains up front: one row per completed trip and one row per vehicle per day. Utilization needs the second, and forcing it into the first distorts it.
- Wrote a definition for every KPI (revenue, profit, trip count, revenue per trip, utilization, driver performance, peak demand hours) before building anything.

## Solution

- Microsoft Fabric medallion lakehouse: bronze keeps raw files with ingestion metadata, silver cleanses and quarantines invalid trips, and gold publishes a star schema with stable surrogate keys and an Unknown member.
- Incremental Delta MERGE by business key and content hash makes daily runs cheap and re-runs safe.
- A Fabric Warehouse exposes gold views to SQL users, and a Direct Lake semantic model serves an executive Power BI report with role-playing pick-up and drop-off zones.
- A Data Factory pipeline orchestrates ingestion, transformation, data-quality checks and model framing, with alerts at each step.

## Outcome (expected)

These are targets for a team adopting the solution, not measured results.

- One revenue and utilization figure used by all three teams in the weekly review.
- Shift planning based on peak demand hours by zone instead of habit.
- A shortlist of persistently under-utilized vehicles for redeployment.
- Daily refresh replaces manual spreadsheet consolidation.
