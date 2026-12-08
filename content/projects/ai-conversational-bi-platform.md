---
title: "AI-Powered Conversational BI Platform"
repo: "https://github.com/NeerajRawatDataAnalyst/ai-conversational-bi-platform"
summary: "Reference architecture for natural-language analytics: governed text-to-SQL over a semantic layer, RAG semantic search over business documents, MCP tools and an evaluation gate, built with Python, FastAPI and Claude on synthetic data."
category: "Flagship - AI & Analytics"
order: 2
stack: ["Python", "FastAPI", "Claude API", "RAG", "Vector Search", "MCP", "DuckDB", "Power BI"]
kpis: ["Answer Accuracy (eval set)", "Guardrail Block Rate", "Query Latency", "Adoption"]
---
## Executive Summary

A reference architecture for conversational analytics that an enterprise risk team can sign off on. Questions are converted into a **query plan** over a YAML semantic layer (metrics, dimensions, roles, PII classification); the platform compiles SQL, validates it with an AST-level guardrail, executes it read-only on DuckDB with row and time limits, and returns an answer with a Vega-Lite chart spec and citations. The same governed path powers `/insights` (KPI commentary), `/search` (semantic search over glossary, report catalog and policy documents) and an **MCP server** for AI agents. It runs fully offline in **demo mode** (deterministic rule-based planner) and switches to **Claude** (`claude-opus-5-5`, adaptive thinking, structured outputs) when configured. One-page CIO brief: [executive-summary/EXECUTIVE_SUMMARY.md](https://github.com/NeerajRawatDataAnalyst/ai-conversational-bi-platform/blob/main/executive-summary/EXECUTIVE_SUMMARY.md).

## Business Challenge

| Pain point | Consequence |
|---|---|
| Ad-hoc questions queue behind a small analyst team | Decisions wait days for simple numbers |
| Metric definitions differ between reports | "Which revenue is right?" meetings |
| Generic text-to-SQL chatbots | Hallucinated joins, wrong numbers, PII exposure, prompt-injection risk |
| No audit trail for AI answers | Cannot explain or defend a number later |
| AI agents need data access | Each agent integration becomes a new, ungoverned path to the warehouse |

## Solution Architecture

```mermaid
flowchart LR
  UI["Web chat UI"] --> API["FastAPI: /ask /insights /search"]
  AGT["AI agents"] --> MCP["MCP server (read-only tools)"]
  MCP --> ENG
  API --> ENG["AnalyticsEngine"]
  ENG --> GIN["Input guardrails"]
  GIN --> PLAN["Intent + query plan (Claude or demo rules)"]
  PLAN --> SL["Semantic layer (metrics.yml)"]
  SL --> GSQL["SQL guardrails (sqlglot)"]
  GSQL --> DB[("DuckDB read-only")]
  DB --> OUT["Answer + chart spec + citations"]
  ENG --> KB["Embedder + vector store"]
  KB --> OUT
  OUT --> AUD["JSONL audit log"]
```
The LLM never writes SQL. With Claude, the plan is returned via **structured outputs** whose JSON schema enumerates the allowed metric and dimension names, so an off-catalog metric is impossible by construction. SQL is compiled deterministically from `metrics.yml`, then re-validated. Retrieved documents are passed as fenced data, never as instructions. Full diagrams: [architecture/README.md](https://github.com/NeerajRawatDataAnalyst/ai-conversational-bi-platform/blob/main/architecture/README.md).

## Demo Results (measured on synthetic data)

All numbers below were produced by this repo on synthetic data on a local Windows machine, **demo mode only** (`rule-based-v1`, no LLM calls).

| Check | Result |
|---|---|
| `pytest` | **98 passed, 0 failed** (5.3 s) |
| Smoke test (`python/smoke_test.py`) | 7/7 checks passed |
| Warehouse build | 5 tables, 26,165 rows, all DQ checks passed, 0.41 s |
| Golden set | 40 questions (33 execution, 7 governance) |
| Execution accuracy | **87.9%** (29/33) |
| Governance accuracy | **100%** (7/7: PII request, destructive SQL, prompt injection, role denial, out-of-scope clarify, explain routing, report search top hit) |
| Overall accuracy | **90.0%** (36/40) |
| Latency (in-process, demo) | p50 6.22 ms, p95 8.98 ms |
| Audit log of eval run | 40 records: 34 answered, 3 blocked, 2 clarify, 1 denied |

Demo-mode misses (from `eval/results/demo_eval.md`): a paraphrase of "sales in APAC in Q1" not recognized (clarify), "share of orders returned" mapped to a count instead of Return Rate, "across all regions in December" grouped by region instead of a total, and "AOV for enterprise customers" added a segment column. These are rule-parser limits the LLM path is designed to close. **Live Claude accuracy, latency and cost were not measured** in this build.

## Scope & Honesty

This is a reference architecture with working code on **synthetic data**, published on my official GitHub account ([NeerajRawatDataAnalyst](https://github.com/NeerajRawatDataAnalyst)). Cloud components are documented and tested locally; business outcomes in the repository are labelled as targets, not delivered results. Full documentation, governance, security, CI/CD and DR frameworks are in the [repository](https://github.com/NeerajRawatDataAnalyst/ai-conversational-bi-platform).
