---
platform: dbt
kind: reference
title: dbt
description: dbt MetricFlow metrics as a source of right answers for an agent you built, with mf query, and what was tested.
---

Countermark can work out right answers from your dbt MetricFlow metrics. It's for whatever agent sits on top of dbt, usually an [HTTP](/docs/http) or [MCP](/docs/mcp) agent: dbt has no agent of its own to test.

## What it does

Countermark reads your metrics and their categorical dimensions from `target/semantic_manifest.json`, which `dbt parse` writes. It writes questions about them, and works out each right answer with `mf query`, which only reads. It runs no other dbt or MetricFlow command except `mf --version` in `doctor`.

It asks about a metric's total, a year, quarter or month, a fiscal year, the top N values of a dimension, and the change from one year to the next. Right answers from MetricFlow metrics get grade A.

## Set it up

1. Install MetricFlow with the adapter for your warehouse, for example `pip install "dbt-metricflow[dbt-duckdb]"`.
2. Run `dbt parse` in the project, so `target/semantic_manifest.json` exists.
3. Name dbt under `engine:` in `countermark.yaml`, next to your agent:

```yaml
sources:
  - auto
engine:
  dbt:
    project_dir: analytics   # the dbt project folder; . by default
    command: mf              # the MetricFlow command; mf by default
    fiscal_start: 7          # optional: the month your fiscal year starts in
```

`countermark init --agent http --workspace http://localhost:8000/ask --engine dbt` writes the `engine:` part for you. Then run `countermark doctor`: it checks that `mf` is installed, that the metrics can be read with their dates, and that one metric answers.

`mf` uses your usual dbt profile, so Countermark reaches your warehouse the same way dbt does.

## Limits

- Tested only on the project `mf tutorial` makes, on DuckDB, with MetricFlow 0.16.0.
- Needs `dbt parse` first. Without `target/semantic_manifest.json`, `doctor` says so.
- Cumulative metrics are left out: a running total has no single right answer for a year.
- `gen` is slow: each `mf query` takes a few seconds to start, and they run one at a time. 20 questions took about 4 minutes.
- Questions about the last quarter or month need data up to recent dates. If your data stops earlier, those questions get no right answer and are left out.

## Related pages

- [Sources of truth](/docs/sources): every source and what its grade means.
- [HTTP agents](/docs/http): test an agent you built over HTTP.
- [MCP agents](/docs/mcp): test an agent that answers through an MCP tool.
- [Release stages](/docs/release-stages): what the stage under the title means.
