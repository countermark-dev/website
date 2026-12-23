---
platform: fabric
kind: reference
title: Microsoft Fabric and Power BI data agents
description: Test a Fabric data agent against its own semantic model, example queries and lakehouse tables.
---

Countermark asks a published Microsoft Fabric data agent your test questions and checks each answer against the agent's own sources of truth: its semantic model, its example queries, its lakehouse or warehouse tables and its KQL database tables. You see which answers were wrong, why, and where to put the fix.

<!-- demo -->
<figure class="demo-video">
<video data-clip controls muted loop playsinline preload="none" width="1280" height="720" poster="/media/countermark-clip-fabric-2026-12-14-poster.webp" aria-label="Clip, 20 s, no sound: The Fabric data agent says $2,480,483.69 for revenue last quarter. Countermark runs 40 questions and scores 78, with nine failed. The cause: last quarter read as Q4, not Q3. Date rules go into the agent's instructions, the re-run scores 93, and six are fixed.">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/countermark-clip-fabric-2026-12-14.mp4" type="video/mp4" />
</video>
<figcaption>20 seconds, no sound. Real runs of Countermark 0.2.1 on our own Fabric test agent over sample data, signed in as a user, recorded December 14, 2026: a score of 78, date rules added to the agent's instructions, then 93 with six fixed. Not a customer. <a href="/media/demo-fabric-transcript.txt">Read the transcript of the full demo</a>.</figcaption>
</figure>
<!-- /demo -->

## Prerequisites

