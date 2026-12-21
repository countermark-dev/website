---
platform: kql
kind: reference
title: KQL
description: Fabric Eventhouse and KQL databases, Azure Data Explorer and Azure Monitor Log Analytics, as right answers for an agent you built, with a read-only guard written for KQL.
---

Countermark can work out right answers in KQL, on a Fabric Eventhouse or KQL database, an Azure Data Explorer cluster, or an Azure Monitor Log Analytics workspace. It's for an agent you built over one of them, usually an [HTTP](/docs/http) or [MCP](/docs/mcp) agent. You list the measures, or let [discovery](/docs/discover) find them. Countermark calls the services' documented REST APIs directly, with nothing else to install.

## Prerequisites

- A KQL database (an Eventhouse's database in Fabric, or a database in Azure Data Explorer), or a Log Analytics workspace.
- A Microsoft Entra work or school account with the viewer role on the database, or Log Analytics Reader on the workspace. See [Permissions](#permissions).
- A browser on the machine you run Countermark on, or a device code from another one. The Azure CLI or an app sign-in work too.

## Set up

`init` writes the settings for an agent you built and finds measures with discovery. Give `--data` the query URI with the database after it:

```sh
countermark init --agent http --workspace http://localhost:8000/ask --engine kql --data https://mycluster.westeurope.kusto.windows.net/Sales
```

For a Log Analytics workspace, use `--data loganalytics:<workspace-id>`. With no `--auth`, Countermark signs you in in the browser. `--auth` also takes `azure-cli`, `service-principal` or `env`.

Or write the settings yourself. For an Eventhouse, a KQL database or Azure Data Explorer, name the query URI and the database:

```yaml
sources:
  - auto
engine:
  kql:
    cluster: https://mycluster.westeurope.kusto.windows.net
    database: Sales
    auth: { method: user }
    measures:
      - name: revenue
        expr: sum(Amount)
        table: Orders
        date_column: OrderDate
        fiscal_start_month: 7
        dimensions: [Region, Channel]
```

An Eventhouse's query URI is on its KQL database's details page in Fabric.

For a Log Analytics workspace, name the workspace ID instead:

```yaml
engine:
  kql:
    kind: loganalytics
    workspace: <workspace-id>
    auth: { method: user }
```

| Setting | What it is |
|---|---|
| `kind` | `kusto` (the default) for an Eventhouse, a KQL database or Azure Data Explorer. `loganalytics` for a Log Analytics workspace. |
| `cluster` | `kusto` only. The query URI, starting `https://`. |
| `database` | `kusto` only. The database to read. |
| `workspace` | `loganalytics` only. The workspace ID, a GUID on the workspace's Overview page in the Azure portal. |
| `scope` | `kusto` only, rarely needed. The token scope, when it isn't the one in [Sign-in](#sign-in). |

## Measures

Each measure is one number people ask about, as on the other databases:

| Setting | What it is |
|---|---|
| `name` | How questions name it, like `revenue`. |
| `expr` | One KQL aggregate, like `sum(Amount)`, `count()` or `dcount(CustomerId)`. |
| `table` | One table, materialized view, or stored function with no parameters, written `NetSales()`. |
| `date_column` | The `datetime` column that years, quarters and months filter on. |
| `fiscal_start_month` | Optional. The month your fiscal year starts in. Fiscal 2026 ends in 2026. |
| `dimensions` | Optional. Columns that questions filter and rank by. |
| `filter` | Optional. One KQL condition every row must meet, like `Status != "Cancelled"`. |
| `unit` | Optional. `currency`, `count`, `percent` or `number`. |
| `calendar` | Optional. A retail calendar table for fiscal periods and weeks. Discovery writes it. See [Fiscal calendars](/docs/discover#fiscal-calendars). |

Names that aren't plain words are quoted as `['Order Date']` in the queries Countermark writes. With measures, right answers are grade A, or B for a measure discovery found with evidence. Without measures, Countermark asks about the tables: row counts, sums and distinct counts, grade C, shown but not scored.

Each question becomes one pipeline. These are from Countermark's unit tests of the KQL engine:

```kusto
Orders | where OrderDate >= datetime(2025-01-01) and OrderDate < datetime(2025-04-01) | summarize v = count()
```

```kusto
Orders | where OrderDate >= datetime(2024-01-01) and OrderDate < datetime(2025-01-01) | where isnotempty(Region) | summarize v = count() by k = tostring(Region) | sort by v desc nulls last, k asc | take 3
```

A ranked list sorts by value, then by name, so ties always come back in the same order.

## Sign-in

Countermark signs in with Microsoft Entra, with the same settings as [Fabric](/docs/sign-in).

| `auth.method` | Who signs in |
|---|---|
| `user` (the default) | You, in the browser, with Countermark's own app. On a machine with no browser, or with `--device-code`, you get a code to enter on another device. |
| `azure-cli` | You, through the Azure CLI. Run `az login` first. |
| `service-principal` | An app, with `tenant`, `client_id`, and a secret or certificate. |
| `env` | An app, from `AZURE_TENANT_ID`, `AZURE_CLIENT_ID` and `AZURE_CLIENT_SECRET`. |

Browser sign-in works as it does for Fabric: the sign-in is saved, encrypted, for the next run, `auth.tenant` names your directory, and `countermark auth signout` forgets it. It asks only for a delegated read permission, never a write one:

| Kind | Permission | Token scope |
|---|---|---|
| `kusto` | `user_impersonation` on Azure Data Explorer | `https://kusto.kusto.windows.net/user_impersonation`. It works on every cluster and Eventhouse on a `kusto.windows.net`, `kusto.fabric.microsoft.com` or `kusto.azuresynapse.net` address. For any other address, Countermark asks for the cluster's own, like `https://<cluster>/user_impersonation`. |
| `loganalytics` | `Data.Read` on Log Analytics API | `https://api.loganalytics.io/Data.Read` |

The Azure CLI and app sign-ins ask for `https://kusto.kusto.windows.net/.default` or `https://api.loganalytics.io/.default`. A CI job can't sign in as a person: use `azure-cli` with a federated credential, `service-principal` or `env` there. `countermark ci init` says so.

### When your directory needs an admin

Some directories don't let people consent to an app themselves. Then the sign-in stops, and `doctor` says what to ask an admin for: admin consent for the Countermark app, client ID `442b8782-aad0-464a-85e5-f3ec62769dd1`, for the permission above. The admin can grant it on this page, with your directory ID in place of `<directory ID>`:

```text
https://login.microsoftonline.com/<directory ID>/v2.0/adminconsent?client_id=442b8782-aad0-464a-85e5-f3ec62769dd1&scope=https://kusto.kusto.windows.net/user_impersonation&redirect_uri=http://localhost
```

For Log Analytics, the scope is `https://api.loganalytics.io/Data.Read`. Consent lets the app sign you in; it doesn't give access to data. You still need the role in [Permissions](#permissions). Until an admin consents, sign in with `azure-cli`.

## The read-only guard

KQL has control commands, plugins that call out to other services, and ways to read data from outside the database. Countermark's KQL guard is stricter than its SQL one. It refuses, before anything is sent:

- any control command: a statement starting with a dot, after any spaces or comments;
- `set`, `declare`, `alias`, `restrict` and `pattern` statements. Only `let` may come before the query;
- more than one query, separated by `;`;
- `externaldata` and `external_table`, which read from outside the database, and `cluster()`, which reads another cluster;
- `evaluate` with any plugin not on a list of plugins that only work on the query's own rows. `http_request`, `http_request_post`, `sql_request`, `cosmosdb_sql_request`, `python` and `r` are never on it, and nor is any plugin it doesn't know;
- characters outside plain ASCII anywhere but inside strings and comments, so a lookalike dot or an invisible character can't hide a command.

Words inside strings and comments don't count: `where Note == "evaluate http_request"` is allowed. A `let` that hides a refused call is refused like the call.

Every query is also sent with the request properties `request_readonly` and `request_readonly_hardline`, and the `x-ms-readonly` header, so Kusto itself refuses a write and turns off anything that isn't strictly read-only. A query can't change them with `set`. The measures' `expr` and `filter` are part of each query, so they pass the guard too, and so does the agent's own KQL when Countermark runs it to explain a miss.

Discovery sends only these commands, which it writes itself, never text from `countermark.yaml`, an agent or a person:

- `.show database ['<database>'] schema as json`
- `.show functions`
- `.show materialized-views`
- `.show queries`

See [Read-only by design](/docs/read-only).

## Discovery

`countermark discover` reads:

| Source | What it reads |
|---|---|
| Kusto | Tables, materialized views and their columns from the database schema, a row count for each, stored functions with no parameters, materialized view queries, and the completed queries `.show queries` shows the sign-in. Every user sees their own; a database admin sees everyone's. Countermark's own queries are left out. |
| Log Analytics | Tables, columns and saved functions from the workspace's metadata, and row counts. In a workspace with more than 50 tables, only the tables a saved function names are counted. A workspace keeps no history Countermark can read. |

It reads `summarize` patterns from KQL: the table or function, `where` filters, the aggregate, `by` columns and `bin()` on the date. `countif(c)` is read as a count where `c`, and `sumif(x, c)` as a sum of `x` where `c`. A `lookup`, or a `join` that names `kind=inner` or `kind=leftouter`, counts only when the joined table's key is unique, after any filter on it. `ago()` and `now()` are read as the slice a person chose, not part of the definition. It skips, and counts, anything it can't read with certainty: text operators like `has`, `contains` and `=~`, `take` or `extend` before `summarize`, KQL's default join kind, and plugins. It proposes in KQL, with the same grades, alternatives, ambiguous outcome and refusal of private columns as on SQL databases. See [Find measures with discovery](/docs/discover).

Discovery also reads a retail calendar table, with 4-4-5, 4-5-4 or 5-4-4 periods and 53-week years, as it does on the SQL databases, and writes `calendar:` on each measure that uses it. A question about a fiscal period keeps the rows whose day the calendar puts in that period. See [Fiscal calendars](/docs/discover#fiscal-calendars).

## Questions from query history

`gen --from-history` takes questions from `.show queries` on Azure Data Explorer and Fabric Eventhouse, read as KQL. That lists the queries your own sign-in ran, unless it's a database admin or monitor, so history covers only those. `gen` says so once per run. Log Analytics keeps no history Countermark can read, so there `--from-history` gives no questions. See [gen](/docs/commands/gen).

## Run your first test

```sh
countermark doctor
```

`doctor` checks the sign-in and, for browser sign-in, the app's read permission, then the connection, which of discovery's `.show` commands the sign-in may send, the read-only properties, and each measure.
This is its output in a test run, from the integration test against the Kusto emulator in CI, which has no sign-in:

```text
Right answers from: engine: kql
Signed in to Microsoft Entra: no sign-in: the Kusto emulator on this machine has none
Connected to Kusto: http://127.0.0.1:8080, database NetDefaultDB, with Microsoft Entra (azure-cli)
Read-only: every query is checked by Countermark's KQL guard and sent with request_readonly, request_readonly_hardline and x-ms-readonly
Database schema readable: .show database schema
Definitions and history readable: .show functions, .show materialized-views, .show queries
Measure revenue: orders, dates 2024-01-01 to 2026-12-14
Measure orders: orders, dates 2024-01-01 to 2026-12-14
```

Then:

```sh
countermark gen --max 40
countermark run --repeat 3
```

## What's read

Only aggregates come back: one number, or a short ranked list, per question, plus the dates each measure covers. Rows stay in the database, and the right answers stay on your machine, in the tests file.

## Permissions

| Role | Where | Why | Read-only? |
|---|---|---|---|
| Viewer (Database Viewer in Azure Data Explorer, Viewer on the KQL database in Fabric) | The database | To run queries and read the schema, functions and materialized views | Yes |
| Log Analytics Reader | The workspace | To run queries and read the metadata | Yes |

With browser sign-in, the Countermark app also needs the delegated permission in [Sign-in](#sign-in): `user_impersonation` on Azure Data Explorer, or `Data.Read` on Log Analytics API. You consent to it when you first sign in, or an admin does for the whole directory.

## Limitations

- Public preview. Tested in CI against the Kusto emulator, and against a fake Log Analytics server built from the documented request and response shapes. Not yet run against a real cluster, Eventhouse or workspace.
- One table, materialized view or function per measure. A join comes from discovery, or write it in a function.
- Discovery skips KQL it can't read with certainty, and says how many queries it skipped and why.
- A fiscal year is named by the year it ends in.

## Related pages

- [Sources of truth](/docs/sources): every source and what its grade means.
- [countermark.yaml](/docs/config#kql): the settings, with an example.
- [Find measures with discovery](/docs/discover).
- [Read-only by design](/docs/read-only).
- [Release stages](/docs/release-stages): what the stage under the title means.
