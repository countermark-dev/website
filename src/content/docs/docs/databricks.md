---
title: Databricks Genie
description: Test a Genie space against its own metric views, example SQL and tables.
---

<div class="status" role="note"><p><span class="badge ok">Tested live</span> Run against a real Genie space over a metric view on Azure Databricks, with the run on record: signed in as a user, and in the GitHub Action as a Microsoft Entra ID service principal.</p></div>

Countermark asks a Genie space questions and checks each answer against the space's own sources of truth:

| Source | Grade | How the right answer is worked out |
|---|---|---|
| Example SQL and benchmarks in the space | A | Each query is run as written on the space's SQL warehouse |
| Metric views | A | Countermark writes the SQL from the view's measures, fields and date, with `MEASURE()` |
| Tables | C | Row counts, sums and distinct counts. Shown, not scored |
| Question files | B | Your own questions and answers |

Example SQL with parameters can't be checked: it has no single answer. `doctor` says how many there are.

## Before you start

You need:

1. **CAN VIEW on the Genie space**, to ask it questions, and SELECT on the tables and metric views it uses.
2. **CAN USE on the space's SQL warehouse**, to work out the right answers.
3. **Optional: CAN EDIT on the space**, so Countermark can read its example SQL, benchmarks, metric views and tables by itself. Without it, name the sources by hand (see below).

Countermark only reads. It runs SELECT and DESCRIBE statements, and asks questions.

**Cost.** Each test is one Genie question. Questions asked as a user are free through January 31, 2027, and a service principal's are billed: see [Cost](#cost).

Before asking, `run` says how many questions it will send, and in a terminal asks you to go on (`--yes` skips that; CI never asks). Try a small run first:

```sh
countermark run --sample 20
```

`--sample` picks tests across every source and kind, the same ones each time for the same seed. It works on every platform.

## Set it up

```sh
countermark init --agent genie:"Sales Genie" --workspace https://adb-1234567890123456.7.azuredatabricks.net
countermark doctor
```

`init` writes `countermark.yaml`:

```yaml
version: 1
agent:
  kind: genie
  workspace: https://adb-1234567890123456.7.azuredatabricks.net
  name: Sales Genie          # the space's title or ID
  # warehouse: abcdef0123456789   # only to use another warehouse than the space's
sources:
  - auto
```

`doctor` checks each step and says how to fix what fails: sign-in, the space, its setup, the SQL warehouse, and each metric view.

### Without CAN EDIT

`auto` needs to read the space's setup. If you can't, `init` asks for the metric view and tables the space uses. With `--yes`, it prints the command to name them:

```sh
countermark init --force --agent genie:"Sales Genie" --workspace https://adb-1234567890123456.7.azuredatabricks.net \
  --source metric_view=main.sales.orders_mv --source tables=main.sales
```

## Sign in

Set `auth.method`:

| Method | Use it for | Settings |
|---|---|---|
| `user` (default) | You, on your own machine | None. Countermark opens your browser to sign in to the workspace. It can't work over SSH or in CI: use `token`, `databricks-cli` or `service-principal` there. `--device-code` is for Microsoft sign-in only |
| `service-principal` | CI and servers | `client_id` and `client_secret` (OAuth). On Azure, add `tenant` to use a Microsoft Entra ID service principal |
| `token` | A personal access token | `token: ${DATABRICKS_TOKEN}` |
| `env` | CI that already sets Databricks variables | `DATABRICKS_HOST`, and `DATABRICKS_TOKEN` or `DATABRICKS_CLIENT_ID` and `DATABRICKS_CLIENT_SECRET` |
| `azure-cli` | Azure Databricks, where you've run `az login` | Optional `tenant` |
| `databricks-cli` | Where you've run `databricks auth login` | Optional `profile` |

Never write a secret in the file. Use an environment variable:

```yaml
auth:
  method: service-principal
  client_id: ${DATABRICKS_CLIENT_ID}
  client_secret: ${DATABRICKS_CLIENT_SECRET}
```

