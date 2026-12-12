---
title: dbt
description: dbt MetricFlow metrics as a source of truth. Not in v0.1.
---

<div class="status" role="note"><p><span class="badge">Not in v0.1</span> Planned. Nothing to install for it yet.</p></div>

Countermark can't read dbt MetricFlow yet. The plan is to use `mf query` locally, or the dbt Cloud Semantic Layer API, to work out right answers from your metrics, for whatever agent sits on top of dbt (usually an [HTTP](/docs/http) or [MCP](/docs/mcp) agent).

Until then, export the numbers you trust to a question file and use it as a source:

```yaml
sources:
  - file: tests/metrics-questions.csv   # columns: question, answer
```
