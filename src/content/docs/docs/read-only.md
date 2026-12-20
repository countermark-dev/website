---
title: Read-only by design
description: What Countermark reads on your data platform, what it never changes, the few things it does create, and how the code enforces it.
kind: explanation
---

Countermark never creates, changes or deletes your data, your models or your agent. It reads definitions, runs queries that only read, and asks your agent questions the way a user would. This is enforced in the code, and checked by tests on every change.

## What it reads, what it never does

| Countermark reads | Countermark never does |
|---|---|
| Workspaces, spaces, agents and their setup, like example queries and the sources they use | Change an agent's instructions, sources or settings |
| Semantic models, metric views and semantic views: measures, columns, date tables | Change a model, a view, a measure or a table |
| Query results, from DAX that starts with `EVALUATE` or `DEFINE`, and SQL that starts with `SELECT`, `WITH`, `SHOW`, `DESCRIBE` or `LIST`. On SQL Server, Postgres, BigQuery and files, only `SELECT`. On KQL, one query, with only `let` before it | Insert, update, delete, create, drop, grant or refresh anything |
| Your agent's answers to the test questions | Publish, share or deploy an agent |

## What it does create

Asking an agent a question creates whatever a user's question would, and Countermark cleans up after itself where the platform lets it:

- **Databricks Genie:** each question starts a conversation in the space. Countermark deletes each conversation it started when it's done with it.
- **Microsoft Foundry:** questions go to the Responses API with storing turned off, where the agent allows it.
- **Snowflake Cortex Agents:** questions are asked with no thread.
- **MCP agents:** Countermark ends its own session when it's done, as the MCP spec asks.
- **A query that's still running when a run stops:** Countermark cancels its own query.

## How it's enforced

**Every query is checked before it's sent.** Every query Countermark sends to Microsoft Fabric, Power BI, Databricks or Snowflake goes through one check first, including the agent's own SQL when Countermark runs it again to check it. A query passes only when it's one statement that starts with a read word, and has no word like `INSERT`, `UPDATE`, `DELETE`, `MERGE`, `CREATE`, `ALTER`, `DROP`, `GRANT` or `REFRESH` outside quotes and comments. Anything else is refused before it leaves your machine, with an error that starts "refused to send a query that might not only read" and says why, like "it starts with DROP".

**Databases it reads directly get a stricter check.** On SQL Server, Azure SQL, Postgres and BigQuery, where you point Countermark at the database itself, a query must be one `SELECT`, which may start with `WITH`. `SELECT ... INTO`, which makes a table, is refused, and so are functions that reach other servers or change settings. The check reads each query twice, once with a backslash escaping a quote and once without, and refuses it if either reading finds a problem. Then each query runs in a transaction that is always rolled back, so even a query that got past the check can't keep a change. On Postgres, the session and the transaction are also read-only, so the server refuses a write itself. Your measures' `expr` is part of the query, so it's checked too.

**KQL gets its own guard, stricter still.** On a Fabric Eventhouse, Azure Data Explorer or Log Analytics, a query is refused if it starts with a dot (a control command), has a `set` or any statement but `let` before the query, has more than one query, reads from outside the database with `externaldata`, `external_table` or `cluster()`, or calls an `evaluate` plugin that isn't on a list of plugins that only work on the query's own rows. `http_request`, `sql_request`, `python` and `r` are never on it. Characters outside plain ASCII are refused outside strings and comments, so a lookalike dot can't hide a command. Every query is then sent with Kusto's `request_readonly` and `request_readonly_hardline` request properties and the `x-ms-readonly` header, which make Kusto refuse a write and turn off plugins itself. Discovery sends only four `.show` commands it writes itself: the database schema, functions, materialized views and queries. See [KQL](/docs/kql).

**Files are read by DuckDB, locked to their folders.** For CSV, Parquet and Excel files, the same `SELECT` check applies, so `COPY`, `ATTACH` and `INSTALL` are refused. Each query then runs in a new `duckdb` with an in-memory database. Before the query, Countermark limits DuckDB to the folders of the files you list, turns off its other file and network access, and locks those settings, so even a query that got past the check can't read other files or turn the limit off.

**The Fabric client refuses anything but reads.** Before any request to Fabric or Power BI is sent, the client checks it. Only GET requests pass, plus POST to the two read endpoints: `getDefinition`, which returns an item's definition and changes nothing, and `executeQueries`, which runs a DAX query. Anything else is refused: "countermark only reads from Fabric, so it refused to send" the request.

**Every HTTP call is listed and reviewed.** A test in the CLI finds every HTTP call in its code and compares it with a list that says, for each call, why it only reads. A new call, or a call with a different method or path, fails the test until someone has checked it and added it to the list. The list and the query check are open source, in the CLI's [`internal/readonly`](https://github.com/countermark-dev/countermark/tree/main/internal/readonly) package.

**Sign-in asks for read permissions.** On Microsoft Fabric, the API that reads an agent's or a semantic model's definition asks for a write permission, `Item.ReadWrite.All` or `SemanticModel.ReadWrite.All`, even just to read. Countermark asks for it only with your OK, says why first, uses it only to read definitions, and goes on without it if you say no. To never be asked, run `countermark init --no-discovery` and name your sources and measures yourself. Your platform's page lists every permission Countermark asks for.

## What it writes on your machine

Countermark writes only to your own disk:

- In your project: `countermark.yaml`, `tests/countermark.tests.yaml`, runs in `.countermark/`, and the reports and badge you ask for.
- In your user folders: saved sign-ins, encrypted with a key in your OS keychain, demo runs, and the usage data setting. See [Install](/docs/install#uninstall) for where they are.

## Why it matters

You can point Countermark at a production workspace without worrying that a test run will change it. The worst a run can do is ask your agent questions, which costs what a user's questions cost. Because the rule is in the code and checked by tests, it doesn't depend on anyone remembering it.

## Related pages

- [Privacy and what leaves your machine](/docs/privacy): what Countermark sends, and where.
- [Security](/docs/security): sign-in, secrets, logs and how to report a problem.
- [Microsoft Fabric and Power BI](/docs/fabric): every permission Countermark asks for on Fabric.
- [Use a service principal](/docs/service-principal): run in CI with an identity you control.
