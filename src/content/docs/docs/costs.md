---
title: Keep costs down
description: Ask fewer questions with --sample, --only failed and fewer repeats, stop warehouses quickly, and check what a run really cost.
kind: how-to
---

At the end, you'll know what one answer costs on your platform, and you'll ask only the questions you need.

Countermark is free. What costs money is your platform: each test is one question to your agent, and working out the right answers runs queries on your warehouse or capacity.

## Before you start

- Countermark set up for your agent, with tests from `countermark gen`.
- Access to your platform's billing: Azure Cost Management for Microsoft Fabric and Microsoft Foundry, `system.billing.usage` for Databricks, or your Snowflake account's usage.
- Time: about 10 minutes to set up, then a day for the platform's bill to show the usage.

What we measured in our own live tests:

| Platform | What one answer cost | Measured |
|---|---|---|
| Microsoft Fabric data agent | About $0.05, as the capacity's Copilot and AI usage | F2, East US, December 13 and 14, 2026: about 300 answers, $15.46 |
| Databricks Genie, asked as a user | About 0.7 DBU a question, free through January 31, 2027 | December 14 and 15, 2026 |
| Databricks Genie, asked as a service principal | About 0.5 DBU a question, about $0.036 an answer at the $0.07 a DBU list price | December 14 and 15, 2026 |

The warehouse or capacity is billed on top, for the time it runs. Your cost depends on your agent, your region and your contract: measure your own with step 7.

## Steps

### 1. See how many questions a run sends

Before it asks anything, `run` says how many questions it will send. For Microsoft Fabric, Databricks Genie and Snowflake agents, it also says how that platform bills, and in a terminal it asks you to go on. `--yes` skips the question; scripts and CI never ask.

With `--repeat`, the count shows the total. On the built-in sample agent:

```text
  -> This run asks 10 questions, 3 times each (30 in all).
```

Expected result: you know the number of answers you'll pay for before you pay.

### 2. Start with a small sample

`--sample` asks only that many tests, picked across every source and kind of question, the same ones each time.

```sh
countermark run --sample 10
```

You'll see something like:

```text
  -> This run asks 10 questions.
score=20 pass=2 fail=5 unclear=3 gate=0
```

The score covers the sample only, so it can differ from a full run's score.

### 3. Re-ask only what failed

After you fix something, `--only failed` asks only the tests that failed or were unclear in the last finished run, and keeps the rest of that run's answers.

```sh
countermark run --only failed
```

Expected result: the count is the number of failed and unclear tests, not all of them. On the sample agent, 8 of 48:

```text
  -> This run asks 8 questions.
```

### 4. Repeat questions only when you need to

`--repeat 3` asks each question three times, so it costs three times as much. `run --sample 40 --repeat 3` is 120 answers: about $6 on Fabric at our measured rate, or about $4.30 as a Databricks Genie service principal, plus warehouse time.

Use `--repeat` to find questions whose answers change, then fix them with `--only failed --repeat 3`, not a full repeated run.

`--phrasings` adds one question for each other phrasing it asks, and the count before the run includes them. In a test run against the built-in sample agent, `run --phrasings 2` sent 48 questions and 62 other phrasings of them, 110 in all. Try it with `--sample` first.

### 5. Write fewer tests

Every test is a question on every full run. `gen --max` caps how many tests `gen` writes from a model (200 by default).

```sh
countermark gen --max 50
```

Expected result: a smaller tests file. `run` asks fewer questions from then on.

### 6. Sample on pull requests, run everything on a schedule

The GitHub Action already does this: on pull requests it asks a sample of 20 tests by default, and on pushes, schedules and manual runs it asks every test. Keep that default, and run the full set once a night or once a week. See [Run tests on a schedule](/docs/schedule).

```yaml
- uses: countermark-dev/setup-countermark@v1
  with:
    gate: 75
    sample: auto
```

`sample: 0` asks every test on pull requests too, which costs the most.

### 7. Stop warehouses and capacities soon after a run

Countermark's queries are short, so most of a warehouse's cost is the time it stays on afterwards.

:::danger[Warning]
Changing a warehouse's or capacity's settings needs admin rights on it, and affects everyone who uses it. Ask its owner first.
:::

- **Databricks:** set the SQL warehouse to auto stop soon after its last query. Our live test used a 2X-Small serverless warehouse that stopped after 1 minute.
- **Snowflake:** set the warehouse to suspend soon after its last query.
- **Microsoft Fabric:** a capacity is billed for the hours it runs, separately from the data agent's answers. Pause a capacity you use only for testing when you're done.

Expected result: the warehouse or capacity shows as stopped or paused a short while after the run ends.

### 8. Check what the run really cost

Run a small sample, wait for the usage to reach your bill, then work out the cost per answer.

- **Microsoft Fabric:** in Azure Cost Management, look for "Copilot and AI Capacity Usage CU" on the days you ran.
- **Databricks:** query `system.billing.usage` by identity and day. Genie questions show under the Serverless Real-time Inference SKU, some hours after use.
- **Snowflake:** Cortex Analyst bills by message, and only successful ones count. Check your account's usage for the day.

Expected result: a cost per answer for your own agent, to multiply by your number of tests.

## Check it worked

Your next run prints a smaller question count than before, and the next bill shows the usage you expected from step 8's cost per answer.

## Undo or clean up

- To ask every test again, run without `--sample`, and set `sample: 0` in the Action if you want full runs on pull requests.
- To write the full set of tests again, run `countermark gen --refresh` without `--max`.
- Put warehouse and capacity settings back if you changed them only for a test.

## Troubleshooting

### "--sample works on a new run only"

Cause: `--sample` can't be used with `--resume` or `--only`, which already pick their own tests.

Fix: use `--only failed` on its own. It asks only the failures of the last run, which was the sample if you sampled.

How to confirm it's fixed: the run starts and prints its question count.

### "No finished run to take failures from"

Cause: `--only failed` needs a finished run to read the failures from.

Fix: run once without it: `countermark run --sample 10` is enough.

How to confirm it's fixed: `countermark run --only failed` prints a question count.

### The bill is higher than the questions explain

Cause: the warehouse or capacity stayed on, or `--repeat` multiplied the answers.

Fix: check the warehouse's auto stop or the capacity's hours (step 7), and count answers as tests times repeats.

How to confirm it's fixed: the next day's usage matches your cost per answer.

## Next steps

- [Run tests on a schedule](/docs/schedule): run everything less often.
- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): the cheapest way to check a fix.
- [Microsoft Fabric and Power BI](/docs/fabric): the Fabric cost figures in full.
- [Databricks Genie](/docs/databricks): what Databricks says about Genie pricing.
