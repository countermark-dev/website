---
platform: dbt
kind: reference
title: dbt
description: What's planned for dbt MetricFlow metrics as a source of truth, and how to check a dbt-backed agent today.
---

dbt support is planned: see the [roadmap](/roadmap#h-next). Countermark can't read dbt MetricFlow metrics yet. Until it can, you can still test an agent that sits on top of dbt, with a question file of the numbers you trust.

<!-- demo -->
<p class="demo-note">How Countermark works (shown on Databricks).</p>
<figure class="demo-video">
<video controls preload="none" playsinline width="1920" height="1080" poster="/media/countermark-demo-databricks-2026-12-17-poster.webp" aria-describedby="dbt-demo-cap">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/countermark-demo-databricks-2026-12-17.mp4" type="video/mp4" />
<track kind="captions" srclang="en" label="English" src="/media/countermark-demo-databricks-2026-12-17.vtt" default />
</video>
<figcaption id="dbt-demo-cap">How Countermark works, shown on Databricks Genie, 3 min, with sound and captions. Real runs of Countermark 0.2.4 on our own Genie test space over a metric view, recorded December 17, 2026: a score of 83, the fiscal calendar added to the space's instructions in Genie, then 100. Not a customer. <a href="/media/countermark-demo-databricks-2026-12-17-transcript.txt">Read the transcript</a>.</figcaption>
</figure>
<!-- /demo -->

## What's planned

The plan is to use dbt MetricFlow metrics as a source of truth: Countermark would work out right answers from your metrics, with `mf query` locally or the dbt Cloud Semantic Layer API. It would work for whatever agent sits on top of dbt, usually an [HTTP](/docs/http) or [MCP](/docs/mcp) agent.

Nothing for dbt is built yet, and this page has no setup steps. The [roadmap](/roadmap) shows where it stands.

## What to use today

Export the numbers you trust from your metrics to a question file, and use it as a source for your agent:

```yaml
sources:
  - file: tests/metrics-questions.csv   # columns: question, answer
```

Point Countermark at the agent as an [HTTP agent](/docs/http) or an [MCP agent](/docs/mcp). Right answers from a question file get grade B. [Write your own test file](/docs/write-tests) shows the file format.

## Related pages

- [Write your own test file](/docs/write-tests): bring your own questions and right answers.
- [HTTP agents](/docs/http): test an agent you built over HTTP.
- [MCP agents](/docs/mcp): test an agent that answers through an MCP tool.
- [Release stages](/docs/release-stages): what the stage under the title means.
