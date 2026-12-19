---
platform: bigquery
kind: reference
title: BigQuery
description: Measures you list in countermark.yaml, worked out on Google BigQuery, as right answers for an agent you built.
---

Countermark can work out right answers on Google BigQuery, from measures you list in `countermark.yaml`. It's for an agent you built over BigQuery, usually an [HTTP](/docs/http) or [MCP](/docs/mcp) agent. It talks to BigQuery's REST API directly, with nothing else to install.

## Prerequisites

- A Google Cloud project to run the queries in. The [BigQuery sandbox](https://cloud.google.com/bigquery/docs/sandbox) works, with no card.
- A Google sign-in that can run queries in the project and read the dataset. See [Permissions](#permissions).
- The measures you want questions about, written in GoogleSQL. See [Measures](#measures).

## Set up

Sign in once with the Google Cloud CLI:

```sh
gcloud auth application-default login
```

Then name BigQuery under `engine:` in `countermark.yaml`, next to your agent:

```yaml
sources:
  - auto
engine:
  bigquery:
    project: my-project
    dataset: sales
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

`countermark init --agent http --workspace http://localhost:8000/ask --engine bigquery` writes the `engine:` part for you. Then add your project and measures.

| Setting | What it is |
|---|---|
| `project` | The Google Cloud project that runs the queries, and is billed for them. |
| `dataset` | Optional. The dataset for table names with no dataset, and for table mode. |
| `location` | Optional. Where the dataset is, like `EU` or `europe-west2`, when it isn't in the US. |
| `maximum_bytes_billed` | Optional. The most bytes one query may bill. 1000000000 (1 GB) unless you set it. A query that would bill more doesn't run. |

## Measures

Each measure is one number people ask about:

| Setting | What it is |
|---|---|
| `name` | How questions name it, like `revenue` or `units_sold`. |
| `expr` | One aggregate in GoogleSQL, like `SUM(amount)` or `SAFE_DIVIDE(SUM(amount), COUNT(*))`. |
| `table` | One table or view, written `dataset.table`, or `project.dataset.table` for another project. To use more than one table, join them in a view. |
| `date_column` | The DATE, DATETIME or TIMESTAMP column that years, quarters and months filter on. |
| `fiscal_start_month` | Optional. The month your fiscal year starts in. Fiscal 2026 ends in 2026. |
| `dimensions` | Optional. Columns of the same table that questions filter and rank by. |
| `unit` | Optional. `currency`, `count`, `percent` or `number`. Guessed from the name when left out. |

With measures, right answers get grade A and count in the score. Without them, Countermark asks about the tables in `dataset`: row counts, sums and distinct counts, grade C, shown in the report but not scored.

Countermark writes questions about each measure's total for a year, a fiscal quarter, the last quarter and the last month, filtered by a dimension, the top 3 values of a dimension, and the change from one year to the next.

## Run your first test

Start your agent, then check everything is ready:

```sh
countermark doctor
```

You'll see something like this, from Countermark's own tests against a BigQuery emulator:

```text
  [ok] Right answers from                      engine: bigquery
  [ok] Signed in to Google                     Application Default Credentials
  [ok] Connected to BigQuery                   project test, dataset sales, with Google Application Default Credentials
  [ok] Measure revenue                         sales.orders, dates 2024-01-01 to 2026-12-14
  [ok] Measure orders                          sales.orders, dates 2024-01-01 to 2026-12-14
```

`doctor` checks the Google sign-in, the connection, that each measure's table has its date column and dimensions, and runs each measure once over the whole table. Then write the tests and run them:

```sh
countermark gen --max 40
countermark run --repeat 3
```

## What Countermark sends

Every query is one SELECT. Countermark checks it before it's sent and refuses anything else, including more than one statement. Then it asks BigQuery for a dry run, which costs nothing and runs nothing, and sends the query only if BigQuery says it's a SELECT. The query runs with `maximum_bytes_billed`, so BigQuery refuses one that would bill more. Countermark signs in with the read-only BigQuery scope, so Google refuses a write even if one got past both checks. This is the kind of query it sends, for "How many orders did we have in Q3 of fiscal 2025?":

```sql
SELECT COUNT(*) AS v FROM `sales.orders` WHERE `order_date` >= '2025-01-01' AND `order_date` < '2025-04-01'
```

The rows stay on your machine. Countermark keeps only the right answers, in the tests file. See [Read-only by design](/docs/read-only).

## Sign-in options

Countermark signs in with Google's Application Default Credentials. Leave `auth` out, or write `auth: { method: google }`.

| Where | Setup |
|---|---|
| Your machine | Run `gcloud auth application-default login` once. |
| CI, with a service account key | Set `GOOGLE_APPLICATION_CREDENTIALS` to the key file's path. Keep the key in a CI secret. |
| GitHub Actions, with no key | Use workload identity federation with `google-github-actions/auth`, which sets `GOOGLE_APPLICATION_CREDENTIALS` for the steps after it. |
| On Google Cloud | Nothing. Countermark uses the machine's service account. |

## CI setup

Sign in with workload identity federation or a service account key, as above. Then run `countermark doctor --ci` once to check the run can sign in with nobody there. See [GitHub Actions](/docs/github-actions).

## Permissions

| Role | Where | Why Countermark needs it | Read-only? |
|---|---|---|---|
| BigQuery Job User | The project in `project` | To run queries, and dry runs | Yes, Countermark only runs SELECTs |
| BigQuery Data Viewer | The dataset, or each measure's table or view | To work out right answers, and list tables for table mode | Yes |

## Cost

Countermark adds no charge of its own. BigQuery bills queries by the bytes they read, and the first 1 TB each month is free, in the sandbox too. Countermark's queries are aggregates over each measure's columns, and `maximum_bytes_billed` caps each one at 1 GB unless you set it. To read less, point a measure at a smaller table or view, or a partitioned table.

## Limitations

- You list the measures. Countermark doesn't read a semantic model from BigQuery.
- One table or view per measure. Join tables in a view.
- A fiscal year is named by the year it ends in.
- It signs in only with Application Default Credentials.
- Tested in CI against a BigQuery emulator. Not yet checked live.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Signed in to Google` fails | No Application Default Credentials on this machine | Run `gcloud auth application-default login`, or set `GOOGLE_APPLICATION_CREDENTIALS`. |
| A check fails with `accessDenied` | The sign-in can't run queries in the project, or can't read the table | Give it BigQuery Job User on the project and BigQuery Data Viewer on the dataset. |
| A check fails with `notFound` | The project, dataset or table doesn't exist, or the sign-in can't see it | Check `project`, and write the table as `dataset.table`. Set `location` if the dataset isn't in the US. |
| `Measure revenue` fails with `invalidQuery` | A dimension or the date column isn't in the table | Check `date_column` and `dimensions` against the table's columns. |
| A check fails with `bytesBilledLimitExceeded` | The query would bill more than `maximum_bytes_billed` | Raise `maximum_bytes_billed`, or point the measure at a smaller table or view. |
| `Tables readable` warns about table mode | There are no measures in `countermark.yaml` | Add measures for scored answers. See [Measures](#measures). |

Every message `doctor` can show is on the [Messages](/docs/messages) page.

## Related pages

- [Sources of truth](/docs/sources): every source and what its grade means.
- [countermark.yaml](/docs/config#measures): every measure setting, with an example.
- [HTTP agents](/docs/http): test an agent you built over HTTP.
- [Read-only by design](/docs/read-only): how Countermark makes sure it only reads.
- [Release stages](/docs/release-stages): what the stage under the title means.
