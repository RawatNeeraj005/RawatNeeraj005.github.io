---
title: "One Marketing Truth in LookML"
project: "looker-marketing-analytics"
order: 4
summary: "A Looker semantic layer that ends the users-versus-sessions argument and lets marketing compare channel ROAS under different attribution models."
---

## Problem

Marketing dashboards disagree. One counts users, another sessions, and a third credits all revenue to the last paid click. Finance does not trust any of them, and budget shifts between channels are made on instinct.

## Approach

- Defined sessions, users, conversions and revenue once, in LookML, with primary keys on every view so symmetric aggregates keep spend correct.
- Conformed ad spend to the same channel grouping as sessions so ROAS and CAC join cleanly by date and channel.
- Treated attribution as a business choice and built several models side by side.

## Solution

- Staging SQL sessionizes events; persistent derived tables build conversion paths with a 30-day lookback and compute last-click, first-click, linear and position-based credit.
- Explores for marketing overview, funnel and attribution, cached on a datagroup tied to the latest event date.
- An access filter on a region user attribute demonstrates row-level restriction.
- LookML dashboards for channel economics and funnel drop-off by device.

## Outcome (expected)

Targets, not measured results.

- Marketing and finance use one revenue and conversion definition.
- Channel budget reviews use ROAS and CAC under an agreed default attribution model.
- Funnel fixes prioritized at the step and device with the largest drop-off.
