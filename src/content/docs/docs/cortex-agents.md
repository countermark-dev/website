---
title: Snowflake Cortex Agents
description: Test a Cortex Agent against the semantic views its Cortex Analyst tools use.
---

<div class="notyet" role="note"><p><span class="tag beta">beta</span> <b>Built from Snowflake's documented APIs. Beta: we're testing it on real workspaces now.</b></p><p>Countermark's Cortex Agents support has run against a fake Snowflake built from Snowflake's documentation, not yet against a real account.</p></div>

Countermark asks a Cortex Agent object each question, with no thread, and scores its final answer as the person asking would see it. Snowflake's agent runs the SQL itself; Countermark doesn't run it again. The SQL is kept to explain failures. For Cortex Analyst on its own, see [Snowflake Cortex Analyst](/docs/snowflake).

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

Or:

```sh
countermark init --agent cortex-agent:SALES.PUBLIC.SALES_AGENT --workspace myorg-myaccount --auth keypair
```

## Sources

With `auto`, Countermark reads the agent and tests against the semantic views its Cortex Analyst tools use, with their verified queries. These are the same sources as for [Cortex Analyst](/docs/snowflake), with the same grades. You can also name them: `semantic_view:`, `tables:`, `file:`.

A secure agent shows its tools only to its owner role. Then name the semantic views by hand.

## Before you start

Your role needs:

1. **`SNOWFLAKE.CORTEX_USER` or `SNOWFLAKE.CORTEX_AGENT_USER`**, to call an agent. `CORTEX_AGENT_USER` doesn't include Cortex Analyst: an agent with Analyst tools needs `SNOWFLAKE.CORTEX_ANALYST_USER` too.
2. **USAGE on the agent**: `GRANT USAGE ON AGENT DB.SCHEMA.AGENT TO ROLE ...`.
3. **The privileges of each tool**: SELECT on the semantic views, USAGE on Cortex Search services, and USAGE on the warehouse the agent runs SQL on.
4. **USAGE on a warehouse** of your own, for the right answers.

The admin SQL for [Cortex Analyst](/docs/snowflake#for-admins-a-tester-with-the-least-it-needs) covers the semantic view. Add:

```sql
GRANT DATABASE ROLE SNOWFLAKE.CORTEX_AGENT_USER TO ROLE COUNTERMARK_TESTER;
GRANT USAGE ON AGENT MY_DB.MY_SCHEMA.MY_AGENT TO ROLE COUNTERMARK_TESTER;
```

## Cost

Each test is one agent run. `run` says how many questions it will send and asks before it starts. `--sample 10` asks 10. What Snowflake says, read on December 11, 2026:

| What | What the source says | Source |
|---|---|---|
| Orchestration | "Orchestration is charged based on the tokens used." "Cortex Agents are billed in AI Credits per million tokens processed", at a rate that depends on the agent's orchestration model | [Cortex Agents docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-agents), [Cortex pricing](https://docs.snowflake.com/en/user-guide/snowflake-cortex/pricing) |
| Rates per model | Table 6(d) lists input, output and cache rates in AI Credits per one million tokens for each model. Two examples: openai-gpt-5.4 is 1.63 input and 9.76 output; openai-gpt-5-mini is 0.16 input and 1.30 output | [Snowflake Service Consumption Table](https://www.snowflake.com/legal-files/CreditConsumptionTable.pdf), "Effective: December 10, 2026", Table 6(d) |
| AI Credit price | "$2.00" with global routing, "$2.20" with regional routing | [Cortex pricing](https://docs.snowflake.com/en/user-guide/snowflake-cortex/pricing) |
| Cortex Analyst tools | "Cortex Analyst is charged per token" when an agent calls it, at the same Table 6(d) rates | [Cortex Agents docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-agents) |
| Cortex Search tools | "6.3 AI Credits per GB/mo of indexed data" | Service Consumption Table, Table 6(e) |
| Warehouse | The SQL an Analyst tool runs uses your warehouse | [Cortex Analyst docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst) |

How many tokens one question uses depends on the agent's instructions, tools and data, so we can't give a cost per test. Run `--sample 10` and check your account's usage before a full run.

## What doctor checks

- Sign-in, and the warehouse.
- The agent and its tools. Each Analyst tool shows its semantic view, and whether it runs SQL on a warehouse.
- The Cortex database roles.
- Each semantic view it reads.

## Watch out for

- If the agent writes SQL but gives no answer, Countermark runs the SQL by the Cortex Analyst rule: one SELECT or WITH query, with your role.
- If a tool isn't open to your role, Snowflake carries on and warns. When the agent then gives no answer, the warning is in the report.
- Snowflake's default limit is 1,000 agent requests a minute per account. Countermark retries 429s.
