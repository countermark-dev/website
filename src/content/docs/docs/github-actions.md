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
          version: 0.2.0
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

The comment and the HTML report end with a small "Tested with Countermark" link. To leave it out, set `report.credit: false` in `countermark.yaml`.

## Secrets

Pass secrets with `env:`, never with `with:` or in `args`: inputs are written to the log. Countermark reads them from `${VAR}` in `countermark.yaml`. When one isn't set, it stops before asking anything, names the variable, and exits with code 2.

## Sign in to Azure without a secret

For Microsoft Fabric and Foundry, sign in as a service principal with GitHub's OIDC token, so no secret is stored anywhere. Give the job `id-token: write`, sign in with `azure/login`, and set `auth.method: azure-cli` in `countermark.yaml`:

```yaml
permissions:
  contents: read
  actions: read
  pull-requests: write
  id-token: write        # GitHub's OIDC token for azure/login

steps:
  - uses: actions/checkout@v4
  - uses: azure/login@v2
    with:
      client-id: ${{ secrets.AZURE_CLIENT_ID }}
      tenant-id: ${{ secrets.AZURE_TENANT_ID }}
      allow-no-subscriptions: true
  - uses: countermark-dev/setup-countermark@v1
    with:
      gate: 75
      comment: true
```

In Microsoft Entra ID, add a federated credential to the app: issuer `https://token.actions.githubusercontent.com`, audience `api://AzureADTokenExchange`, and a subject that matches the job. For pull requests the subject is usually `repo:<org>/<repo>:pull_request`, and for a branch `repo:<org>/<repo>:ref:refs/heads/main`.

**Some organizations put IDs in the subject.** GitHub lets an organization or repository change the subject's format, and one common form adds the owner's and the repository's numeric IDs: `repo:<org>@<org id>/<repo>@<repo id>:pull_request`. If the subject doesn't match, `azure/login` fails with `AADSTS700213: No matching federated identity record found for presented assertion subject`, and its log prints the subject GitHub sent (`subject claim - repo:...`). Copy that subject exactly into the federated credential. To see the format before the first run, ask GitHub: `gh api repos/<org>/<repo>/actions/oidc/customization/sub`. When `use_immutable_subject` is true, the subject starts with its `sub_claim_prefix`, followed by `:pull_request` or `:ref:refs/heads/<branch>`.

**The agent signs in as that identity too.** A Fabric data agent queries its data as whoever calls it. The service principal needs access to the agent's sources, not only to the workspace. Without it, the agent replies that it doesn't have access, and Countermark reports "Agent can't access the data" for those questions.

**Give a semantic model's access to a group, not to the service principal.** The Power BI API that sets access on a semantic model accepts only users and groups. Asked to add a service principal, it answers "API supported only for User or Group principal types". So:

1. In Microsoft Entra ID, create a security group, for example "Countermark CI", and add only the service principal to it.
2. Give that group Read and Build on the semantic model the agent uses, and nothing else. In the Power BI service, open the model's **Manage permissions** and add the group with **Build**. By API, call `POST https://api.powerbi.com/v1.0/myorg/groups/<workspace id>/datasets/<model id>/users` with `{"identifier": "<group object id>", "principalType": "Group", "datasetUserAccessRight": "ReadExplore"}`. `ReadExplore` is Read plus Build.
3. Run the job again.

### Fabric sources and service principals

**Service principals work with a data agent over a lakehouse, not over a semantic model. Warehouse sources weren't tested.** That's what our live test showed, with the same workspace, questions and service principal:

| The data agent's source | Answered the service principal |
|---|---|
| A lakehouse | Yes. It answered all 20 questions, then all 20 again three times each. In a third run, one question got an HTTP 500 from Fabric and the other 19 were answered. |
| A semantic model | No, never. That held even with the setup Microsoft's [service principal page](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-service-principal) asks for: Member on the agent's workspace, and Read and Build on the model through a group. The agent replied that it couldn't get the data. |
| A warehouse | Not tested |

Others report the same: see the Fabric community idea [Support Service Principal authentication for Data Agents](https://community.fabric.microsoft.com/t5/Fabric-Ideas/Support-Service-Principal-authentication-for-Data-Agents/idi-p/5130727). Microsoft's [source control page](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-source-control) says service principals are supported in data agents only as part of ALM scenarios. Whichever identity you use, Countermark's own requests stay read-only.

### CI with a semantic model agent today

Until Microsoft changes this, a pull request gate with a service principal can't test a Fabric data agent over a semantic model. These work today:

- **Run it on a schedule, signed in as a user.** Run Countermark each day or each week from a machine where someone signed in with `auth.method: user`, instead of on every pull request. Countermark saves the sign-in, so later runs don't ask again until Microsoft wants a new sign-in.
- **Give the agent a lakehouse or warehouse source.** A data agent over a lakehouse answered a service principal in our test. Warehouse sources weren't tested.
- **A dedicated user account for CI, only if your company's policy allows it.** Many policies don't allow accounts shared by a pipeline, and multi-factor sign-in or Conditional Access can block one. We haven't tested this setup.

Service principal support for data agents is in preview. We'll test again when Microsoft updates it, and change this page.

## Inputs

| Input | Default | What it does |
|---|---|---|
| `version` | `0.2.0` | Countermark version to install. Pin it |
| `gate` | | Fail the job below this score. Empty uses `score.gate` |
| `sample` | `auto` | 20 tests on pull requests, every test otherwise. A number asks that many. `0` asks every test |
| `comment` | `false` | Comment on the pull request, and update it later |
| `args` | | More arguments for `countermark run` |
| `working-directory` | `.` | Folder with `countermark.yaml` |
| `upload` | `true` | Upload the report as the `countermark-report` artifact |
| `run` | `true` | `false` only installs Countermark |

The action's README lists every input and output.
