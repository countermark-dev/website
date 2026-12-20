---
title: Tests, grades and phrasings
description: What a Countermark test holds, the kinds of question gen writes, what grades A, B and C mean, and what phrasings are.
kind: explanation
---

A test is one question with its right answer. `countermark gen` writes the tests and saves them in `tests/countermark.tests.yaml`, a plain YAML file in your project. Every run asks the agent the questions in that file, so the same tests run every time until you change them.

## What a test holds

Each test has an ID, a grade, the source it came from, the question, and the right answer. A test from a semantic model also keeps the query that worked out the right answer, so you can run it yourself and check.

Here is one test, as `gen` wrote it from the demo's sample model. The common wrong answers that follow it in the file are left out:

```yaml
- id: t-0085
  grade: A
  source: semantic-model:Sales
  kind: fiscal
  question: What was the average order value in Q1 of fiscal 2025?
  phrasings:
    - Average order value fiscal Q1 2025?
    - what's our average order value in Q1 of fiscal 2025
  query:
    measure: Avg Order Value
    filters:
      Date[Fiscal Quarter]: FQ1
      Date[Fiscal Year]: FY2025
  query_text: |-
    EVALUATE ROW("v",
      CALCULATE([Avg Order Value],
        'Date'[Fiscal Quarter] = "FQ1",
        'Date'[Fiscal Year] = "FY2025"))
  unit: currency
  expected: 681.23
  computed_by: sample-engine-dax
  computed_at: 2027-02-03T09:14:00Z
  source_hash: d219454a6aba
```

`expected` is the right answer. `query_text` is the DAX that produced it. `computed_by` and `computed_at` say what worked it out and when. [Test file format](/docs/tests-file) lists every field.

Test IDs stay the same between runs of `gen`, so you can compare runs test by test. `gen` keeps the tests that haven't changed and only rewrites the ones whose source changed. `countermark gen --refresh` writes the whole file again.

## Kinds of question

From a semantic layer, `gen` writes these kinds of question, with real values from your data:

| Kind | Example |
|---|---|
| `single` | What was revenue in calendar year 2024? |
| `filtered` | What was the gross margin in the United Kingdom in calendar year 2025? |
| `change` | By what percent did revenue change from calendar year 2024 to 2025? |
| `top` | What were the top 3 countries by units sold in calendar year 2025? |
| `fiscal` | What was the average order value in Q1 of fiscal 2025? |
| `relative` | What was revenue last month? |

Other tests come from other sources: `example` from an example or verified query, `file` from a question file, and `table` from a plain table.

A `relative` question means something different each day. Before each run, Countermark works out its right answer again for today. If it can't, the test isn't asked, so an answer is never scored against the wrong period.

## Grades

Every test has a grade that says how far to trust its right answer:

- **A**: from a semantic layer, or from an example or verified query someone checked. Counts in the score.
- **B**: from a question file that people wrote, or a measure [discovery](/docs/discover) found in a view, a routine or your team's queries. Counts in the score.
- **C**: a count, sum or distinct count on a plain table, or a measure discovery found from the schema alone. Shown in the report, but not in the score.

[Sources of truth](/docs/sources) says which sources give which grade on each platform.

## Phrasings

A phrasing is one way of asking a test's question. People ask the same thing in different words, so `gen` writes up to three: a full question, a short one and a casual one. The first is the test's `question`, and the others are kept under `phrasings`. In the example, "What was the average order value in Q1 of fiscal 2025?" has two more phrasings: "Average order value fiscal Q1 2025?" and "what's our average order value in Q1 of fiscal 2025".

`run` asks the agent the test's `question`. `run --phrasings 2` also asks two of the other phrasings, and lists any question whose phrasings got a different number: see [Phrasing-sensitive questions](/docs/output#phrasing-sensitive-questions). You can add your own phrasings under `phrasings` in the tests file, and `gen` keeps them. To write fewer phrasings, use `countermark gen --phrasings 1`, or set `gen.phrasings` in `countermark.yaml`. It takes 1, 2 or 3.

## Why it matters

A test you can read is a test you can trust. Each right answer comes with the query that produced it and a grade that says where it came from, so you can check any test that looks wrong. And because the tests live in a file you commit, a change to them shows up in a pull request like any other change.

## Related pages

- [Sources of truth](/docs/sources): where each grade comes from.
- [Scoring and tolerance](/docs/scoring): how a reply to a test becomes pass, fail or unclear.
- [Test file format](/docs/tests-file): every field in `tests/countermark.tests.yaml`.
- [Write your own test file](/docs/write-tests): add tests by hand.
