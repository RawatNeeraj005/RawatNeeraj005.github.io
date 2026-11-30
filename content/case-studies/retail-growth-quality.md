---
title: "Is Our Growth Healthy? Executive Retail Analytics"
project: "fabric-retail-analytics"
order: 2
summary: "Connecting order economics, customer value and delivery experience on the Olist dataset so leadership can tell good growth from expensive growth."
---

## Problem

An online marketplace reports order counts by month and they are going up. Leadership cannot tell whether the growth is healthy: whether new customers come back, which categories carry the order value, and whether late deliveries are costing repeat business.

## Approach

- Resolved customer identity first. The dataset issues a new customer id per order; using it would make every buyer look new and retention look like zero. The model uses the stable per-person id.
- Separated the questions by grain: order item for product mix, order for delivery and payments, customer for cohorts, RFM and lifetime value.
- Agreed definitions for AOV, historical CLV, cohort retention, on-time delivery and RFM segments.

## Solution

- Fabric Lakehouse medallion pipeline in PySpark, with payments rolled up to order level before joining so revenue never fans out.
- A gold customer mart with first-order cohort, RFM quintile scores and segment labels.
- A Direct Lake semantic model and a one-page executive overview showing each KPI with prior-period variance and trend, plus customer and logistics drill-downs.
- Data-quality checks for orphan items, negative prices and impossible delivery dates.

## Outcome (expected)

Targets, not measured results.

- Acquisition spend steered toward categories and regions whose cohorts repeat.
- Logistics fixes aimed at the seller-to-customer lanes with the worst on-time rates.
- Retention offers designed by RFM segment rather than blanket discounts.
