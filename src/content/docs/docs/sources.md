---
title: Sources of truth
description: Where Countermark gets right answers, which sources it reads on each platform, what each grade means, and what a source conflict is.
kind: explanation
---

A source of truth is where right answers come from. Countermark reads the sources your agent already uses, works out each right answer from them, and gives every test a grade that says how much to trust it. It works with or without a semantic model.

| Grade | Source | Examples | In the score |
|---|---|---|---|
| A | Semantic layers | Power BI and Fabric semantic models, Databricks metric views, Snowflake semantic views, dbt MetricFlow metrics | Yes |
| A | Measures you list | Measures in `countermark.yaml`, worked out on SQL Server and Azure SQL, Postgres, BigQuery, KQL, or CSV, Parquet and Excel files | Yes |
| A | Example and verified queries | Fabric data agent example queries, Genie example SQL, Cortex Analyst verified queries | Yes |
| A | Report visuals | Cards, KPIs, tables, matrices, bar, column and line charts in a Power BI report, with each visual's filters | Yes |
| B | Question files | CSV, Excel, YAML or JSON files with questions and answers that people wrote | Yes |
| B | Databricks AI/BI dashboards | The numbers a dashboard's counters, charts and tables show, worked out from each widget's dataset SQL | Yes |
| B | Measures discovery found, with evidence | Measures `countermark discover` found in a view, a routine or your team's queries, on SQL Server and Azure SQL, Postgres, BigQuery or KQL | Yes |
| C | Measures discovery found in the schema only | Measures `countermark discover` proposed from a table's columns, with no view or query behind them | No, shown only |
| C | Tables | Lakehouse, warehouse, SQL Server, Postgres, BigQuery, KQL, file and other plain tables: row counts, sums and distinct counts | No, shown only |

Grade C tests are shown in the report but don't count in the score, because a sum over a raw table may not be what the business means by the number. To change which grades count, set `score.headline_grades`. See [Scoring and tolerance](/docs/scoring).

dbt MetricFlow metrics are a source for an agent you built. See [dbt](/docs/dbt).

On a database with no semantic layer, you can list the measures yourself in `countermark.yaml`: a name, an expression in the database's own SQL, one table or view, a date column, and optionally a fiscal start month and dimensions. Right answers from them are grade A. With no measures, Countermark asks about the tables, grade C. SQL Server and Azure SQL, Postgres, BigQuery, KQL (Fabric Eventhouse, Azure Data Explorer and Log Analytics, where the expression is one KQL aggregate), and CSV, Parquet and Excel files work this way. Or let `countermark discover` find measures from what your team already wrote. A measure it found in a view, a routine or query history is grade B, and the evidence says where; one from the schema alone is grade C. Discovery is in Public preview: see [Find measures with discovery](/docs/discover). See [SQL Server and Azure SQL](/docs/sqlserver), [Postgres](/docs/postgres), [BigQuery](/docs/bigquery), [KQL](/docs/kql), [CSV, Parquet and Excel files](/docs/files) and [Measures](/docs/config#measures).

## What each platform reads

With `sources: auto`, which `init` writes for you, Countermark reads what the agent itself uses:

| Agent | Grade A sources | Grade C sources |
|---|---|---|
| Microsoft Fabric data agent | The semantic models and the example queries on the agent | Lakehouse and warehouse tables |
| Databricks Genie space | The metric views and the example SQL in the space | Tables in the space |
| Snowflake Cortex Analyst | The semantic views and their verified queries | Tables |
| Snowflake Cortex Agents | The semantic views its Cortex Analyst tools use | |
| Microsoft Foundry agent, HTTP agent or MCP agent | The data platform you name under `engine:` in `countermark.yaml`: a Power BI semantic model, Databricks metric views, Snowflake semantic views, dbt MetricFlow metrics, or measures you list on SQL Server, Postgres, BigQuery, KQL or files | Tables, on SQL Server, Postgres, BigQuery, KQL or files with no measures |

A Fabric data agent, or any agent with `engine: powerbi`, can also use a Power BI report: `- report: Sales` with `path:` to the report's project folder turns each visual that shows a number into grade A tests, with the visual's filters. It needs only Build on the semantic model. Report visuals are in Public preview. See [Power BI report visuals](/docs/report-visuals).

Any agent can also use question files, grade B. A Genie space, or an agent you built with Databricks under `engine:`, can also use an AI/BI dashboard, grade B: add `- dashboard: <ID>` under `sources`. See [Databricks AI/BI dashboards](/docs/databricks-dashboards). An agent you built over HTTP or MCP can run on question files alone, with no data platform at all.

Each platform's page lists the exact permissions reading these sources needs.

## Adding a question file

List the file under `sources` in `countermark.yaml`:

```yaml
sources:
  - auto
  - file: tests/finance-questions.xlsx   # columns: question, answer
```

The file needs a `question` column and an `answer` column. It can also have `id`, `tolerance` and `notes`. If `question` or `answer` is missing, `gen` stops with exit code 2 and names the column. [Write your own test file](/docs/write-tests) shows how to write one.

## Source conflicts

Two sources can disagree. When two sources give different right answers to the same question, both tests are left out of the score and listed under "Source conflicts" in the report.

The built-in demo has one. Its example query gives revenue last quarter as 2,543,832.60, and its semantic model gives 2,480,483.69, 2.6% apart. A conflict like that usually means an example query or a measure is out of date, and fixing it is often the most useful thing in the whole report.

## Why it matters

A test is only as good as its right answer. Grades let you see where each right answer came from and how far to trust it, and the score counts only the ones you can trust. Because Countermark reads the sources your agent already uses, the tests check the agent against its own definitions, not against someone's guess.

## Related pages

- [Tests, grades and phrasings](/docs/tests-and-grades): what's in each test Countermark writes.
- [Find measures with discovery](/docs/discover): measures from your database, graded B or C.
- [Databricks AI/BI dashboards](/docs/databricks-dashboards): a dashboard's widgets as grade B tests.
- [Power BI report visuals](/docs/report-visuals): a report's visuals as tests, with their filters.
- [Write your own test file](/docs/write-tests): bring your own questions and right answers.
- [How Countermark works](/docs/how-it-works): how sources, engines and the scorer fit together.
- [countermark.yaml](/docs/config): every key, including `sources` and `engine`.
