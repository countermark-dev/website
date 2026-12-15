---
title: Test an MCP agent
description: Point Countermark at an agent that answers through an MCP tool, over stdio or streamable HTTP, and score its answers against your data.
kind: how-to
---

At the end, you'll have a score for an agent that answers questions through an MCP tool, and a test file you can run after every change.

## Before you start

- **Countermark** installed. See [Install](/docs/install).
- **Your MCP server:** either a command that serves it over stdio, like `./my-agent --stdio`, or a streamable HTTP URL, like `http://localhost:3333/mcp`.
- **The tool that answers questions**, and the name of its question argument. If the server has only one tool, or the tool has one required argument, Countermark finds them.
- **Where the right answers come from:** a data platform you can read (a Power BI semantic model, a Databricks metric view or a Snowflake semantic view), or your own questions and answers in a file. See [Write your own test file](/docs/write-tests).
- **Time.** A few minutes to connect. A run takes as long as your agent takes to answer.
- **Cost.** Whatever your agent costs per question, plus the queries that work out the right answers on your data platform.

The output on this page is from a real run against the example MCP agent in Countermark's source code (`go build -o mcp-agent ./testdata/mcp-agent`). It has one tool, `ask_data`, answers over the built-in sample data, and makes the same mistakes as the agent in `countermark demo`. Your numbers will differ.

## Steps

### 1. Connect the server

Tell Countermark how to reach the server and which data platform holds the right answers: `powerbi`, `databricks`, `snowflake`, or `demo` for the built-in sample. For a server over stdio, give the command:

```sh
countermark init --agent mcp --workspace ./mcp-agent --engine demo
```

You'll see:

```text
  [ok] Found MCP agent

  Sources of truth I found
    A Example queries on SalesAgent 12 queries
    A Sales semantic model          8 measures
    B finance-questions.csv
    C SalesLakehouse table          table mode (not scored)

  [ok] Wrote countermark.yaml
  -> Next: countermark gen
```

`init` writes `countermark.yaml`:

```yaml
version: 1
agent:
  kind: mcp
  command: ./mcp-agent
sources:
  - auto
engine:
  demo: {}
```

For a server over streamable HTTP, replace `command:` with `server: http://127.0.0.1:3333/mcp`.

### 2. Check the server and the tool

Countermark starts the command (or calls the URL), lists the tools, and asks one question.

```sh
countermark doctor
```

You'll see something like:

```text
  Checking MCP agent

  [ok] MCP server answers                      countermark-example-agent 0.1.0, MCP 2026-07-28
  [ok] Tool found                              ask_data, question in question
  [ok] Agent answers                           asked "What data can you answer questions about?", got "I couldn't find anything about that in the Sales model."
  [ok] Right answers from                      engine: demo (the built-in sample data)

  4 ready
```

"Tool found" names the tool and the argument Countermark will use. If your server has more than one tool, `doctor` lists them: name yours in the next step.

### 3. Name the tool, the query and your data platform

Set `tool:` and `argument:` when Countermark can't pick them. If the tool's result holds the query the agent ran, point `query:` at it and set `dialect:`, so the report can explain failures. The example agent puts its DAX at `$.dax`:

```yaml
agent:
  kind: mcp
  command: ./mcp-agent
  tool: ask_data
  argument: question
  query: $.dax
  dialect: dax
```

For your own data platform, replace `engine: demo` and `auto` with the platform and sources by name, for example:

```yaml
sources:
  - semantic_view: SALES_DB.ANALYTICS.SALES_SV
engine:
  snowflake: { account: myorg-myaccount, warehouse: COMPUTE_WH }
```

`auto` works only with `engine: demo`. For tokens, use `headers:` with a `server:`, or `env:` with a `command:`, always as `${NAME}`. Every setting is in [MCP agents](/docs/mcp).

### 4. Write the tests

Turn your sources into questions with right answers. `gen` works the answers out on the data platform and never asks your agent.

```sh
countermark gen
```

You'll see:

```text
writing tests for MCP agent
[ok] reading the sources: 8 measures, 4 sources
[ok] sampling real values: Accessories, United States ...
[ok] writing questions: 178 questions, 3 ways each
[ok] getting right answers: 178 right answers
tests=176 added=178 changed=0 removed=0 failed=0 conflicts=1 file=tests/countermark.tests.yaml
```

Commit `tests/countermark.tests.yaml` with `countermark.yaml`.

### 5. Ask a few questions first

Each question is one tool call. If your agent costs money per call, start small.

```sh
countermark run --sample 20
```

You'll see something like:

```text
  -> This run asks 20 questions.
[....] asking 20 questions. Agents that run code can take 30 seconds or more each.
[ok] done in 107ms
wrote ./countermark-report.html
wrote .countermark\runs\20261215-071323.961.json
score=89 pass=16 fail=2 unclear=0 gate=0
```

### 6. Run every test

```sh
countermark run
```

You'll see something like:

```text
  -> This run asks 176 questions.
[....] asking 176 questions. Agents that run code can take 30 seconds or more each.
[ok] done in 2s
wrote ./countermark-report.html
wrote .countermark\runs\20261215-071327.478.json
score=81 pass=133 fail=24 unclear=7 gate=0
```

## Check it worked

`countermark-report.html` opens in your browser, with the score, "Why it failed" grouped by cause, and each failure with the agent's answer next to the right one. With `query:` set, it also shows the agent's query next to the right query.

## Undo or clean up

- Delete the saved runs and the report: the `.countermark/runs` folder and `countermark-report.html`.
- To stop testing the agent, delete `countermark.yaml` and the `tests` folder.
- With `server:`, stop the server yourself when you're done.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| "Nothing is listening at http://127.0.0.1:3333." | The server isn't running yet, or `server:` has the wrong address | Start the server, or check `agent.server` |
| `doctor` lists several tools and doesn't pick one | The server has more than one tool | Set `tool:` and `argument:` |
| The command fails to start | A wrong path, or the server exits | `doctor` shows the end of what it printed. Fix the command and run `doctor` again |
| Later questions seem to know earlier ones | Your server keeps a conversation per session | Each question is its own tool call. Keep no state between calls in the tool |
| A question counts as an error | The tool result was marked as an error | The report shows its text. Fix the tool |

## Next steps

- [Write your own test file](/docs/write-tests): test with your own questions and right answers, with no data platform.
- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): change the agent and ask only the failed tests again.
- [Add Countermark to GitHub Actions](/docs/github-actions): run the tests on every pull request.
- [MCP agents](/docs/mcp): every setting.
