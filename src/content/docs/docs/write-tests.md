---
title: Write your own test file
description: Bring your own questions and right answers in a CSV, Excel, YAML or JSON file, and test any agent with them, with or without a data platform.
kind: how-to
---

At the end, you'll have your own questions and right answers in a file, and Countermark asking them of your agent and scoring every answer.

Use this when Countermark can't work out the right answers for you: an agent with no supported source of truth, questions your semantic model can't answer, or any agent that answers with numbers or facts you can check. Countermark doesn't write these questions for you. Tests from your own file are grade B: people wrote the answers.

## Before you start

- **Countermark** installed. See [Install](/docs/install).
- **An agent** set up in `countermark.yaml`. Any kind works. For your own agent, see [Test an agent you built (HTTP)](/docs/test-http) or [Test an MCP agent](/docs/test-mcp).
- **Your questions and their right answers.** Each answer is one number (`1,275`, `$581.05`, `39.13%`) or a list of names (`Bikes, Clothing, Helmets`).
- **Time.** As long as writing the questions takes. Reading the file takes no time.
- **Cost.** Each question is one call to your agent, at whatever your agent costs.

The output on this page is from a real run against the example HTTP agent in Countermark's source code, with five questions from the built-in sample data.

## Steps

### 1. Write the questions in a file

Make a file with a header row and one question on each row. It needs a `question` column and an `answer` column, in any order. Two more columns are optional: `tolerance`, how far off an answer may be and still pass, and `notes`. CSV, Excel (`.xlsx`, first sheet), YAML and JSON all work.

Save this as `tests/questions.csv`:

```text
question,answer,tolerance,notes
Total revenue for Canada in fiscal 2026,"$1,200,253.69",,
Bikes units sold in 2025,"4,117",,
Gross margin for the United States in 2026,39.13%,0.1%,
Orders from France in 2024,"1,275",,
Average order value in Q4 2026,$581.05,1,Within a dollar is fine
```

A tolerance like `0.1%` is relative to the right answer. A plain number like `1` is in the answer's own unit. With no tolerance, an answer passes within 0.5%, or `score.tolerance`.

### 2. Add the file as a source

List the file under `sources:` in `countermark.yaml`. The path is relative to the folder you run Countermark in.

```yaml
version: 1
agent:
  kind: http
  url: http://127.0.0.1:8000/ask
  body: { question: "{{question}}" }
  answer: $.answer.text
sources:
  - file: tests/questions.csv
```

A file is enough on its own: you don't need `engine:` or a data platform. You can also add it next to other sources, such as `- auto`, and get both.

### 3. Check the setup

```sh
countermark doctor
```

You'll see something like:

```text
  Checking HTTP agent

  [ok] Agent answers                           asked "What data can you answer questions about?", got "I couldn't find anything about that in the Sales model."
  [ok] Right answers from                      1 question file, no data platform

  2 ready
```

### 4. Turn the file into tests

`gen` reads your file and writes each row into the test file, with a stable ID.

```sh
countermark gen
```

You'll see:

```text
writing tests for HTTP agent
[ok] reading the sources: 1 sources
[ok] sampling real values: no dimensions to sample
[ok] writing questions: 5 questions, 3 ways each
[ok] getting right answers: 5 right answers
tests=5 added=5 changed=0 removed=0 failed=0 conflicts=0 file=tests/countermark.tests.yaml
```

Each row becomes a test like this one in `tests/countermark.tests.yaml`:

```yaml
- id: t-0001
  grade: B
  source: file:tests/questions.csv
  kind: file
  question: Total revenue for Canada in fiscal 2026
  unit: currency
  expected: 1200253.69
  computed_by: file:tests/questions.csv
  source_hash: 1e72104f4f57
```

When you change a row and run `gen` again, only that test is rewritten. Commit both files.

### 5. Run the tests

```sh
countermark run
```

You'll see something like:

```text
  -> This run asks 5 questions.
[....] asking 5 questions. Agents that run code can take 30 seconds or more each.
[ok] done in 27ms
wrote ./countermark-report.html
wrote .countermark\runs\20261215-071402.428.json
score=100 pass=5 fail=0 unclear=0 gate=0
```

## Check it worked

Open `countermark-report.html`. Each of your questions is listed with the agent's answer, your right answer, and the source `file:tests/questions.csv`.

To add one test without a question file, add an entry to `tests/countermark.tests.yaml` with an `id` you choose, a `question` and an `expected` answer:

```yaml
- id: my-0001
  question: Revenue from accessories in 2024
  expected: 311120.29
```

Hand-written tests are grade B, and `gen` keeps them. Without an `id`, `run` stops with `test "Revenue from accessories in 2024" has no id`. Every field is in [Test file format](/docs/tests-file).

## Undo or clean up

- To drop the file's tests, remove the `- file:` line from `sources:` and run `countermark gen`. It removes the tests whose source is gone.
- Delete the saved runs and the report: the `.countermark/runs` folder and `countermark-report.html`.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| "The first row has no column named answer (found: question, right answer, tolerance, notes)." | The header row has no column called exactly `answer` (or `question`) | Rename the column. Names don't depend on case, and columns can be in any order |
| `Row 7: "Revenue from locks in 2025" has no answer.` | A row has a question and an empty answer | Add the answer, or remove the row |
| An answer "isn't one number or a list of names" | The answer mixes numbers and words, like `about 1,200 orders` | Write only the number, or only the names |
| "the file doesn't exist" | The path under `sources:` is wrong | Paths are relative to the folder you run Countermark in |
| "question files must be .csv, .xlsx, .yaml or .json" | Another file type | Save the file in one of those formats |

## Next steps

- [Test an agent you built (HTTP)](/docs/test-http): connect your own agent.
- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): change the agent and ask only the failed tests again.
- [Test file format](/docs/tests-file): every field in the test file.
- [Use cases](/docs/use-cases): what else people test with their own questions.