:::danger[Warning]
Each test is one data agent answer, and Fabric bills it to the capacity. Turning on tenant settings needs a Fabric or Power BI admin. See [Cost](#cost) before a full run.
:::

- **Licence and capacity.** A Fabric F2 or higher capacity (or P1 or higher). Only published data agents can be called. A work or school account: Fabric and Power BI don't take personal Microsoft accounts.
- **Tenant settings**, turned on by a Fabric or Power BI admin in the admin portal:
  - the Copilot and data agent settings;
  - "Dataset Execute Queries REST API", under Tenant settings, Integration settings;
  - for a service principal only: the settings that let service principals call the Fabric APIs and the Power BI APIs ("Allow service principals to use Power BI APIs").
- **Roles and permissions.**
  - Read access to the workspace.
  - Read and Build permission on each semantic model the agent uses. `executeQueries` needs both.
  - Optional: the Contributor role (or higher) in the workspace, so Countermark can find the agent's sources and example queries by itself. See [Permissions](#permissions).
- **Network.** Port 1433 open to `*.datawarehouse.fabric.microsoft.com`, for table mode. Skip this if you don't use `tables:` sources.
- **Cost.** About $0.05 an answer, measured on an F2 capacity in December 2026. See [Cost](#cost).

[`countermark doctor`](/docs/commands/doctor) checks each of these and says how to fix what fails.

## Set up

### 1. Connect the agent

Run `init` with the agent's name and its workspace (a name or an ID):

```sh
countermark init --agent fabric:SalesAgent --workspace "Northwind Sales"
```

Countermark signs you in with your browser and writes `countermark.yaml`:

```yaml
version: 1
agent:
  kind: fabric
  workspace: Northwind Sales   # the workspace name or ID
  name: SalesAgent             # the data agent name or ID
sources:
  - auto                       # every source in the agent's definition
```

Over SSH, in a container or in CI, or with `--device-code`, Countermark shows a code to enter at microsoft.com/devicelogin instead of opening the browser.

### 2. Check access

```sh
countermark doctor
```

`doctor` checks each step in order and says how to fix what fails: sign-in, the workspace, the agent, the agent's definition, each model's definition, `executeQueries` on each model, the SQL endpoint of each lakehouse, and each KQL database with its tables. It also shows who you're signed in as. In our live test (December 2026), `doctor` signed in with the Azure CLI showed 7 checks ready.

The first time, `doctor` may ask for two more permissions to read the agent's and the model's setup. See [Permissions that Fabric asks for to read a setup](#permissions-that-fabric-asks-for-to-read-a-setup).

### 3. Name the sources by hand (optional)

`auto` uses everything the agent's definition lists. Add or replace sources:

```yaml
sources:
  - auto
  - model: Finance Model         # another semantic model in the workspace
    fiscal_start_month: 7        # only if Countermark can't tell
  - tables: SalesLakehouse       # table mode on a lakehouse or warehouse
  - report: Sales                # a Power BI report's visuals, from its project folder
    path: reports/Sales.Report
    model: Sales Model
  - file: tests/questions.xlsx
```

Each source gives the right answers a grade:

| Source | Grade | How the right answer is worked out |
|---|---|---|
| Example queries in the agent | A | Each example query is run as written: DAX on the semantic model, T-SQL on the lakehouse or warehouse |
| Semantic model | A | Countermark writes the DAX from the model's measures, columns and date table, and runs it with the Power BI `executeQueries` API |
| Power BI report | A | Read from the report's project folder. Each visual's measures with the visual's report, page and visual filters and saved slicers, in DAX on the report's semantic model. See [Power BI report visuals](/docs/report-visuals) |
| Lakehouse or warehouse tables | C | Row counts, sums and distinct counts in T-SQL on the SQL analytics endpoint. Shown, not scored |
| KQL database tables | C | Row counts, sums and distinct counts in KQL on the database's query URI, read-only, as with [`engine: kql`](/docs/kql). Shown, not scored |
| Question files | B | Your own questions and answers |

**Date tables and fiscal years.** Countermark uses the table marked as a date table in the model (or the one most relationships point at). It reads the fiscal start month from the fiscal year column's DAX, in the two common forms `IF(MONTH([Date]) >= 4, YEAR([Date]) + 1, YEAR([Date]))` and `YEAR(EDATE([Date], 9))`. If the column comes from Power Query instead, set `fiscal_start_month`. It reads a few real values of the year, quarter and month columns, so questions use the model's own labels (`FY2026`, `FY26` or `2026`).

## Run your first test

### 1. Write the tests

```sh
countermark gen
```

`gen` writes the questions and works out each right answer from your sources. In our live test, it wrote 188 tests, three phrasings each, all with right answers, in 220 seconds.

### 2. Ask a few questions first

:::danger[Warning]
This step sends questions to the data agent, and each answer is billed to your capacity.
:::

```sh
countermark run --sample 10
```

Before it asks, `run` says how many questions it sends and adds: "Each test is one data agent answer. Fabric bills answers as the capacity's Copilot and AI usage, separate from the hours the capacity runs." In a terminal it then asks `Go on? [y/N]`. `--yes` skips the question, and CI never asks.

When the run finishes, Countermark writes `countermark-report.html` and prints the score. Fabric data agents get 3 minutes for each answer unless you set `run.timeout`. In our live test, a question's answer took about 21 seconds on average.

### 3. Read the results

When a test fails, the report shows the agent's answer next to the right one. The Fabric docs don't say whether a data agent sends back the query it ran. Countermark looks for it in the reply's structured content and run steps, then in a fenced code block in the reply text. When it finds one, it names the cause, such as a wrong measure or a missing filter.

Some causes need no query, because Countermark works out the common wrong answers when it writes the tests: a fiscal year read as a calendar year (or the reverse), an answer for a different period, and a change given as a count when a percent was asked. When the agent's number matches one of those exactly, the report names it. When nothing matches, the cause shows as unknown.

### 4. Fix the agent and run the failures again

Put the fix in the data agent's instructions: open the agent in Fabric, add the rule under its instructions, and publish it. The agent answers from its published version, so a draft changes nothing. Then run the failed tests again:

```sh
countermark run --only failed
```

Add `--repeat 3` if the answers changed between runs.

Date rules belong in the agent's instructions too. In our Fabric test, an agent with short instructions answered every "last month" and "last quarter" question wrong, or differently from run to run. Three rules in the agent's instructions fixed all of them, every time in three runs: today is the current date (`TODAY()` in DAX), "last month" and "last quarter" mean the full calendar period before the current one, and a year on its own is the calendar year.

For a semantic model source, Microsoft also describes two places on the model side: the model's [Prep data for AI](https://learn.microsoft.com/en-us/power-bi/create-reports/copilot-prepare-data-ai-instructions) instructions, which the agent uses until you import the model into it, and the agent's [data source instructions](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-semantic-model-sources) after you do. We couldn't test Prep data for AI on our Direct Lake model: the Power BI service showed only Verified answers for it.

## Sign-in options

Set `auth.method` in `countermark.yaml`:

| Method | When to use it | Setup |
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

### A personal Microsoft account or a guest

Without `tenant`, Countermark signs you in where Microsoft takes only work or school accounts. With a personal account (outlook.com, hotmail.com, live.com), Microsoft's page says you can only use a work or school account. Name your directory and sign in again:

```sh
countermark init --tenant <directory ID>
```

If `countermark.yaml` is already there, this sets `tenant` in it and keeps everything else. You can also write `tenant: <directory ID>` under `auth:` yourself, or set `COUNTERMARK_TENANT` when you run `init`. Your directory ID is the **Tenant ID** on the Overview page of **Microsoft Entra ID** in the Azure portal. With the Azure CLI: `az account show --query tenantId -o tsv`. `doctor` checks this too.

A personal account has a directory once it has an Azure subscription, so this works for Microsoft Foundry. Fabric and Power BI need a work or school account. If you've already run `az login`, `auth.method: azure-cli` works too.

If you're a guest in another organization's tenant, set `tenant` to that organization's directory, the same way, so you sign in there and not in your own.

### Where your sign-in is kept

With `user`, Countermark keeps the sign-in so you don't sign in on every run. The token cache is a file in your user cache folder, encrypted with a key held in the OS keychain (Keychain on macOS, Credential Manager on Windows, the Secret Service on Linux). On a machine without a keychain, you sign in on each run, and `doctor` says so.

If you've signed in with more than one account, Countermark uses the one whose home directory is `auth.tenant`, or, when `tenant` is a domain like `contoso.com`, the account in that domain. A guest account from another directory is used only if it signed in to this directory before, and Countermark prints a line naming it. An account from any other directory is never used: you're asked to sign in.

To sign out, or to sign in as someone else:

```sh
countermark auth signout
```

It deletes the Microsoft and Databricks sign-ins Countermark saved, and the keychain key that encrypts them. The next command asks you to sign in.

### If your tenant blocks the Countermark app

Some tenants need an admin to consent to apps, or block apps they haven't approved. `doctor` says so. Ask an admin to consent, or sign in through the Azure CLI's app instead:

```yaml
auth:
  method: user
  client_id: 04b07795-8ddb-461a-bbee-02f9e1bf7b46
```

### Row-level security

To check answers as a given user sees them, set `agent.impersonate: someone@contoso.com`. Countermark passes it to `executeQueries` as `impersonatedUserName`. Your own account needs permission to impersonate on the model. See [Test with row-level security](/docs/row-level-security).

## CI setup

Follow [Add Countermark to GitHub Actions](/docs/github-actions) or [Add Countermark to Azure DevOps](/docs/azure-devops), and [Use a service principal](/docs/service-principal) for the sign-in. For Fabric, also:

:::danger[Warning]
The tenant settings below need a Fabric admin.
:::

1. A Fabric admin turns on the tenant settings that let service principals call the Fabric APIs and the Power BI APIs ("Allow service principals to use Power BI APIs"), and adds the service principal to the workspace.
2. Give the semantic model Read and Build through a security group that holds the service principal. The API that sets model access accepts only users and groups.
3. Sign in to Azure without a secret, as [GitHub Actions](/docs/github-actions#4-on-azure-sign-in-without-a-secret) describes.

`executeQueries` doesn't work with a service principal on a model that uses row-level security. `doctor` warns when that's the case: sign in as a user instead.

### Which agent sources answer a service principal

A service principal works with a data agent over a lakehouse, not over a semantic model. Warehouse sources weren't tested. In our live test, with the same workspace and service principal, the agent over a lakehouse answered every question it was asked, apart from one HTTP 500 from Fabric. The agent over a semantic model never answered, even with Member on the workspace and Read and Build on the model, which is what Microsoft's [service principal page](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-service-principal) asks for. Others report the same in the Fabric community idea [Support Service Principal authentication for Data Agents](https://community.fabric.microsoft.com/t5/Fabric-Ideas/Support-Service-Principal-authentication-for-Data-Agents/idi-p/5130727). Microsoft's [source control page](https://learn.microsoft.com/en-us/fabric/data-science/data-agent-source-control) says service principals are supported in data agents only as part of ALM scenarios.

Until Microsoft changes this, a pull request gate with a service principal can't test a Fabric data agent over a semantic model. These work today:

- **Run it on a schedule, signed in as a user.** Run Countermark each day or each week from a machine where someone signed in with `auth.method: user`, instead of on every pull request. Countermark saves the sign-in, so later runs don't ask again until Microsoft wants a new sign-in. See [Run tests on a schedule](/docs/schedule).
- **Give the agent a lakehouse or warehouse source.** A data agent over a lakehouse answered a service principal in our test. Warehouse sources weren't tested.
- **A dedicated user account for CI, only if your company's policy allows it.** Many policies don't allow accounts shared by a pipeline, and multi-factor sign-in or Conditional Access can block one. We haven't tested this setup.

Service principal support for data agents is in preview at Microsoft. We'll test again when Microsoft updates it, and change this page.

## Permissions

The first sign-in asks you (or an admin) to consent to these permissions. Microsoft's consent screen shows the Countermark app as published by **Izusoft Technologies Limited**, with Microsoft's verified publisher badge. That means Microsoft has checked the company that publishes the app. It doesn't change what the app can do.

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| `Workspace.Read.All` (Power BI and Fabric) | Lists your workspaces and the items in them | Yes |
| `Lakehouse.Read.All` (Power BI and Fabric) | Reads lakehouse tables, for questions and right answers | Yes |
| `Warehouse.Read.All` (Power BI and Fabric) | Reads warehouse tables, for questions and right answers | Yes |
| `Dataset.Read.All` (Power BI and Fabric) | Reads semantic models and runs DAX queries on them | Yes |
| `DataAgent.Execute.All` (Power BI and Fabric) | Asks your data agent the test questions | Yes |
| `user_impersonation` (Azure SQL Database) | Runs `SELECT` queries on SQL endpoints, as you | Yes |
| `user_impersonation` (Azure Machine Learning Services) | Asks Microsoft Foundry agents the test questions, as you | Yes |
| `Item.ReadWrite.All` (asked for later, with your OK) | Reads the agent's setup: its sources and example queries, and a report's definition for a `report:` source with `api: true` | Countermark only reads, but Microsoft names it a write permission |
| `SemanticModel.ReadWrite.All` (asked for later, with your OK) | Reads a semantic model's setup: its measures, columns and date table | Countermark only reads, but Microsoft names it a write permission |

### Permissions that Fabric asks for to read a setup

Countermark never changes anything in Fabric. But to find an agent's sources by itself (`auto`), it reads the agent's setup and the model's setup with Microsoft's "get definition" APIs, and those APIs ask for a write permission:

| What's read | Permission Microsoft asks for | Role it needs |
|---|---|---|
| The agent's setup: its sources and example queries | `Item.ReadWrite.All` | Contributor on the workspace |
| A semantic model's setup: its measures, columns and date table | `SemanticModel.ReadWrite.All` | Contributor, or write permission on the model |
| A Power BI report's definition, for a `report:` source with `api: true` | `Item.ReadWrite.All` | Contributor on the report's workspace, plus Build on its semantic model. A report read from its project folder needs neither: only Build |

Microsoft's API reference lists only these for [reading an agent's definition](https://learn.microsoft.com/en-us/rest/api/fabric/dataagent/items/get-data-agent-definition), [reading a report's definition](https://learn.microsoft.com/en-us/rest/api/fabric/report/items/get-report-definition) and [reading a semantic model's definition](https://learn.microsoft.com/en-us/rest/api/fabric/semanticmodel/items/get-semantic-model-definition). Fabric requires them even to read. Countermark never writes: its Fabric client refuses any request that isn't a read before it's sent. See `readOnly` in [internal/fabric/client.go](https://github.com/countermark-dev/countermark/blob/main/internal/fabric/client.go) and its test.

How Countermark asks:

- Your first sign-in asks only for read permissions.
- Only `init`, `gen` and `doctor` ask for these two, and only in a terminal. Countermark says why first. Say yes and you sign in once more, for both. Say no and it doesn't ask again during that command. Name your sources by hand instead.
- `run` never asks. Without these permissions it still asks the agent, and the tests keep the right answers `gen` wrote.
- Without a terminal (a script, or `--json`), Countermark doesn't ask, and `doctor` says how to allow them.
- `agent.discovery: true` allows them without asking.

They can't be part of the first sign-in. Microsoft doesn't let one sign-in mix an app's standard permissions with ones asked for later, and making them standard would mean every user grants write access to use a read-only tool.

### Without write permission

To never be asked, turn discovery off (`agent.discovery: false`) and name the sources:

```sh
countermark init --agent fabric:SalesAgent --workspace "Northwind Sales" --no-discovery \
  --source model="Sales Model" --measures "Revenue,Orders,Gross Margin %" --source tables=SalesLakehouse
```

```yaml
agent:
  kind: fabric
  workspace: Northwind Sales
  name: SalesAgent
  discovery: false
sources:
  - model: Sales Model
    measures: [Revenue, Orders, Gross Margin %]
  - tables: SalesLakehouse
```

Without the model's setup, Countermark finds its tables, columns and date table by running `COLUMNSTATISTICS()`, which needs only Read and Build. It can't see measure definitions, so a failed test's cause is less precise, and it can't read the fiscal start month from DAX: set `fiscal_start_month` if your fiscal year doesn't start in January. `doctor` shows what it found.

With only the Viewer role and discovery on, `init` asks for the model, its measures and the lakehouse, and `doctor` shows the definition check as a warning, not a failure. Countermark still asks the agent, but it can't read the example queries.

## Cost

A data agent's answers use the capacity's Copilot and AI usage. Azure bills that separately from the hours the capacity runs, and in a test it can be most of the bill.

| Measured | Figure | When and where |
|---|---|---|
| Cost per answer | About $0.05 | F2 capacity, East US, December 13 and 14, 2026 |
| Copilot and AI usage for about 300 answers | $15.46 of "Copilot and AI Capacity Usage CU" in Azure Cost Management | The same days |
| The capacity's other usage | $1.21 | The same days |

`--repeat 3` asks each question three times, so `run --sample 40 --repeat 3` is 120 answers, about $6 at that rate. For a cheap first run, start with `countermark run --sample 10`, then check the capacity's cost in Azure Cost Management before a full run. [Keep costs down](/docs/costs) has more ways to spend less.

## Limitations

- Example queries in KQL (Eventhouse) or GQL (graph) sources can't be checked yet. `doctor` says how many there are.
- A fiscal year written as `2025-26` isn't supported yet: those questions are left out.
- Without the model's setup, causes are less precise and the fiscal start month must be set by hand. See [Without write permission](#without-write-permission).

### Service limits Countermark keeps to

| Limit | Value | What Countermark does |
|---|---|---|
| `executeQueries` calls | 120 a minute per user | Waits when it reaches the limit. Puts up to 25 one-number questions in one query, so a few hundred tests take a few calls |
| `executeQueries` result | 100,000 rows, 1,000,000 values, 15 MB | Its queries return one number or a short list |
| Fabric API calls | 200 a minute for definitions, 500 for item lists | Retries throttled calls after the time in `Retry-After` |
| Data agent | No published limit | Asks 4 questions at a time by default. Lower it with `run.concurrency` |

## Troubleshooting

[Troubleshooting](/docs/troubleshooting) and [Messages](/docs/messages) list every message with its fix.

| Symptom | Cause | Fix |
|---|---|---|
| Microsoft's sign-in page says you can only use a work or school account | You signed in with a personal Microsoft account and no `tenant` | Run `countermark init --tenant <directory ID>`. Fabric itself needs a work or school account |
| `doctor` says your tenant blocks the Countermark app | The tenant needs an admin to consent to apps | Ask an admin to consent, or use the Azure CLI's app. See [If your tenant blocks the Countermark app](#if-your-tenant-blocks-the-countermark-app) |
| A check named "… answers DAX queries" fails | `executeQueries` needs the tenant setting "Dataset Execute Queries REST API" and both Read and Build on the model | In the Power BI admin portal, turn on Integration settings, Dataset Execute Queries REST API, and give your account Read and Build on the model |
| "Data agent answers over MCP" fails | Only a published data agent can be called. It needs an F2 or higher (or P1 or higher) capacity and the Copilot and data agent tenant settings | Publish the agent in Fabric, then run `countermark doctor` again |
| "Agent definition readable" shows "not read: Fabric requires Item.ReadWrite.All to read it" | Countermark asks for that permission only with your OK | Run `countermark doctor` in a terminal to be asked, set `agent.discovery: true`, or name the sources by hand |
| "the model uses RLS, and executeQueries doesn't support service principals on RLS models" | A service principal can't query a model with row-level security | Sign in as a user instead: `auth.method: user` |
| "… SQL endpoint answers" fails | Table mode uses T-SQL on the SQL analytics endpoint, over TCP port 1433 | Check that port 1433 is open to `*.datawarehouse.fabric.microsoft.com` and that you can read the lakehouse |
| Signed in as a service principal, the report shows "Agent can't access the data" | The agent's source is a semantic model, which didn't answer a service principal in our test | Sign in as a user, or give the agent a lakehouse source. See [Which agent sources answer a service principal](#which-agent-sources-answer-a-service-principal) |
| `doctor` says you sign in on each run | The machine has no OS keychain | Use a service principal on servers: `auth.method: service-principal` |

To send us a log for a bug report, add `--debug`. It writes every request and answer with the values taken out: you see URLs, status codes, timings and the shape of each answer, but no questions, results or agent replies. `--debug=full` keeps everything, says so first, and stays on your machine.

## Related pages

- [Test a Microsoft Fabric data agent](/docs/test-fabric): go from install to a first report, step by step.
- [Use a service principal](/docs/service-principal): set up sign-in for CI and servers.
- [Add Countermark to GitHub Actions](/docs/github-actions): test the agent on every pull request.
- [Add Countermark to Azure DevOps](/docs/azure-devops): the same in Azure Pipelines.
- [Sign in, sign out and switch accounts](/docs/sign-in): manage saved sign-ins.
- [Release stages](/docs/release-stages): what the stage under the title means.
