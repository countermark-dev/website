---
platform: snowflake
kind: reference
title: Snowflake Cortex Analyst
description: Test Cortex Analyst against its own semantic view, verified queries and tables.
---

Countermark asks Snowflake Cortex Analyst your test questions, runs the SQL it writes on your warehouse, and checks each result against your own sources of truth: the semantic view, its verified queries and your tables. Cortex Analyst writes SQL but doesn't run it, so Countermark runs it the way an app built on Analyst does, and runs only SQL that is one SELECT query.

<!-- demo -->
<p class="demo-note">Shown on Databricks. The steps are the same for Snowflake Cortex Analyst: connect, run, read the report, fix.</p>
<figure class="demo-video">
<video controls preload="none" playsinline width="1920" height="1080" poster="/media/countermark-demo-databricks-2026-12-17-poster.webp" aria-describedby="snowflake-demo-cap">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/countermark-demo-databricks-2026-12-17.mp4" type="video/mp4" />
<track kind="captions" srclang="en" label="English" src="/media/countermark-demo-databricks-2026-12-17.vtt" default />
</video>
<figcaption id="snowflake-demo-cap">The Databricks Genie demo, 3 min, with sound and captions. Real runs of Countermark 0.2.4 on our own Genie test space over a metric view, recorded December 17, 2026: a score of 83, the fiscal calendar added to the space's instructions in Genie, then 100. Not a customer. <a href="/media/countermark-demo-databricks-2026-12-17-transcript.txt">Read the transcript</a>.</figcaption>
</figure>
<!-- /demo -->

## Prerequisites

