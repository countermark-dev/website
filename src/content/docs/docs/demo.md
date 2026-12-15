---
title: Run the demo
description: See a full Countermark run on built-in sample data, with nothing to set up, and learn what to look at in the report.
kind: tutorial
---

At the end, you'll have seen a full run, read its report, and watched the score change after a fix, all on sample data.

`countermark demo` is built into the CLI: a small sales semantic model, the sample agent's example queries, a question file, and a sample agent built to make common mistakes.

## Before you start

- Countermark installed. See [Install](/docs/install).
- No account and no setup. The demo costs nothing. The only thing it sends anywhere is one anonymous usage count, which you can turn off with `DO_NOT_TRACK=1`.

## 1. Run the demo

```sh
countermark demo
```

You'll see this, from a real run, as CI shows it (the home folder is shown as `/home/you`):

```text
Using the built-in sample: a sales model and a sample agent
[ok] Wrote 48 tests from 3 sources
[....] asking 48 questions.
[ok] done in 115ms
wrote countermark-demo-report.html
wrote /home/you/.cache/countermark/demo/quick/20261211-164403.882.json
score=77 pass=37 fail=8 unclear=3 gate=0
```

In a terminal, the same run draws its progress and the result in colour. The sample agent waits 0.4 to 1.1 seconds before each answer, four questions at a time, like a real agent would. The report opens in your browser and is saved as `countermark-demo-report.html`. To skip the browser, add `--no-open`.

## 2. Look at the report

- "Why it failed" groups the 8 failures into 4 causes: wrong measure, fiscal year, filter value and units.
- Open a failure to see the right query next to the agent's query.
- "Source conflicts" shows one question where the example query and the model disagree, kept out of the score.

## 3. Run it with the fix

```sh
countermark demo --fix
```

This runs the same tests with the sample agent's mistakes fixed. The last line shows the new score:

```text
score=100 pass=48 fail=0 unclear=0 gate=0
```

## 4. Try the bigger sample

```sh
countermark demo --full
```

This is 176 tests from 4 sources, including a lakehouse table. It's the run the [home page](/) and its numbers come from. The last line:

```text
score=81 pass=133 fail=24 unclear=7 gate=0
```

To see a report from a real agent, open [the example report](/example-report): a live run against a test agent on Microsoft Foundry.

## Next steps

- [Your first real test](/docs/first-test): connect your own agent and score it.
- [Why it failed](/docs/why-it-failed): every cause the report can name.
- [Use cases](/docs/use-cases): what people use Countermark for.
