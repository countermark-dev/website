---
title: Your own agent (HTTP)
description: Test an agent you built, through the HTTP endpoint it already has.
---

<div class="status" role="note"><p><span class="badge">Public preview</span> Tested end to end against our own example agents. There's no recorded run against someone else's agent yet.</p></div>

For agents you built: LangGraph, CrewAI, the OpenAI Agents SDK, a FastAPI service. If you can send it a question over HTTP, Countermark can test it.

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

Or let `init` write it:

```sh
countermark init --agent http --workspace http://localhost:8000/ask --engine powerbi
```

`init` writes the agent part. Then set `answer:`, the engine's `workspace` and your sources in `countermark.yaml`, as above, and run `countermark doctor`.

## Settings

| Setting | What it does |
|---|---|
| `url` | Where questions go. `${ENV}` is expanded. With `method: GET`, put `{{question}}` in it |
| `method` | `POST` (the default), `PUT`, `PATCH` or `GET` |
| `headers` | Sent with every question. Use `${ENV}` for tokens; Countermark refuses secrets written into the file |
| `body` | A map becomes JSON, with `{{question}}` replaced in every string. A string is sent as it is. Without a body, Countermark sends `{"question": "..."}` |
| `answer` | A JSONPath to the answer: `$.answer`, `$.choices[0].message.content`, `$['output']['text']`. Leave it out when the agent answers in plain text |
| `query` | A JSONPath to the query the agent ran, if it shares one. It's only used to explain failures |
| `dialect` | What `query:` holds: `sql`, `dax` or `kql`. Set it with `query:` |
| `stream` | For streamed replies: `auto` (the default), `join` or `last` |

## Streamed replies

Countermark waits for the whole reply. It reads server-sent events, NDJSON and plain JSON, and looks for `answer:` in each event.

- `join` puts the pieces together, for agents that stream the answer a few words at a time.
- `last` takes the last piece, for agents whose final event has the whole answer.
- `auto` joins the pieces, unless the last one already holds the whole answer.

## Where the right answers come from

An agent you built has no data platform of its own, so you name one under `engine:`. Countermark reads your sources there and works out each right answer there. It never asks your agent.

| `engine:` | Settings | Sources it reads |
|---|---|---|
| `powerbi` (or `fabric`) | `workspace`, and `auth` if it differs from the top-level one | `model:`, `tables:` |
| `databricks` | `workspace` (the URL), `warehouse` (an ID) | `metric_view:`, `tables:` |
| `snowflake` | `account`, `warehouse`, `role` | `semantic_view:`, `tables:` |
| `demo` | none | The built-in sample data |

Name one platform, and list its sources by name. `auto` works only with `engine: demo`.

Without `engine:`, a question file is enough: `- file: tests/questions.csv` with the right answers in it (grade B).

## Watch out for

- Point `answer:` at the text, not the whole JSON. `doctor` shows the start of the reply when it can't find the answer.
- `doctor` asks your agent one question ("What data can you answer questions about?") to check it answers.
- 429, 408 and 5xx answers are retried, after `Retry-After` when the agent sends one. If your agent has a rate limit, lower `run.concurrency`.

## Try it with the example agent

The source code has a tiny agent over the sample data:

```sh
go run ./testdata/http-agent
countermark init --agent http --workspace http://127.0.0.1:8000/ask --engine demo
```

Then set `answer: $.answer.text`, `query: $.debug.dax` and `dialect: dax` in `countermark.yaml`, and run `countermark gen` and `countermark run`. It makes the same mistakes as the agent in `countermark demo`.
