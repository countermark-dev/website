---
title: Use a service principal
description: Sign Countermark in as a service principal, service user or token on each platform, for CI and servers where nobody can sign in.
kind: how-to
---

At the end, Countermark signs in as an identity of its own, with no person and no browser, so it can run in CI or on a server.

## Before you start

- Countermark set up for your agent and working when you sign in as yourself. See [Your first real test](/docs/first-test).
- Someone who can create an identity on your platform: an app registration in Microsoft Entra ID, a Databricks service principal, or a Snowflake user.
- Someone who can grant that identity read access to the agent and its data.
- Time: about 30 minutes, most of it waiting for access to be granted.
- Cost: none to create the identity. Some platforms bill questions asked by a service principal differently from yours: Databricks Genie questions by users are free through January 31, 2027, and a service principal's are billed already, about $0.036 an answer in our live test (December 14 and 15, 2026).

:::danger[Warning]
Creating an app registration or a service principal, turning on tenant settings and granting access need admin rights. A service principal's secret is a password for your data: store it only as a CI secret, never in a file.
:::

## Steps

### 1. Create the identity

Each platform has its own kind of identity for a program:

| Platform | Identity | Where you create it |
|---|---|---|
| Microsoft Fabric and Power BI | A service principal: an app registration in Microsoft Entra ID | Azure portal, **Microsoft Entra ID**, **App registrations** |
| Microsoft Foundry | A service principal, as for Fabric | Azure portal, **Microsoft Entra ID**, **App registrations** |
| Databricks Genie | A Databricks service principal with an OAuth secret. On Azure Databricks, a Microsoft Entra ID service principal works too | The workspace's admin settings, under service principals |
| Snowflake Cortex Analyst and Cortex Agents | A service user (`TYPE = SERVICE`) that signs in with a key pair | SQL, as an admin: see [Snowflake Cortex Analyst](/docs/snowflake) |
| HTTP and MCP agents | Whatever your agent accepts, usually a token | Your agent |

Expected result: a client ID (and for Microsoft, a tenant ID), or a Snowflake user name.

### 2. Give it read access

Give the identity the same access you have when you test, and nothing more.

| Platform | Access it needs |
|---|---|
| Microsoft Fabric and Power BI | A Fabric admin turns on the tenant settings that let service principals call the Fabric APIs and "Allow service principals to use Power BI APIs". Add the service principal to the agent's workspace. Give the semantic model Read and Build through a security group that holds the service principal: the API that sets model access accepts only users and groups. The agent's sources must be readable by it too |
| Microsoft Foundry | The Foundry User role on the project |
| Databricks Genie | Add the service principal to the workspace. CAN VIEW on the Genie space, CAN USE on its SQL warehouse, and SELECT on the tables and metric views it uses |
| Snowflake | A role with `SNOWFLAKE.CORTEX_USER`, USAGE on the warehouse, and SELECT on the semantic view and its tables, granted to the service user |

Without the right to read the agent's setup (Contributor on a Fabric workspace, CAN EDIT on a Genie space), name the sources by hand in `countermark.yaml`, as the platform pages show. Our Databricks service principal had read access only, and named its metric view by hand.

### 3. Microsoft Fabric: check which agents a service principal can test

:::caution[Important]
Microsoft Fabric has a limitation for service principals. The [Microsoft Fabric and Power BI](/docs/fabric) page shows it under its title, and [Release stages](/docs/release-stages) lists it with every platform's.
:::

In our live test, with the same workspace, questions and service principal, a data agent over a lakehouse answered every question it was asked, apart from one HTTP 500 from Fabric. The same agent over a semantic model never answered, even with Member on the workspace and Read and Build on the model through a group, which is what Microsoft's [service principal page](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-service-principal) asks for. Others report the same in the Fabric community idea [Support Service Principal authentication for Data Agents](https://community.fabric.microsoft.com/t5/Fabric-Ideas/Support-Service-Principal-authentication-for-Data-Agents/idi-p/5130727).

`executeQueries`, which works out the right answers, doesn't work with a service principal on a model with row-level security either. `doctor` warns when that's the case.

For a data agent over a semantic model, these work today:

- Run Countermark on a schedule from a machine where someone signed in with `auth.method: user`. The sign-in is saved, so later runs don't ask again until Microsoft wants a new sign-in.
- Give the agent a lakehouse source, which answered a service principal in our test.

### 4. Point countermark.yaml at the identity

Write `${VARIABLE}` for every secret, and set the variables in CI from secrets.

Microsoft Fabric and Microsoft Foundry, with a client secret:

```yaml
auth:
  method: service-principal
  tenant: contoso.onmicrosoft.com
  client_id: ${AZURE_CLIENT_ID}
  client_secret: ${AZURE_CLIENT_SECRET}
```

Use `certificate` (a PEM or PFX file) instead of `client_secret`, with `certificate_password` if the file has one. Or set `method: env`, and Countermark reads `AZURE_TENANT_ID`, `AZURE_CLIENT_ID` and `AZURE_CLIENT_SECRET` (or `AZURE_CLIENT_CERTIFICATE_PATH`).

Databricks Genie, with a Databricks service principal's OAuth secret:

```yaml
auth:
  method: service-principal
  client_id: ${DATABRICKS_CLIENT_ID}
  client_secret: ${DATABRICKS_CLIENT_SECRET}
```

On Azure Databricks, add `tenant` to sign in as a Microsoft Entra ID service principal instead. Or use `method: token` with `token: ${DATABRICKS_TOKEN}`.

Snowflake, with a service user's key pair:

```yaml
auth:
  method: keypair
  user: CM_TESTER
  private_key: ${SNOWFLAKE_PRIVATE_KEY}
  private_key_passphrase: ${SNOWFLAKE_PRIVATE_KEY_PASSPHRASE}
```

Store the whole PEM key, with its first and last lines, as the secret.

HTTP and MCP agents: send the token in `headers` (or `env` for an MCP command), from a variable: `headers: { Authorization: "Bearer ${AGENT_TOKEN}" }`.

### 5. Check it with doctor

Set the variables in your shell and run `doctor` with the same config CI will use:

```sh
countermark doctor
```

Expected result: `doctor` shows it's signed in as the service principal or service user, and every check passes. On Fabric, it also checks each semantic model for row-level security.

When a variable isn't set, Countermark stops before asking anything and names it:

```text
[fail] Environment variable AGENT_TOKEN isn't set
  countermark.yaml uses ${AGENT_TOKEN} to reach the agent. Nothing was asked.
  -> Fix: set it in this shell, or in CI pass it in from a secret.
```

### 6. In GitHub Actions, sign in without a secret

With a Microsoft Entra ID service principal, GitHub's OIDC token can sign in, so no secret is stored anywhere. Sign in with `azure/login`, and set `auth.method: azure-cli` in `countermark.yaml`. This works for Microsoft Fabric, Microsoft Foundry and Azure Databricks.

In Microsoft Entra ID, add a federated credential to the app: issuer `https://token.actions.githubusercontent.com`, audience `api://AzureADTokenExchange`, and a subject that matches the job. For pull requests the subject is usually `repo:<org>/<repo>:pull_request`, and for a branch `repo:<org>/<repo>:ref:refs/heads/main`.

This is how we ran our Databricks Genie gate on December 15, 2026. The `countermark.yaml`:

```yaml
version: 1
agent:
  kind: genie
  name: Sales Genie
  workspace: https://adb-1234567890123456.7.azuredatabricks.net
sources:
  - metric_view: main.sales.orders_mv
auth:
  method: azure-cli
```

The workflow:

```yaml
name: countermark
on:
  pull_request:

permissions:
  contents: read
  actions: read
  id-token: write        # GitHub's OIDC token for azure/login
  pull-requests: write

jobs:
  countermark:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: azure/login@v2
        with:
          client-id: ${{ secrets.AZURE_CLIENT_ID }}
          tenant-id: ${{ secrets.AZURE_TENANT_ID }}
          allow-no-subscriptions: true
      - uses: countermark-dev/setup-countermark@v1
        with:
          sample: "10"
          gate: "50"
          comment: "true"
```

The client and tenant IDs are Actions secrets because they identify your tenant, not because they're passwords. In our run, each step asked 10 questions as the service principal: a gate of 100 failed as it should, and a gate of 50 passed with a score of 90 and a pull request comment.

Expected result: the job signs in with no secret, and the Countermark step shows a score.

## Check it worked

- `countermark doctor` passes with only the service principal's variables set, and no saved sign-in of yours (run `countermark auth signout` first to be sure).
- The CI job's log ends with a score line, and Countermark's questions show under the service principal in your platform's logs or usage.

## Undo or clean up

- Delete the client secret or certificate, or the federated credential, from the app registration. Then delete the app registration if nothing else uses it.
- Remove the service principal from the Fabric workspace, the security group, the Foundry project or the Databricks workspace, space and warehouse.
- On Snowflake: `DROP USER CM_TESTER;`, and the role if you made one for it.
- Delete the secrets from your CI.

## Troubleshooting

### "AADSTS700213: No matching federated identity record found for presented assertion subject"

Cause: the subject GitHub sent doesn't match the federated credential. Some organizations change the subject's format, for example to add numeric IDs: `repo:<org>@<org id>/<repo>@<repo id>:pull_request`.

Fix: copy the subject from the `azure/login` log (`subject claim - repo:...`) exactly into the federated credential. To see the format before a run: `gh api repos/<org>/<repo>/actions/oidc/customization/sub`.

How to confirm it's fixed: `azure/login` succeeds.

### "Agent can't access the data" for every Fabric question

Cause: a Fabric data agent reads its data as whoever calls it. The service principal can reach the workspace but not the agent's sources, or the source is a semantic model, which didn't answer a service principal in our test.

Fix: give the service principal access to the sources, through a group for a semantic model. For a semantic model agent, use one of the options in step 3.

How to confirm it's fixed: the run's answers have numbers in them.

### "the model uses RLS, and executeQueries doesn't support service principals on RLS models"

Cause: the semantic model has row-level security, so the right answers can't be worked out as a service principal.

Fix: sign in as a user instead: `auth.method: user`. See [Test with row-level security](/docs/row-level-security).

How to confirm it's fixed: `doctor`'s row-level security check passes.

### "a service principal needs client_id and client_secret"

Cause: `auth.method: service-principal` on Databricks without both settings.

Fix: set them from environment variables: `client_id: ${DATABRICKS_CLIENT_ID}`, `client_secret: ${DATABRICKS_CLIENT_SECRET}`.

How to confirm it's fixed: `doctor` shows you signed in to Databricks.

## Next steps

- [Add Countermark to GitHub Actions](/docs/github-actions): the whole workflow.
- [Add Countermark to Azure DevOps](/docs/azure-devops): the same in an Azure pipeline.
- [Sign in, sign out and switch accounts](/docs/sign-in): every sign-in method.
- [Keep costs down](/docs/costs): service principal questions can cost more.