:::danger[Warning]
Each test is one Cortex Analyst message, billed in Platform Credits, and running the SQL uses your warehouse. Creating the tester role and user needs admin rights. See [Cost](#cost) and [For admins: a tester with the least it needs](#for-admins-a-tester-with-the-least-it-needs).
:::

- **A role** with:
  - the `SNOWFLAKE.CORTEX_USER` or `SNOWFLAKE.CORTEX_ANALYST_USER` database role, to ask Cortex Analyst. Snowflake grants `CORTEX_USER` to PUBLIC by default; an admin may have changed that;
  - SELECT on the semantic view, and USAGE on its database and schema. For a model file on a stage: READ on the stage, and SELECT on the tables it names;
  - USAGE on a warehouse, to run the SQL;
  - for `tables:` sources, SELECT on those tables.
- **Sign-in.** A key pair or a programmatic access token. By default, a programmatic access token works only for a user under a network policy. See [Sign-in options](#sign-in-options).
- **Your account identifier**, like `myorg-myaccount`. To see it, run `SELECT CURRENT_ORGANIZATION_NAME() || '-' || CURRENT_ACCOUNT_NAME();`.
- **Cost.** Not measured by us yet. Snowflake lists 67 Platform Credits per 1,000 Cortex Analyst messages, plus warehouse time. See [Cost](#cost).

[`countermark doctor`](/docs/commands/doctor) checks each of these and says how to fix what fails.

### For admins: a tester with the least it needs

:::danger[Warning]
Run this as a user who can create roles and users (USERADMIN and SECURITYADMIN, or ACCOUNTADMIN).
:::

Replace the names in capitals with yours. The role gets only what Countermark uses: Cortex Analyst, one warehouse, and read access to the semantic view and the tables under it. Cortex Analyst's SQL reads the base tables, so the role needs SELECT on them too.

```sql
-- The role
CREATE ROLE IF NOT EXISTS COUNTERMARK_TESTER;
GRANT DATABASE ROLE SNOWFLAKE.CORTEX_ANALYST_USER TO ROLE COUNTERMARK_TESTER;
GRANT USAGE ON WAREHOUSE MY_WH TO ROLE COUNTERMARK_TESTER;

-- The semantic view
GRANT USAGE ON DATABASE MY_DB TO ROLE COUNTERMARK_TESTER;
GRANT USAGE ON SCHEMA MY_DB.MY_SCHEMA TO ROLE COUNTERMARK_TESTER;
GRANT SELECT ON SEMANTIC VIEW MY_DB.MY_SCHEMA.MY_VIEW TO ROLE COUNTERMARK_TESTER;

-- The tables under it (and any you name in tables: sources)
GRANT USAGE ON SCHEMA MY_DB.MY_TABLES_SCHEMA TO ROLE COUNTERMARK_TESTER;
GRANT SELECT ON ALL TABLES IN SCHEMA MY_DB.MY_TABLES_SCHEMA TO ROLE COUNTERMARK_TESTER;

-- For a semantic model file on a stage instead of a view:
-- GRANT READ ON STAGE MY_DB.MY_SCHEMA.MY_STAGE TO ROLE COUNTERMARK_TESTER;

-- Option 1: a service user that signs in with a key pair (for CI)
CREATE USER IF NOT EXISTS CM_TESTER
  TYPE = SERVICE
  DEFAULT_ROLE = COUNTERMARK_TESTER
  DEFAULT_WAREHOUSE = MY_WH
  RSA_PUBLIC_KEY = 'MIIBIjANBgkqh...';   -- the body of rsa_key.pub, on one line
GRANT ROLE COUNTERMARK_TESTER TO USER CM_TESTER;

-- Option 2: a programmatic access token for a person who already has a user.
-- The token is shown once; send it to the tester safely. It works only
-- with the role named here.
GRANT ROLE COUNTERMARK_TESTER TO USER JANE_DOE;
ALTER USER JANE_DOE ADD PROGRAMMATIC ACCESS TOKEN countermark
  ROLE_RESTRICTION = 'COUNTERMARK_TESTER'
  DAYS_TO_EXPIRY = 30;
```

By default, a programmatic access token works only for a user under a network policy. If the tester's user has none, add one that allows where they'll run Countermark from, or ask your security team which authentication policy applies.

Make the key pair for option 1 on the tester's machine:

```sh
openssl genrsa 2048 | openssl pkcs8 -topk8 -v2 aes-256-cbc -inform PEM -out rsa_key.p8
openssl rsa -in rsa_key.p8 -pubout -out rsa_key.pub
```

To take it all away: `DROP USER CM_TESTER;` (or `ALTER USER JANE_DOE REMOVE PROGRAMMATIC ACCESS TOKEN countermark;`) and `DROP ROLE COUNTERMARK_TESTER;`.

## Set up

### 1. Connect Cortex Analyst

Run `init` with the semantic view Cortex Analyst answers from, your account identifier and how you sign in:

```sh
countermark init --agent cortex:SALES.PUBLIC.ORDERS_SV --workspace myorg-myaccount --auth keypair
```

`init` writes `countermark.yaml`.

### 2. Add the warehouse and the sign-in

Add the warehouse and how to sign in to `countermark.yaml`:

```yaml
version: 1
agent:
  kind: cortex
  account: myorg-myaccount        # or agent.workspace, or SNOWFLAKE_ACCOUNT
  name: SALES.PUBLIC.ORDERS_SV    # the semantic view Cortex Analyst answers from
  warehouse: COMPUTE_WH
  # role: ANALYST                 # the user's default role if not set
auth:
  method: keypair
  user: CM_TESTER
  private_key: ${SNOWFLAKE_PRIVATE_KEY_PATH}
sources:
  - auto
```

### 3. Check access

```sh
countermark doctor
```

`doctor` checks each step and says how to fix what fails: sign-in, the warehouse, the Cortex role, and the semantic view. It lists the metrics it leaves out, and the derived metrics of a model file.

### 4. Name the sources by hand (optional)

`auto` uses the semantic view's metrics and its verified queries. Add or replace sources:

```yaml
sources:
  - auto
  - semantic_view: FINANCE.PUBLIC.REVENUE_SV
    fiscal_start_month: 7      # if your fiscal year doesn't start in January
  - tables: SALES.RAW          # every table in a schema, or one table
  - file: tests/questions.xlsx
```

For the agent's own view, set `fiscal_start_month` under `agent:`.

Each source gives the right answers a grade:

| Source | Grade | How the right answer is worked out |
|---|---|---|
| Verified queries | A | Each query is run as written, with its logical tables mapped to the base tables |
| Semantic views | A | Countermark writes the query from the view's metrics, dimensions and date, with `SEMANTIC_VIEW(...)` |
| Semantic model files | A | The same, from the base tables the file names |
| Tables | C | Row counts, sums and distinct counts. Shown, not scored |
| Question files | B | Your own questions and answers |

**What gets asked.** Snowflake only lets a dimension split a metric when the dimension's table is the metric's own table or one it points to. Countermark asks about the metrics that can be split by the view's date, with the dimensions all of them can use. `doctor` lists the metrics it leaves out. It needs a time dimension for questions about years, quarters and months, and writes those as functions of the date.

**Two views with the same metric.** If two semantic views both have a `revenue` metric, each gets its own questions, and the question names the view: "What was the revenue (orders_sv) in 2025?".

**Verified queries.** Their SQL names logical tables, like `FROM __orders`. Countermark maps each one to its base table with the expressions in the semantic view, then runs the query.

### A model file on a stage

If Cortex Analyst answers from a semantic model YAML file on a stage, set `agent.name` to its path. Countermark can't read the file from the stage, so point `model_file` at your local copy:

```yaml
agent:
  kind: cortex
  account: myorg-myaccount
  name: "@SALES.PUBLIC.MODELS/orders.yaml"
  model_file: ./semantic/orders.yaml
```

Countermark tests the file's verified queries, and works out its metrics from the base tables the file names, joined along its relationships. Snowflake recommends semantic views over stage files.

## Run your first test

### 1. Write the tests

```sh
countermark gen
```

`gen` writes the questions and works out each right answer on your warehouse.

### 2. Ask a few questions first

:::danger[Warning]
This step sends messages to Cortex Analyst and runs SQL on your warehouse. Both are billed.
:::

```sh
countermark run --sample 20
```

Before it asks, `run` says how many questions it sends and adds: "Each test is one Cortex Analyst message, and Snowflake bills Analyst by message (only successful ones count). Running the SQL each answer comes with also uses your warehouse." In a terminal it then asks `Go on? [y/N]`. `--yes` skips the question, and CI never asks.

When the run finishes, Countermark writes `countermark-report.html` and prints the score.

### 3. Read the results

Cortex Analyst sends back its SQL, so when a test fails, the report shows it next to the right query and names the cause where it can, such as a wrong metric or a missing filter.

## Sign-in options

Set `auth.method` in `countermark.yaml`:

| Method | When to use it | Setup |
|---|---|---|
| `keypair` | CI, servers, and you | `user`, `private_key` (a file path, or the key itself from an environment variable), and `private_key_passphrase` if the key is encrypted |
| `token` | A programmatic access token | `token: ${SNOWFLAKE_TOKEN}` |
| `oauth` | An OAuth access token you get from your identity provider | `token: ${SNOWFLAKE_OAUTH_TOKEN}` |
| `env` | CI that already sets Snowflake variables | `SNOWFLAKE_TOKEN`, or `SNOWFLAKE_USER` and `SNOWFLAKE_PRIVATE_KEY_PATH` (and `SNOWFLAKE_PRIVATE_KEY_PASSPHRASE`) |

Never write a secret in the file. Use an environment variable.

**Key pair.** Make a key and give its public half to the user:

```sh
openssl genrsa 2048 | openssl pkcs8 -topk8 -v2 aes-256-cbc -inform PEM -out rsa_key.p8
openssl rsa -in rsa_key.p8 -pubout -out rsa_key.pub
```

```sql
ALTER USER CM_TESTER SET RSA_PUBLIC_KEY = 'MIIBIjANBgkqh...';
```

`DESC USER CM_TESTER` shows the key's fingerprint, `RSA_PUBLIC_KEY_FP`, if sign-in fails and you want to check it's the right key.

**Programmatic access tokens** last 15 days unless your admin set another limit, and by default the user needs a network policy to use one.

To stop Countermark signing in, remove the key or the token from the user, as in [For admins](#for-admins-a-tester-with-the-least-it-needs).

## CI setup

Follow [Add Countermark to GitHub Actions](/docs/github-actions) or [Add Countermark to Azure DevOps](/docs/azure-devops). For Snowflake:

- Use a service user with a key pair (option 1 in [For admins](#for-admins-a-tester-with-the-least-it-needs)), and pass the private key from a CI secret: `private_key: ${SNOWFLAKE_PRIVATE_KEY_PATH}`, or the key itself from an environment variable.
- Or use `auth.method: env` with `SNOWFLAKE_USER` and `SNOWFLAKE_PRIVATE_KEY_PATH`, or `SNOWFLAKE_TOKEN`.
- A programmatic access token needs a network policy that allows the CI runner's addresses.
- CI never asks before sending questions, so set `--sample` while you try it.

## Permissions

Countermark only reads. It runs SELECT statements, and asks questions.

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| `SNOWFLAKE.CORTEX_USER` or `SNOWFLAKE.CORTEX_ANALYST_USER` database role | Asks Cortex Analyst the test questions | Yes |
| SELECT on the semantic view, and USAGE on its database and schema | Reads the view's metrics and dimensions, and runs its verified queries | Yes |
| SELECT on the base tables under the view | Runs the SQL Cortex Analyst writes, and works out the right answers | Yes |
| READ on the stage (model file only) | Reads a semantic model file on a stage | Yes |
| USAGE on a warehouse | Runs the SQL | Yes |
| SELECT on tables you name in `tables:` | Row counts, sums and distinct counts for table mode | Yes |

## Cost

We haven't measured the cost of a Cortex Analyst test. What Snowflake says, read on December 11, 2026:

| What | What the source says | Source |
|---|---|---|
| Rate | Cortex Analyst: "67 Platform Credits per 1,000 messages", with the note "This pricing will only be applicable when using the Cortex Analyst API." Countermark uses that API | [Snowflake Service Consumption Table](https://www.snowflake.com/legal-files/CreditConsumptionTable.pdf), "Effective: December 10, 2026", Table 6(e) |
| What counts | "Only successful responses (HTTP 200) are counted." Outside Cortex Agents, "the number of tokens in each message does not affect cost" | [Cortex Analyst docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst) |
| Warehouse | "Additional warehouse costs apply when you execute the SQL generated by Cortex Analyst." | [Cortex Analyst docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst) |

So 200 tests are 200 messages, or 13.4 Platform Credits at that rate, plus warehouse time. What a Platform Credit costs depends on your contract, edition and region, so the table doesn't give a dollar figure. One thing in the table is unclear: the Cortex Analyst row sits in Table 6(e), whose heading names Snowflake CoCo, not Cortex Analyst. We read the row and its note as applying to the Cortex Analyst API.

Start with `countermark run --sample 20`, then check your account's usage before a full run. [Keep costs down](/docs/costs) has more ways to spend less.

## Limitations

- Countermark runs only SQL that is one SELECT query.
- Countermark can't read a model file from a stage: point `model_file` at a local copy.
- Derived metrics in a model file (ones made from other metrics) aren't tested; `doctor` lists them.
- Metrics that can't be split by the view's date aren't asked about; `doctor` lists them.

### Service limits Countermark keeps to

| Limit | Value | What Countermark does |
|---|---|---|
| Cortex Analyst messages | No published rate limit | Asks 4 at a time by default. On HTTP 429, waits for `Retry-After` or backs off, up to six times |
| SQL API | HTTP 429 "depending on the current server load" | Backs off with a random wait, as the docs advise, and resends with the same request ID |
| Statement results | Answered within 45 seconds, or polled | Polls every 1 to 5 seconds, and cancels the statement if the run is stopped. Puts up to 25 one-number questions in one statement |

## Troubleshooting

[Troubleshooting](/docs/troubleshooting) and [Messages](/docs/messages) list every message with its fix.

| Symptom | Cause | Fix |
|---|---|---|
| "Signed in to Snowflake" fails with a key pair | The public key isn't set on the user, or it's the wrong key | Set it with `ALTER USER <user> SET RSA_PUBLIC_KEY = '...'`. `DESC USER` shows its fingerprint |
| "Signed in to Snowflake" fails with a token | The token expired (the default is 15 days), or the user needs a network policy | Make a new one in Snowsight under your user, Programmatic access tokens, and check the network policy |
| "key-pair sign-in needs user and private_key" | One of them is missing from `auth:` | Set `auth.user` to the Snowflake user, and `auth.private_key` to the key file's path |
| "Warehouse: no warehouse: the user has no default one" | No `agent.warehouse` and no default warehouse | Set `agent.warehouse` to a warehouse your role can use |
| "Cortex Analyst allowed" fails | The role has neither `SNOWFLAKE.CORTEX_USER` nor `SNOWFLAKE.CORTEX_ANALYST_USER` | Ask an admin to grant one of them to your role |
| A view shows "no date dimension, so no questions about them" | Countermark needs a time dimension for questions about periods | Add a time dimension to the semantic view |
| "Cortex Analyst reads semantic views, not models" | A `model:` source in a Snowflake config | Use `semantic_view: DB.SCHEMA.VIEW` |

## Related pages

- [Test a Snowflake Cortex agent](/docs/test-snowflake): go from install to a first report, step by step.
- [Snowflake Cortex Agents](/docs/cortex-agents): test a Cortex Agent that uses Cortex Analyst tools.
- [Add Countermark to GitHub Actions](/docs/github-actions): test on every pull request.
- [Add Countermark to Azure DevOps](/docs/azure-devops): the same in Azure Pipelines.
- [Use a service principal](/docs/service-principal): service sign-in for CI, on Microsoft and Databricks platforms.
- [Release stages](/docs/release-stages): what the stage under the title means.
