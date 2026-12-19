---
platform: postgres
kind: reference
title: Postgres
description: Measures you list in countermark.yaml, worked out on PostgreSQL, as right answers for an agent you built.
---

Countermark can work out right answers on PostgreSQL, from measures you list in `countermark.yaml`. It's for an agent you built over the database, usually an [HTTP](/docs/http) or [MCP](/docs/mcp) agent. It uses the standard PostgreSQL connection, with nothing to install on the server.

## Prerequisites

- A role that can read the tables your measures use. `GRANT SELECT` on them is enough, or the built-in `pg_read_all_data` role.
- For a cloud server, your IP address in its firewall rules.
- The measures you want questions about, written in PostgreSQL's SQL. See [Measures](#measures).

## Set up

Name Postgres under `engine:` in `countermark.yaml`, next to your agent:

```yaml
sources:
  - auto
engine:
  postgres:
    host: sales.postgres.database.azure.com
    database: shop
    sslmode: require
    auth: { method: password, user: countermark_reader, password: ${PGPASSWORD} }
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

`countermark init --agent http --workspace http://localhost:8000/ask --engine postgres --data <host>/<database> --auth password` writes the `engine:` part for you, with the user and password as `${PGUSER}` and `${PGPASSWORD}`. With both set, init connects and proposes measures with [discovery](/docs/discover). Without `--data`, add your host, database, sign-in and measures yourself.

`port` is 5432 unless you set it. `sslmode` is `prefer` unless you set it: `require` encrypts the connection, and `verify-full` also checks the server's certificate. Most cloud servers need at least `require`.

## Measures

Each measure is one number people ask about:

| Setting | What it is |
|---|---|
| `name` | How questions name it, like `revenue` or `units_sold`. |
| `expr` | One aggregate in PostgreSQL's SQL, like `SUM(amount)` or `SUM(amount) / NULLIF(COUNT(*), 0)`. |
| `table` | One table or view. Tables outside the `public` schema need the schema, like `sales.orders`. To use more than one table, join them in a view. |
| `date_column` | The date or time column that years, quarters and months filter on. |
| `fiscal_start_month` | Optional. The month your fiscal year starts in. Fiscal 2026 ends in 2026. |
| `dimensions` | Optional. Columns of the same table that questions filter and rank by. |
| `unit` | Optional. `currency`, `count`, `percent` or `number`. Guessed from the name when left out. |

With measures, right answers get grade A and count in the score. Without them, Countermark asks about the tables the role can see: row counts, sums and distinct counts, grade C, shown in the report but not scored. To limit table mode to one schema or table, use `- tables: sales` under `sources:` instead of `- auto`.

Countermark writes questions about each measure's total for a year, a fiscal quarter, the last quarter and the last month, filtered by a dimension, the top 3 values of a dimension, and the change from one year to the next.

## Run your first test

Start your agent, then check everything is ready:

```sh
countermark doctor
```

You'll see something like this, from our live test on Azure Database for PostgreSQL:

```text
  [ok] Right answers from                      engine: postgres
  [ok] Signed in to Microsoft Entra            auth.method azure-cli
  [ok] Connected to Postgres                   sales.postgres.database.azure.com, database shop, as your Entra user, with Microsoft Entra (azure-cli)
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

Every query is one SELECT. Countermark checks it before it's sent and refuses anything else, including `SELECT ... INTO`, more than one statement, and functions that read server files or change settings, like `pg_read_file` and `set_config`. The session is read-only, and each query runs in a read-only transaction that is rolled back, so the server itself refuses a write even if one got past the check. This is the right answer to "How many orders did we have in Q3 of fiscal 2025?" from the live test:

```sql
SELECT COUNT(*) AS v FROM "sales"."orders" WHERE "order_date" >= DATE '2025-01-01' AND "order_date" < DATE '2025-04-01'
```

The rows stay on your machine. Countermark keeps only the right answers, in the tests file. See [Read-only by design](/docs/read-only).

## Sign-in options

| Method | When to use it | Setup |
|---|---|---|
| `password` | Any PostgreSQL server | `auth: { method: password, user: countermark_reader, password: ${PGPASSWORD} }`. The password can only be a `${NAME}` reference. |
| `azure-cli` | Azure Database for PostgreSQL, on your machine | Run `az login` first. Set `user` to your Microsoft Entra user name. |
| `service-principal` | Azure Database for PostgreSQL in CI | `tenant`, `client_id`, and `client_secret: ${AZURE_CLIENT_SECRET}` or `certificate`. Set `user` to the service principal's name in the server. |
| `env` | Azure Database for PostgreSQL in CI, with the usual variables | Set `AZURE_TENANT_ID`, `AZURE_CLIENT_ID` and `AZURE_CLIENT_SECRET`. |

With Microsoft Entra, the server needs Entra sign-in turned on, and the user or service principal needs a role on it. An Entra admin creates one with `SELECT * FROM pgaadauth_create_principal('name', false, false);`, then grants it read access.

## CI setup

Use `password` with the password in a CI secret, or `service-principal` for Azure Database for PostgreSQL. Then run `countermark doctor --ci` once to check the run can sign in with nobody there. See [GitHub Actions](/docs/github-actions).

## Permissions

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| `CONNECT` on the database | To sign in | Yes |
| `USAGE` on each schema, and `SELECT` on each measure's table or view | To work out right answers | Yes |
| `SELECT` on the tables, for table mode | To list them and count their rows | Yes |

## Cost

Countermark adds no charge of its own. Its queries are aggregates over each measure's table, so they cost what any query costs on your server. In our live test on December 19, 2026, `gen` worked out 40 right answers in 1 minute 47 seconds on a Burstable B1ms Azure Database for PostgreSQL server with 10,943 rows.

## Limitations

- You list the measures. Countermark doesn't read a semantic model from Postgres.
- One table or view per measure. Join tables in a view.
- A fiscal year is named by the year it ends in.
- Microsoft Entra sign-in works with the Azure CLI, a service principal or env, not by signing in in the browser.
- Checked on Azure Database for PostgreSQL 17, signed in with the Azure CLI. PostgreSQL 17 is tested in CI, with a password.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Connected to Postgres` fails with `password authentication failed` | Wrong user or password, or the Entra user has no role on the server | Check `auth.user` and the variable. With Entra, create the role with `pgaadauth_create_principal`. |
| `Connected to Postgres` says Countermark couldn't reach the server | A firewall, or the wrong host or port | Add your IP address to the server's firewall rules. |
| `Connected to Postgres` says the server needs an encrypted connection | `sslmode` is `disable` or `allow` on a server that requires TLS | Set `sslmode: require`. |
| `Measure revenue` fails with `column ... does not exist` | A dimension or the date column isn't in the table | Check `date_column` and `dimensions` against the table's columns. |
| `Tables readable` warns about table mode | There are no measures in `countermark.yaml` | Add measures for scored answers. See [Measures](#measures). |

Every message `doctor` can show is on the [Messages](/docs/messages) page.

## Related pages

- [Sources of truth](/docs/sources): every source and what its grade means.
- [countermark.yaml](/docs/config#measures): every measure setting, with an example.
- [HTTP agents](/docs/http): test an agent you built over HTTP.
- [Read-only by design](/docs/read-only): how Countermark makes sure it only reads.
- [Release stages](/docs/release-stages): what the stage under the title means.
