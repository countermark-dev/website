---
title: Test a Databricks Genie space
description: Connect Countermark to a Genie space, write tests from its metric views and example SQL, run a small test and read the score.
kind: how-to
---

At the end, you'll have a score for your Genie space, a report that shows Genie's SQL next to the right SQL for every wrong answer, and a test file you can run again after every change.

## Before you start

- **Countermark** installed. See [Install](/docs/install).
- **A Genie space** in a Databricks workspace, and the URL of that workspace.
- **Permissions:** CAN VIEW on the space, SELECT on the tables and metric views it uses, and CAN USE on its SQL warehouse. CAN EDIT on the space is optional: with it, Countermark finds the space's sources by itself. The full list is in the Genie page's [Prerequisites](/docs/databricks#prerequisites).
- **Time.** A few minutes to connect and check access. Genie can take seconds to minutes per answer, so start with a sample of 10.
- **Cost.** Each test is one Genie question. Our live test used about 0.7 DBU a user question, free through January 31, 2027, and about 0.5 DBU a service principal question: about $0.036 an answer at the $0.07 a DBU list price (December 14 and 15, 2026). Working out the right answers runs SQL on the warehouse, billed for the time it runs. See [Cost](/docs/databricks#cost).

## Steps

### 1. Check that Countermark runs

Make sure the command is on your path and see which version you have.

```sh
countermark version
```

It prints the version number, 0.2.4 at the time of writing, then the build's commit, date and platform.

### 2. Connect the space

Tell Countermark which space to test and where the workspace is. Use the space's title as Genie shows it, or its ID.

```sh
countermark init --agent genie:"Sales Genie" --workspace https://adb-1234567890123456.7.azuredatabricks.net
```

Your browser opens so you can sign in to the workspace, and `init` writes `countermark.yaml`:

```yaml
version: 1
agent:
  kind: genie
  workspace: https://adb-1234567890123456.7.azuredatabricks.net
  name: Sales Genie          # the space's title or ID
sources:
  - auto
```

The browser sign-in comes back to `http://localhost:8020`, so it doesn't work over SSH or in CI. There, or if something else uses that port, sign in another way. On Azure Databricks, after `az login`, add `--auth azure-cli`, as our live test did. Every method is in [Sign-in options](/docs/databricks#sign-in-options).

### 3. Check access

Check every connection and permission before you send any questions.

```sh
countermark doctor
```

`doctor` checks sign-in, the space, its setup, the SQL warehouse and each metric view. Each check that fails says why and what to run. Without CAN EDIT, it shows "Space setup readable: not read: that needs CAN EDIT on the space": then [name the sources by hand](/docs/databricks#set-up).

If the warehouse is stopped, `doctor` says so. It starts on the first query, which can take a few minutes, and it costs money while it runs.

### 4. Write the tests

Turn the space's metric views, example SQL and benchmarks into questions with right answers.

```sh
countermark gen
```

`gen` runs the right-answer SQL on the space's warehouse and writes `tests/countermark.tests.yaml`. Commit it with `countermark.yaml`. A metric view has no fiscal calendar: if your fiscal year doesn't start in January, set `fiscal_start_month` on the source, as in [Set up](/docs/databricks#set-up).

### 5. Ask a few questions first

:::danger[Warning]
A service principal's questions are billed now, and users' questions may be billed from February 1, 2027. The warehouse is billed while it runs.
:::

Start small, so you see the time per answer and the usage before a full run.

```sh
countermark run --sample 10
```

Before it asks, `run` says how many questions it sends to the "Databricks Genie space" and what Databricks says about billing. In a terminal it asks `Go on? [y/N]`. When the run ends, it prints the score and opens `countermark-report.html`.

### 6. Run a bigger sample

Ask more questions, each three times, so you also see answers that change between runs.

```sh
countermark run --sample 40 --repeat 3
```

In our live test, signed in as a user on December 14, 2026, this run scored 68: right every time on 27 of 40 questions, with a flip rate of 5%. The 13 failures had three causes:

- fiscal quarters (7): Genie used calendar quarters for "Q1 of fiscal 2025", and twice asked which fiscal calendar was meant;
- "last quarter" (1): one answer in three used the current quarter;
- percent change (6): Genie returned percentage points, which Countermark 0.2.1 misread. Fixed in 0.2.2.

## Check it worked

Open `countermark-report.html`. You should see:

- the score out of 100, with pass, fail and unclear counts;
- "Why it failed", which groups the failures by cause, with the top cause first;
- for each failure, Genie's answer and its SQL next to the right answer and the right SQL.

To fix what failed, follow [Fix what failed and re-run only the failures](/docs/fix-and-rerun). In our live test, date and fiscal rules in the space's instructions fixed all 13 failures: `run --only failed --repeat 3` then scored 100, with a flip rate of 0%.

## Undo or clean up

- Forget the sign-in Countermark saved:

  ```sh
  countermark auth signout
  ```

  It prints "Signed out. The next command asks who to sign in as." It deletes the saved Microsoft and Databricks sign-ins.
- Delete the saved runs and the report: the `.countermark/runs` folder and `countermark-report.html`.
- To stop testing this space, delete `countermark.yaml` and the `tests` folder.
- Countermark deletes each Genie conversation after reading its answer, and runs only SELECT and DESCRIBE statements, so there's nothing to undo in the workspace. If you made a SQL warehouse only for testing, stop or delete it.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| The browser sign-in never finishes | You're on SSH or in CI, or something else uses port 8020 | Use `token`, `databricks-cli`, `azure-cli` or `service-principal`: see [Sign-in options](/docs/databricks#sign-in-options) |
| `doctor` shows "Space setup readable: not read: that needs CAN EDIT on the space" | You can ask the space but not read its setup | Ask for CAN EDIT, or name the sources with `--source metric_view=...` |
| No fiscal questions, or fiscal answers all fail | A metric view has no fiscal calendar | Set `fiscal_start_month` on the source, and say how your fiscal year works in the space's instructions |
| The first query is slow | The warehouse was stopped and is starting | Wait, or start it first. A warehouse that stops a minute after its last query costs least |

The Genie page's [Troubleshooting](/docs/databricks#troubleshooting) lists more.

## Next steps

- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): put the fix in the space's instructions and check it worked.
- [Catch answers that change between runs](/docs/repeat): find questions Genie answers differently each time.
- [Add Countermark to GitHub Actions](/docs/github-actions): score the space on every pull request, signed in without a secret.
- [Databricks Genie](/docs/databricks): every setting, permission and limit.
