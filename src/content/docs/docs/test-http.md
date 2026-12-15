---
title: Test an agent you built (HTTP)
description: Point Countermark at your own agent's HTTP endpoint, tell it where the answer is in the reply, and score it against your data platform.
kind: how-to
---

At the end, you'll have a score for an agent you built (LangGraph, CrewAI, the OpenAI Agents SDK, a FastAPI service, anything that takes a question over HTTP) and a test file you can run after every change.

## Before you start

- **Countermark** installed. See [Install](/docs/install).
- **Your agent running**, with a URL that takes a question, like `http://localhost:8000/ask`.
- **Where the right answers come from:** a data platform you can read (a Power BI semantic model, a Databricks metric view or a Snowflake semantic view), or your own questions and answers in a file. See [Write your own test file](/docs/write-tests) for the second.
- **Any token** the agent needs, in an environment variable such as `AGENT_TOKEN`. Countermark refuses secrets written into `countermark.yaml`.
- **Time.** A few minutes to connect. A run takes as long as your agent takes to answer.
- **Cost.** Whatever your agent costs per question (its model calls, for example), plus the queries that work out the right answers on your data platform.

The output on this page is from a real run against the example agent in Countermark's source code (`go run ./testdata/http-agent`), which answers over the built-in sample data and makes the same mistakes as the agent in `countermark demo`. Your numbers will differ.

## Steps

### 1. Connect the agent

Tell Countermark the agent's URL and which data platform holds the right answers: `powerbi`, `databricks`, `snowflake`, or `demo` for the built-in sample.

```sh
countermark init --agent http --workspace http://127.0.0.1:8000/ask --engine demo
```

You'll see:

```text
  [ok] Found HTTP agent

  Sources of truth I found
    A Example queries on SalesAgent 12 queries
    A Sales semantic model          8 measures
    B finance-questions.csv
    C SalesLakehouse table          table mode (not scored)

  [ok] Wrote countermark.yaml
  -> Next: countermark gen
```

`init` writes the agent part of `countermark.yaml`. It sends `{"question": "..."}` and reads the answer at `$.answer`:

```yaml
version: 1
agent:
  kind: http
  answer: $.answer
  body:
    question: '{{question}}'
  url: http://127.0.0.1:8000/ask
sources:
  - auto
engine:
  demo: {}
```

### 2. See what your agent replies

Ask the agent one question, so you can see where the answer sits in its reply.

```sh
countermark doctor
```

You'll see something like:

```text
  Checking HTTP agent

  [ok] Agent answers                           asked "What data can you answer questions about?", got "{\"text\":\"I couldn't find anything about that in the Sales model.\"}"
  [ok] Right answers from                      engine: demo (the built-in sample data)

  2 ready
```

Here the answer came back as JSON, not text: the example agent replies `{"answer":{"text":"..."},"debug":{"dax":"..."}}`. So the answer is at `$.answer.text`, and the query it ran is at `$.debug.dax`.

### 3. Tell Countermark where the answer is

Point `answer:` at the text of the answer. If your agent shares the query it ran, point `query:` at it and say its language in `dialect:` (`sql`, `dax` or `kql`), so the report can explain failures. Send any token from an environment variable.

```yaml
agent:
  kind: http
  url: http://127.0.0.1:8000/ask
  headers: { Authorization: "Bearer ${AGENT_TOKEN}" }
  body: { question: "{{question}}" }
  answer: $.answer.text
  query: $.debug.dax
  dialect: dax
```

For your own data platform, replace `engine: demo` and `auto` with the platform and sources by name, for example:

```yaml
sources:
  - model: Sales Model
engine:
  powerbi: { workspace: Northwind Sales }
```

`auto` works only with `engine: demo`. Streamed replies, `GET` agents and every other setting are in [HTTP agents](/docs/http).

### 4. Check the agent again

```sh
countermark doctor
```

You'll see something like:

