---
kind: reference
title: Databricks AI/BI dashboards
description: Use a Databricks AI/BI dashboard as a source of truth. Which widgets become questions, which are skipped and why, what is read, and the permissions it needs.
---

:::note
Dashboards as a source are in Public preview, from Countermark 0.4.0. They're built from the documented Lakeview API and tested against a fake workspace, not yet against a real one.
:::

An AI/BI dashboard (once called a Lakeview dashboard) holds numbers people already check: total amount this year, orders in the West, the top categories. Countermark reads a dashboard, turns each widget that shows a number into a question in the dashboard's own words, and works out the right answer by running the widget's own dataset SQL on your SQL warehouse. Then it asks your agent the same question.

It works for a Genie space and for an agent you built with Databricks under `engine:`.

## Settings

Add the dashboard under `sources` in `countermark.yaml`:

```yaml
sources:
  - dashboard: 01ef0a1b2c3d4e5f60718293a4b5c6d7
```

The ID is the part after `/dashboardsv3/` in the dashboard's address. The whole address works too. Or add it when you run `init`:

```sh
countermark init --agent genie:"Sales Genie" --workspace https://adb-1234567890123456.7.azuredatabricks.net \
  --source dashboard=01ef0a1b2c3d4e5f60718293a4b5c6d7
```

| Key | What it does | Example |
|---|---|---|
| `dashboard` | The dashboard's ID, or its address | `dashboard: 01ef0a1b2c3d4e5f60718293a4b5c6d7` |
| `pages` | Only these pages, by name. Leave it out for every page | `pages: [Overview, By year]` |
| `widgets` | Only these widgets, by title or name. Leave it out for every widget | `widgets: [Total amount]` |

