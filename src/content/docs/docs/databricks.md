---
platform: databricks
kind: reference
title: Databricks Genie
description: Test a Genie space against its own metric views, example SQL and tables.
---

Countermark asks a Databricks Genie space your test questions and checks each answer against the space's own sources of truth: its metric views, its example SQL and benchmarks, and its tables. Genie sends back the SQL it ran, so when an answer is wrong, the report shows Genie's SQL next to the right one and names the cause.

<!-- demo -->
<figure class="demo-video">
<video data-clip controls muted loop playsinline preload="none" width="1280" height="720" poster="/media/countermark-clip-databricks-2026-12-17-poster.webp" aria-label="Clip, 20 s, no sound: Genie says 33.9% for gross margin in Q1 of fiscal 2025. Countermark runs 40 questions and scores 83. The report gives the cause: calendar Q1, not fiscal Q1. The fiscal rules go into Genie's instructions, the re-run scores 100, and Genie now says 35.1%.">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/countermark-clip-databricks-2026-12-17.mp4" type="video/mp4" />
</video>
<figcaption>20 seconds, no sound. Real runs of Countermark 0.2.4 on our own Genie test space over a metric view, recorded December 17, 2026. Not a customer.</figcaption>
</figure>
<!-- /demo -->

<figure class="demo-video yt-video">
<a data-yt="tmh8qgPIiCo" href="https://www.youtube.com/watch?v=tmh8qgPIiCo"><img src="/media/youtube-databricks-walkthrough.webp" width="1280" height="720" loading="lazy" alt="" /><span class="yt-play">Watch the full walkthrough</span></a>
<figcaption>Watch the full walkthrough: 3 minutes, voiced, with captions, on YouTube. The same runs as the clip, from Genie's wrong answer to the re-run that scores 100. Nothing loads from YouTube until you press play.</figcaption>
</figure>

## Prerequisites

