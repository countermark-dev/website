---
kind: reference
title: Databricks AI/BI dashboards
description: Use a Databricks AI/BI dashboard as a source of truth. Which widgets become questions, which are skipped and why, what is read, and the permissions it needs.
---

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

The question uses the dashboard's own names: the widget's title, the field's display name, and the filter's values. For the query above: "What was the total amount in West?". A field with no display name is named from its column the way people say it: a short table prefix is dropped and run-together words are split, so `o_orderpriority` is "order priority". A filter saved at a short code, like `F`, names its field: "How many finished orders were there with order status F?".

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
| The Workspace access entitlement, for a service principal | Without it, reading a dashboard returns 403 even with Can View. Databricks SQL access alone isn't enough | Yes |
| Can Use on the SQL warehouse | Runs the dataset SQL | Yes |
| `SELECT` on the tables the datasets read, and `USE CATALOG` and `USE SCHEMA` above them | The dataset SQL runs as you, not as the dashboard's owner | Yes |

`doctor` checks each one. If the dashboard can't be read, its fix says to ask the owner to share it with you.

## Example output

:::note
A live run on a test workspace, December 20, 2026. The dashboard is a small sample on `samples.tpch.orders`, the TPC-H data Databricks provides in every workspace, with 8 widgets on two pages. The output is from Countermark's live test, which reads the dashboard and works out each right answer on the SQL warehouse. It asks Genie nothing.
:::

Each line is the evidence, the question, and the right answer with its unit:

```text
6 tests; 2 widgets skipped: no number to ask about (1), parameter with no saved value (1)
Dashboard "Countermark sample", page "Overview", widget "Total order value" | What was the total order value? | 1133439215246.25 (number)
Dashboard "Countermark sample", page "Overview", widget "Number of orders" | How many orders were there? | 7500000 (count)
Dashboard "Countermark sample", page "Overview", widget "Customers" | How many customers were there? | 499989 (count)
Dashboard "Countermark sample", page "Overview", widget "Order value by priority" | Which 3 priorities had the highest total price? | 1-URGENT, 4-NOT SPECIFIED, 2-HIGH (list)
Dashboard "Countermark sample", page "Overview", widget "Order value by month" | Which 3 months had the highest total price? | 1993-07, 1995-01, 1993-01 (list)
Dashboard "Countermark sample", page "Finished orders", widget "Finished orders" | How many finished orders were there with order status F? | 3654501 (count)
```

The two skipped widgets are a text box, and a counter whose dataset has a `:priority` parameter with no saved value. "Finished orders" sits under a status filter saved at `F`, so its SQL keeps only those orders.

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
