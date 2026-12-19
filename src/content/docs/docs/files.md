---
platform: files
kind: reference
title: CSV, Parquet and Excel files
description: Measures you list in countermark.yaml, worked out on CSV, Parquet or Excel files with the DuckDB command line, as right answers for an agent you built.
---

Countermark can work out right answers from CSV, Parquet and Excel files, with measures you list in `countermark.yaml`. It's for an agent you built over the same files, usually an [HTTP](/docs/http) or [MCP](/docs/mcp) agent.

## Prerequisites

- The DuckDB command line, `duckdb`, on your PATH. Install it from [duckdb.org](https://duckdb.org/docs/installation). Countermark doesn't include it, so the `countermark` binary stays one file with nothing else to install.
- For Excel files, DuckDB's excel extension. Run `duckdb -c "INSTALL excel"` once. Countermark never installs it for you.
- The measures you want questions about, written in DuckDB's SQL. See [Measures](#measures).

## Set up

Name each table and its file under `engine.files.tables` in `countermark.yaml`, next to your agent:

```yaml
sources:
  - auto
engine:
  files:
    tables:
      orders: data/orders.csv                    # a file or a glob, like data/2026-*.parquet
      targets: { path: plan.xlsx, sheet: Targets } # an Excel sheet
    measures:
      - name: revenue
        expr: SUM(amount)
        table: orders
        date_column: order_date
        fiscal_start_month: 7
        dimensions: [region, channel, category]
      - name: orders
        expr: COUNT(*)
        table: orders
        date_column: order_date
        fiscal_start_month: 7
        dimensions: [region, channel, category]
```

A relative path starts from the folder you run Countermark in. Files ending in `.csv`, `.tsv` or `.txt` are read as CSV, `.parquet` as Parquet, and `.xlsx` as Excel. Without `sheet`, an Excel file's first sheet is read. If `duckdb` isn't on your PATH, set `command:` to the file, like `command: /opt/duckdb/duckdb`.

`countermark init --agent http --workspace http://localhost:8000/ask --engine files` writes the `engine:` part for you. Then add your tables and measures.

## Measures

Each measure is one number people ask about:

| Setting | What it is |
|---|---|
| `name` | How questions name it, like `revenue` or `units_sold`. |
| `expr` | One aggregate in DuckDB's SQL, like `SUM(amount)` or `SUM(amount) / NULLIF(COUNT(*), 0)`. |
| `table` | One of the names under `tables:`, like `orders`. |
| `date_column` | The date or time column that years, quarters and months filter on. |
| `fiscal_start_month` | Optional. The month your fiscal year starts in. Fiscal 2026 ends in 2026. |
| `dimensions` | Optional. Columns of the same file that questions filter and rank by. |
| `unit` | Optional. `currency`, `count`, `percent` or `number`. Guessed from the name when left out. |

With measures, right answers get grade A and count in the score. Without them, Countermark asks about the files: row counts, sums and distinct counts, grade C, shown in the report but not scored. To limit table mode to some of the tables, use `- tables: orders` under `sources:` instead of `- auto`.

Countermark writes questions about each measure's total for a year, a fiscal quarter, the last quarter and the last month, filtered by a dimension, the top 3 values of a dimension, and the change from one year to the next.

## Run your first test

Start your agent, then check everything is ready:

```sh
countermark doctor
```

You'll see something like this, from our live test on a CSV file:

```text
  [ok] Agent answers                           asked "What data can you answer questions about?", got "I can answer questions about our shop data, which includes information from the ..."
  [ok] Right answers from                      engine: files
  [ok] DuckDB command line                     duckdb v2.0.1
  [ok] Table orders                            data/orders.csv, 10,943 rows
  [ok] Measure revenue                         orders, dates 2024-01-01 to 2026-12-15
  [ok] Measure orders                          orders, dates 2024-01-01 to 2026-12-15
  [ok] Measure units_sold                      orders, dates 2024-01-01 to 2026-12-15
  [ok] Measure average_order_value             orders, dates 2024-01-01 to 2026-12-15

  8 ready
```

`doctor` checks DuckDB runs, reads every file, checks that each measure's file has its date column and dimensions, and runs each measure once over the whole file. Then write the tests and run them:

```sh
countermark gen --max 40
countermark run --repeat 3
```

## What Countermark sends

Nothing leaves your machine for right answers. Countermark starts `duckdb` with an in-memory database for each query. Before the query, it limits DuckDB to the folders of the files under `tables:` and locks that setting, so the query can't read other files, turn the limit off or load extensions. Every query is one SELECT, checked before it's sent, and anything else is refused, including `COPY`, `ATTACH`, `INSTALL` and more than one statement. This is the right answer to "How many orders did we have in Q3 of fiscal 2025?" from the live test:

```sql
SELECT COUNT(*) AS v FROM read_csv('data/orders.csv') WHERE "order_date" >= DATE '2025-01-01' AND "order_date" < DATE '2025-04-01'
```

The path is kept as you wrote it, so the tests file doesn't hold the full path of your folders. Countermark keeps only the right answers, in the tests file. See [Read-only by design](/docs/read-only).

## CI setup

Install DuckDB in the job before Countermark runs. On GitHub's Ubuntu runners:

```yaml
- name: DuckDB command line
  run: |
    curl -fsSLo duckdb.tar.gz https://github.com/duckdb/duckdb/releases/download/v2.0.1/duckdb-cli-linux-amd64.tar.gz
    tar xzf duckdb.tar.gz && sudo mv duckdb /usr/local/bin/
```

For Excel files, add `duckdb -c "INSTALL excel"`. No sign-in is needed. Then run `countermark doctor --ci` once. See [GitHub Actions](/docs/github-actions).

## Permissions

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| Read access to each file under `tables:` | To work out right answers | Yes |
| Running `duckdb` | To read the files | Yes |

## Cost

There is no charge. DuckDB runs on your machine. In our live test on December 19, 2026, `gen` worked out 40 right answers in 15 seconds from a CSV file with 10,943 rows, on a laptop.

## Limitations

- It needs the DuckDB command line, version 1.2 or later, and the excel extension for Excel files.
- You list the measures. Countermark doesn't read a semantic model from the files.
- One table per measure. A glob reads many files with the same columns as one table.
- Each query starts `duckdb` again, so very large files are read once per question.
- A fiscal year is named by the year it ends in.
- Checked with DuckDB 2.0.1 on CSV, Parquet and Excel files, on Windows and Linux.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `DuckDB command line` says `duckdb isn't installed or isn't on PATH` | DuckDB isn't installed, or isn't on your PATH | Install it from duckdb.org, or set `engine.files.command` to the file. |
| `DuckDB command line` fails with `Extension "excel" not found` | An Excel file is listed and the excel extension isn't installed | Run `duckdb -c "INSTALL excel"` once. |
| `DuckDB command line` fails with `unrecognized configuration parameter` | DuckDB is older than 1.2 | Update DuckDB. |
| `Table orders` says `not found` | The path is wrong, or Countermark runs in another folder | Check the path. A relative path starts from the folder you run Countermark in. |
| `Measure revenue` fails with `Referenced column` | A dimension or the date column isn't in the file | Check `date_column` and `dimensions` against the file's columns. |
| `Tables readable` warns about table mode | There are no measures in `countermark.yaml` | Add measures for scored answers. See [Measures](#measures). |

Every message `doctor` can show is on the [Messages](/docs/messages) page.

## Related pages

- [Sources of truth](/docs/sources): every source and what its grade means.
- [countermark.yaml](/docs/config#measures): every measure setting, with an example.
- [HTTP agents](/docs/http): test an agent you built over HTTP.
- [Read-only by design](/docs/read-only): how Countermark makes sure it only reads.
- [Release stages](/docs/release-stages): what the stage under the title means.
