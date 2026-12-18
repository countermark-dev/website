---
platform: dbt
kind: reference
title: dbt
description: dbt MetricFlow metrics as a source of right answers for an agent you built, with mf query, and what was tested.
---

Countermark can work out right answers from your dbt MetricFlow metrics. It's for whatever agent sits on top of dbt, usually an [HTTP](/docs/http) or [MCP](/docs/mcp) agent: dbt has no agent of its own to test.

<!-- demo -->
<figure class="demo-video">
<video data-clip controls muted loop playsinline preload="none" width="1280" height="720" poster="/media/countermark-clip-dbt-2026-12-18-poster.webp" aria-label="Clip, 20 s, no sound: The agent says revenue in 2025 was 211,164. Countermark runs 38 questions and scores 37, with 22 failed. The report shows the agent's $16,309.16 next to dbt's 14,650.76. dbt's metric rules go into the agent's instructions file, the re-run scores 50, and revenue for 2025 is still 211,164, with more to fix.">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/countermark-clip-dbt-2026-12-18.mp4" type="video/mp4" />
</video>
<figcaption>20 seconds, no sound. Real runs of Countermark, built from the code released as 0.2.8, on our own HTTP agent with gpt-4.1-nano over the MetricFlow sample project on DuckDB, checked against dbt MetricFlow, recorded December 18, 2026. Not a customer. The first run scored 37, with 22 failed. The re-run after the fix scored 50, with 5 fixed. Revenue for 2025 was still wrong: the rule we added put cancellations and alterations in one sum.</figcaption>
</figure>
<!-- /demo -->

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

- Uses the MetricFlow CLI (`mf query`) on the machine that runs Countermark.
- Tested on DuckDB only: the sample project `mf tutorial` makes, with MetricFlow 0.16.0 and its data extended to cover 2024 to 2026.
- Read-only: `mf query` only reads, and Countermark runs no other dbt command.
- Questions cover full years, last quarter and last month.
- Needs `dbt parse` first. Without `target/semantic_manifest.json`, `doctor` says so.
- Cumulative metrics are left out: a running total has no single right answer for a year.
- `gen` is slow: each `mf query` takes a few seconds to start, and they run one at a time. 40 questions took about 8.5 minutes with 0.2.8.
- Questions about the last quarter or month need data up to recent dates. If your data stops earlier, those questions get no right answer and are left out.

## Related pages

- [Sources of truth](/docs/sources): every source and what its grade means.
- [HTTP agents](/docs/http): test an agent you built over HTTP.
- [MCP agents](/docs/mcp): test an agent that answers through an MCP tool.
- [Release stages](/docs/release-stages): what the stage under the title means.
