---
title: Sources of truth
description: Works with or without a semantic model. Each test carries a grade.
---

| Grade | Source | Examples | In v0.1 |
|---|---|---|---|
| A | Semantic layers | Power BI and Fabric semantic models, Databricks metric views, Snowflake semantic views | Yes |
| A | Verified queries | Fabric data agent example queries, Genie example SQL, Cortex verified queries | Yes |
| A | dbt MetricFlow | dbt semantic models and metrics | Not yet |
| B | Question files | CSV, Excel, YAML or JSON with questions and answers | Yes |
| C | Tables | Lakehouse and warehouse tables | Yes |

Grade C tests are shown in the report but don't count in the score. See [Grades and scoring](/docs/scoring).

## Adding a question file

```yaml
sources:
  - auto
  - file: tests/finance-questions.xlsx   # columns: question, answer
```

The file needs a `question` column and an `answer` column. If one is missing, `gen` stops with exit code 2 and names the column.

## Source conflicts

When two sources give different answers to the same question, the test is left out of the score and listed under "Source conflicts". The sample run has one: its example query and its model give revenue last quarter 2.6% apart. Fixing a conflict like that is often the most useful thing in the whole report.
