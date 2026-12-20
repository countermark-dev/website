---
platform: mcp
kind: reference
title: MCP agents
description: Test any agent that answers questions through an MCP tool.
---

Countermark tests any agent that answers questions through an MCP tool, by calling the tool once per question over streamable HTTP or stdio. It checks each answer against right answers from your own data platform or your own test file, and uses the official Go MCP SDK.

<!-- demo -->
<figure class="demo-video">
<video data-clip controls muted loop playsinline preload="none" width="1280" height="720" poster="/media/countermark-clip-mcp-2026-12-17-poster.webp" aria-label="Clip, 20 s, no sound: The MCP agent says 33.92%. Countermark runs 40 questions and scores 68. The report gives the cause: the calendar year, not the fiscal year. The fiscal rules go into the agent's instructions file, the re-run scores 98, and the agent now says 35.11%.">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/countermark-clip-mcp-2026-12-17.mp4" type="video/mp4" />
</video>
<figcaption>20 seconds, no sound. Real runs of Countermark 0.2.4 on our own MCP server on Azure App Service, over a Databricks metric view, recorded December 17, 2026. Not a customer.</figcaption>
</figure>
<!-- /demo -->

## Prerequisites

- **The MCP server's command or URL**, and the name of the tool that answers questions.
- **A source of right answers**: a data platform you can read under `engine:` (Power BI or Fabric, Databricks, Snowflake), or a question file with the right answers in it. See [Where the right answers come from](/docs/http#where-the-right-answers-come-from).
- **Permissions** only on the data platform you name. Your agent's own access is up to your agent.
- **Cost.** Countermark doesn't bill anything. Your agent's model calls and the engine's queries cost what they usually do. In our live test they cost about $0.0002 an answer. See [Cost](#cost).

[`countermark doctor`](/docs/commands/doctor) checks the connection and says how to fix what fails.

## Set up

These steps use the example MCP agent in the Countermark source code, which answers over the built-in sample data, so you can see each step's real output. Use your own server and data platform in its place.

### 1. Build your agent

From a checkout of the Countermark source code:

```sh
go build -o mcp-agent ./testdata/mcp-agent     # on Windows: -o mcp-agent.exe
```

Countermark starts it and talks to it over stdio. `./mcp-agent -http 127.0.0.1:3333` serves the same tool over HTTP at `/mcp`.

### 2. Connect the agent

Run `init` with the server's command (or URL) and the data platform for the right answers. The example agent uses the sample data, `--engine demo`:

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

### 3. Name the tool, the query and the engine

For the example agent, add `query: $.dax` and `dialect: dax` to see the agent's queries next to the right ones:

```yaml
version: 1
agent:
  kind: mcp
  command: ./mcp-agent
  query: $.dax
  dialect: dax
sources:
  - auto
engine:
  demo: {}
```

For your own agent, name the tool, its argument, a real data platform and your sources:

```yaml
agent:
  kind: mcp
  server: http://localhost:3333/mcp     # or command: ./my-agent --stdio
  tool: ask_data
  argument: question
sources:
  - semantic_view: SALES_DB.ANALYTICS.SALES_SV
engine:
  snowflake: { account: myorg-myaccount, warehouse: COMPUTE_WH }
auth:
  method: token
  token: ${SNOWFLAKE_TOKEN}
```

`init` can write the agent part for your own server too:

```sh
countermark init --agent mcp --workspace "./my-agent --stdio" --engine snowflake
```

### 4. Check access

```sh
countermark doctor
```

`doctor` lists the server's tools, and asks the agent one question to check it answers. With the example agent, you'll see something like:

```text
  Checking MCP agent

  [ok] MCP server answers                      countermark-example-agent 0.1.0, MCP 2026-07-28
  [ok] Tool found                              ask_data, question in question
  [ok] Agent answers                           asked "What data can you answer questions about?", got "I couldn't find anything about that in the Sales model."
  [ok] Right answers from                      engine: demo (the built-in sample data)

  4 ready
```

### Settings

| Setting | What it does |
|---|---|
| `server` | The streamable HTTP endpoint |
| `command` | A command Countermark starts and talks to over stdio: a line, or a list like `[./my-agent, --stdio]` |
| `headers` | For `server:`. Use `${ENV}` for tokens |
| `env` | For `command:`: more environment variables for the process. Use `${ENV}` |
| `tool` | The tool that answers questions. Leave it out if the server has only one |
| `argument` | The argument that takes the question. Leave it out if the tool has one required argument |
| `arguments` | Other arguments, sent with every call: `{ mode: brief }` |
| `answer` | A JSONPath into the tool's structured content, or its text when that's JSON. Without it, the text is the answer |
| `query` | A JSONPath to the query the agent ran, to explain failures |
| `dialect` | What `query:` holds: `sql`, `dax` or `kql`, or a database's own SQL like `tsql`, `postgres`, `bigquery` or `duckdb` |

Right answers come from `engine:` and your sources, as for [HTTP agents](/docs/http#where-the-right-answers-come-from).

## Run your first test

### 1. Write the tests

```sh
countermark gen
```

With the example agent, you'll see:

```text
writing tests for MCP agent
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
[ok] done in 96ms
wrote ./countermark-report.html
wrote .countermark\runs\20261215-071215.359.json
score=89 pass=8 fail=1 unclear=0 gate=0
```

Open `countermark-report.html` to see which answer was wrong and why.

### 3. Read the results

When a test fails, the report shows the agent's answer next to the right one. If you set `query:`, it also shows the agent's query next to the right query. From Countermark 0.3.0, when a test fails and the shared query is SQL in the language of the database under `engine:` (SQL Server and Azure SQL, Postgres, BigQuery or files), Countermark also runs it on your data to explain the miss. It runs read-only, after the same guard as every other query, and a query that isn't one read statement never runs. If it gives the right answer, the cause is [misreported](/docs/why-it-failed#misreported): the query was right and the reply wasn't. Set `dialect:` to `sql`, or to the database's own name like `tsql`, `postgres`, `bigquery` or `duckdb`; a query marked `dax` or `kql` isn't run. A tool result marked as an error counts as an error, with its text.

## Sign-in options

Countermark doesn't sign in to your MCP server. It sends the headers or environment variables you set. The engine signs in to its data platform.

| Method | When to use it | Setup |
|---|---|---|
| No sign-in | A server that needs none, like one Countermark starts over stdio | Nothing to set |
| Headers from environment variables | A server over streamable HTTP that needs a token | `headers:` with `${ENV}` values |
| Environment variables for the process | A server Countermark starts with `command:` that reads a token from its environment | `env:` with `${ENV}` values |
| The engine's sign-in | Right answers from Power BI or Fabric, Databricks or Snowflake | The top-level `auth:`, as on [Microsoft Fabric](/docs/fabric#sign-in-options), [Databricks Genie](/docs/databricks#sign-in-options) or [Snowflake Cortex Analyst](/docs/snowflake#sign-in-options) |

## CI setup

Follow [Add Countermark to GitHub Actions](/docs/github-actions) or [Add Countermark to Azure DevOps](/docs/azure-devops). For an MCP agent:

- With `command:`, the server's program must be on the CI runner. With `server:`, the runner must reach the URL.
- Pass tokens as CI secrets in environment variables, and use them in `headers:` or `env:`.
- Sign the engine in as CI does for that platform: [Use a service principal](/docs/service-principal) for Power BI or Databricks, a key pair for Snowflake.

## Permissions

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| Whatever your MCP server asks for (a token, or none) | Calls the tool that answers questions | Countermark only calls that tool with the question. What your agent does with it is up to your agent |
| Read access to the sources on the engine's data platform | Works out the right answers | Yes. Each platform's page lists the exact permissions: [Microsoft Fabric](/docs/fabric#permissions), [Databricks Genie](/docs/databricks#permissions), [Snowflake Cortex Analyst](/docs/snowflake#permissions) |

## Cost

Each test is one tool call, which runs whatever models and tools your agent uses. Working out the right answers runs queries on the engine's data platform, billed as that platform's page says.

What our own live test used (December 16, 2026): a small agent on Azure App Service, answering through one MCP tool over streamable HTTP, that asks gpt-4.1-nano (Global Standard, East US) to write one SQL query, runs it on a Databricks SQL warehouse and words the answer. Tokens are from Azure Monitor; prices are Azure's list prices ($0.10 per million input tokens, $0.40 per million output tokens).

| Instructions | Tokens an answer | Model cost an answer |
|---|---|---|
| Short (the metric view and its measures) | About 880 in, 126 out | About $0.00014 |
| With the date and calendar rules added | About 1,730 in, 110 out | About $0.00022 |

So `run --sample 40 --repeat 3`, 120 questions, cost about 3 cents in model calls. Your agent's model, prompt and tools set its cost, so check your own usage after `--sample 10`. Working out the right answers ran on a Databricks trial workspace, so we didn't pay for that warehouse time. Outside a trial, the warehouse costs money for the time it runs, as [Databricks Genie](/docs/databricks#cost) says. The `demo` engine and a question file cost nothing.

`run` says how many questions it asks before it starts. Start with `--sample 10`. [Keep costs down](/docs/costs) has more ways to spend less.

### When your agent's model is rate limited

If your agent's model deployment hits its tokens-per-minute limit and your agent returns a tool error instead of an answer, Countermark leaves those questions out of the score and says how many weren't answered and what the agent said. The run doesn't count as finished, so a CI job fails instead of passing on fewer questions. In our live test, a deployment limited to 50,000 tokens a minute left 29 of 40 questions unanswered when they were asked 4 at a time.

The fix is to raise the deployment's limit. On Azure Global Standard you pay for tokens, not for the limit, so a higher limit costs nothing more for the same questions. Then ask only the unanswered questions again with `countermark run --resume`.

## Limitations

- Each question is its own tool call. If your server keeps a conversation per session, questions after the first may see earlier ones.
- `auto` works only with `engine: demo`. With a real data platform, list its sources by name.

## Troubleshooting

[Troubleshooting](/docs/troubleshooting) and [Messages](/docs/messages) list every message with its fix.

| Symptom | Cause | Fix |
|---|---|---|
| "the server has … tools: …" | More than one tool, and no `tool:` set | Set `agent.tool` to the one that answers questions. `doctor` lists what the server has |
| "the server has no tool …. It has: …" | `tool:` names a tool the server doesn't have | Set `agent.tool` to one of the tools it lists |
| "can't tell which argument of tool … takes the question" | The tool has more than one argument | Set `agent.argument` |
| "agent has both server and command" | Both are set | Keep `server:` for an MCP server over HTTP, or `command:` for one Countermark starts |
| "agent.server or agent.command is missing" | Neither is set | Set `server: http://localhost:3333/mcp`, or `command: ./my-agent --stdio` |
| The command fails to start | The program isn't there, or it exits | `doctor` shows the end of what it printed. Fix the command, or write it as a list: `[./my-agent, --stdio]` |
| A test shows an error with the tool's text | The tool result was marked as an error | Fix the error in your agent, then run the tests again |

## Related pages

- [Test an MCP agent](/docs/test-mcp): go from install to a first report, step by step.
- [HTTP agents](/docs/http): the engines for right answers, and agents with an HTTP endpoint.
- [Write your own test file](/docs/write-tests): bring your own questions and right answers.
- [Add Countermark to GitHub Actions](/docs/github-actions): test the agent on every pull request.
- [Use a service principal](/docs/service-principal): sign the engine in for CI.
- [Release stages](/docs/release-stages): what the stage under the title means.
