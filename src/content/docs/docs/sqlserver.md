---
platform: sqlserver
kind: reference
title: SQL Server and Azure SQL
description: Measures you list in countermark.yaml, worked out on SQL Server or Azure SQL, as right answers for an agent you built.
---

Countermark can work out right answers on SQL Server or Azure SQL, from measures you list in `countermark.yaml`. It's for an agent you built over the database, usually an [HTTP](/docs/http) or [MCP](/docs/mcp) agent.

## Prerequisites

- A sign-in that can read the tables your measures use: a SQL login, or a Microsoft Entra account or service principal with a user in the database. The `db_datareader` role is enough.
- For Azure SQL, your IP address in the server's firewall rules.
- The measures you want questions about, written in T-SQL. See [Measures](#measures).

## Set up

Name SQL Server under `engine:` in `countermark.yaml`, next to your agent:

```yaml
sources:
  - auto
engine:
  sqlserver:
    server: sales.database.windows.net   # host, host:port or host\instance
    database: Sales
    auth: { method: azure-cli }           # or password, user, service-principal, env
    measures:
      - name: revenue
        expr: SUM(amount)
        table: sales.orders
        date_column: order_date
        fiscal_start_month: 7
        dimensions: [region, channel, category]
      - name: orders
        expr: COUNT(*)
        table: sales.orders
        date_column: order_date
        fiscal_start_month: 7
        dimensions: [region, channel, category]
```

`countermark init --agent http --workspace http://localhost:8000/ask --engine sqlserver --data <server>/<database>` writes the `engine:` part for you. With `--auth password`, it writes the user and password as `${SQLSERVER_USER}` and `${SQLSERVER_PASSWORD}`. Once it can sign in, init connects and proposes measures with [discovery](/docs/discover). Without `--data`, add your server, database and measures yourself.

For a SQL Server on your own network with its own certificate, add `trust_server_certificate: true`. To turn encryption off for a server that doesn't support it, set `encrypt: false`. The default is `true`.

## Measures

Each measure is one number people ask about:

| Setting | What it is |
|---|---|
| `name` | How questions name it, like `revenue` or `units_sold`. |
| `expr` | One aggregate in T-SQL, like `SUM(amount)` or `SUM(amount) / NULLIF(COUNT(*), 0)`. |
| `table` | One table or view, with its schema, like `sales.orders`. To use more than one table, join them in a view. |
| `date_column` | The date or time column that years, quarters and months filter on. |
| `fiscal_start_month` | Optional. The month your fiscal year starts in. Fiscal 2026 ends in 2026. |
| `dimensions` | Optional. Columns of the same table that questions filter and rank by. |
| `unit` | Optional. `currency`, `count`, `percent` or `number`. Guessed from the name when left out. |

With measures, right answers get grade A and count in the score. Without them, Countermark asks about the tables it can see: row counts, sums and distinct counts, grade C, shown in the report but not scored. To limit table mode to one schema or table, use `- tables: sales` under `sources:` instead of `- auto`.

Countermark writes questions about each measure's total for a year, a fiscal quarter, the last quarter and the last month, filtered by a dimension, the top 3 values of a dimension, and the change from one year to the next.

## Run your first test

Start your agent, then check everything is ready:

```sh
countermark doctor
```

You'll see something like this, from our live test on Azure SQL:

```text
  [ok] Agent answers                           asked "What data can you answer questions about?", got "I can answer questions about the shop's sales data, including orders with detail..."
  [ok] Right answers from                      engine: sqlserver
  [ok] Signed in to Microsoft Entra            auth.method azure-cli
  [ok] Connected to SQL Server                 sales.database.windows.net, database shop, with Microsoft Entra (azure-cli)
  [ok] Measure revenue                         sales.orders, dates 2024-01-01 to 2026-12-15
  [ok] Measure orders                          sales.orders, dates 2024-01-01 to 2026-12-15
  [ok] Measure units_sold                      sales.orders, dates 2024-01-01 to 2026-12-15
  [ok] Measure average_order_value             sales.orders, dates 2024-01-01 to 2026-12-15

  8 ready
```

`doctor` checks the sign-in, the connection, that each measure's table has its date column and dimensions, and runs each measure once over the whole table. Then write the tests and run them:

```sh
countermark gen --max 40
countermark run --repeat 3
```

## What Countermark sends

Every query is one SELECT. Countermark checks it before it's sent and refuses anything else, including `SELECT ... INTO`, more than one statement, and anything that writes or changes settings. Each query runs in a transaction that is rolled back, so nothing it sends can keep a change. This is the right answer to "How many orders did we have in Q3 of fiscal 2025?" from the live test:

```sql
SELECT COUNT(*) AS v FROM [sales].[orders] WHERE [order_date] >= '2025-01-01' AND [order_date] < '2025-04-01'
```

The rows stay on your machine. Countermark keeps only the right answers, in the tests file. See [Read-only by design](/docs/read-only).

## Sign-in options

| Method | When to use it | Setup |
|---|---|---|
| `password` | A SQL login, on SQL Server or Azure SQL | `auth: { method: password, user: countermark_reader, password: ${SQLSERVER_PASSWORD} }`. The password can only be a `${NAME}` reference. |
| `azure-cli` | Azure SQL, on your machine | Run `az login` first. |
| `user` | Azure SQL, signing in in the browser | Nothing more. Add `tenant:` for a personal Microsoft account or a guest account. |
| `service-principal` | Azure SQL in CI | `tenant`, `client_id`, and `client_secret: ${AZURE_CLIENT_SECRET}` or `certificate`. |
| `env` | Azure SQL in CI, with the usual variables | Set `AZURE_TENANT_ID`, `AZURE_CLIENT_ID` and `AZURE_CLIENT_SECRET`. |

With Microsoft Entra, the account or service principal needs a user in the database: `CREATE USER [name] FROM EXTERNAL PROVIDER`, then `ALTER ROLE db_datareader ADD MEMBER [name]`.

## CI setup

Use `password` with the password in a CI secret, or `service-principal` for Azure SQL. Then run `countermark doctor --ci` once to check the run can sign in with nobody there. See [GitHub Actions](/docs/github-actions).

## Permissions

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| `CONNECT` to the database | To sign in | Yes |
| `SELECT` on each measure's table or view | To work out right answers | Yes |
| `SELECT` on the tables, for table mode | To list them and count their rows | Yes |

## Cost

Countermark adds no charge of its own. Its queries are aggregates over each measure's table, so they cost what any query costs on your database. In our live test on December 19, 2026, `gen` worked out 40 right answers in 53 seconds on a Basic tier Azure SQL database with 10,943 rows.

## Limitations

- You list the measures. Countermark doesn't read a semantic model from SQL Server.
- One table or view per measure. Join tables in a view.
- A fiscal year is named by the year it ends in.
- Checked on Azure SQL, signed in with the Azure CLI. SQL Server 2022 is tested in CI, with a SQL login.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Connected to SQL Server` fails with `Login failed for user` | Wrong user or password, or the Entra account has no user in the database | Check `auth.user` and the variable. With Entra, run `CREATE USER [name] FROM EXTERNAL PROVIDER` in the database. |
| `Connected to SQL Server` says Countermark couldn't reach the server | A firewall, or the wrong server or port | For Azure SQL, add your IP address to the server's firewall rules. |
| `Measure revenue` fails with `Invalid column name` | A dimension or the date column isn't in the table | Check `date_column` and `dimensions` against the table's columns. |
| `Tables readable` warns about table mode | There are no measures in `countermark.yaml` | Add measures for scored answers. See [Measures](#measures). |

Every message `doctor` can show is on the [Messages](/docs/messages) page.

## Related pages

- [Sources of truth](/docs/sources): every source and what its grade means.
- [countermark.yaml](/docs/config#measures): every measure setting, with an example.
- [HTTP agents](/docs/http): test an agent you built over HTTP.
- [Read-only by design](/docs/read-only): how Countermark makes sure it only reads.
- [Release stages](/docs/release-stages): what the stage under the title means.