:::danger[Warning]
Questions asked by a service principal are billed, and working out the right answers runs SQL on a warehouse that costs money while it runs. See [Cost](#cost) before a full run.
:::

- **Workspace.** A Databricks workspace with a Genie space, and a SQL warehouse the space uses. Our live test ran on Azure Databricks.
- **Permissions.**
  - CAN VIEW on the Genie space, to ask it questions, and SELECT on the tables and metric views it uses.
  - CAN USE on the space's SQL warehouse, to work out the right answers.
  - Optional: CAN EDIT on the space, so Countermark can read its example SQL, benchmarks, metric views and tables by itself. Without it, name the sources by hand. See [Without CAN EDIT](#without-can-edit).
- **Sign-in.** A browser sign-in to the workspace, or a token, a service principal, the Azure CLI or the Databricks CLI. See [Sign-in options](#sign-in-options).
- **Cost.** Each test is one Genie question. Questions asked as a user are free through January 31, 2027. A service principal's cost about $0.036 an answer, measured in December 2026, plus warehouse time. See [Cost](#cost).

[`countermark doctor`](/docs/commands/doctor) checks each of these and says how to fix what fails.

## Set up

### 1. Connect the space

Run `init` with the space's title (or ID) and the workspace URL:

```sh
countermark init --agent genie:"Sales Genie" --workspace https://adb-1234567890123456.7.azuredatabricks.net
```

Countermark opens your browser to sign in to the workspace and writes `countermark.yaml`:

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

### 2. Check access

```sh
countermark doctor
```

`doctor` checks each step and says how to fix what fails: sign-in, the space, its setup, the SQL warehouse, and each metric view. If the warehouse is stopped, `doctor` says so: it starts on the first query, which can take a few minutes, and it costs money while it runs.

### 3. Name the sources by hand (optional)

`auto` uses everything in the space's setup. Add or replace sources:

```yaml
sources:
  - auto
  - metric_view: main.sales.orders_mv
    fiscal_start_month: 7      # if your fiscal year doesn't start in January
  - tables: main.sales         # every table in a schema, or one table
  - file: tests/questions.xlsx
```

Each source gives the right answers a grade:

| Source | Grade | How the right answer is worked out |
|---|---|---|
| Example SQL and benchmarks in the space | A | Each query is run as written on the space's SQL warehouse |
| Metric views | A | Countermark writes the SQL from the view's measures, fields and date, with `MEASURE()` |
| Tables | C | Row counts, sums and distinct counts. Shown, not scored |
| Question files | B | Your own questions and answers |

**Metric views.** Countermark reads the view's definition with `DESCRIBE TABLE EXTENDED ... AS JSON`. It needs a date field for questions about years, quarters and months; it writes those as functions of the date, so the view needs no year or month fields. A metric view has no fiscal calendar, so set `fiscal_start_month` to get fiscal questions.

**Two views with the same measure.** If two metric views both have a Revenue measure, each gets its own questions, and the question names the view: "What was the revenue (orders_mv) in 2025?". The report shows which view each test came from.

### Without CAN EDIT

`auto` needs to read the space's setup. Without CAN EDIT, `doctor` shows "Space setup readable: not read: that needs CAN EDIT on the space", and `init` asks for the metric view and tables the space uses. With `--yes`, it prints the command to name them:

```sh
countermark init --force --agent genie:"Sales Genie" --workspace https://adb-1234567890123456.7.azuredatabricks.net \
  --source metric_view=main.sales.orders_mv --source tables=main.sales
```

## Run your first test

### 1. Write the tests

```sh
countermark gen
```

`gen` writes the questions and works out each right answer on the space's warehouse.

### 2. Ask a few questions first

:::danger[Warning]
This step sends questions to Genie and runs SQL on your warehouse. A service principal's questions are billed.
:::

```sh
countermark run --sample 10
```

Before it asks, `run` says how many questions it sends and adds: "Each test is one Genie question. Databricks says questions by users are free through January 31, 2027, and may be billed from February 1, 2027; questions by service principals are billed already." In a terminal it then asks `Go on? [y/N]`. `--yes` skips the question, and CI never asks.

`--sample` picks tests across every source and kind, the same ones each time for the same seed. When the run finishes, Countermark writes `countermark-report.html` and prints the score.

In our live test on December 14, 2026, signed in as a user, `run --sample 40 --repeat 3` scored 68, with 27 of 40 tests right every time and a flip rate of 5%.

### 3. Read the results

Genie sends back the SQL it ran, so when a test fails, the report names the cause, such as a wrong measure or a missing filter, and shows Genie's SQL next to the right one. A fiscal year read as a calendar year, an answer for a different period, and a change given as a count when a percent was asked are named from the number alone, even when no SQL comes back.

### 4. Fix the space and run the failures again

Put the fix in the Genie space's instructions, then run the failed tests again:

```sh
countermark run --only failed --repeat 3
```

In our live test, the failures were fiscal quarters read as calendar quarters and one "last quarter" answer for the current quarter. Date and fiscal rules in the space's instructions fixed them: the next `run --only failed --repeat 3` passed all 13 failed tests, every time.

## Sign-in options

Set `auth.method` in `countermark.yaml`:

| Method | When to use it | Setup |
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

**Where your sign-in is kept.** With `user`, the sign-in is kept in a file in your user cache folder, encrypted with a key held in the OS keychain, so the browser opens only the first time. The browser comes back to `http://localhost:8020`; if something else uses that port, use `token` or `databricks-cli`.

To sign out, or to sign in as someone else:

```sh
countermark auth signout
```

## CI setup

Follow [Add Countermark to GitHub Actions](/docs/github-actions) or [Add Countermark to Azure DevOps](/docs/azure-devops), and [Use a service principal](/docs/service-principal) for the sign-in. For Genie:

- Use `auth.method: service-principal` (OAuth `client_id` and `client_secret`, plus `tenant` for a Microsoft Entra ID service principal on Azure), `token`, or `env`. The `user` method can't work in CI.
- Add the service principal to the workspace, and give it CAN VIEW on the space, CAN USE on the warehouse, and SELECT on the tables and metric views.
- CI never asks before sending questions, so set `--sample` while you try it.

:::danger[Warning]
A service principal's Genie questions are billed from the first one: they aren't part of the free period for users.
:::

In our live test on December 15, 2026, a pull request gate signed in as a service principal ran twice, 50 questions a run, with read access only to the space, the warehouse and the test schema.

## Permissions

Countermark only reads. It runs SELECT and DESCRIBE statements, and asks questions.

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| CAN VIEW on the Genie space | Asks the space the test questions | Yes |
| SELECT on the tables and metric views the space uses | Works out the right answers | Yes |
| CAN USE on the space's SQL warehouse | Runs the SQL that works out the right answers | Yes |
| CAN EDIT on the space (optional) | Reads the space's example SQL, benchmarks, metric views and tables, for `auto` | Countermark only reads, but reading the space's setup needs CAN EDIT |

Countermark asks each question in a new conversation and deletes the conversation after reading the answer.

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

The pages aren't fully clear: the pricing page says the 150 DBU allowance covers Genie Code, and its promotion FAQ says the promotion doesn't. Neither matters for Countermark, which only asks Genie questions. [Keep costs down](/docs/costs) has more ways to spend less.

## Limitations

- Example SQL with parameters can't be checked: it has no single answer. `doctor` says how many there are.
- A metric view without a date field gets no questions about years, quarters and months.
- The `user` sign-in needs a browser on the same machine, so it can't work over SSH or in CI.

### Service limits Countermark keeps to

| Limit | Value | What Countermark does |
|---|---|---|
| Genie questions | No published rate limit | Asks 4 at a time by default. When Genie says it's rate limited, waits and asks again |
| Answer time | The docs advise polling for up to 10 minutes | Checks every 1 to 5 seconds, gives up after 10 minutes |
| Conversations per space | 200,000 | Deletes each conversation after reading the answer |
| Statement results | 25 MiB inline | Its queries return one number or a short list. Puts up to 25 one-number questions in one statement |

## Troubleshooting

[Troubleshooting](/docs/troubleshooting) and [Messages](/docs/messages) list every message with its fix.

| Symptom | Cause | Fix |
|---|---|---|
| "Signed in to Databricks" fails with a token | The token in `auth.token` may have expired or been revoked | Make a new one under Settings, Developer, Access tokens |
| "Signed in to Databricks" fails with a service principal | Wrong `client_id` or `client_secret`, or the service principal isn't in the workspace | Check both, and add the service principal to the workspace |
| The browser sign-in doesn't come back | Something else uses port 8020 | Use `auth.method: token` or `databricks-cli` |
| "Space setup readable: not read: that needs CAN EDIT on the space" | Without CAN EDIT, Countermark can't see the space's example SQL, metric views and tables | Name the sources by hand, like `- metric_view: main.sales.orders_mv` and `- tables: main.sales` |
| "SQL warehouse … is stopped" | The warehouse starts on the first query | Nothing to fix. The first query can take a few minutes, and the warehouse costs money while it runs |
| A metric view shows "no date field, so no model questions" | Countermark needs a date field for questions about periods | Add a date field to the metric view |
| "a Genie space reads metric views, not models" | A `model:` source in a Genie config | Use `metric_view: catalog.schema.view` |
| `doctor` says you sign in on each run | The machine has no OS keychain | Use a service principal on servers: `auth.method: service-principal` |

To send us a log for a bug report, add `--debug`. It writes every request and answer with the values taken out.

## Related pages

- [Test a Databricks Genie space](/docs/test-databricks): go from install to a first report, step by step.
- [Use a service principal](/docs/service-principal): set up sign-in for CI and servers.
- [Add Countermark to GitHub Actions](/docs/github-actions): test the space on every pull request.
- [Add Countermark to Azure DevOps](/docs/azure-devops): the same in Azure Pipelines.
- [Keep costs down](/docs/costs): spend less on each run.
- [Release stages](/docs/release-stages): what the stage under the title means.
