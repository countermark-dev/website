---
title: How it works
description: Three parts inside the CLI, two commands you run.
---

<div class="pipe"><div><b>Sources</b><span>read what's true</span></div><svg class="arr" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg><div><b>Engines</b><span>calculate the right answer</span></div><svg class="arr" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg><div><b>Agent clients</b><span>ask the agent</span></div><svg class="arr" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg><div><b>Scorer</b><span>compare and explain</span></div></div>

## `countermark gen`

1. Every source lists what it knows: measures, dimensions, date columns, example queries, rows in your question files.
2. Countermark samples real values from your data (Bikes, Canada, 2025) so questions use words that exist.
3. It writes each question, plus other ways people would ask it.
4. Each question becomes a query (DAX, Databricks SQL, Snowflake SQL) and runs on your platform. The result is the expected answer.
5. Everything is saved in `tests/countermark.tests.yaml`, a plain file you can review in a pull request.

## `countermark run`

1. Asks the agent every question, a few at a time, with retries and rate limits per platform.
2. Pulls the numbers out of each reply and reads units the same way.
3. Compares each with the expected answer, within a tolerance.
4. Names the cause of each failure, using the agent's own query when the platform shares it. See [Why it failed](/docs/why-it-failed).
5. Writes the HTML report, and the badge with `--badge`. `countermark report` exports the same run as Markdown, JSON or JUnit.

> Nothing is sent to us except anonymous usage counts, which you can turn off. The CLI talks to your platform and your agent. See [Usage data](/docs/usage-data).
