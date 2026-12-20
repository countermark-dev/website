---
title: Test file format
description: "Every field of the test file gen writes and run reads, which fields are required, and how to add a test by hand."
kind: reference
---

The test file holds your tests: each question, its right answer and how that answer was worked out. `countermark gen` writes it to `tests/countermark.tests.yaml`, and `countermark run` reads it. Change the path with `gen.tests` in [countermark.yaml](/docs/config#gen). It's plain YAML: a list with one entry per test, safe to read, edit and review in a pull request.

## A test, as gen writes it

This is one test, as `gen` writes it for the demo's sample data. The demo uses a fixed date, February 3, 2027, so its answers stay the same, and that's the date in `computed_at`:

```yaml
- id: t-0013
  grade: A
  source: semantic-model:Sales
  kind: filtered
  question: How many customers were there for Locks in calendar year 2025?
  phrasings:
    - 2025 Locks customers?
    - number of customers for Locks in 2025
  query:
    measure: Customers
    filters:
      Date[Year]: "2025"
      Product[Category]: Locks
  query_text: |-
    EVALUATE ROW("v",
      CALCULATE([Customers],
        'Product'[Category] = "Locks",
        'Date'[Year] = 2025))
  unit: count
  expected: 2699
  computed_by: sample-engine-dax
  computed_at: 2027-02-03T09:14:00Z
  source_hash: e4f74edfadd8
  alternates:
    - cause: fiscal-calendar
      agent: fiscal 2025
      right: calendar 2025
      query:
        measure: Customers
        filters:
          Date[Fiscal Year]: FY2025
          Product[Category]: Locks
      query_text: |-
        EVALUATE ROW("v",
          CALCULATE([Customers],
            'Product'[Category] = "Locks",
            'Date'[Fiscal Year] = "FY2025"))
      value: 2526
```

## Fields

Only `id` and `question` are required, and a test needs an `expected` answer to be scored. `gen` fills in the rest.

| Field | Required | What it is |
|---|---|---|
| `id` | Yes | A stable ID, unique in the file. Reports, `diff` and `run --only failed` use it. `gen` numbers its tests `t-0001`, `t-0002` and so on |
| `question` | Yes | What the agent is asked |
| `expected` | To be scored | The right answer: a number, like `2699`, or a list of names, like `[Bikes, Helmets]`. A percent is a fraction: `0.389` means 38.9% |
| `grade` | No | A, B or C: how far to trust the right answer. Tests you write by hand are B. See [Tests, grades and phrasings](/docs/tests-and-grades) |
| `unit` | No | `count`, `currency`, `percent`, `number` or `list`. When it's missing, a list answer is `list` and anything else is `number` |
| `tolerance` | No | How close a number must be, for this test only: relative like `1%`, or absolute like `2`. Without it, `score.tolerance` applies |
| `phrasings` | No | Other ways to ask the same question. `run --phrasings` asks them and compares their numbers with the question's. Add your own here: `gen` keeps them when it writes the test again |
| `source` | No | Where the test came from, like `semantic-model:Sales` or `file:tests/questions.csv`. Tests with no `source` count as hand-written |
| `kind` | No | The kind of question: `single`, `filtered`, `change`, `top`, `fiscal`, `relative`, `example`, `file` or `table` |
| `query`, `query_text` | No | How the right answer was worked out |
| `computed_by`, `computed_at` | No | What worked out the right answer, and when |
| `source_hash` | No | Lets `gen` tell when the source changed |
| `alternates` | No | Common wrong answers, worked out in advance. If the agent's answer matches one, the report names the cause: here, 2025 read as a fiscal year |
| `relative` | No | For questions like "last month": the period the right answer is for, so it can be worked out again later |
| `status` | No | `conflict` when two sources give different right answers to the same question, or `stale` when a "last month" answer couldn't be worked out again. Tests with a status aren't asked |
| `conflict_with` | No | With `status: conflict`, the ID of the other test |
| `origin` | No | `history` for a test `gen --from-history` took from your query history |
| `history_queries` | No | With `origin: history`, how many queries from history the test is based on. The query text itself is never written |
| `notes` | No | Your own notes. Countermark doesn't read them. `gen --from-history` adds a line like "based on 300 queries from history" |

## Add your own test

Add an entry with an `id` you choose, a `question` and an `expected` answer. Pick IDs that don't start with `t-`, so they never clash with the ones `gen` writes:

```yaml
- id: my-0001
  question: Revenue from accessories in 2024
  expected: 311120.29
```

Hand-written tests are grade B, and `gen` keeps them when it writes the file again. Without an `id`, `run` stops before asking anything, and exits with 2:

```text
[fail] Can't read tests/countermark.tests.yaml
  tests/countermark.tests.yaml: test "Revenue from accessories in 2024" has no id.
  -> Fix: fix the line it names, or write the tests again: countermark gen --refresh
```

To bring many questions at once, put them in a CSV, Excel, YAML or JSON file and list it under `sources:`. See [Write your own test file](/docs/write-tests).

## Keep tests stable

Commit the file. `gen` only rewrites tests whose source changed, and prints how many it added, changed and removed. `gen --refresh` writes the whole file again, and `gen --seed` picks another set of questions.

## Related pages

- [countermark gen](/docs/commands/gen): write and update this file.
- [Write your own test file](/docs/write-tests): bring your own questions and right answers.
- [Scoring and tolerance](/docs/scoring): how an answer is compared with `expected`.
- [Messages](/docs/messages): every problem Countermark can report about this file.
