---
title: "Executive Retail Analytics Platform"
repo: "fabric-retail-analytics"
summary: "Microsoft Fabric and Power BI on the Olist Brazilian e-commerce dataset: order economics, customer lifetime value, retention cohorts, delivery performance and RFM segmentation for an executive audience."
category: "Microsoft Fabric - Power BI"
order: 2
diagram: "lakehouse-architecture.svg"
stack: ["Microsoft Fabric", "Lakehouse", "PySpark", "Delta Lake", "Spark SQL", "Power BI", "DAX", "Direct Lake"]
kpis: ["Average Order Value", "Customer Lifetime Value", "Retention Rate", "On-time Delivery %", "RFM Segments"]
---

## Executive Summary

A retail analytics platform built on Microsoft Fabric using the public Olist Brazilian e-commerce dataset (orders, items, payments, reviews, customers, sellers, products and geolocation). PySpark notebooks shape the nine source tables into a sales star schema and a customer analytics mart, and a Direct Lake semantic model powers a one-page executive view plus drill-down pages for customers and logistics. The repository ships a seeded synthetic sample that matches the Olist schema; this is a portfolio reference implementation, not a production deployment.

## Business Problem

An online marketplace grows orders but leadership cannot tell whether growth is healthy:

- Are we acquiring customers who come back, or paying for one-time buyers?
- Which categories and regions carry the order value, and which carry the late deliveries?
- Do late deliveries hurt review scores and repeat purchase?

The existing reporting is order counts by month. The ask is an executive view that connects order economics, customer value and delivery experience.

## Architecture

```mermaid
flowchart LR
  A[Olist CSV files] --> B[Bronze Lakehouse]
  B --> C[Silver: typed, deduplicated, conformed]
  C --> D[Gold: sales star schema]
  C --> E[Gold: customer mart - RFM, cohorts, CLV]
  D --> F[Direct Lake semantic model]
  E --> F
  F --> G[Executive overview]
  F --> H[Customer and logistics drill-downs]
```

Bronze, silver and gold are separate Lakehouses in one workspace. The semantic model reads gold Delta tables directly in Direct Lake mode, so there is no import refresh to schedule; a framing step after the gold notebooks makes new data visible.

## Data Engineering Design

- **Customer identity:** Olist issues a new `customer_id` per order and a stable `customer_unique_id` per person. Silver maps every order to `customer_unique_id`; without this, every customer looks like a first-time buyer and retention reads as zero.
- **Order status:** only `delivered` orders count toward revenue; `canceled` and `unavailable` are kept in a status dimension for funnel analysis.
- **Payments:** an order can have several payment rows (vouchers plus card). Gold aggregates payments to order level before joining, to avoid fanning out item revenue.
- **Delivery metrics:** computed in silver from `order_purchase_timestamp`, `order_delivered_customer_date` and `order_estimated_delivery_date`, with null delivered dates treated as not yet delivered rather than late.
- **Data quality:** checks for orphan order items, negative prices, delivery before purchase and duplicate review IDs, with failing rows written to a quarantine table.

```sql
-- Spark SQL: RFM scores per customer (gold.customer_rfm)
WITH base AS (
  SELECT customer_unique_id,
         DATEDIFF(DATE '2018-09-01', MAX(order_date)) AS recency_days,
         COUNT(DISTINCT order_id)                    AS frequency,
         SUM(order_value)                            AS monetary
  FROM gold.fact_order
  WHERE order_status = 'delivered'
  GROUP BY customer_unique_id
)
SELECT *,
       NTILE(5) OVER (ORDER BY recency_days DESC) AS r_score,
       NTILE(5) OVER (ORDER BY frequency)         AS f_score,
       NTILE(5) OVER (ORDER BY monetary)          AS m_score
FROM base;
```

## Data Model

| Table | Grain |
|---|---|
| `fact_order_item` | One item line within an order |
| `fact_order` | One order (aggregated payments, delivery metrics, review score) |
| `dim_customer` | One person (`customer_unique_id`), with first-order cohort month and RFM segment |
| `dim_product` | Product with translated category name |
| `dim_seller` | Seller with state |
| `dim_geography` | Zip prefix to city and state |
| `dim_date` | Conformed calendar, used for purchase, delivery and estimated dates (role-playing) |

## Implementation

1. Generate the synthetic sample: `python scripts/generate_sample.py` (seeded, matches Olist column names).
2. Or download the dataset from Kaggle (`olistbr/brazilian-ecommerce`) after signing in.
3. Sync the `fabric/` folder to a Fabric workspace through Git integration.
4. Upload CSVs to the bronze Lakehouse and run notebooks `01_bronze` to `04_gold_customer` in order, or run the pipeline.
5. Open the semantic model, verify Direct Lake mode, and deploy the report from `powerbi/`.
6. Run `tests/test_reconciliation.py` to compare gold totals with bronze totals.

## KPIs

| KPI | Definition |
|---|---|
| Average Order Value (AOV) | Delivered revenue divided by delivered orders |
| Customer Lifetime Value (CLV) | Historical CLV: average delivered revenue per customer over their observed lifetime; segmentable by cohort |
| Retention Rate | Share of a cohort's customers who place another delivered order within N months of their first |
| Repeat Purchase Rate | Customers with two or more delivered orders divided by all customers |
| On-time Delivery % | Delivered orders with delivered date on or before estimated date, over delivered orders |
| Average Delivery Days | Mean days from purchase to customer delivery |
| RFM Segment | Champions, Loyal, At Risk, Hibernating and so on, from R, F and M quintile scores |

```dax
On-time Delivery % =
VAR Delivered = CALCULATE ( [Orders], fact_order[order_status] = "delivered" )
VAR OnTime =
    CALCULATE ( [Orders], fact_order[order_status] = "delivered", fact_order[is_on_time] = TRUE () )
RETURN DIVIDE ( OnTime, Delivered )
```

## Business Impact

Decisions enabled and target outcomes; nothing here is a measured result.

- **Decision enabled:** shift acquisition budget toward categories and regions whose cohorts repeat.
- **Decision enabled:** target logistics improvements at the seller-state to customer-state lanes with the worst on-time rates.
- **Decision enabled:** design retention offers by RFM segment instead of blanket discounts.
- **Target outcome:** a single executive page that answers "is growth healthy" in one view.

## Lessons Learned

- Identity resolution comes first. In this dataset, choosing the wrong customer key makes every retention metric wrong.
- Aggregate multi-row children (payments) to the parent grain before joining, or revenue double counts.
- Cohort and RFM logic is easier to test and reuse in the gold layer than in DAX.
- Executives read trend and variance faster than tables; the overview shows each KPI with prior-period comparison and a sparkline.
