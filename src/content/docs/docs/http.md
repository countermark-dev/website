---
platform: http
kind: reference
title: Your own agent (HTTP)
description: Test an agent you built, through the HTTP endpoint it already has.
---

If you can send your agent a question over HTTP, Countermark can test it: agents built with LangGraph, CrewAI, the OpenAI Agents SDK or a FastAPI service all work. Countermark sends one question per call and checks each answer against right answers from your own data platform or your own test file.

<!-- demo -->
<figure class="demo-video">
<video data-clip controls muted loop playsinline preload="none" width="1280" height="720" poster="/media/countermark-clip-http-2026-12-17-poster.webp" aria-label="Clip, 20 s, no sound: The HTTP agent says 33.92%. Countermark runs 40 questions and scores 70. The report gives the cause: the calendar year, not the fiscal year. The fiscal rules go into the agent's instructions file, the re-run scores 98, and the agent now says 35.11%.">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/countermark-clip-http-2026-12-17.mp4" type="video/mp4" />
</video>
<figcaption>20 seconds, no sound. Real runs of Countermark 0.2.4 on our own HTTP agent on Azure App Service, over a Databricks metric view, recorded December 17, 2026. Not a customer.</figcaption>
</figure>
<!-- /demo -->

## Prerequisites

- **Your agent's URL**, and any headers it needs, set from environment variables.
- **A source of right answers**: a data platform you can read under `engine:` (Power BI or Fabric, Databricks, Snowflake), or a question file with the right answers in it. See [Where the right answers come from](#where-the-right-answers-come-from).
- **Permissions** only on the data platform you name. Your agent's own access is up to your agent.
- **Cost.** Countermark doesn't bill anything. Your agent's model calls and the engine's queries cost what they usually do. In our live test they cost about $0.0002 an answer. See [Cost](#cost).

[`countermark doctor`](/docs/commands/doctor) checks the connection and says how to fix what fails.

## Set up

These steps use the example agent in the Countermark source code, which answers over the built-in sample data, so you can see each step's real output. Use your own agent's URL and data platform in its place.

### 1. Start your agent

From a checkout of the Countermark source code:

```sh
go run ./testdata/http-agent
```

It listens on `http://127.0.0.1:8000/ask`, and answers the same questions as server-sent events on `/stream`.

### 2. Connect the agent

Run `init` with the agent's URL and the data platform for the right answers. The example agent uses the sample data, `--engine demo`:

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

### 3. Point Countermark at the answer

Set `answer:` to the JSONPath of the answer text. For the example agent, also set `query:` and `dialect:`, so the report shows the agent's DAX next to the right one:

```yaml
version: 1
agent:
  kind: http
  answer: $.answer.text
  query: $.debug.dax
  dialect: dax
  body:
    question: '{{question}}'
  url: http://127.0.0.1:8000/ask
sources:
  - auto
engine:
  demo: {}
```

For your own agent, name a real data platform and your sources:

```yaml
agent:
  kind: http
  url: http://localhost:8000/ask
  headers: { Authorization: "Bearer ${AGENT_TOKEN}" }
  body: { question: "{{question}}" }
  answer: $.answer.text          # JSONPath to the answer text
  query: $.debug.sql             # optional: the query the agent ran
  dialect: sql                   # what query: holds: sql, dax or kql
sources:
  - model: Sales Model
engine:
  powerbi: { workspace: Northwind Sales }
```

### 4. Check access

```sh
countermark doctor
```

`doctor` asks your agent one question ("What data can you answer questions about?") to check it answers. With the example agent, you'll see something like:

```text
  Checking HTTP agent

  [ok] Agent answers                           asked "What data can you answer questions about?", got "I couldn't find anything about that in the Sales model."
  [ok] Right answers from                      engine: demo (the built-in sample data)

  2 ready
```

### Settings

| Setting | What it does |
|---|---|
| `url` | Where questions go. `${ENV}` is expanded. With `method: GET`, put `{{question}}` in it |
| `method` | `POST` (the default), `PUT`, `PATCH` or `GET` |
| `headers` | Sent with every question. Use `${ENV}` for tokens; Countermark refuses secrets written into the file |
| `body` | A map becomes JSON, with `{{question}}` replaced in every string. A string is sent as it is. Without a body, Countermark sends `{"question": "..."}` |
| `answer` | A JSONPath to the answer: `$.answer`, `$.choices[0].message.content`, `$['output']['text']`. Leave it out when the agent answers in plain text |
| `query` | A JSONPath to the query the agent ran, if it shares one. It's only used to explain failures |
| `dialect` | What `query:` holds: `sql`, `dax` or `kql`, or a database's own SQL like `tsql`, `postgres`, `bigquery` or `duckdb`. Set it with `query:` |
| `stream` | For streamed replies: `auto` (the default), `join` or `last` |

### Streamed replies

Countermark waits for the whole reply. It reads server-sent events, NDJSON and plain JSON, and looks for `answer:` in each event.

- `join` puts the pieces together, for agents that stream the answer a few words at a time.
- `last` takes the last piece, for agents whose final event has the whole answer.
- `auto` joins the pieces, unless the last one already holds the whole answer.

### Where the right answers come from

An agent you built has no data platform of its own, so you name one under `engine:`. Countermark reads your sources there and works out each right answer there. It never asks your agent.

| `engine:` | Settings | Sources it reads |
|---|---|---|
| `powerbi` (or `fabric`) | `workspace`, and `auth` if it differs from the top-level one | `model:`, `tables:` |
| `databricks` | `workspace` (the URL), `warehouse` (an ID) | `metric_view:`, `tables:` |
| `snowflake` | `account`, `warehouse`, `role` | `semantic_view:`, `tables:` |
| `demo` | none | The built-in sample data |

Name one platform, and list its sources by name. `auto` works only with `engine: demo`.

Without `engine:`, a question file is enough: `- file: tests/questions.csv` with the right answers in it (grade B). See [Write your own test file](/docs/write-tests).

## Run your first test

### 1. Write the tests

```sh
countermark gen
```

With the example agent, you'll see:

```text
writing tests for HTTP agent
[ok] reading the sources: 8 measures, 4 sources
[ok] sampling real values: Accessories, United States ...
[ok] writing questions: 178 questions, 3 ways each
[ok] getting right answers: 178 right answers
tests=176 added=178 changed=0 removed=0 failed=0 conflicts=1 file=tests/countermark.tests.yaml
```

### 2. Ask a few questions

```sh
countermark run --sample 10
```

With the example agent, you'll see something like:

```text
  -> This run asks 10 questions.
[....] asking 10 questions. Agents that run code can take 30 seconds or more each.
[ok] done in 70ms
wrote ./countermark-report.html
wrote .countermark\runs\20261215-071148.937.json
score=89 pass=8 fail=1 unclear=0 gate=0
```

The example agent makes the same mistakes as the agent in `countermark demo`, so one of the ten fails. Open `countermark-report.html` to see why.

### 3. Read the results

When a test fails, the report shows the agent's answer next to the right one. If you set `query:`, it also shows the agent's query next to the right query and names the cause where it can. The query only explains failures; the score comes from the answer.

From Countermark 0.3.0, when a test fails and the shared query is SQL in the language of the database under `engine:` (SQL Server and Azure SQL, Postgres, BigQuery or files), Countermark also runs it on your data to explain the miss. It runs read-only, after the same guard as every other query, and a query that isn't one read statement never runs. If it gives the right answer, the cause is [misreported](/docs/why-it-failed#misreported): the query was right and the reply wasn't. Set `dialect:` to `sql`, or to the database's own name like `tsql`, `postgres`, `bigquery` or `duckdb`; a query marked `dax` or `kql` isn't run.

## Sign-in options

Countermark doesn't sign in to your agent. It sends the headers you set. The engine signs in to its data platform.

| Method | When to use it | Setup |
|---|---|---|
| No sign-in | An agent on your own machine or network that needs none | Nothing to set |
| A header from an environment variable | An agent that needs a token or key | `headers: { Authorization: "Bearer ${AGENT_TOKEN}" }`. Countermark refuses secrets written into the file |
| The engine's sign-in | Right answers from Power BI or Fabric, Databricks or Snowflake | The top-level `auth:`, as on [Microsoft Fabric](/docs/fabric#sign-in-options), [Databricks Genie](/docs/databricks#sign-in-options) or [Snowflake Cortex Analyst](/docs/snowflake#sign-in-options). For `powerbi`, set `auth` under the engine if it differs |

## CI setup

Follow [Add Countermark to GitHub Actions](/docs/github-actions) or [Add Countermark to Azure DevOps](/docs/azure-devops). For an HTTP agent:

- The CI runner must reach the agent's URL. Start the agent in the job first, or point `url` at a deployed agent.
- Pass the agent's token as a CI secret in an environment variable, and use it in `headers:`.
- Sign the engine in as CI does for that platform: [Use a service principal](/docs/service-principal) for Power BI or Databricks, a key pair for Snowflake.

## Permissions

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| Whatever your agent's URL asks for (a token in a header, or none) | Sends the agent the test questions | Countermark only sends questions. What your agent does with them is up to your agent |
| Read access to the sources on the engine's data platform | Works out the right answers | Yes. Each platform's page lists the exact permissions: [Microsoft Fabric](/docs/fabric#permissions), [Databricks Genie](/docs/databricks#permissions), [Snowflake Cortex Analyst](/docs/snowflake#permissions) |

## Cost

Each test is one call to your agent, which runs whatever models and tools it uses. Working out the right answers runs queries on the engine's data platform, billed as that platform's page says.

What our own live test used (December 16, 2026): a small agent on Azure App Service that asks gpt-4.1-nano (Global Standard, East US) to write one SQL query, runs it on a Databricks SQL warehouse and words the answer. Tokens are from Azure Monitor; prices are Azure's list prices ($0.10 per million input tokens, $0.40 per million output tokens).

| Instructions | Tokens an answer | Model cost an answer |
|---|---|---|
| Short (the metric view and its measures) | About 880 in, 126 out | About $0.00014 |
| With the date and calendar rules added | About 1,730 in, 110 out | About $0.00022 |

So `run --sample 40 --repeat 3`, 120 questions, cost about 3 cents in model calls. Your agent's model, prompt and tools set its cost, so check your own usage after `--sample 10`. Working out the right answers ran on a Databricks trial workspace, so we didn't pay for that warehouse time. Outside a trial, the warehouse costs money for the time it runs, as [Databricks Genie](/docs/databricks#cost) says. The `demo` engine and a question file cost nothing.

`run` says how many questions it asks before it starts. Start with `--sample 10`. [Keep costs down](/docs/costs) has more ways to spend less.

### When your agent's model is rate limited

If your agent's model deployment hits its tokens-per-minute limit and your agent returns an error instead of an answer, Countermark leaves those questions out of the score and says how many weren't answered and what the agent said. The run doesn't count as finished, so a CI job fails instead of passing on fewer questions.

The fix is to raise the deployment's limit. On Azure Global Standard you pay for tokens, not for the limit, so a higher limit costs nothing more for the same questions. Then ask only the unanswered questions again with `countermark run --resume`.

## Limitations

- `auto` works only with `engine: demo`. With a real data platform, list its sources by name.
- One platform under `engine:`.
- The query your agent shares only explains failures; the score comes from the answer. Countermark runs a shared SQL query read-only, and only on SQL Server and Azure SQL, Postgres, BigQuery or files.

## Troubleshooting

[Troubleshooting](/docs/troubleshooting) and [Messages](/docs/messages) list every message with its fix.

| Symptom | Cause | Fix |
|---|---|---|
| `doctor` can't find the answer and shows the start of the reply | `answer:` doesn't point at the answer text | Point `answer:` at the text, not the whole JSON, like `$.answer.text` |
| Questions get 429, 408 or 5xx answers | Your agent is rate limited or failing | Countermark retries, after `Retry-After` when the agent sends one. If your agent has a rate limit, lower `run.concurrency` |
| "agent.url is missing" | No URL in `countermark.yaml` | Set it to the address your agent takes questions at, like `http://localhost:8000/ask` |
| "agent.body doesn't put the question anywhere" | No `{{question}}` in the body | Put `{{question}}` where the question goes, like `body: { question: "{{question}}" }` |
| "agent.method is GET, and agent.url doesn't put the question anywhere" | With GET, the question goes in the URL | Put `{{question}}` in the URL, like `http://localhost:8000/ask?q={{question}}` |
| "auto needs a data platform, and … has none of its own" | `auto` with no engine | List a question file, or name the platform under `engine:` |
| "a … source needs a data platform to work out the right answers for …" | A `model:`, `metric_view:` or `semantic_view:` source with no engine | Name the platform under `engine:`, or use a question file |

## Related pages

- [Test an agent you built (HTTP)](/docs/test-http): go from install to a first report, step by step.
- [Write your own test file](/docs/write-tests): bring your own questions and right answers.
- [MCP agents](/docs/mcp): test an agent that answers through an MCP tool.
- [Add Countermark to GitHub Actions](/docs/github-actions): test the agent on every pull request.
- [Use a service principal](/docs/service-principal): sign the engine in for CI.
- [Release stages](/docs/release-stages): what the stage under the title means.
