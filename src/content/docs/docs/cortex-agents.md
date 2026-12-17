---
platform: cortex-agents
kind: reference
title: Snowflake Cortex Agents
description: Test a Cortex Agent against the semantic views its Cortex Analyst tools use.
---

Countermark asks a Snowflake Cortex Agents object each test question, with no thread, and scores its final answer as the person asking would see it. The right answers come from the semantic views its Cortex Analyst tools use, with their verified queries.

<!-- demo -->
<p class="demo-note">Shown on Databricks. The steps are the same for Snowflake Cortex Agents: connect, run, read the report, fix.</p>
<figure class="demo-video">
<video controls preload="none" playsinline width="1920" height="1080" poster="/media/countermark-demo-databricks-2026-12-17-poster.webp" aria-describedby="cortex-agents-demo-cap">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/countermark-demo-databricks-2026-12-17.mp4" type="video/mp4" />
<track kind="captions" srclang="en" label="English" src="/media/countermark-demo-databricks-2026-12-17.vtt" default />
</video>
<figcaption id="cortex-agents-demo-cap">The Databricks Genie demo, 3 min, with sound and captions. Real runs of Countermark 0.2.4 on our own Genie test space over a metric view, recorded December 17, 2026: a score of 83, the fiscal calendar added to the space's instructions in Genie, then 100. Not a customer. <a href="/media/countermark-demo-databricks-2026-12-17-transcript.txt">Read the transcript</a>.</figcaption>
</figure>
<!-- /demo -->

## Prerequisites

