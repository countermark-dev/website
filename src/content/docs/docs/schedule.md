---
title: Run tests on a schedule
description: Run every test each night or each week from GitHub Actions or Azure DevOps, and find out from your CI when the score drops.
kind: how-to
---

At the end, you'll have a scheduled job that runs every test, fails when the score is below your gate, and tells people through your CI's own notifications.

Countermark doesn't send email, chat messages or alerts. When the score is below the gate, `countermark run` exits with code 1, the job fails, and GitHub or Azure DevOps notifies people the way it does for any failed job.

## Before you start

- Countermark in CI already: [Add Countermark to GitHub Actions](/docs/github-actions) or [Add Countermark to Azure DevOps](/docs/azure-devops).
- A gate, in `score.gate` or the pipeline. Without one, a scheduled run never fails on the score. See [Block a pull request when the score drops](/docs/gates).
- A sign-in that works without a person: a service principal, a token or a key pair. See [Use a service principal](/docs/service-principal).
- Time: about 10 minutes.
- Cost: a scheduled run asks every test, every time. On a platform that bills each answer, that's the number of tests times the price, each run. See [Keep costs down](/docs/costs).

:::danger[Warning]
A schedule spends money on its own, night after night, until you turn it off. Work out what one full run costs before you add it: Fabric data agent answers were about $0.05 each in our live test, so 200 tests is about $10 a run.
:::

## Steps

### 1. Add a schedule to your GitHub Actions workflow

Add `schedule` to the same workflow file as your pull request check. The Action saves the results of runs on the default branch (pushes, schedules and manual runs) as the baseline, and looks the baseline up by workflow, so pull requests then compare with last night's run.

```yaml
name: countermark
on:
  pull_request:
  push:
    branches: [main]
  schedule:
    - cron: "0 3 * * *"   # 03:00 UTC every day
  workflow_dispatch:        # a Run workflow button, to test it now

permissions:
  contents: read
  actions: read
  pull-requests: write

jobs:
  countermark:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: countermark-dev/setup-countermark@v1
        with:
          gate: 75
          comment: ${{ github.event_name == 'pull_request' }}
        env:
          AGENT_TOKEN: ${{ secrets.AGENT_TOKEN }}
```

GitHub runs schedules on the default branch, in UTC. With `sample: auto` (the default), scheduled runs ask every test and pull requests ask 20.

Expected result: the workflow's page under **Actions** shows the next run at the time you set.

### 2. Or add a schedule to your Azure DevOps pipeline

Add a `schedules` block to `azure-pipelines.yml`. Azure DevOps runs it in UTC too.

```yaml
schedules:
  - cron: "0 3 * * *"
    displayName: Nightly Countermark run
    branches:
      include:
        - main
    always: true
```

`always: true` runs it even when nothing changed in the repository since the last scheduled run. Without it, Azure DevOps skips those nights, and your agent can change in the platform without a commit.

Expected result: the pipeline's **Scheduled runs** list shows the next run.

### 3. Run it once now

Don't wait for the first night. On GitHub, open **Actions**, pick the workflow and select **Run workflow**. On Azure DevOps, select **Run pipeline**.

Expected result: the job runs every test. Its log ends with the score line, like this one from the built-in sample agent:

```text
[ok] score 77 is above gate 75
score=77 pass=37 fail=8 unclear=3 gate=75
```

### 4. Make sure the right people hear about a failure

The failed job is the alert. Check who your CI tells:

- **GitHub Actions** sends notifications for a scheduled workflow to the person who created it. If someone else later changes its `cron` line, they get them instead, and if the workflow is turned off and on again, the person who turned it on gets them. Each person picks email or web notifications for Actions in their own GitHub notification settings. See [Notifications for workflow runs](https://docs.github.com/en/actions/monitoring-and-troubleshooting-workflows/monitoring-workflows/notifications-for-workflow-runs) in GitHub's docs.
- **Azure DevOps** sends notifications from subscriptions. In **Project settings**, **Notifications**, add a subscription for a failed build of this pipeline, and send it to a person or a team.

To post to a chat tool as well, add a step that runs only when the job fails (`if: failure()` on GitHub, `condition: failed()` on Azure DevOps), using your chat tool's own integration. Countermark has none.

Expected result: on the first failing night, the right people get the CI's failure notification.

## Check it worked

After the first scheduled run:

- the run shows under the workflow's runs, started by `schedule` (GitHub), or under the pipeline's runs as **Scheduled** (Azure DevOps);
- on GitHub, the run's summary shows the score, and a `countermark-baseline` artifact is saved;
- the next pull request's summary compares with that run, under "Since the last run on main".

## Undo or clean up

- Delete the `schedule` block (GitHub) or the `schedules` block (Azure DevOps), and commit. Nothing more runs or costs anything.
- To stop it without a commit on GitHub, open the workflow under **Actions** and select **Disable workflow**. That stops pull request runs of that workflow too.
- Remove any notification subscription you added only for this.

## Troubleshooting

### The schedule doesn't run on GitHub

Cause: GitHub runs schedules only from the workflow file on the default branch, and turns off scheduled workflows in a public repository after 60 days with no activity in it. Both are in GitHub's docs: [the schedule event](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule) and [Disabling and enabling a workflow](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/disabling-and-enabling-a-workflow).

Fix: make sure the change is merged to the default branch. If GitHub turned the workflow off, turn it on again under **Actions**.

How to confirm it's fixed: the next run shows under the workflow, started by `schedule`.

### Azure DevOps skips some nights

Cause: without `always: true`, a schedule runs only when the branch changed since the last successful scheduled run.

Fix: add `always: true` to the schedule.

How to confirm it's fixed: the **Scheduled runs** list shows a run every night.

### The job fails with exit code 2 and a sign-in message

Cause: the schedule runs on a runner with no person to sign in. Browser and device code sign-ins can't finish there.

Fix: use a service principal, a token or a key pair. See [Use a service principal](/docs/service-principal). For a Microsoft Fabric data agent over a semantic model, a service principal doesn't work today: run Countermark on a schedule from a machine where someone signed in as a user, as that page explains. The saved sign-in needs a keychain on that machine.

How to confirm it's fixed: `countermark doctor` with the same config passes on the runner.

## Next steps

- [Block a pull request when the score drops](/docs/gates): the gate the schedule fails on.
- [Compare two runs](/docs/compare-runs): see what changed between last night and tonight.
- [Use a service principal](/docs/service-principal): sign in without a person, per platform.
- [Keep costs down](/docs/costs): run fewer questions per night.