The SQL runs on the agent's SQL warehouse: the Genie space's, `agent.warehouse` if you set it, or `engine.databricks.warehouse` for an agent you built. Sign-in is the same as for [Databricks Genie](/docs/databricks#sign-in-options).

## What is read

Countermark only reads. It reads the dashboard's draft, which is what you see when you edit it, with one call:

| Call | What it reads |
|---|---|
| `GET /api/2.0/lakeview/dashboards/{dashboard_id}` | The dashboard's name and its definition: datasets with their SQL and parameters, pages, and widgets with their fields and filters |
| `POST /api/2.0/sql/statements` | One `SELECT * FROM (<dataset SQL>) AS d LIMIT 0` per dataset, to learn its columns without reading rows. Then one `SELECT` per question |
| `GET /api/2.0/sql/warehouses/{id}` | The warehouse's state, for `doctor` |

Every statement passes the [read-only guard](/docs/read-only) first, in its strict form: one `SELECT`, nothing that writes. A dataset whose SQL could write is never sent, not even to read its columns. Nothing is published, and the dashboard isn't changed.

## How a widget becomes a question

Each widget has a dataset and a field, like `SUM(amount)`. Countermark wraps the dataset's SQL in a query that aggregates the field the way the widget does, with the dashboard's saved filters:

```sql
SELECT SUM(`amount`) AS v
FROM (
SELECT order_date, region, category, amount, customer_id
FROM main.sales.orders
WHERE status = 'paid'
) AS d
WHERE `region` = 'West'
```

The question uses the dashboard's own names: the widget's title, the field's display name, and the filter's values. For the query above: "What was the total amount in West?".

| Widget | Questions |
|---|---|
| Counter | One question about its number |
| Bar, line, area and pie charts | For each value field, the top 3 members of the category: "Which 3 categories had the highest total amount in West?". Dates cut to a year, month or day are named like 2025, 2025-11 or 2025-11-30 |
| Table, with totals and no grouping | One question per total |
| Table, grouped by one field | The top 3, as for a chart |

Fields it reads: `SUM`, `AVG`, `MIN`, `MAX`, `COUNT` and `COUNT(DISTINCT ...)` of one column, and `COUNT(*)`.

**Filters and parameters.** A filter widget on the page, or on the global filters page, at its saved value goes into the SQL and into the question. A dataset parameter, like `:year`, gets its saved default, or the value a filter widget bound to it is saved at. Each value is checked against its type and written as a literal: a number stays a number, a date becomes `DATE '2025-01-01'`, and text is quoted. A filter set on the widget itself is read when it keeps one value or a list, like `` `region` = 'West' `` or `` `year` IN (2024, 2025) ``.

**Grade.** Every dashboard test is grade B, so it counts in the score. Its evidence names where it came from: `Dashboard "Sales overview", page "Overview", widget "Total amount"`. The evidence is in the test file and in each saved run.

## Which widgets are skipped, and why

A widget whose number can't be worked out exactly gives no question. Countermark skips it rather than guess, and counts it under one of these reasons:

| Reason | What it means |
|---|---|
| SQL fails the read-only check | The dataset's SQL has more than one statement, or a word that writes, like `DELETE`, `INSERT` or `INTO`. It's never sent |
| parameter with no saved value | A dataset parameter has no default, so each viewer picks one and there's no single right answer. A range relative to today, like the last 12 months, counts here too |
| calculation or filter that can't be reproduced exactly | A field with its own calculation, like `SUM(amount) / COUNT(*)`, a chart grouped by week or by a time, a table grouped by two fields, or a filter saved as a date range |
| no number to ask about | Text boxes, images, scatter charts, and tables that list rows rather than totals |
| field the dataset doesn't have | The widget or a filter uses a field that isn't in the dataset's columns |
| dataset query fails on the SQL warehouse | Reading the dataset's columns failed, for example a table you can't read |
| dataset sets its own catalog or schema | The dataset names a default catalog or schema, which a single statement can't set |

`gen` prints the counts after it writes the tests, and `gen --json` lists them under `skipped`. `doctor` shows the same counts for each dashboard.

## Permissions

| Permission | Why | Read-only? |
|---|---|---|
| Can View on the dashboard (`CAN_READ` in the API) | Reads the dashboard's definition | Yes |
| Can Use on the SQL warehouse | Runs the dataset SQL | Yes |
| `SELECT` on the tables the datasets read, and `USE CATALOG` and `USE SCHEMA` above them | The dataset SQL runs as you, not as the dashboard's owner | Yes |

`doctor` checks each one. If the dashboard can't be read, its fix says to ask the owner to share it with you.

## Example output

:::note
A test run against the fake Databricks workspace in the CLI's tests (`TestDashboardIntegration` in `internal/cli`), on December 20, 2026. The dashboard is a fixture with 13 widgets on two pages; the numbers are the fake warehouse's, not real data.
:::

`countermark doctor`:

```text
  [ok] Signed in to Databricks                 auth.method user
  [ok] Genie space found                       Sales Genie
  [ok] SQL warehouse                           Shared, running
  [ok] Dashboard Sales overview                13 widgets read, 7 questions; 6 widgets skipped: no number to ask about (2), SQL fails the read-only check (1), calculation or filter that can't be reproduced exactly (1), field the dataset doesn't have (1), parameter with no saved value (1)
```

`countermark gen`, in plain output:

```text
tests=7 added=7 changed=0 removed=0 failed=0 conflicts=0 file=tests/countermark.tests.yaml
warning: dashboard:Sales overview: 6 widgets skipped: no number to ask about (2), SQL fails the read-only check (1), calculation or filter that can't be reproduced exactly (1), field the dataset doesn't have (1), parameter with no saved value (1)
```

One of the tests it wrote:

```yaml
- id: t-0001
  grade: B
  source: dashboard:Sales overview
  kind: dashboard
  question: What was the total amount in West?
  query_text: |-
    SELECT SUM(`amount`) AS v
    FROM (
    SELECT order_date, region, category, amount, customer_id
    FROM main.sales.orders
    WHERE status = 'paid'
    ) AS d
    WHERE `region` = 'West'
  unit: currency
  expected: 63200.3
  computed_by: Databricks SQL on the space's SQL warehouse
  notes: dashboard widget
  evidence: Dashboard "Sales overview", page "Overview", widget "Total amount"
```

## Limits

- Conditions inside a dataset's own SQL, like `WHERE status = 'paid'`, aren't in the question: the question uses the widget's names. Name widgets so they say what they count, like "Paid amount".
- Only the draft is read, not the published version.
- A chart gives one ranked question per value field. The number for each bar isn't asked on its own.
- Databricks documents `serialized_dashboard` as the format of an exported `.lvdash.json` file, not key by key. Countermark reads the keys exported files use and skips any widget it can't read.
- Each question runs one statement on the warehouse, and counters share one. The warehouse costs money while it runs. See [Keep costs down](/docs/costs).

## Related pages

- [Databricks Genie](/docs/databricks): sign-in, the warehouse and costs.
- [Sources of truth](/docs/sources): every source and its grade.
- [Edge cases](/docs/edge-cases#dashboards): the dashboard cases Countermark is tested against.
- [Read-only by design](/docs/read-only): the guard every statement passes.
- [countermark.yaml](/docs/config): every key.
