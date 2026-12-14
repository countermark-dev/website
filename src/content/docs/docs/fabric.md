---
title: Microsoft Fabric data agents
description: Test a Fabric data agent against its own semantic model, example queries and lakehouse tables.
---

<div class="status" role="note"><p><span class="badge ok">Tested live</span> Run against a real Fabric data agent over a semantic model, signed in as a user, with the run on record. In CI with a service principal, an agent whose source is a lakehouse answered, and one whose source is a semantic model didn't. See [Service principals and the agent's source](#service-principals-and-the-agents-source).</p></div>

<figure class="demo-video">
<video controls preload="none" playsinline width="1920" height="1080" poster="/media/demo-fabric-poster.webp" aria-describedby="fabric-demo-cap">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/demo-fabric.mp4" type="video/mp4" />
<track kind="captions" srclang="en" label="English" src="/media/demo-fabric.vtt" default />
</video>
<figcaption id="fabric-demo-cap">1 min 26 s, captions only, no sound needed. Real runs of Countermark 0.2.1 on our own Fabric test agent over sample data, signed in as a user, recorded December 14, 2026: a score of 78, three date rules added to the agent's instructions, then 93. Not a customer.</figcaption>
</figure>

Countermark asks a published Fabric data agent questions and checks each answer against the agent's own sources of truth:

| Source | Grade | How the right answer is worked out |
|---|---|---|
| Example queries in the agent | A | Each example query is run as written: DAX on the semantic model, T-SQL on the lakehouse or warehouse |
| Semantic model | A | Countermark writes the DAX from the model's measures, columns and date table, and runs it with the Power BI `executeQueries` API |
| Lakehouse or warehouse tables | C | Row counts, sums and distinct counts in T-SQL on the SQL analytics endpoint. Shown, not scored |
| Question files | B | Your own questions and answers |

Example queries in KQL (Eventhouse) or GQL (graph) sources can't be checked yet. `doctor` says how many there are.

## Before you start

You need the permissions below. [`countermark doctor`](/docs/commands#doctor) checks each one, and [Troubleshooting](/docs/troubleshooting#fabric-and-power-bi) lists every Fabric message with its fix.

1. **A published data agent.** Only published agents can be called. Data agents need an F2 or higher capacity (or P1 or higher), and the Fabric tenant settings for Copilot and data agents turned on.
2. **The tenant setting "Dataset Execute Queries REST API"** turned on. A Fabric or Power BI admin sets it in the admin portal, under Tenant settings, Integration settings.
3. **Read and Build permission on each semantic model** the agent uses. `executeQueries` needs both.
4. **Optional: the Contributor role (or higher) in the workspace**, so Countermark can find the agent's sources and example queries by itself. Microsoft's API for reading an agent's or a model's setup needs write permission on it, though Countermark only reads. Without it, name the sources by hand (see below). Countermark still asks the agent, but it can't read the example queries.
5. **Port 1433 open** to `*.datawarehouse.fabric.microsoft.com`, for table mode. Skip this if you don't use `tables:` sources.

## Set it up

```sh
countermark init --agent fabric:"Sales Agent" --workspace "Sales Analytics"
countermark doctor
```

`init` writes `countermark.yaml`:

```yaml
version: 1
agent:
  kind: fabric
  workspace: Sales Analytics   # the workspace name or ID
  name: Sales Agent            # the data agent name or ID
sources:
  - auto                       # every source in the agent's definition
```

[`doctor`](/docs/commands#doctor) checks each step and says how to fix what fails: sign-in, the workspace, the agent, the agent's definition, each model's definition, `executeQueries` on each model, and the SQL endpoint of each lakehouse.

### Without write permission

Countermark never changes anything in Fabric. But to find an agent's sources by itself (`auto`), it reads the agent's setup and the model's setup with Microsoft's "get definition" APIs, and those APIs ask for a write permission:

| What's read | Permission Microsoft asks for | Role it needs |
|---|---|---|
| The agent's setup: its sources and example queries | `Item.ReadWrite.All` | Contributor on the workspace |
| A semantic model's setup: its measures, columns and date table | `SemanticModel.ReadWrite.All` | Contributor, or write permission on the model |

Microsoft's API reference lists only these for [reading an agent's definition](https://learn.microsoft.com/en-us/rest/api/fabric/dataagent/items/get-data-agent-definition) and [reading a semantic model's definition](https://learn.microsoft.com/en-us/rest/api/fabric/semanticmodel/items/get-semantic-model-definition). Fabric requires them even to read. Countermark never writes: its Fabric client refuses any request that isn't a read before it's sent. See `readOnly` in [internal/fabric/client.go](https://github.com/countermark-dev/countermark/blob/main/internal/fabric/client.go) and its test.

How Countermark asks:

- Your first sign-in asks only for read permissions.
- Only `init`, `gen` and `doctor` ask for these two, and only in a terminal. Countermark says why first. Say yes and you sign in once more, for both. Say no and it doesn't ask again during that command. Name your sources by hand instead.
- `run` never asks. Without these permissions it still asks the agent, and the tests keep the right answers `gen` wrote.
- Without a terminal (a script, or `--json`), Countermark doesn't ask, and `doctor` says how to allow them.
- `agent.discovery: true` allows them without asking.

They can't be part of the first sign-in. Microsoft doesn't let one sign-in mix an app's standard permissions with ones asked for later, and making them standard would mean every user grants write access to use a read-only tool.

To never be asked, turn discovery off (`agent.discovery: false`) and name the sources:

```sh
countermark init --agent fabric:"Sales Agent" --workspace "Sales Analytics" --no-discovery \
  --source model="Sales Model" --measures "Revenue,Orders,Gross Margin %" --source tables=SalesLakehouse
```

```yaml
agent:
  kind: fabric
  workspace: Sales Analytics
  name: Sales Agent
  discovery: false
sources:
  - model: Sales Model
    measures: [Revenue, Orders, Gross Margin %]
  - tables: SalesLakehouse
```

Without the model's setup, Countermark finds its tables, columns and date table by running `COLUMNSTATISTICS()`, which needs only Read and Build. It can't see measure definitions, so a failed test's cause is less precise, and it can't read the fiscal start month from DAX: set `fiscal_start_month` if your fiscal year doesn't start in January. `doctor` shows what it found.

With only the Viewer role and discovery on, `init` asks for the model, its measures and the lakehouse, and `doctor` shows the definition check as a warning, not a failure.

## Sign in

Set `auth.method`:

| Method | Use it for | Settings |
|---|---|---|
| `user` (default) | You, on your own machine | Optional `tenant`: set it for a personal Microsoft account, or when you're a guest in another organization's tenant. Countermark opens your browser and you sign in to the "Countermark" app. Over SSH, in a container or in CI, or with `--device-code`, it shows a code to enter at microsoft.com/devicelogin instead |
| `service-principal` | CI and servers | `tenant`, `client_id`, and `client_secret` or `certificate` (PEM or PFX), with `certificate_password` if the file has one |
| `env` | CI that already sets Azure variables | `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` (or `AZURE_CLIENT_CERTIFICATE_PATH`) |
| `azure-cli` | Machines where you've run `az login` | Optional `tenant` |

Never write a secret in the file. Use an environment variable:

```yaml
auth:
  method: service-principal
  tenant: contoso.onmicrosoft.com
  client_id: ${FABRIC_CLIENT_ID}
  client_secret: ${FABRIC_CLIENT_SECRET}
```

**A personal Microsoft account.** Without `tenant`, Countermark signs you in where Microsoft takes only work or school accounts. With a personal account (outlook.com, hotmail.com, live.com), Microsoft's page says you can only use a work or school account. Name your directory and sign in again:

```bash
countermark init --tenant <directory ID>
```

If `countermark.yaml` is already there, this sets `tenant` in it and keeps everything else. You can also write `tenant: <directory ID>` under `auth:` yourself, or set `COUNTERMARK_TENANT` when you run `init`. Your directory ID is the **Tenant ID** on the Overview page of **Microsoft Entra ID** in the Azure portal. With the Azure CLI: `az account show --query tenantId -o tsv`. `doctor` checks this too.

A personal account has a directory once it has an Azure subscription, so this works for Microsoft Foundry. Fabric and Power BI need a work or school account. If you've already run `az login`, `auth.method: azure-cli` works too.

**A guest in another organization's tenant.** Set `tenant` to that organization's directory, the same way, so you sign in there and not in your own.

**Where your sign-in is kept.** With `user`, Countermark keeps the sign-in so you don't sign in on every run. The token cache is a file in your user cache folder, encrypted with a key held in the OS keychain (Keychain on macOS, Credential Manager on Windows, the Secret Service on Linux). On a machine without a keychain, you sign in on each run, and `doctor` says so. `doctor` also shows who you're signed in as.

**Which saved sign-in is used.** If you've signed in with more than one account, Countermark uses the one whose home directory is `auth.tenant`, or, when `tenant` is a domain like `contoso.com`, the account in that domain. A guest account from another directory is used only if it signed in to this directory before, and Countermark prints a line naming it. An account from any other directory is never used: you're asked to sign in.

**To sign out**, or to sign in as someone else:

```bash
countermark auth signout
```

It deletes the Microsoft and Databricks sign-ins Countermark saved, and the keychain key that encrypts them. The next command asks you to sign in.

**What you're asked to allow.** Microsoft's consent screen shows the Countermark app as published by **Izusoft Technologies Limited**, with Microsoft's verified publisher badge. That means Microsoft has checked the company that publishes the app. It doesn't change what the app can do. The first sign-in asks you (or an admin) to consent to these permissions, all read-only:

| Permission | API | What Countermark does with it |
| --- | --- | --- |
| `Workspace.Read.All` | Power BI and Fabric | Lists your workspaces and the items in them |
| `Lakehouse.Read.All` | Power BI and Fabric | Reads lakehouse tables, for questions and right answers |
| `Warehouse.Read.All` | Power BI and Fabric | Reads warehouse tables, for questions and right answers |
| `Dataset.Read.All` | Power BI and Fabric | Reads semantic models and runs DAX queries on them |
| `DataAgent.Execute.All` | Power BI and Fabric | Asks your data agent the test questions |
| `user_impersonation` | Azure SQL Database | Runs `SELECT` queries on SQL endpoints, as you |
| `user_impersonation` | Azure Machine Learning Services | Asks Microsoft Foundry agents the test questions, as you |

Two more permissions have "write" in their names: `Item.ReadWrite.All` and `SemanticModel.ReadWrite.All`. They're never part of the first sign-in. Fabric requires them to read an agent's or a model's setup, even though Countermark never writes. Only `init`, `gen` and `doctor` ask for them, with your OK, in one more sign-in. See [Without write permission](#without-write-permission).

**If your tenant blocks the Countermark app.** Some tenants need an admin to consent to apps, or block apps they haven't approved. `doctor` says so. Ask an admin to consent, or sign in through the Azure CLI's app instead:

```yaml
auth:
  method: user
  client_id: 04b07795-8ddb-461a-bbee-02f9e1bf7b46
```

**Service principals.** A Fabric admin must turn on the tenant settings that let service principals call the Fabric APIs and the Power BI APIs ("Allow service principals to use Power BI APIs"), and add the service principal to the workspace. For the agent to read a semantic model, give the model Read and Build through a security group that holds the service principal: the API that sets model access accepts only users and groups. See [GitHub Actions](/docs/github-actions#sign-in-to-azure-without-a-secret). `executeQueries` doesn't work with a service principal on a model that uses row-level security. `doctor` warns when that's the case: sign in as a user instead.

**Row-level security.** To check answers as a given user sees them, set `agent.impersonate: someone@contoso.com`. Countermark passes it to `executeQueries` as `impersonatedUserName`. Your own account needs permission to impersonate on the model.

### Service principals and the agent's source

**A service principal works with a data agent over a lakehouse, not over a semantic model. Warehouse sources weren't tested.** In our live test, with the same workspace and service principal, the agent over a lakehouse answered every question it was asked, apart from one HTTP 500 from Fabric. The agent over a semantic model never answered, even with Member on the workspace and Read and Build on the model, which is what Microsoft's [service principal page](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-service-principal) asks for. Others report the same in the Fabric community idea [Support Service Principal authentication for Data Agents](https://community.fabric.microsoft.com/t5/Fabric-Ideas/Support-Service-Principal-authentication-for-Data-Agents/idi-p/5130727). Microsoft's [source control page](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-source-control) says service principals are supported in data agents only as part of ALM scenarios.

### CI with a semantic model agent today

Until Microsoft changes this, a pull request gate with a service principal can't test a Fabric data agent over a semantic model. These work today:

- **Run it on a schedule, signed in as a user.** Run Countermark each day or each week from a machine where someone signed in with `auth.method: user`, instead of on every pull request. Countermark saves the sign-in, so later runs don't ask again until Microsoft wants a new sign-in.
- **Give the agent a lakehouse or warehouse source.** A data agent over a lakehouse answered a service principal in our test. Warehouse sources weren't tested.
- **A dedicated user account for CI, only if your company's policy allows it.** Many policies don't allow accounts shared by a pipeline, and multi-factor sign-in or Conditional Access can block one. We haven't tested this setup.

Service principal support for data agents is in preview. We'll test again when Microsoft updates it, and change this page.

## Sources

`auto` uses everything the agent's definition lists. Add or replace sources:

```yaml
sources:
  - auto
  - model: Finance Model         # another semantic model in the workspace
    fiscal_start_month: 7        # only if Countermark can't tell
  - tables: SalesLakehouse       # table mode on a lakehouse or warehouse
  - file: tests/questions.xlsx
```

**Date tables and fiscal years.** Countermark uses the table marked as a date table in the model (or the one most relationships point at). It reads the fiscal start month from the fiscal year column's DAX, in the two common forms `IF(MONTH([Date]) >= 4, YEAR([Date]) + 1, YEAR([Date]))` and `YEAR(EDATE([Date], 9))`. If the column comes from Power Query instead, set `fiscal_start_month`. It reads a few real values of the year, quarter and month columns, so questions use the model's own labels (`FY2026`, `FY26` or `2026`). A fiscal year written as `2025-26` isn't supported yet: those questions are left out.

## Cost

A data agent's answers use the capacity's Copilot and AI usage. Azure bills that separately from the hours the capacity runs, and in a test it can be most of the bill.

Our early estimate is about $0.05 an answer. It comes from our own live test on an F2 capacity in East US: on December 13, 2026, about 150 answers posted $7.94 of "Copilot and AI Capacity Usage CU" in Azure Cost Management, and the capacity's other usage that day came to $0.86. We'll update the estimate as more of our test's usage posts.

`--repeat 3` asks each question three times, so `run --sample 40 --repeat 3` is 120 answers, about $6 at that rate. For a cheap first run, start with `countermark run --sample 10`, then check the capacity's cost in Azure Cost Management before a full run.

## Limits Countermark keeps to

| Limit | Value | What Countermark does |
|---|---|---|
| `executeQueries` calls | 120 a minute per user | Waits when it reaches the limit. Puts up to 25 one-number questions in one query, so a few hundred tests take a few calls |
| `executeQueries` result | 100,000 rows, 1,000,000 values, 15 MB | Its queries return one number or a short list |
| Fabric API calls | 200 a minute for definitions, 500 for item lists | Retries throttled calls after the time in `Retry-After` |
| Data agent | No published limit | Asks 4 questions at a time by default. Lower it with `run.concurrency` |

## What's in the report

When a test fails, the report shows the agent's answer next to the right one. The Fabric docs don't say whether a data agent sends back the query it ran. Countermark looks for it in the reply's structured content and run steps, then in a fenced code block in the reply text. When it finds one, it names the cause, such as a wrong measure or a missing filter. Some causes need no query, because Countermark works out the common wrong answers when it writes the tests: a fiscal year read as a calendar year (or the reverse), an answer for a different period, and a change given as a count when a percent was asked. When the agent's number matches one of those exactly, the report names it. When nothing matches, the cause shows as unknown.

### Where to put a fix

"Why it failed" says to put the fix in the data agent's instructions: open the agent in Fabric, add the rule under its instructions, and publish it. The agent answers from its published version, so a draft changes nothing. Then run `countermark run --only failed`, with `--repeat` if the questions flipped.

Date rules belong there too. In our Fabric test, an agent with short instructions answered every "last month" and "last quarter" question wrong, or differently from run to run. Three rules in the agent's instructions fixed all of them, every time in three runs: today is the current date (`TODAY()` in DAX), "last month" and "last quarter" mean the full calendar period before the current one, and a year on its own is the calendar year.

For a semantic model source, Microsoft also describes two places on the model side: the model's [Prep data for AI](https://learn.microsoft.com/en-us/power-bi/create-reports/copilot-prepare-data-ai-instructions) instructions, which the agent uses until you import the model into it, and the agent's [data source instructions](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-semantic-model-sources) after you do. We couldn't test Prep data for AI on our Direct Lake model: the Power BI service showed only Verified answers for it.

## Debug logs

`--debug` writes every request and answer with the values taken out: you see URLs, status codes, timings and the shape of each answer, but no questions, results or agent replies. That's the log to attach to a bug report. `--debug=full` keeps everything, says so first, and stays on your machine.