:::danger[Warning]
Each test is one agent run, billed by the tokens it uses, plus each tool and warehouse time. Granting roles needs admin rights. See [Cost](#cost).
:::

- **A role** with:
  - `SNOWFLAKE.CORTEX_USER` or `SNOWFLAKE.CORTEX_AGENT_USER`, to call an agent. `CORTEX_AGENT_USER` doesn't include Cortex Analyst: an agent with Analyst tools needs `SNOWFLAKE.CORTEX_ANALYST_USER` too;
  - USAGE on the agent;
  - the privileges of each tool: SELECT on the semantic views, USAGE on Cortex Search services, and USAGE on the warehouse the agent runs SQL on;
  - USAGE on a warehouse of your own, for the right answers.
- **Sign-in.** A key pair or a programmatic access token, as for [Cortex Analyst](/docs/snowflake#sign-in-options).
- **Cost.** Not measured by us yet. Snowflake bills Cortex Agents in AI Credits per million tokens. See [Cost](#cost).

[`countermark doctor`](/docs/commands/doctor) checks each of these and says how to fix what fails.

### For admins

:::danger[Warning]
Run this as a user who can grant roles.
:::

The admin SQL for [Cortex Analyst](/docs/snowflake#for-admins-a-tester-with-the-least-it-needs) covers the semantic view. Add:

```sql
GRANT DATABASE ROLE SNOWFLAKE.CORTEX_AGENT_USER TO ROLE COUNTERMARK_TESTER;
GRANT USAGE ON AGENT MY_DB.MY_SCHEMA.MY_AGENT TO ROLE COUNTERMARK_TESTER;
```

## Set up

### 1. Connect the agent

Run `init` with the agent's full name, your account identifier and how you sign in:

```sh
countermark init --agent cortex-agent:SALES.PUBLIC.SALES_AGENT --workspace myorg-myaccount --auth keypair
```

`init` writes `countermark.yaml`.

### 2. Add the warehouse and the sign-in

```yaml
agent:
  kind: cortex-agent
  name: SALES.PUBLIC.SALES_AGENT
  account: myorg-myaccount
  warehouse: COMPUTE_WH
sources:
  - auto
auth:
  method: keypair
  user: CM_TESTER
  private_key: ${SNOWFLAKE_PRIVATE_KEY}
```

### 3. Check access

```sh
countermark doctor
```

`doctor` checks:

- sign-in, and the warehouse;
- the agent and its tools. Each Analyst tool shows its semantic view, and whether it runs SQL on a warehouse;
- the Cortex database roles;
- each semantic view it reads.

### 4. Name the sources by hand (optional)

With `auto`, Countermark reads the agent and tests against the semantic views its Cortex Analyst tools use, with their verified queries. These are the same sources as for [Cortex Analyst](/docs/snowflake), with the same grades. You can also name them: `semantic_view:`, `tables:`, `file:`.

A secure agent shows its tools only to its owner role. Then name the semantic views by hand:

```yaml
sources:
  - semantic_view: SALES.PUBLIC.ORDERS_SV
```

## Run your first test

### 1. Write the tests

```sh
countermark gen
```

`gen` writes the questions and works out each right answer on your warehouse.

### 2. Ask a few questions first

:::danger[Warning]
This step runs the agent once for each question, and each run is billed.
:::

```sh
countermark run --sample 10
```

Before it asks, `run` says how many questions it sends and adds: "Each test is one Cortex Agent run. Snowflake bills the agent by the tokens it uses, and each tool on top: Cortex Analyst by tokens, Cortex Search by index size and time, and warehouse time for the SQL it runs." In a terminal it then asks `Go on? [y/N]`. `--yes` skips the question, and CI never asks.

When the run finishes, Countermark writes `countermark-report.html` and prints the score.

### 3. Read the results

Snowflake's agent runs the SQL itself; Countermark doesn't run it again. The SQL is kept to explain failures. If the agent writes SQL but gives no answer, Countermark runs the SQL by the Cortex Analyst rule: one SELECT or WITH query, with your role.

## Sign-in options

The same methods as [Cortex Analyst](/docs/snowflake#sign-in-options):

| Method | When to use it | Setup |
|---|---|---|
| `keypair` | CI, servers, and you | `user`, `private_key` (a file path, or the key itself from an environment variable), and `private_key_passphrase` if the key is encrypted |
| `token` | A programmatic access token | `token: ${SNOWFLAKE_TOKEN}` |
| `oauth` | An OAuth access token you get from your identity provider | `token: ${SNOWFLAKE_OAUTH_TOKEN}` |
| `env` | CI that already sets Snowflake variables | `SNOWFLAKE_TOKEN`, or `SNOWFLAKE_USER` and `SNOWFLAKE_PRIVATE_KEY_PATH` (and `SNOWFLAKE_PRIVATE_KEY_PASSPHRASE`) |

Never write a secret in the file. Use an environment variable.

## CI setup

Follow [Add Countermark to GitHub Actions](/docs/github-actions) or [Add Countermark to Azure DevOps](/docs/azure-devops), with a service user that signs in with a key pair, as [Cortex Analyst's CI setup](/docs/snowflake#ci-setup) describes. Give its role USAGE on the agent and the privileges of each tool. CI never asks before sending questions, so set `--sample` while you try it.

## Permissions

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| `SNOWFLAKE.CORTEX_USER` or `SNOWFLAKE.CORTEX_AGENT_USER` | Calls the agent | Yes |
| `SNOWFLAKE.CORTEX_ANALYST_USER` (agents with Analyst tools, with `CORTEX_AGENT_USER`) | Lets the agent's Analyst tools answer | Yes |
| USAGE on the agent | Reads the agent to find its tools, and asks it questions | Yes |
| SELECT on the semantic views | The agent's tools read them, and Countermark works out the right answers from them | Yes |
| USAGE on Cortex Search services | The agent's search tools use them | Yes |
| USAGE on the warehouse the agent runs SQL on | The agent's Analyst tools run their SQL there | Yes |
| USAGE on a warehouse of your own | Countermark works out the right answers there | Yes |

## Cost

We haven't measured the cost of a Cortex Agents test. How many tokens one question uses depends on the agent's instructions, tools and data, so we can't give a cost per test. What Snowflake says, read on December 11, 2026:

| What | What the source says | Source |
|---|---|---|
| Orchestration | "Orchestration is charged based on the tokens used." "Cortex Agents are billed in AI Credits per million tokens processed", at a rate that depends on the agent's orchestration model | [Cortex Agents docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-agents), [Cortex pricing](https://docs.snowflake.com/en/user-guide/snowflake-cortex/pricing) |
| Rates per model | Table 6(d) lists input, output and cache rates in AI Credits per one million tokens for each model. Two examples: openai-gpt-5.4 is 1.63 input and 9.76 output; openai-gpt-5-mini is 0.16 input and 1.30 output | [Snowflake Service Consumption Table](https://www.snowflake.com/legal-files/CreditConsumptionTable.pdf), "Effective: December 10, 2026", Table 6(d) |
| AI Credit price | "$2.00" with global routing, "$2.20" with regional routing | [Cortex pricing](https://docs.snowflake.com/en/user-guide/snowflake-cortex/pricing) |
| Cortex Analyst tools | "Cortex Analyst is charged per token" when an agent calls it, at the same Table 6(d) rates | [Cortex Agents docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-agents) |
| Cortex Search tools | "6.3 AI Credits per GB/mo of indexed data" | Service Consumption Table, Table 6(e) |
| Warehouse | The SQL an Analyst tool runs uses your warehouse | [Cortex Analyst docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst) |

Run `countermark run --sample 10` and check your account's usage before a full run. [Keep costs down](/docs/costs) has more ways to spend less.

## Limitations

- Countermark scores the agent's final answer. It doesn't run the agent's SQL again, unless the agent writes SQL but gives no answer.
- A secure agent shows its tools only to its owner role, so `auto` can't find its semantic views. Name them by hand.

### Service limits Countermark keeps to

| Limit | Value | What Countermark does |
|---|---|---|
| Agent requests | Snowflake's default is 1,000 a minute per account | Retries 429 answers |

## Troubleshooting

[Troubleshooting](/docs/troubleshooting) and [Messages](/docs/messages) list every message with its fix.

| Symptom | Cause | Fix |
|---|---|---|
| "Cortex Agents allowed" says the role has neither `SNOWFLAKE.CORTEX_USER` nor `SNOWFLAKE.CORTEX_AGENT_USER` | Cortex Agents answer only roles with one of them | Ask an admin to run `GRANT DATABASE ROLE SNOWFLAKE.CORTEX_AGENT_USER TO ROLE ...` |
| "Cortex Agents allowed" says `CORTEX_AGENT_USER` doesn't include Cortex Analyst | The agent has Cortex Analyst tools | Ask an admin to run `GRANT DATABASE ROLE SNOWFLAKE.CORTEX_ANALYST_USER TO ROLE ...` |
| "Agent found" fails | Your role has no USAGE on the agent | Ask an admin to run `GRANT USAGE ON AGENT ... TO ROLE ...` |
| "the agent's spec can't be read, so auto can't find its semantic views" | A secure agent shows its spec only to its owner role | Name them under `sources:`, like `- semantic_view: SALES.PUBLIC.ORDERS_SV` |
| A tool shows "no execution_environment warehouse" | The docs don't say whether the agent runs Analyst's SQL without one | If it answers with SQL only, Countermark runs a single SELECT on your warehouse |
| The agent gives no answer, and the report shows a warning | A tool isn't open to your role. Snowflake carries on and warns | Grant the tool's privileges to your role |

## Related pages

- [Test a Snowflake Cortex agent](/docs/test-snowflake): go from install to a first report, step by step.
- [Snowflake Cortex Analyst](/docs/snowflake): the admin SQL, sign-in and sources these agents share.
- [Add Countermark to GitHub Actions](/docs/github-actions): test on every pull request.
- [Add Countermark to Azure DevOps](/docs/azure-devops): the same in Azure Pipelines.
- [Use a service principal](/docs/service-principal): service sign-in for CI, on Microsoft and Databricks platforms.
- [Release stages](/docs/release-stages): what the stage under the title means.
