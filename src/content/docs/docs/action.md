---
title: GitHub Action inputs and outputs
description: "Every input and output of the setup-countermark GitHub Action, with defaults and examples."
kind: reference
---

The `countermark-dev/setup-countermark` action installs Countermark in a GitHub Actions job, runs `countermark run`, writes a job summary, uploads the report, and fails the job when the score is below your gate. For a step-by-step setup, see [Add Countermark to GitHub Actions](/docs/github-actions).

```yaml
- uses: countermark-dev/setup-countermark@v1
  with:
    version: 0.2.4
    gate: 75
```

## Inputs

| Input | Default | What it does | Example |
|---|---|---|---|
| `version` | `0.2.4` | The Countermark version to install, without the v. Pin it, so a new release can't change your results | `version: 0.2.4` |
| `run` | `true` | Runs `countermark run` after installing. `false` only installs Countermark and adds it to `PATH` | `run: false` |
| `working-directory` | `.` | The folder with `countermark.yaml` and the test file | `working-directory: agents/sales` |
| `config` | | The config file, relative to `working-directory`. Empty means `countermark.yaml` | `config: staging.yaml` |
| `gate` | | Fails the job when the score is below this. Empty uses `score.gate` from the config | `gate: 75` |
| `sample` | `auto` | How many tests to ask. `auto` asks 20 on pull requests and every test on other events. A number asks that many on every event. `0` asks every test | `sample: 0` |
| `args` | | More arguments for `countermark run` | `args: --repeat 3 --min-consistency 5` |
| `comment` | `false` | On pull requests, posts the result as a comment and updates it on each run | `comment: true` |
| `baseline` | `true` | Compares with the last run on the baseline branch. Runs on that branch save their results as the `countermark-baseline` artifact; other runs download it | `baseline: false` |
| `baseline-branch` | The default branch | The branch whose runs are the baseline | `baseline-branch: main` |
| `upload` | `true` | Uploads the HTML report and the JSON results as the `countermark-report` artifact | `upload: false` |
| `verify-signature` | `auto` | `auto` checks the release signature with cosign when the release has one. `always` fails without one. `never` checks only the sha256 checksum | `verify-signature: always` |
| `release-url` | GitHub releases | Where release files are downloaded from. Change it only for a mirror | `release-url: https://mirror.contoso.com/countermark` |
| `archive-dir` | | A folder with a build's archives and `checksums.txt`, used instead of downloading. For testing builds that aren't released | `archive-dir: dist` |
| `artifact-suffix` | | Added to the artifact names, for jobs that run Countermark more than once in a workflow, like a matrix | `artifact-suffix: -${{ matrix.agent }}` |
| `github-token` | `github.token` | The token for the pull request comment and the baseline download. Needs `pull-requests: write` and `actions: read` | `github-token: ${{ secrets.GITHUB_TOKEN }}` |

## Outputs

Later steps read these as `steps.<id>.outputs.<name>`.

| Output | What it is |
|---|---|
| `version` | The installed version |
| `path` | The full path to the `countermark` binary |
| `score` | The score, 0 to 100 |
| `gate-passed` | `true` when the score is at or above the gate |
| `flip-rate` | With `--repeat` in `args`, the percent of questions whose answers changed between runs. Empty otherwise |
| `pass` | Tests that passed |
| `fail` | Tests that failed |
| `unclear` | Tests whose answer couldn't be judged |
| `report` | The path to the HTML report |
| `json` | The path to the JSON results |

For example, to use the score in a later step:

```yaml
- uses: countermark-dev/setup-countermark@v1
  id: countermark
  with:
    version: 0.2.4
- run: echo "Score ${{ steps.countermark.outputs.score }}"
```

## When the job fails

The action fails the job when the score is below the gate, when the flip rate is above `--min-consistency`, and when Countermark can't finish: a config problem, a missing secret, or an agent it can't reach. The job summary and the comment say which. The report and JSON are still uploaded when the score is below the gate. See [Exit codes](/docs/exit-codes).

## Secrets

Pass secrets to the step with `env:`, from your repository's secrets, and name them in `countermark.yaml` as `${NAME}`. Never pass them with `with:` or in `args`: inputs are written to the log. When a variable the config names isn't set, Countermark stops before asking anything, names the variable, and exits with 2.

```yaml
- uses: countermark-dev/setup-countermark@v1
  with:
    version: 0.2.4
  env:
    AGENT_TOKEN: ${{ secrets.AGENT_TOKEN }}
```

## Permissions

The workflow needs `contents: read`, `actions: read` to download the baseline, and `pull-requests: write` to comment.

## Related pages

- [Add Countermark to GitHub Actions](/docs/github-actions): the full setup, step by step.
- [Block a pull request when the score drops](/docs/gates): pick a gate.
- [Run tests on a schedule](/docs/schedule): a nightly full run that also saves the baseline.
- [Keep costs down](/docs/costs): use `sample` on pull requests.