**Where your sign-in is kept.** With `user`, the sign-in is kept in a file in your user cache folder, encrypted with a key held in the OS keychain, so the browser opens only the first time. To sign out, or to sign in as someone else, run `countermark auth signout`. The browser comes back to `http://localhost:8020`; if something else uses that port, use `token` or `databricks-cli`.

## Sources

`auto` uses everything in the space's setup. Add or replace sources:

```yaml
sources:
  - auto
  - metric_view: main.sales.orders_mv
    fiscal_start_month: 7      # if your fiscal year doesn't start in January
  - tables: main.sales         # every table in a schema, or one table
  - file: tests/questions.xlsx
```

**Two views with the same measure.** If two metric views both have a Revenue measure, each gets its own questions, and the question names the view: "What was the revenue (orders_mv) in 2025?". The report shows which view each test came from.

**Metric views.** Countermark reads the view's definition with `DESCRIBE TABLE EXTENDED ... AS JSON`. It needs a date field for questions about years, quarters and months; it writes those as functions of the date, so the view needs no year or month fields. A metric view has no fiscal calendar, so set `fiscal_start_month` to get fiscal questions.

## Cost

Each test is one Genie question. Working out the right answers runs SQL on the space's warehouse, which starts if it's stopped and costs money while it runs.

What our own live test used, read from `system.billing.usage` (Azure Databricks, East US, December 14 and 15, 2026):

| Who asks | Genie usage | Cost |
|---|---|---|
| A user | About 0.7 DBU a question | Free through January 31, 2027 |
| A service principal | About 0.5 DBU a question | About $0.036 an answer, at the $0.07 a DBU list price |

The warehouse is billed on top, for the time it runs. A warehouse that stops a minute after its last query costs least: Countermark's queries are short.

`--repeat 3` asks each question three times, so `run --sample 40 --repeat 3` is 120 questions: free as a user until January 31, 2027, or about $4.30 as a service principal, plus warehouse time. Check your own account's usage after a small run: Genie bills the model usage behind each answer, so the cost of a question varies.

What Databricks says, read on December 11, 2026:

| What | What the source says | Source |
|---|---|---|
| Free period | "Genie One and Genie Agents usage by users is free through January 31, 2027. Service principals are excluded from the promotion, and their usage is billed." | [Genie docs](https://docs.databricks.com/aws/en/genie/), last updated December 10, 2026 |
| How it's billed | "Genie usage is charged for consumption, based on actual LLM usage." It shows on the bill "under the Serverless Real-time Inference SKU" | [Genie pricing](https://www.databricks.com/product/pricing/genie) |
| Rate | "Starting at $0.07 / DBU", "beyond free usage" | [Databricks pricing](https://www.databricks.com/product/pricing) |
| Free allowance | "Every user gets 150 DBUs of free usage every month", and "150 DBUs = $10.50 in US East; the dollar equivalent varies by region." It "only applies to named users and not service principals" | [Genie pricing](https://www.databricks.com/product/pricing/genie) |
| Warehouse | "Genie compute (e.g., SQL Serverless) is billed separately" | [Genie pricing](https://www.databricks.com/product/pricing/genie) |


The pages aren't fully clear: the pricing page says the 150 DBU allowance covers Genie Code, and its promotion FAQ says the promotion doesn't. Neither matters for Countermark, which only asks Genie questions.

## Limits Countermark keeps to

| Limit | Value | What Countermark does |
|---|---|---|
| Genie questions | No published rate limit | Asks 4 at a time by default. When Genie says it's rate limited, waits and asks again |
| Answer time | The docs advise polling for up to 10 minutes | Checks every 1 to 5 seconds, gives up after 10 minutes |
| Conversations per space | 200,000 | Deletes each conversation after reading the answer |
| Statement results | 25 MiB inline | Its queries return one number or a short list. Puts up to 25 one-number questions in one statement |

## What's in the report

Genie sends back the SQL it ran, so when a test fails, the report names the cause, such as a wrong measure or a missing filter, and shows Genie's SQL next to the right one. A fiscal year read as a calendar year, an answer for a different period, and a change given as a count when a percent was asked are named from the number alone, even when no SQL comes back.
