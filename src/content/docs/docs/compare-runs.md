---
title: Compare two runs
description: Use countermark diff to see what got fixed and what broke between two runs, or between two versions of an agent on the same questions.
kind: how-to
---

At the end, you'll see which tests got fixed and which broke between two runs, with the score before and after, in the terminal or as Markdown for a pull request.

## Before you start

- **Two finished runs** in the same folder. `countermark run` saves each run as a JSON file in `.countermark/runs`.
- **The same test file** for both runs, so the tests line up by ID.
- **Time and cost.** None: `diff` reads the saved runs and asks nothing.

The output on this page is from real runs against the example HTTP agent in Countermark's source code.

## Steps

### 1. Compare the last two runs

With no arguments, `diff` compares the newest run with the one before it.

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

The first line gives both scores and the change. Then come the fixed tests, any newly broken tests with their old and new answers, and how many are unchanged. Add `--all` to list every fixed test.

### 2. Compare two runs you choose

Run IDs are the file names in `.countermark/runs`, without `.json`. List them:

```sh
ls .countermark/runs
```

```text
20261215-071232.861.json
20261215-071249.084.json
```

Then name the older run first:

```sh
countermark diff 20261215-071232.861 20261215-071249.084
```

The order matters. With the newer run first, the same change reads as a drop, and each test shows what it was and what it is now:

```text
  last run -> today     100 -> 81   down 19

  [fail] Newly broken (31)
    Which country had the most orders in 2025?
    was United States   now no clear answer
    How many units of helmets did we sell in 2026?
    was 8,009   now 45,341
```

### 3. Compare two versions of an agent

To compare two models, two endpoints or two versions of an agent on the same questions, keep one test file and one config file for each version. For example, `candidate.yaml` is a copy of `countermark.yaml` that points at the new version. Run both from the same folder, then compare:

```sh
countermark run
countermark run --config candidate.yaml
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

Both runs use the test file named in each config (`tests/countermark.tests.yaml` by default), so the tests line up.

### 4. Get the comparison as Markdown

For a pull request comment, a chat message or a ticket, write the comparison as Markdown.

```sh
countermark diff --format md
```

You'll see:

```text
**Countermark: 81 → 100** (+19 since the last run)

31 fixed.

133 unchanged.
```

For a script, `countermark diff --json` gives the same comparison as JSON, with `ScoreFrom`, `ScoreTo` and a `Fixed` list.

## Check it worked

The score line matches the two runs' scores, and the fixed and broken tests add up with the unchanged ones to the tests both runs share. With runs made with `--repeat`, `diff` also shows the flip rate before and after, every attempt's answer for newly broken tests, and a list of tests that now give different answers.

## Undo or clean up

`diff` changes nothing. To clean up, delete run files you don't need from `.countermark/runs`, or the whole folder. Delete any extra config files, like `candidate.yaml`, when you're done.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| "Only one run so far" | `diff` needs two runs to compare | Change something in the agent, then `countermark run` |
| "No saved runs here" | No run has finished in this folder | Run your tests: `countermark run`. Runs are saved in `.countermark/runs` |
| "No saved run called", then the ID you gave | A run ID that isn't in `.countermark/runs` | List the folder and copy the file name without `.json` |
| A rise reads as a drop | The run IDs are in the wrong order | Name the older run first |

## Next steps

- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): get a run worth comparing.
- [Add Countermark to GitHub Actions](/docs/github-actions): compare every pull request with the last run on your main branch, in a comment.
- [Test after changing an agent's instructions or model](/docs/after-changes): a routine for every change.
