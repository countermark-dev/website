---
title: Fix what failed and re-run only the failures
description: Use the report's causes and fix prompts to change your agent, then ask only the failed tests again and see what the fix changed.
kind: how-to
---

At the end, you'll have fixed the top cause of your agent's wrong answers, checked the fix by asking only the tests that failed, and seen the score before and after.

## Before you start

- **A finished run** with failures: `countermark run` has written `countermark-report.html` and saved the run in `.countermark/runs`.
- **Permission to change the agent:** its instructions, its example queries or its code.
- **Time.** Asking again takes only as long as the failed tests: in our Fabric live test, 9 failed questions instead of 40.
- **Cost.** One question per failed test (times `--repeat`), at your platform's rate. See your platform's cost section, for example [Fabric](/docs/fabric#cost) or [Databricks Genie](/docs/databricks#cost).

The output on this page is from a real run against the example HTTP agent in Countermark's source code, which makes the same mistakes as the agent in `countermark demo`.

## Steps

### 1. Find the top cause

Open `countermark-report.html` and go to "Why it failed". Failures are grouped by cause, with the biggest group first: one fix often clears many failures. To see the same list in the terminal:

```sh
countermark report --format md --out -
```

You'll see something like:

```text
## Countermark: HTTP agent

**Score 81 / 100**. 133 pass, 24 fail, 7 unclear.

| Why it failed | Tests |
|---|---:|
| Wrong measure: Sales Amount used for revenue | 11 |
| Fiscal year read as calendar year | 6 |
| Filter value: "UK" vs "United Kingdom" | 4 |
| Missed a filter on Category | 1 |
| Double count: counted rows, not distinct values | 1 |
| Units: a count instead of a rate | 1 |
```

What each cause means is in [Why it failed (causes)](/docs/why-it-failed).

### 2. Read the failure and copy its fix prompt

Open a failure under "Failures, worst cause first". It shows the agent's answer, the right answer, the right query next to the query the agent ran, and a fix. Select **Copy fix prompt** to get a ready-made request you can paste into the agent's instructions or give to an AI coding tool. For the top cause above:

```text
My data agent answered "What was revenue from locks in fiscal 2025?" with $266,461.15. The correct answer is $261,651.22 from example queries on SalesAgent. The agent's query used SUM(Sales[SalesAmount]) instead. 10 other questions fail the same way. Update the agent's instructions so revenue always uses [Revenue], then run `countermark run --only failed`.
```

### 3. Make the fix in the agent

Change the agent, not the tests. Where the fix goes depends on the platform:

| Platform | Where to put the fix |
|---|---|
| Microsoft Fabric | The data agent's instructions. Then publish the agent: it answers from its published version, so a draft changes nothing |
| Databricks Genie | The Genie space's instructions |
| Microsoft Foundry | The agent's instructions, saved as a new version |
| Snowflake | The semantic view's definitions and verified queries, or the Cortex Agent's instructions |
| Your own HTTP or MCP agent | Its prompt or code. Restart it if it needs a restart |

In our Fabric live test, three date rules in the data agent's instructions fixed the "last month" and "last quarter" failures: today is the current date (`TODAY()` in DAX), "last month" and "last quarter" mean the full calendar period before the current one, and a year on its own is the calendar year. In our Databricks live test, rules for the fiscal calendar and "last quarter" in the space's instructions fixed every failure.

### 4. Ask only the tests that failed

`--only failed` asks the tests that failed or were unclear in the last finished run. The tests that passed keep their result, so the score still covers every test.

```sh
countermark run --only failed
```

You'll see something like:

```text
  -> This run asks 31 questions.
[....] asking 31 questions. Agents that run code can take 30 seconds or more each.
[ok] done in 93ms
wrote ./countermark-report.html
wrote .countermark\runs\20261215-071249.084.json
score=100 pass=164 fail=0 unclear=0 gate=0
```

If the failures gave different answers between runs, check the fix the same way: `countermark run --only failed --repeat 3`. See [Catch answers that change between runs](/docs/repeat).

### 5. See what the fix changed

Compare this run with the one before.

```sh
countermark diff
```

You'll see something like:

```text
  last run -> today     81 -> 100   up 19

  [ok] Fixed (31)
    Which country had the most orders in 2025?
    How many units of helmets did we sell in 2026?
    ... 29 more (--all)

  133 unchanged
```

Real agents rarely go to 100 in one fix. In our live tests:

- Microsoft Fabric: `run --only failed --repeat 3` after the three date rules took the score from 78 to 93. `diff` showed 6 fixed, and the flip rate went from 10% to 8%, with 3 questions still giving different answers.
- Databricks Genie: `run --only failed --repeat 3` passed all 13 failed tests, every time. The score went from 68 to 100, and the flip rate from 5% to 0%.

## Check it worked

- `diff` lists the fixed tests, and anything newly broken under "Newly broken".
- The report's "Since last run" box shows the change.
- Run every test now and then (`countermark run`), not only the failures: a fix for one cause can break answers that used to pass.

## Undo or clean up

- If the fix made things worse, put the agent's old instructions or code back (in Fabric, publish the earlier instructions again), then run `countermark run` to get a fresh score.
- Old runs stay in `.countermark/runs`, one JSON file each. Delete the ones you don't need, or the whole folder. `diff` and `--only failed` use the newest runs left there.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| "No finished run to take failures from" | No run has finished in this folder, or `.countermark/runs` was deleted | Run everything first: `countermark run` |
| "--sample works on a new run only" | `--sample` can't be used with `--only` or `--resume` | Leave out `--sample`: `--only failed` already asks only the failures |
| The same questions still fail after a Fabric fix | The data agent wasn't published after the change | Publish the agent, then ask again |
| A test passes once and fails the next time | The agent answers differently between runs | Check the fix with `--repeat 3` |
| The run asks 0 questions | Nothing failed or was unclear last time | Nothing to fix. Run `countermark run` for a full check |

## Next steps

- [Compare two runs](/docs/compare-runs): compare any two saved runs, or two versions of the agent.
- [Catch answers that change between runs](/docs/repeat): make sure the fix holds every time.
- [Block a pull request when the score drops](/docs/gates): keep the fix from being undone.
