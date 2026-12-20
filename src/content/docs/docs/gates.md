---
title: Block a pull request when the score drops
description: Set a minimum score, and optionally a maximum flip rate, so CI fails and the pull request can't merge when the agent gets worse.
kind: how-to
---

At the end, you'll have a gate: a minimum score that fails CI, and a required check that stops a pull request from merging while it fails.

## Before you start

- Countermark in CI already: [Add Countermark to GitHub Actions](/docs/github-actions) or [Add Countermark to Azure DevOps](/docs/azure-devops).
- `countermark.yaml` and the tests file from `countermark gen`, committed to the repository.
- A recent score to start from. The report from your last `countermark run` has it.
- Admin rights on the repository (GitHub) or the Edit policies permission on the branch (Azure DevOps), to make the check required.
- Time: about 10 minutes.
- Cost: the gate itself costs nothing. Every pull request run asks your agent questions, and some platforms bill for each one. See [Keep costs down](/docs/costs).

## Steps

### 1. Pick the gate

Start a little below the score your agent gets today, so the gate catches a drop without failing on today's agent.

Run once and read the score:

```sh
countermark run
```

The last line has the score. On the built-in sample agent it's:

```text
score=77 pass=37 fail=8 unclear=3 gate=0
```

`gate=0` means no gate yet: `run` never fails on the score.

### 2. Set the gate in countermark.yaml

Put the gate in the config, so every run on every machine uses the same one.

```yaml
score:
  gate: 75
```

Run again. When the score is below the gate, `run` says so and exits with code 1. With `gate: 80` on the sample agent:

```text
[fail] score 77 is below gate 80
score=77 pass=37 fail=8 unclear=3 gate=80
```

At or above the gate, it exits with code 0:

```text
[ok] score 77 is above gate 75
score=77 pass=37 fail=8 unclear=3 gate=75
```

### 3. Or set it for one run with --gate

`--gate` overrides `score.gate` for that run only. Use it to try a number before you commit it, or to use a different gate in one pipeline.

```sh
countermark run --gate 85
```

`--gate 0` turns the gate off for that run.

In the GitHub Action, the `gate` input does the same. Empty uses `score.gate`:

```yaml
- uses: countermark-dev/setup-countermark@v1
  with:
    gate: 75
```

### 4. Optional: fail when answers change between runs

An agent can give a different answer each time it's asked. `--repeat` asks each question more than once, and `--min-consistency` fails the run when the flip rate, the percent of questions whose answers changed, is above the number you give.

```sh
countermark run --repeat 3 --min-consistency 0
```

`0` allows no flips. On the sample agent, you'll see something like:

```text
  -> This run asks 48 questions, 3 times each (144 in all).
asked 3 times each: right every time 37 of 48, flip rate 0%
[ok] flip rate 0% is within 0%
score=77 pass=37 fail=8 unclear=3 gate=0 repeat=3 flip_rate=0
```

`--repeat 3` asks three times as many questions, so it costs three times as much. In the Action, pass both flags in `args`:

```yaml
- uses: countermark-dev/setup-countermark@v1
  with:
    gate: 75
    args: --repeat 3 --min-consistency 5
```

`score.min_consistency` sets the same limit in the config. It needs `--repeat` 2 or more (or `run.repeat`); without it, `run` stops with exit code 2. See [Catch answers that change between runs](/docs/repeat).

### 5. Optional: fail when the wording changes an answer

`--phrasings 2` also asks two other phrasings of each question, and `--fail-on-phrasing` fails the run when any of them gets a different number from the question as written. Each phrasing is one more question sent to the agent. `score.fail_on_phrasing` sets the same in the config, and needs `--phrasings` (or `run.phrasings`); without it, `run` stops with exit code 2. See [Phrasing-sensitive questions](/docs/output#phrasing-sensitive-questions).

```sh
countermark run --phrasings 2 --fail-on-phrasing
```

### 6. Make the check required

A failed job only blocks merging once the check is required.

:::danger[Warning]
This step needs admin rights on the repository (GitHub) or the Edit policies permission on the branch (Azure DevOps). It changes who can merge.
:::

On GitHub:

1. Open the repository's **Settings**, then **Rules**, **Rulesets**, and create a branch ruleset for your default branch. (Classic branch protection, under **Settings**, **Branches**, works the same way.)
2. Turn on **Require status checks to pass**.
3. Add the check with your job's name, for example `countermark`. It shows in the list after the workflow has run at least once.

On Azure DevOps:

1. Open **Repos**, **Branches**, then the default branch's **Branch policies**.
2. Under **Build validation**, add your Countermark pipeline and set it to **Required**.

Expected result: a pull request whose run scores below the gate shows a failed check, and the merge button stays blocked.

## Check it worked

Open a pull request and watch the Countermark check. To see the gate fail on purpose, set `gate: 100` in the Action (or `--gate 100`) on a test branch: the job fails with "Score ... is below the gate of 100." and the pull request can't merge. Put the gate back afterwards.

In the Action, the `gate-passed` output is `true` or `false`, and the `score` output holds the score, for later steps.

## Undo or clean up

- Remove `score.gate` from `countermark.yaml`, or set it to `0`. Remove `--gate` and `--min-consistency` from your pipeline.
- Remove the required check from the ruleset or branch protection rule (GitHub), or the build validation policy (Azure DevOps).

## Troubleshooting

### "Score ... is below the gate of ..."

Cause: the run's score is lower than the gate. On pull requests, the Action asks a sample of 20 tests by default, and the score covers that sample only, so it can differ from a full run's score.

Fix:

1. Open the report from the job's `countermark-report` artifact and read the failed tests.
2. Fix the agent, not the tests. See [Fix what failed and re-run only the failures](/docs/fix-and-rerun).
3. If the sample's score is too uneven for your gate, ask more tests on pull requests with the Action's `sample` input, or `sample: 0` for every test.

How to confirm it's fixed: the next run shows "Score ..., at or above the gate of ...".

### "--min-consistency needs --repeat"

Cause: you set a flip rate limit, but each question is asked once, so nothing can flip.

Fix: add `--repeat 3` (or `run.repeat: 3`), as the message says:

```text
[fail] --min-consistency needs --repeat
  Flips are found by asking each question more than once.
  -> Fix: ask each question three times: countermark run --repeat 3 --min-consistency 5
```

How to confirm it's fixed: the run prints a "flip rate" line.

### The required check never runs, and the pull request waits

Cause: the workflow didn't run for this pull request, for example because of a `paths:` filter, so GitHub never gets the check it requires.

Fix: remove the filter from the Countermark workflow, or make the check required only on branches where the workflow always runs.

How to confirm it's fixed: the check shows on the pull request.

### The job fails with exit code 2, 3, 4 or 130

Cause: Countermark didn't finish, so there's no score to gate on. 2 is a config or permission problem, 3 means it couldn't reach or sign in to the platform or agent, 4 is a bug in Countermark, and 130 means it was stopped.

Fix: read the first lines of the error in the job log, and run `countermark doctor` with the same config. See [Exit codes](/docs/exit-codes).

How to confirm it's fixed: the job log ends with a score line.

## Next steps

- [Run tests on a schedule](/docs/schedule): run every test each night, and save the baseline pull requests compare with.
- [Keep costs down](/docs/costs): sample tests on pull requests and run everything less often.
- [Catch answers that change between runs](/docs/repeat): what the flip rate means and how to fix flips.
- [GitHub Action inputs and outputs](/docs/action): every input, including `gate` and `sample`.
