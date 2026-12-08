---
title: "Customer 360 Analytics"
repo: "customer-360-analytics"
summary: "A unified customer model in SQL, a Python churn model that scores risk segments, and Tableau and Power BI views of retention, lifetime value, revenue at risk and ARPU."
category: "Tableau - Power BI - Python"
order: 7
diagram: "customer-analytics-platform.svg"
stack: ["SQL", "SQLite", "Python", "pandas", "scikit-learn", "Tableau", "Power BI", "DAX"]
kpis: ["Retention Rate", "Churn Rate", "Customer Lifetime Value", "Risk Segments", "Revenue at Risk", "ARPU"]
---

## Executive Summary

A customer 360 reference implementation for a subscription business, built on a public telecom churn dataset from Kaggle. SQL models unify customer profile, contract, service and billing attributes into one customer table; a Python model scores churn probability and assigns risk segments; and the same curated outputs feed both a Tableau dashboard and a Power BI report to show how one governed dataset serves two BI tools. The repository includes a seeded synthetic sample so all SQL and Python runs locally.

## Business Problem

Retention teams work from a list of customers who already cancelled. Finance forecasts revenue without knowing how much of it is exposed to churn. The questions are:

- Which customers are most likely to leave next, and why?
- How much recurring revenue sits with high-risk customers?
- Which contract types, tenures and services retain best?

## Architecture

```mermaid
flowchart LR
  A[Customer, contract, billing CSV] --> B[SQL staging - DuckDB]
  B --> C[customer_360 table]
  C --> D[Python churn model]
  D --> E[customer_scores: probability, segment]
  C --> F[Tableau dashboard]
  E --> F
  C --> G[Power BI report]
  E --> G
```

SQL runs in DuckDB locally (the same SQL ports to a warehouse). The scoring script writes a scores table keyed on `customer_id`; both BI tools join scores to the customer table rather than recomputing anything.

## Data Engineering Design

- **Staging** standardizes types (for example, `TotalCharges` arrives as text with blanks for brand-new customers and is cast to numeric with blanks set to zero), trims categorical values and renames to snake_case.
- **customer_360** is one row per customer with tenure band, contract, payment method, service count, monthly and total charges, and churn label.
- **Features** for the model are derived in SQL so they are documented and testable: service count, tenure band, charges per tenure month, has-contract flag.
- **Scoring** writes `churn_probability`, a `risk_segment` (High, Medium, Low by probability thresholds set on a validation split) and the top contributing features per customer.
- **Tests** assert one row per customer, no null keys, and probability between 0 and 1.

```python
# Train and score (simplified)
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)
model = LogisticRegression(max_iter=1000, class_weight="balanced").fit(X_train, y_train)
print("Validation AUC:", round(roc_auc_score(y_test, model.predict_proba(X_test)[:, 1]), 3))
scores = df.assign(churn_probability=model.predict_proba(X)[:, 1])
```

The AUC printed by the script is computed on the synthetic sample and says nothing about real-world performance; rerun on the full dataset before drawing conclusions.

## Data Model

| Table | Grain | Notes |
|---|---|---|
| `customer_360` | One customer | Profile, contract, services, charges, churn label |
| `customer_scores` | One customer per scoring run | Probability, risk segment, top drivers, `scored_at` |
| `dim_contract` | Contract type | Month-to-month, one year, two year |
| `dim_tenure_band` | Tenure band | 0-6, 7-12, 13-24, 25-48, 49+ months |

In Power BI these form a small star around `customer_360`. In Tableau the scores table is related (not joined) to `customer_360` on `customer_id`.

## Implementation

1. `python -m venv .venv` and `pip install -r requirements.txt`.
2. `python scripts/generate_sample.py` to create `data/sample/customers.csv`.
3. `python scripts/build_models.py` runs the SQL in `sql/` with DuckDB and writes curated tables to `data/curated/`.
4. `python scripts/train_and_score.py` trains the model and writes `customer_scores.csv`.
5. Connect Tableau to the curated CSVs (or a database) and open `tableau/` workbook instructions; open `powerbi/` for the Power BI version.

## KPIs

| KPI | Definition |
|---|---|
| Churn Rate | Customers who churned in the period divided by customers active at the start |
| Retention Rate | 1 minus churn rate for the same period and cohort |
| ARPU | Monthly recurring revenue divided by active customers |
| Customer Lifetime Value | ARPU multiplied by expected lifetime (1 / monthly churn rate), optionally times gross margin |
| Revenue at Risk | Sum of monthly charges for active customers in the High risk segment |
| Risk Segments | High / Medium / Low by churn probability thresholds |

```dax
Revenue at Risk =
CALCULATE (
    SUM ( customer_360[monthly_charges] ),
    customer_360[is_active] = TRUE (),
    customer_scores[risk_segment] = "High"
)
```

## Business Impact

Decisions enabled and target outcomes, not measured results.

- **Decision enabled:** prioritize retention outreach by revenue at risk rather than by churn probability alone.
- **Decision enabled:** test contract-upgrade offers for month-to-month customers in the first year of tenure.
- **Target outcome:** finance includes revenue at risk in the monthly forecast.
- **Target outcome:** Tableau and Power BI show identical numbers because both read the same curated tables.

## Lessons Learned

- Revenue at risk is more actionable for leadership than a churn probability.
- Keep features in SQL and the model in Python; it makes the features reviewable by analysts.
- Calibrate segment thresholds on a validation set and document them; otherwise "High risk" drifts with every retrain.
- Serving two BI tools is easy when neither one owns business logic.