```text
  Checking HTTP agent

  [ok] Agent answers                           asked "What data can you answer questions about?", got "I couldn't find anything about that in the Sales model."
  [ok] Right answers from                      engine: demo (the built-in sample data)

  2 ready
```

The answer is now plain text.

### 5. Write the tests

Turn your sources into questions with right answers. `gen` works the answers out on the data platform and never asks your agent.

```sh
countermark gen
```

You'll see:

```text
writing tests for HTTP agent
[ok] reading the sources: 8 measures, 4 sources
[ok] sampling real values: United States, Accessories ...
[ok] writing questions: 178 questions, 3 ways each
[ok] getting right answers: 178 right answers
tests=176 added=178 changed=0 removed=0 failed=0 conflicts=1 file=tests/countermark.tests.yaml
```

Commit `tests/countermark.tests.yaml` with `countermark.yaml`.

### 6. Ask a few questions first

If your agent costs money per question, start small.

```sh
countermark run --sample 20
```

You'll see something like:

```text
  -> This run asks 20 questions.
[....] asking 20 questions. Agents that run code can take 30 seconds or more each.
[ok] done in 96ms
wrote ./countermark-report.html
wrote .countermark\runs\20261215-071150.919.json
score=89 pass=16 fail=2 unclear=0 gate=0
```

### 7. Run every test

```sh
countermark run
```

You'll see something like:

```text
  -> This run asks 176 questions.
[....] asking 176 questions. Agents that run code can take 30 seconds or more each.
[ok] done in 1s
wrote ./countermark-report.html
wrote .countermark\runs\20261215-071143.666.json
score=81 pass=133 fail=24 unclear=7 gate=0
```

## Check it worked

`countermark-report.html` opens in your browser. "Why it failed" groups the failures by cause. For the example agent:

| Why it failed | Tests |
|---|---:|
| Wrong measure: Sales Amount used for revenue | 11 |
| Fiscal year read as calendar year | 6 |
| Filter value: "UK" vs "United Kingdom" | 4 |
| Missed a filter on Category | 1 |
| Double count: counted rows, not distinct values | 1 |
| Units: a count instead of a rate | 1 |

Causes like "wrong measure" come from comparing the query at `query:` with the right one. Without `query:`, the report still names the causes it can tell from the number alone, such as a fiscal year read as a calendar year.

## Undo or clean up

- Delete the saved runs and the report: the `.countermark/runs` folder and `countermark-report.html`.
- To stop testing the agent, delete `countermark.yaml` and the `tests` folder.

Countermark only sends your agent questions, and only reads your data platform, so there's nothing to undo in either.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `doctor` shows the whole JSON reply as the answer | `answer:` points at an object, not the text | Point it at the text, like `$.answer.text` or `$.choices[0].message.content` |
| `doctor` can't find the answer | The JSONPath doesn't match the reply | `doctor` shows the start of the reply: fix `answer:` to match it |
| Only part of a streamed answer is scored | The agent streams the answer in pieces | Set `stream: join`, or `stream: last` when the last event has the whole answer |
| Many questions are retried, or the run is slow | The agent answers 429, 408 or 5xx, and Countermark retries | Lower `run.concurrency` (the default is 4) |
| "agent.headers.Authorization looks like a secret written into the file" | A token is written into `headers` | Write `${AGENT_TOKEN}` instead, and set the variable |
| "Environment variable AGENT_TOKEN isn't set" | The file uses `${AGENT_TOKEN}`, and this shell doesn't have it. Nothing was asked | Set it in the shell, or in CI pass it in from a secret |

## Next steps

- [Write your own test file](/docs/write-tests): test with your own questions and right answers, with no data platform.
- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): change the agent and ask only the failed tests again.
- [Compare two runs](/docs/compare-runs): compare two versions of your agent on the same questions.
- [HTTP agents](/docs/http): every setting, streamed replies and right-answer engines.
