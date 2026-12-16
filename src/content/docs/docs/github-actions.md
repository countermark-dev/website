---
title: Add Countermark to GitHub Actions
description: Score your agent on every pull request with the setup-countermark action, comment the result, and sign in to Azure without a stored secret.
kind: how-to
---

At the end, every pull request runs your Countermark tests, fails when the score is below your gate, and gets a comment with the score against your main branch, what got fixed and what broke.

The action, `countermark-dev/setup-countermark`, installs Countermark, checks the download's checksum and signature, runs `countermark run`, writes a job summary, uploads the report, and can comment on the pull request. It's listed on the GitHub Marketplace as [Setup Countermark](https://github.com/marketplace/actions/setup-countermark), and its source is at [countermark-dev/setup-countermark](https://github.com/countermark-dev/setup-countermark).

## Before you start

- **Countermark working on your machine** for this agent: `countermark doctor` passes and `countermark run` finishes. Start with your platform's guide, such as [Test a Databricks Genie space](/docs/test-databricks).
- **A GitHub repository** where you can add workflows and Actions secrets.
- **A sign-in that works without a person:** a token, a key pair or a service principal. For Microsoft Fabric, Microsoft Foundry and Azure Databricks, a service principal can sign in with GitHub's OIDC token, so no secret is stored. See [Use a service principal](/docs/service-principal).
- **Time.** About as long as the run itself. Our Databricks Genie gate asked 10 questions per step.
- **Cost.** Every test sends one question to your agent, and some platforms bill for each one. On pull requests the action asks a sample of 20 tests by default, picked across every source and kind of question, the same 20 each time. On pushes, schedules and manual runs it asks every test. A service principal's Genie questions cost about $0.036 an answer (December 14 and 15, 2026); Fabric answers about $0.05 each (December 13 and 14, 2026).

## Steps

### 1. Commit the config and the tests

The job needs the same files you run locally: `countermark.yaml` and the test file from `countermark gen` (`tests/countermark.tests.yaml` by default). Commit both. Keep secrets out of `countermark.yaml`: write `${VAR}` and pass the value in step 3.

### 2. Store the secrets

Add the values your sign-in needs as Actions secrets: in the repository, **Settings**, **Secrets and variables**, **Actions**. For example `AGENT_TOKEN` for an HTTP agent, `DATABRICKS_TOKEN` for Genie with a token, or `SNOWFLAKE_PRIVATE_KEY` for a key pair (the whole PEM key, with its first and last lines). For Azure without a secret, you store only the client and tenant IDs: see step 4.

### 3. Add the workflow

Create `.github/workflows/countermark.yml`:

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
      - uses: actions/checkout@v7
      - uses: countermark-dev/setup-countermark@v1
        with:
          version: 0.2.3
          gate: 75
          comment: true
        env:
          AGENT_TOKEN: ${{ secrets.AGENT_TOKEN }}
```

Pass secrets with `env:`, never with `with:` or in `args`: inputs are written to the log. Countermark reads them from `${VAR}` in `countermark.yaml`. When one isn't set, it stops before asking anything, names the variable, and exits with code 2.

The inputs you'll use most:

| Input | Default | What it does |
|---|---|---|
| `version` | `0.2.3` | Countermark version to install. Pin it, so a new release can't change your results |
| `gate` | | Fail the job below this score. Empty uses `score.gate` from the config |
| `sample` | `auto` | 20 tests on pull requests, every test otherwise. A number asks that many. `0` asks every test |
| `comment` | `false` | Comment on the pull request, and update it on later runs |
| `args` | | More arguments for `countermark run`, such as `--repeat 3 --min-consistency 5` |
| `working-directory` | `.` | Folder with `countermark.yaml` and the tests file |
| `upload` | `true` | Upload the report and JSON results as the `countermark-report` artifact |
| `run` | `true` | `false` only installs Countermark |

Every input and output is in [GitHub Action inputs and outputs](/docs/action).

### 4. On Azure, sign in without a secret

:::danger[Warning]
Adding a federated credential to an app in Microsoft Entra ID needs rights to manage that app. Fabric's service principal tenant settings need a Fabric admin.
:::

For Microsoft Fabric, Microsoft Foundry and Azure Databricks, the job can sign in as a service principal with GitHub's OIDC token.

1. In Microsoft Entra ID, add a federated credential to the service principal's app: issuer `https://token.actions.githubusercontent.com`, audience `api://AzureADTokenExchange`, and a subject that matches the job. For pull requests the subject is usually `repo:<org>/<repo>:pull_request`, and for a branch `repo:<org>/<repo>:ref:refs/heads/main`.
2. Store the app's client ID and the tenant ID as Actions secrets, for example `AZURE_CLIENT_ID` and `AZURE_TENANT_ID`. They aren't secret values, but keeping them there keeps them out of the file.
3. Set `auth.method: azure-cli` in `countermark.yaml`.
4. Give the job `id-token: write` and sign in with `azure/login` before Countermark:

```yaml
permissions:
  contents: read
  actions: read
  pull-requests: write
  id-token: write        # GitHub's OIDC token for azure/login

jobs:
  countermark:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: azure/login@v3
        with:
          client-id: ${{ secrets.AZURE_CLIENT_ID }}
          tenant-id: ${{ secrets.AZURE_TENANT_ID }}
          allow-no-subscriptions: true
      - uses: countermark-dev/setup-countermark@v1
        with:
          version: 0.2.3
          gate: 75
          comment: true
```

This is how our Databricks Genie live test ran its gate on December 15, 2026, as a Microsoft Entra ID service principal with no secret anywhere.

:::caution[Important]
A Fabric data agent queries its data as whoever calls it, so the service principal needs access to the agent's sources, not only to the workspace. In our live test, a service principal got answers from a data agent over a lakehouse, and none from one over a semantic model. Warehouse sources weren't tested. See [Fabric sources and service principals](#fabric-sources-and-service-principals).
:::

### 5. Open a pull request

Push a branch and open a pull request. The workflow runs on it.

## Check it worked

On the pull request you should see:

- the job's result: it fails when the score is below `gate`, when the flip rate is above `--min-consistency`, or when Countermark can't finish (a config problem, a missing secret, or an agent it can't reach). The summary and the comment say which;
- a job summary with the score, the pass, fail and unclear counts, the top causes, and what changed since the last run on your default branch;
- a comment with the score against the baseline, what got fixed and what broke. It's updated on every run, not posted again;
- the `countermark-report` artifact, with the HTML report and JSON results, uploaded even when the score is below the gate.

In our Databricks Genie gate, a gate of 100 failed as it should, and the steps with `--repeat 3` and with a gate of 50 both scored 90, with a flip rate of 0%. The second run updated the same comment.

**The baseline.** Runs on `main` (push, schedule or manual runs) save their results as the `countermark-baseline` artifact, kept for 90 days. Pull requests in the same workflow compare with the newest one. Until `main` has a run, the summary says there's nothing to compare with yet.

With `--repeat` in `args`, the comment also shows how often answers changed between runs. See [Catch answers that change between runs](/docs/repeat).

## Undo or clean up

- Delete `.github/workflows/countermark.yml`, or add `run: false` to only install Countermark.
- Delete the Actions secrets you added.
- In Microsoft Entra ID, remove the federated credential, and the service principal if you made it only for this.
- Delete old `countermark-report` and `countermark-baseline` artifacts in the workflow runs, if you don't want to wait for them to expire.
- The comment and the HTML report end with a small "Tested with Countermark" link. To leave it out, set `report.credit: false` in `countermark.yaml`.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `AADSTS700213: No matching federated identity record found for presented assertion subject` | The federated credential's subject doesn't match the token GitHub sent | Copy the subject from `azure/login`'s log (`subject claim - repo:...`) into the credential exactly. See [Subjects with IDs](#subjects-with-ids) |
| The job stops before asking, with exit code 2, naming a variable | A `${VAR}` in `countermark.yaml` isn't set on the step | Pass it with `env:` from a secret |
| Fabric answers show as "Agent can't access the data" | The service principal can't read the agent's sources | Give it access to the sources. For a semantic model, use a group: see [Semantic model access for a service principal](#semantic-model-access-for-a-service-principal) |
| A pull request asks only 20 tests | `sample: auto` | Set `sample: 0` to ask every test on pull requests too |
| The comment has no "since main" part | `main` has no run yet, or the baseline has expired | Run the workflow on `main` once |

### Subjects with IDs

GitHub lets an organization or repository change the subject's format, and one common form adds the owner's and the repository's numeric IDs: `repo:<org>@<org id>/<repo>@<repo id>:pull_request`. If the subject doesn't match, `azure/login`'s log prints the subject GitHub sent. To see the format before the first run, ask GitHub: `gh api repos/<org>/<repo>/actions/oidc/customization/sub`. When `use_immutable_subject` is true, the subject starts with its `sub_claim_prefix`, followed by `:pull_request` or `:ref:refs/heads/<branch>`.

### Semantic model access for a service principal

The Power BI API that sets access on a semantic model accepts only users and groups. Asked to add a service principal, it answers "API supported only for User or Group principal types". So:

1. In Microsoft Entra ID, create a security group, for example "Countermark CI", and add only the service principal to it.
2. Give that group Read and Build on the semantic model the agent uses, and nothing else. In the Power BI service, open the model's **Manage permissions** and add the group with **Build**. By API, call `POST https://api.powerbi.com/v1.0/myorg/groups/<workspace id>/datasets/<model id>/users` with `{"identifier": "<group object id>", "principalType": "Group", "datasetUserAccessRight": "ReadExplore"}`. `ReadExplore` is Read plus Build.
3. Run the job again.

A Fabric admin must also turn on the tenant settings that let service principals call the Fabric APIs and the Power BI APIs, and add the service principal to the workspace.

### Fabric sources and service principals

What our live test showed, with the same workspace, questions and service principal:

| The data agent's source | Answered the service principal |
|---|---|
| A lakehouse | Yes. It answered all 20 questions, then all 20 again three times each. In a third run, one question got an HTTP 500 from Fabric and the other 19 were answered |
| A semantic model | No, never. That held even with the setup Microsoft's [service principal page](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-service-principal) asks for: Member on the agent's workspace, and Read and Build on the model through a group. The agent replied that it couldn't get the data |
| A warehouse | Not tested |

Others report the same: see the Fabric community idea [Support Service Principal authentication for Data Agents](https://community.fabric.microsoft.com/t5/Fabric-Ideas/Support-Service-Principal-authentication-for-Data-Agents/idi-p/5130727). Microsoft's [source control page](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-source-control) says service principals are supported in data agents only as part of ALM scenarios. Whichever identity you use, Countermark's own requests stay read-only.

Until Microsoft changes this, a pull request gate with a service principal can't test a Fabric data agent over a semantic model. These work today:

- **Run it on a schedule, signed in as a user.** Run Countermark each day or each week from a machine where someone signed in with `auth.method: user`, instead of on every pull request. Countermark saves the sign-in, so later runs don't ask again until Microsoft wants a new sign-in. See [Run tests on a schedule](/docs/schedule).
- **Give the agent a lakehouse or warehouse source.** A data agent over a lakehouse answered a service principal in our test. Warehouse sources weren't tested.
- **A dedicated user account for CI, only if your company's policy allows it.** Many policies don't allow accounts shared by a pipeline, and multi-factor sign-in or Conditional Access can block one. We haven't tested this setup.

Service principal support for data agents is in preview at Microsoft. We'll test again when Microsoft updates it, and change this page.

## Next steps

- [Block a pull request when the score drops](/docs/gates): choose a gate and a flip rate limit.
- [Run tests on a schedule](/docs/schedule): a nightly full run that also saves the baseline.
- [Use a service principal](/docs/service-principal): set one up for each platform.
- [GitHub Action inputs and outputs](/docs/action): every input and output.
