---
title: Test file format
description: Written by gen. Plain YAML, safe to edit and review.
---

`countermark gen` writes `tests/countermark.tests.yaml` (change the path with `gen.tests`). This is one test, as `gen` writes it for the demo's sample data. The demo uses a fixed date, February 3, 2027, so its answers stay the same, and that's the date in `computed_at`:

```yaml
- id: t-0013
  grade: A
  source: semantic-model:Sales
  kind: filtered
  question: How many customers for Locks in calendar year 2025?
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
  source_hash: c4638e6bfa6e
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

| Field | What it is |
|---|---|
| `id` | Stable ID. Reports and `diff` use it |
| `grade` | A, B or C. See [Grades and scoring](/docs/scoring) |
| `source` | Where the test came from |
| `question` | What the agent is asked |
| `phrasings` | Other ways to ask it |
| `query`, `query_text` | How the right answer was worked out |
| `unit` | count, currency, percent, number or list |
| `expected` | The right answer |
| `computed_by`, `computed_at` | What worked it out, and when |
| `source_hash` | Lets `gen` tell when the source changed |
| `alternates` | Common wrong answers, worked out in advance. If the agent's number matches one, the report names the cause: here, 2025 read as a fiscal year |

## Adding your own test

Add an entry with `question` and `expected`. Hand-written tests are grade B.

```yaml
- question: What was revenue for Bikes in fiscal 2026?
  expected: 7055183.40
```

## Freezing tests

Commit the file. `gen` only rewrites tests whose source changed, and prints how many it added, changed and removed. `gen --refresh` writes the whole file again.
