---
title: Test after changing an agent's instructions or model
description: Run the same tests before and after you change an agent, then see exactly which answers got fixed and which broke.
kind: how-to
---

At the end, you'll have two runs of the same tests, one before your change and one after, and a list of what got fixed and what broke.

## Before you start

- Countermark set up for your agent, with tests from `countermark gen`. If not, start with [Your first real test](/docs/first-test).
- The change you want to make: new instructions, a different model, or a new data source.
- Time: two runs of your tests, plus the change.
- Cost: you ask every test twice. On a platform that bills each answer, that's twice the cost of one run. See [Keep costs down](/docs/costs).

:::danger[Warning]
Each run sends every test to your agent. Fabric data agent answers cost about $0.05 each in our live test, and a Databricks Genie service principal's about $0.036. Try `--sample 10` first if you're not sure what a run costs.
:::

## Steps

### 1. Run the tests before you change anything

This run is what you'll compare with.

```sh
countermark run
```

The run is saved in `.countermark/runs`. You'll see something like this, from the built-in sample agent:

```text
  -> This run asks 48 questions.
[ok] done in 480ms
wrote ./countermark-report.html
wrote .countermark\runs\20261215-071031.122.json
score=77 pass=37 fail=8 unclear=3 gate=0
```

If your agent gives different answers from run to run, add `--repeat 3` to both runs, so a flip isn't mistaken for your change. See [Catch answers that change between runs](/docs/repeat).

### 2. Don't write the tests again between runs

Both runs must ask the same tests with the same right answers. Don't run `countermark gen --refresh` until you've compared. If you add a new source in the change, compare first, then run `gen`.

### 3. Make the change and publish it

Change the agent's instructions, its model or its data source in the platform.

Publish it if your platform has drafts. A Microsoft Fabric data agent answers from its published version, so a draft changes nothing. For a Microsoft Foundry prompt agent pinned with `agent.version`, change the version in `countermark.yaml` to test the new one.

### 4. Run the tests again

Use the same command as in step 1, with the same flags.

```sh
countermark run
```

Expected result: a new run in `.countermark/runs`, and a new report.

### 5. Compare the two runs

`diff` compares the last two runs: what got fixed, what broke, and the score change.

```sh
countermark diff
```

You'll see something like this, from the sample agent before and after its mistakes were fixed:

```text
  last run -> Feb 3     77 -> 100   up 23

  [ok] Fixed (11)
    Which country had the most orders in 2025?
    What was the returns rate for clothing in 2026?
    ... 9 more (--all)

  37 unchanged
```

A test that broke shows under "Newly broken", with the old and new answer. `--all` lists every fixed test. To compare older runs, give two run IDs, the file names in `.countermark/runs`:

```sh
countermark diff 20261215-071031.122 20261215-071653.678
```

### 6. Share the comparison

`--format md` writes the comparison as Markdown, for a pull request or a chat message:

```sh
countermark diff --format md
```

```text
**Countermark: 77 → 100** (+23 since the last run)

11 fixed.

37 unchanged.
```

## Check it worked

The `diff` output names your two runs' scores, and every test is either fixed, newly broken or unchanged. If anything is newly broken, open the report and read why it failed before you keep the change.

## Undo or clean up

- To undo the change, put the agent's old instructions, model or source back, and publish it. Run the tests once more and `countermark diff` to confirm you're back to the old score.
- Saved runs are files on your disk. Delete the ones you don't need from `.countermark/runs`. Countermark never uploads them.

## Troubleshooting

### "No saved runs here"

Cause: `diff` reads `.countermark/runs` in the current folder, and there's nothing there yet.

Fix: run `diff` from the folder with `countermark.yaml`, after at least two runs:

```text
[fail] No saved runs here
  Runs are saved in .countermark/runs when countermark run finishes.
  -> Fix: run your tests: countermark run
```

How to confirm it's fixed: `countermark diff` shows two scores.

### Tests show as broken that have nothing to do with the change

Cause: the agent gives different answers to the same question from run to run.

Fix: run both sides with `--repeat 3`. A test then passes only when every answer is right, and the report lists the questions that flipped.

How to confirm it's fixed: the flip rate is 0%, or the flipped questions are the ones you expect.

### The score didn't move at all

Cause: the agent still answers from its old version. On Fabric, the change is a draft until you publish it.

Fix: publish the change, wait for it to take effect, and run again.

How to confirm it's fixed: `diff` shows fixed or newly broken tests.

## Next steps

- [Compare two runs](/docs/compare-runs): more about `diff` and run IDs.
- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): re-ask only what failed, for a cheaper second run.
- [Block a pull request when the score drops](/docs/gates): make this check automatic in CI.
- [Why it failed (causes)](/docs/why-it-failed): read the cause for each failed test.
