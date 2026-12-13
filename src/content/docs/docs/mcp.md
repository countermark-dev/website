---
title: MCP agents
description: Test any agent that answers questions through an MCP tool.
---

<div class="status" role="note"><p><span class="badge">Public preview</span> Tested end to end against our own example MCP agents. There's no recorded run against someone else's agent yet.</p></div>

Countermark calls your MCP server's tool once per question, over streamable HTTP or stdio. It uses the official Go MCP SDK.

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

Or:

```sh
countermark init --agent mcp --workspace "./my-agent --stdio" --engine snowflake
```

`init` writes the agent part. Then set the engine's `account` and `warehouse` and name your sources in `countermark.yaml`, as above, and run `countermark doctor`.

## Settings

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

Right answers come from `engine:` and your sources, as for [HTTP agents](/docs/http#where-the-right-answers-come-from).

## Watch out for

- Name the tool and the argument when there's more than one. `doctor` lists what the server has.
- Each question is its own tool call. If your server keeps a conversation per session, questions after the first may see earlier ones.
- A tool result marked as an error counts as an error, with its text.
- When a command fails to start, `doctor` shows the end of what it printed.

## Try it with the example agent

The source code has an example MCP agent over the sample data:

```sh
go build -o mcp-agent ./testdata/mcp-agent     # on Windows: -o mcp-agent.exe
countermark init --agent mcp --workspace ./mcp-agent --engine demo
```

Add `query: $.dax` and `dialect: dax` to see the agent's queries next to the right ones. `./mcp-agent -http 127.0.0.1:3333` serves the same tool over HTTP at `/mcp`.
