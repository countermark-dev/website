---
title: Test a Snowflake Cortex agent
description: Test Snowflake Cortex Analyst or a Cortex Agent against its semantic views and verified queries, from a least-privilege role to a first score.
kind: how-to
---

At the end, you'll have a score for Snowflake Cortex Analyst or a Snowflake Cortex Agent, checked against your semantic views and verified queries, and a test file you can run again after every change.

Both are in public preview: built from Snowflake's documented APIs and tested against fakes, not yet run against a real Snowflake account. See [Release stages](/docs/release-stages).

## Before you start

- **Countermark** installed. See [Install](/docs/install).
- **Your account identifier**, like `myorg-myaccount`. In Snowflake, run `SELECT CURRENT_ORGANIZATION_NAME() || '-' || CURRENT_ACCOUNT_NAME();`.
- **A role** with a Cortex database role, SELECT on the semantic view and the tables under it, and USAGE on a warehouse. For a Cortex Agent, also USAGE on the agent. Step 2 has the SQL.
- **A way to sign in** without a password: a key pair, or a programmatic access token.
- **Time.** Setting up the role and sign-in needs your admin. After that, a sample of 10 questions is the first run.
- **Cost.** Cortex Analyst: "67 Platform Credits per 1,000 messages", from Snowflake's Service Consumption Table, effective December 10, 2026. Cortex Agents: billed by the tokens each run uses, so we can't give a cost per test. Both use your warehouse while it runs. See [Cortex Analyst cost](/docs/snowflake#cost) and [Cortex Agents cost](/docs/cortex-agents#cost).

## Steps

### 1. Check that Countermark runs

Make sure the command is on your path and see which version you have.

```sh
countermark version
```

It prints the version number, 0.2.4 at the time of writing, then the build's commit, date and platform.

### 2. Make a tester role and sign-in

:::danger[Warning]
This step needs a Snowflake admin who can create roles and users (USERADMIN and SECURITYADMIN, or ACCOUNTADMIN).
:::

Give Countermark a role with only what it uses. The Cortex Analyst page has the full script in [For admins: a tester with the least it needs](/docs/snowflake#for-admins-a-tester-with-the-least-it-needs): the role, its grants, and a service user that signs in with a key pair. For a Cortex Agent, the admin adds:

```sql
GRANT DATABASE ROLE SNOWFLAKE.CORTEX_AGENT_USER TO ROLE COUNTERMARK_TESTER;
GRANT USAGE ON AGENT MY_DB.MY_SCHEMA.MY_AGENT TO ROLE COUNTERMARK_TESTER;
```

On your machine, make the key pair and give the admin `rsa_key.pub`:

```sh
openssl genrsa 2048 | openssl pkcs8 -topk8 -v2 aes-256-cbc -inform PEM -out rsa_key.p8
openssl rsa -in rsa_key.p8 -pubout -out rsa_key.pub
```

Then point an environment variable at the private key, so it never goes in a file you commit: for example `SNOWFLAKE_PRIVATE_KEY_PATH=./rsa_key.p8`.

### 3. Connect Cortex Analyst or the agent

Tell Countermark what to test. For Cortex Analyst, name the semantic view it answers from:

```sh
countermark init --agent cortex:SALES.PUBLIC.ORDERS_SV --workspace myorg-myaccount --auth keypair
```

For a Cortex Agent, name the agent object:

```sh
countermark init --agent cortex-agent:SALES.PUBLIC.SALES_AGENT --workspace myorg-myaccount --auth keypair
```

`init` writes `countermark.yaml`.

### 4. Add the warehouse and the sign-in

Open `countermark.yaml` and add the warehouse and the user. For Cortex Analyst:

```yaml
version: 1
agent:
  kind: cortex
  account: myorg-myaccount
  name: SALES.PUBLIC.ORDERS_SV    # the semantic view Cortex Analyst answers from
  warehouse: COMPUTE_WH
auth:
  method: keypair
  user: CM_TESTER
  private_key: ${SNOWFLAKE_PRIVATE_KEY_PATH}
sources:
  - auto
```

For a Cortex Agent, `kind` is `cortex-agent` and `name` is the agent. With `auto`, Countermark reads the agent and tests against the semantic views its Cortex Analyst tools use. A secure agent shows its tools only to its owner role: then name the views, as in [Set up](/docs/cortex-agents#set-up). For a token instead of a key pair, see [Sign-in options](/docs/snowflake#sign-in-options).

### 5. Check access

Check every connection and grant before you send any messages.

```sh
countermark doctor
```

`doctor` checks sign-in, the warehouse, the Cortex database roles and each semantic view. For an agent, it also lists its tools and the view each Analyst tool uses. It lists the metrics it leaves out, and says how to fix each check that fails.

### 6. Write the tests

Turn the semantic view's metrics and verified queries into questions with right answers.

```sh
countermark gen
```

`gen` runs the right-answer SQL on your warehouse and writes `tests/countermark.tests.yaml`. Commit it with `countermark.yaml`.

### 7. Ask a few questions first

:::danger[Warning]
Each test is one Cortex Analyst message or one Cortex Agent run, and Snowflake bills both. Running SQL uses your warehouse.
:::

Start small, so you can check your account's usage before a full run.

```sh
countermark run --sample 10
```

Before it asks, `run` says how many questions it sends to "Snowflake Cortex Analyst" or the "Snowflake Cortex Agent", and how Snowflake bills them. In a terminal it asks `Go on? [y/N]`. When the run ends, it prints the score and opens `countermark-report.html`.

## Check it worked

Open `countermark-report.html`. You should see:

- the score out of 100, with pass, fail and unclear counts;
- "Why it failed", which groups the failures by cause;
- for each failure, the SQL Cortex Analyst wrote (or the agent ran) next to the right query.

Then check your account's Cortex and warehouse usage in Snowflake before you run every test.

## Undo or clean up

- Take the tester away. As the admin:

  ```sql
  DROP USER CM_TESTER;
  DROP ROLE COUNTERMARK_TESTER;
  ```

  For a programmatic access token instead: `ALTER USER JANE_DOE REMOVE PROGRAMMATIC ACCESS TOKEN countermark;`.
- Delete `rsa_key.p8` and `rsa_key.pub` from your machine.
- Delete the saved runs and the report: the `.countermark/runs` folder and `countermark-report.html`.
- To stop testing, delete `countermark.yaml` and the `tests` folder.

Countermark runs only SELECT statements and asks questions, so there's nothing else to undo in Snowflake.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Sign-in fails with a key pair | The public key on the user isn't the one you're using | Run `DESC USER CM_TESTER` and compare `RSA_PUBLIC_KEY_FP` with your key |
| A programmatic access token doesn't work | By default, a token works only for a user under a network policy | Ask your admin to add a network policy that allows where you run Countermark |
| `doctor` lists metrics it leaves out | A dimension can split a metric only when its table is the metric's own table or one it points to | Nothing to fix: those metrics aren't asked about |
| An agent's semantic views aren't found | A secure agent shows its tools only to its owner role | Name the views under `sources:` with `semantic_view:` |

The Cortex Analyst page's [Troubleshooting](/docs/snowflake#troubleshooting) and the Cortex Agents page's [Troubleshooting](/docs/cortex-agents#troubleshooting) list more.

## Next steps

- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): change the semantic view or the agent's instructions and check the fix.
- [Add Countermark to GitHub Actions](/docs/github-actions): run the tests on every pull request with a key pair from a secret.
- [Snowflake Cortex Analyst](/docs/snowflake): every setting, grant and limit.
- [Snowflake Cortex Agents](/docs/cortex-agents): sources, cost and limits for agents.
