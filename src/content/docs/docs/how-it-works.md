---
title: How Countermark works
description: The parts inside the CLI, what happens when you run gen and run, and where each right answer comes from.
kind: explanation
---

Countermark is one program that runs on your machine or in your CI. It has four parts, and you drive them with two commands: `countermark gen` writes the tests, and `countermark run` asks the agent and scores it.

<div class="pipe"><div><b>Sources</b><span>read what's true</span></div><svg class="arr" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg><div><b>Engines</b><span>calculate the right answer</span></div><svg class="arr" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg><div><b>Agent clients</b><span>ask the agent</span></div><svg class="arr" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg><div><b>Scorer</b><span>compare and explain</span></div></div>

| Part | What it does |
|---|---|
| Sources | Read what your platform knows: the measures, dimensions and date columns in a semantic model, metric view or semantic view, the example queries on the agent, the rows in your question files, and plain tables |
| Engines | Turn each question into a query (DAX, Databricks SQL or Snowflake SQL), run it on your platform, and keep the result as the right answer |
| Agent clients | Ask your agent each question the way a user would, over the platform's own API, HTTP or MCP |
| Scorer | Read the number in each reply, compare it with the right answer, and name the cause of each failure |

## What `gen` does

`gen` uses the sources and the engines. Every source lists what it knows. Countermark then samples real values from your data, like Bikes, Canada or 2025, so the questions use words that exist in your data. It writes each question, and up to two other ways of asking it.

Each question becomes a query that runs on your platform. The result is the right answer, and the query is kept with it, so you can check any right answer yourself. Example queries you wrote are run as written.

Everything is saved in `tests/countermark.tests.yaml`, a plain file you can read and review in a pull request. `gen` doesn't ask your agent anything.

## What `run` does

`run` uses the agent clients and the scorer. It asks the agent every question in the test file, a few at a time, with retries and the platform's rate limits. Questions like "last month" get their right answer worked out again for today's date first.

For each reply, it pulls out the number and reads its units the same way every time. It compares that number with the right answer, within a [tolerance](/docs/scoring). When an answer is wrong, it names the cause, using the agent's own query when the platform shares it. See [Why it failed](/docs/why-it-failed).

Then it writes the HTML report, saves the run in `.countermark/runs`, and with `--badge`, writes a badge. `countermark report` exports the same run as Markdown, JSON or JUnit.

## An example

In the built-in demo, `gen` reads the sample semantic model and writes the question "What was the average order value in Q1 of fiscal 2025?". The engine runs this DAX on the model, and the result, 681.23, is the right answer:

```text
EVALUATE ROW("v",
  CALCULATE([Avg Order Value],
    'Date'[Fiscal Quarter] = "FQ1",
    'Date'[Fiscal Year] = "FY2025"))
```

`run` asks the sample agent the question. It answers "It was $542.38." The scorer reads 542.38, sees it's 20% off, and matches it to the answer for calendar Q1 2025. The cause is "Fiscal year read as calendar year".

## What runs where

Everything runs on your machine or in your CI. Countermark talks to your agent and your data platform, and only reads from them. It sends us nothing but anonymous usage counts, which you can turn off. See [Read-only by design](/docs/read-only) and [Privacy and what leaves your machine](/docs/privacy).

## Why it matters

The right answers come from your own data, through queries you can read, not from another AI model's opinion. So when Countermark says an answer is wrong, you can see why, check it, and fix it. And because the tests are saved in a file, you can run the same tests after every change and compare the scores.

## Related pages

- [Sources of truth](/docs/sources): which sources Countermark reads on each platform, and their grades.
- [Tests, grades and phrasings](/docs/tests-and-grades): what's in a test.
- [Scoring and tolerance](/docs/scoring): how a reply becomes pass, fail or unclear.
- [Your first real test](/docs/first-test): run `gen` and `run` on your own agent.
