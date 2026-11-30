---
title: "From Churn Lists to Revenue at Risk"
project: "customer-360-analytics"
order: 3
summary: "A customer 360 model and churn scoring that tell retention and finance teams how much recurring revenue is exposed, and to whom."
---

## Problem

The retention team works from a list of customers who have already cancelled. Finance forecasts recurring revenue without any view of how much of it is likely to leave. Nobody can say which customers to call first.

## Approach

- Built one row per customer with contract, tenure, services and charges, so every downstream view starts from the same table.
- Kept features in SQL, where analysts can review them, and the model in Python.
- Defined the business output as revenue at risk (monthly charges of active high-risk customers) rather than a probability score, because that is what leadership can act on.

## Solution

- SQL staging and a customer_360 table built in DuckDB (portable to any warehouse).
- A logistic regression churn model with documented thresholds for High, Medium and Low risk, writing a scores table keyed on customer.
- Tableau and Power BI views of retention, churn, ARPU, CLV, risk segments and revenue at risk, both reading the same curated tables so the numbers match.

## Outcome (expected)

Targets, not measured results.

- Retention outreach prioritized by revenue at risk.
- Revenue at risk included in the monthly finance forecast.
- Contract-upgrade tests aimed at early-tenure month-to-month customers.
