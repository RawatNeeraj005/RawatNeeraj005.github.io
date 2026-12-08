---
title: "Architecture Gallery"
repo: "architecture-gallery"
summary: "Reference architecture diagrams in SVG and Mermaid for Fabric analytics platforms, lakehouse and medallion design, and enterprise, marketing, customer and financial analytics."
category: "Architecture"
order: 12
stack: ["Mermaid", "SVG", "Microsoft Fabric", "Power BI", "Tableau", "Looker"]
---

## Executive Summary

A collection of the reference architectures behind the other projects, kept as hand-written SVG and as Mermaid source so they render on GitHub and can be edited as text. The diagrams are viewable on this site's [Architecture Gallery](../../architecture/) page.

## Business Problem

Architecture decisions are often explained once on a whiteboard and then lost. Keeping diagrams as versioned text next to the code makes them reviewable and keeps them current.

## Architecture

The gallery covers seven patterns:

- **Microsoft Fabric Analytics Platform** - Data Factory ingestion, medallion Lakehouse, Warehouse, Direct Lake semantic model, Power BI.
- **Lakehouse Architecture** - OneLake, Delta tables, Spark notebooks, SQL analytics endpoint and shortcuts.
- **Medallion Architecture** - bronze, silver and gold responsibilities and data-quality gates.
- **Enterprise Reporting Platform** - governed semantic layer, RLS, certified datasets and deployment pipelines.
- **Marketing Analytics Platform** - web events, spend, LookML explores, attribution.
- **Customer Analytics Platform** - customer 360, churn scoring, Tableau and Power BI.
- **Financial Analytics Platform** - finance star schema, forecast, P&L reporting.

```mermaid
flowchart LR
  B[(Bronze)] -->|cleanse, dedupe, conform| S[(Silver)]
  S -->|star schema, surrogate keys| G[(Gold)]
  G --> M[Semantic model]
  M --> R[Reports]
```

## Data Engineering Design

Each diagram follows the same conventions: data flows left to right, storage is drawn as cylinders, compute as rectangles, and every arrow is labelled with what happens on it.

## Data Model

Not applicable; see each project for its model.

## Implementation

1. Browse the SVG files in `diagrams/` or the Mermaid sources in `mermaid/`.
2. Edit Mermaid in any Markdown editor or the Mermaid Live Editor; GitHub renders it in place.

## KPIs

Not applicable.

## Business Impact

Target outcome: architecture decisions are documented as reviewable text alongside the code.

## Lessons Learned

- Label arrows with the transformation, not just the direction.
- Keep one level of detail per diagram; link to a deeper diagram rather than cramming.
