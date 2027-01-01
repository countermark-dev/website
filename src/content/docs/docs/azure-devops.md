---
title: Add Countermark to Azure DevOps
description: Run your Countermark tests in an Azure pipeline, fail it below your gate, and show each test in the Tests tab.
kind: how-to
---

At the end, you'll have an Azure pipeline that installs Countermark, runs your tests, fails when the score is below your gate, and shows each test in the run's **Tests** tab.

## Before you start

- A repository with `countermark.yaml` and the tests file from `countermark gen`, both committed.
- A Linux agent, such as the Microsoft-hosted `ubuntu-latest`. The install script is for Linux and macOS. For a self-hosted Windows agent, see [Self-hosted Windows agents](#self-hosted-windows-agents).
- A sign-in that works without a person: a service principal, a token or a key pair. See [Use a service principal](/docs/service-principal).
- Permission to create pipelines and pipeline variables in the project.
- Time: about 15 minutes.
- Cost: each run asks every test, and some platforms bill for each answer. See [Keep costs down](/docs/costs).

:::danger[Warning]
Every pipeline run sends every test to your agent. On Microsoft Fabric, answers cost about $0.05 each in our live test. Try `countermark run --sample 10` in the pipeline first if you don't know what a run costs.
:::

:::note
We ran this pipeline on December 18, 2026, with the built-in sample agent, on a Microsoft-hosted Ubuntu agent and on a self-hosted Windows agent. We haven't run it against a real agent on record. It uses the same commands as the [GitHub Action](/docs/github-actions), which we have.
:::

## Steps

### 1. Add your secrets as secret variables

Countermark reads secrets from environment variables named in `countermark.yaml`, never from the file itself.

In the pipeline, select **Edit**, then **Variables**, and add each secret with **Keep this value secret** turned on. For a Microsoft service principal, that's `AZURE_TENANT_ID`, `AZURE_CLIENT_ID` and `AZURE_CLIENT_SECRET`.

Expected result: the variables show in the list, with secret values hidden.

### 2. Point countermark.yaml at the variables

For a Microsoft service principal, `env` reads the three `AZURE_` variables:

```yaml
auth:
  method: env
```

For other platforms, write `${VARIABLE}` where the secret goes, as the platform's page shows, for example `token: ${DATABRICKS_TOKEN}`.

### 3. Add the pipeline file

Add `azure-pipelines.yml` to the repository:

```yaml
trigger:
  branches:
    include: [main]

pool:
  vmImage: ubuntu-latest

steps:
  - script: |
      curl -fsSL https://countermark.sh/install | sh
      echo "##vso[task.prependpath]$HOME/.local/bin"
    displayName: Install Countermark
    env:
      CM_VERSION: 0.2.7

  - script: countermark run --gate 75
    displayName: Run Countermark
    env:
      AZURE_TENANT_ID: $(AZURE_TENANT_ID)
      AZURE_CLIENT_ID: $(AZURE_CLIENT_ID)
      AZURE_CLIENT_SECRET: $(AZURE_CLIENT_SECRET)

  - script: countermark report --format junit
    displayName: Export JUnit
    condition: always()

  - task: PublishTestResults@2
    displayName: Publish test results
    condition: always()
    inputs:
      testResultsFormat: JUnit
      testResultsFiles: countermark-junit.xml

  - publish: countermark-report.html
    artifact: countermark-report
    displayName: Upload the report
    condition: always()
```

What each part does:

- `CM_VERSION` pins the version the install script installs, so a new release can't change your results. The script checks the download's checksum and installs to `~/.local/bin`. The `##vso[task.prependpath]` line puts that folder on the `PATH` for the later steps.
- Map secret variables into a step with `env:`, as above. Azure Pipelines doesn't pass secret variables to scripts unless you do.
- `run` exits with code 1 when the score is below the gate, so the step fails. Leave out `--gate` to use `score.gate` from `countermark.yaml`.
- `countermark report --format junit` writes `countermark-junit.xml` from the same run, with one test case per test. Unclear answers count as failures in JUnit, so they're visible.
- `condition: always()` exports and publishes the results even when the gate fails.

#### Self-hosted Windows agents

On a self-hosted Windows agent, use your agent pool and install with the PowerShell script instead. Change the `pool` and the first step, and keep the other steps:

```yaml
pool:
  name: Default

steps:
  - powershell: |
      irm https://countermark.sh/install.ps1 | iex
      Write-Host "##vso[task.prependpath]$env:CM_INSTALL_DIR"
    displayName: Install Countermark
    env:
      CM_VERSION: 0.2.7
      CM_INSTALL_DIR: $(Agent.ToolsDirectory)\countermark
```

`CM_INSTALL_DIR` keeps this copy in the agent's tools folder. The script says that folder isn't on your `PATH`. The `prependpath` line adds it for the later steps. The first run waits for permission to use the pool: open the run, select **View**, then **Permit**.

### 4. Run the pipeline

Create the pipeline from the file and run it: open **Pipelines**, select **New pipeline** (**Create Pipeline** for the project's first one), then **Azure Repos Git** and your repository. Azure Pipelines finds `azure-pipelines.yml` at the root and shows it for review. If it doesn't, choose **Existing Azure Pipelines YAML file**. Then select **Run**.

Expected result: the Run Countermark step's log ends with the score. You'll see something like this, from the built-in sample agent with a gate of 85:

```text
[fail] score 77 is below gate 85
score=77 pass=37 fail=8 unclear=3 gate=85
```

The step fails, and the pipeline goes on to publish the results.

### 5. Run it on pull requests

For a repository in Azure Repos, pull request runs come from a branch policy, not from the YAML file.

:::danger[Warning]
Branch policies need the Edit policies permission on the branch, and change who can merge.
:::

Open **Repos**, **Branches**, then your default branch's **Branch policies**. Under **Build validation**, add this pipeline and set it to **Required**. For a GitHub repository built in Azure Pipelines, add a `pr:` block to the YAML file instead.

Expected result: a pull request shows the pipeline as a required check. See [Block a pull request when the score drops](/docs/gates).

## Check it worked

Open the pipeline run:

- the **Tests** tab lists one test per Countermark test, with failed and unclear tests as failures, and each failure shows the right answer and what the agent said;
- the `countermark-report` artifact holds the HTML report;
- the run fails when the score is below the gate, and passes otherwise.

## Undo or clean up

- Delete `azure-pipelines.yml`, then delete the pipeline under **Pipelines**.
- Remove the build validation policy from the branch.
- Delete the secret variables, and delete or rotate the service principal's secret if you made it only for this.

## Troubleshooting

### "countermark: command not found"

Cause: the install folder isn't on the `PATH`. `##vso[task.prependpath]` takes effect from the next step, not the one that sets it.

Fix: keep the install in its own step, before the step that runs `countermark`, with the `prependpath` line.

How to confirm it's fixed: the Run Countermark step prints the run.

### "Environment variable ... isn't set"

Cause: `countermark.yaml` names a variable the step doesn't have. Secret variables aren't passed to scripts unless you map them.

Fix: add the variable to the step's `env:`, as `NAME: $(NAME)`. Countermark stops before asking anything and names the variable:

```text
[fail] Environment variable AGENT_TOKEN isn't set
  countermark.yaml uses ${AGENT_TOKEN} to reach the agent. Nothing was asked.
  -> Fix: set it in this shell, or in CI pass it in from a secret.
```

How to confirm it's fixed: the step gets past sign-in.

### The Tests tab is empty

Cause: the run didn't finish, so there was nothing to export, or the publish step didn't find the file.

Fix: read the Run Countermark step's log first. Check that `testResultsFiles` is `countermark-junit.xml` and that it runs in the folder with `countermark.yaml`.

How to confirm it's fixed: the Publish test results step finds one file.

## Next steps

- [Block a pull request when the score drops](/docs/gates): pick a gate and make the check required.
- [Run tests on a schedule](/docs/schedule): add a nightly run with `schedules`.
- [Use a service principal](/docs/service-principal): sign in without a person, per platform.
- [Output formats](/docs/output): what's in the JUnit, JSON and HTML reports.
