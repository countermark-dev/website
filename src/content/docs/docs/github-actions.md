---
title: GitHub Actions
description: Score every pull request and comment the result.
---

`countermark-dev/setup-countermark` installs Countermark, checks the download's checksum and signature, runs `countermark run`, writes a job summary, uploads the report, and can comment on the pull request. Its source is at [countermark-dev/setup-countermark](https://github.com/countermark-dev/setup-countermark).

```yaml
name: countermark
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read
  actions: read          # download the baseline
  pull-requests: write   # comment on the pull request

jobs:
  countermark:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: countermark-dev/setup-countermark@v1
        with:
          version: 0.1.0
          gate: 75
          comment: true
        env:
          AZURE_TENANT_ID: ${{ secrets.AZURE_TENANT_ID }}
          AZURE_CLIENT_ID: ${{ secrets.AZURE_CLIENT_ID }}
          AZURE_CLIENT_SECRET: ${{ secrets.AZURE_CLIENT_SECRET }}
```

The repo needs `countermark.yaml` and the tests file from `countermark gen`. Commit both.

## What it costs

Every test sends one question to your agent, and some platforms bill for each one. On pull requests the action asks a sample of 20 tests by default, picked across every source and kind of question, the same 20 each time. On pushes, schedules and manual runs it asks every test. Set `sample: 0` to ask every test on pull requests too.

## The comment and the baseline

Runs on `main` save their results as the baseline. Pull requests compare with it, and the comment shows the score against the baseline, what got fixed and what broke. The comment is updated on every run, not posted again.

With `--repeat` in `args`, the comment also shows how often answers changed between runs. See [Asking each question more than once](/docs/repeat).

The comment and the HTML report end with a small "Tested with Countermark" link. To leave it out, set `report.credit: false` in `countermark.yaml`. Both of these come in the next release after 0.1.1.

## Secrets

Pass secrets with `env:`, never with `with:` or in `args`: inputs are written to the log. Countermark reads them from `${VAR}` in `countermark.yaml`. When one isn't set, it stops before asking anything, names the variable, and exits with code 2.

## Inputs

| Input | Default | What it does |
|---|---|---|
| `version` | `0.1.0` | Countermark version to install. Pin it |
| `gate` | | Fail the job below this score. Empty uses `score.gate` |
| `sample` | `auto` | 20 tests on pull requests, every test otherwise. A number asks that many. `0` asks every test |
| `comment` | `false` | Comment on the pull request, and update it later |
| `args` | | More arguments for `countermark run` |
| `working-directory` | `.` | Folder with `countermark.yaml` |
| `upload` | `true` | Upload the report as the `countermark-report` artifact |
| `run` | `true` | `false` only installs Countermark |

The action's README lists every input and output.
