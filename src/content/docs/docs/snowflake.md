---
title: Snowflake Cortex Analyst
description: Test Cortex Analyst against its own semantic view, verified queries and tables.
---

<div class="notyet" role="note"><p><span class="tag beta">beta</span> <b>Built from Snowflake's documented APIs. Beta: we're testing it on real workspaces now.</b></p><p>Countermark's Cortex Analyst support has run against a fake Snowflake built from Snowflake's documentation, not yet against a real account.</p></div>

Countermark asks Cortex Analyst questions, runs the SQL it writes, and checks each answer against your own sources of truth:

| Source | Grade | How the right answer is worked out |
|---|---|---|
| Verified queries | A | Each query is run as written, with its logical tables mapped to the base tables |
| Semantic views | A | Countermark writes the query from the view's metrics, dimensions and date, with `SEMANTIC_VIEW(...)` |
| Semantic model files | A | The same, from the base tables the file names |
| Tables | C | Row counts, sums and distinct counts. Shown, not scored |
| Question files | B | Your own questions and answers |

Cortex Analyst writes SQL but doesn't run it. Countermark runs it on your warehouse, the way an app built on Analyst does, and compares the result with the right answer. It runs only SQL that is one SELECT query.

## Before you start

You need a role with:

1. **The `SNOWFLAKE.CORTEX_USER` or `SNOWFLAKE.CORTEX_ANALYST_USER` database role**, to ask Cortex Analyst. Snowflake grants `CORTEX_USER` to PUBLIC by default; an admin may have changed that.
2. **SELECT on the semantic view**, and USAGE on its database and schema. For a model file on a stage: READ on the stage, and SELECT on the tables it names.
3. **USAGE on a warehouse**, to run the SQL.
4. For `tables:` sources, SELECT on those tables.

Countermark only reads. It runs SELECT statements, and asks questions.

### For admins: a tester with the least it needs

Run this as a user who can create roles and users (USERADMIN and SECURITYADMIN, or ACCOUNTADMIN). Replace the names in capitals with yours. The role gets only what Countermark uses: Cortex Analyst, one warehouse, and read access to the semantic view and the tables under it. Cortex Analyst's SQL reads the base tables, so the role needs SELECT on them too.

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

**Cost.** Each test is one Cortex Analyst message. Running the SQL in each answer, and working out the right answers, uses your warehouse, which costs money while it runs. What Snowflake says, read on December 11, 2026:

| What | What the source says | Source |
|---|---|---|
| Rate | Cortex Analyst: "67 Platform Credits per 1,000 messages", with the note "This pricing will only be applicable when using the Cortex Analyst API." Countermark uses that API | [Snowflake Service Consumption Table](https://www.snowflake.com/legal-files/CreditConsumptionTable.pdf), "Effective: December 10, 2026", Table 6(e) |
| What counts | "Only successful responses (HTTP 200) are counted." Outside Cortex Agents, "the number of tokens in each message does not affect cost" | [Cortex Analyst docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst) |
| Warehouse | "Additional warehouse costs apply when you execute the SQL generated by Cortex Analyst." | [Cortex Analyst docs](https://docs.snowflake.com/en/user-guide/snowflake-cortex/cortex-analyst) |

So 200 tests are 200 messages, or 13.4 Platform Credits at that rate, plus warehouse time. What a Platform Credit costs depends on your contract, edition and region, so the table doesn't give a dollar figure. One thing in the table is unclear: the Cortex Analyst row sits in Table 6(e), whose heading names Snowflake CoCo, not Cortex Analyst. We read the row and its note as applying to the Cortex Analyst API.

Before asking, `run` says how many questions it will send, and in a terminal asks you to go on (`--yes` skips that; CI never asks). Try a small run first:

```sh
countermark run --sample 20
```

## Set it up

```sh
countermark init --agent cortex:SALES.PUBLIC.ORDERS_SV --workspace myorg-myaccount --auth keypair
countermark doctor
```

`init` writes `countermark.yaml`. Add the warehouse and how to sign in:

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

To see your account identifier, run `SELECT CURRENT_ORGANIZATION_NAME() || '-' || CURRENT_ACCOUNT_NAME();`.

`doctor` checks each step and says how to fix what fails: sign-in, the warehouse, the Cortex role, and the semantic view.

### A model file on a stage

If Cortex Analyst answers from a semantic model YAML file on a stage, set `agent.name` to its path. Countermark can't read the file from the stage, so point `model_file` at your local copy:

```yaml
agent:
  kind: cortex
  account: myorg-myaccount
  name: "@SALES.PUBLIC.MODELS/orders.yaml"
  model_file: ./semantic/orders.yaml
```

Countermark tests the file's verified queries, and works out its metrics from the base tables the file names, joined along its relationships. Derived metrics (ones made from other metrics) aren't tested; `doctor` lists them. Snowflake recommends semantic views over stage files.

## Sign in

Set `auth.method`:

| Method | Use it for | Settings |
|---|---|---|
| `keypair` | CI, servers, and you | `user`, `private_key` (a file path, or the key itself from an environment variable), and `private_key_passphrase` if the key is encrypted |
| `token` | A programmatic access token | `token: ${SNOWFLAKE_TOKEN}` |
| `oauth` | An OAuth access token you get from your identity provider | `token: ${SNOWFLAKE_OAUTH_TOKEN}` |
| `env` | CI that already sets Snowflake variables | `SNOWFLAKE_TOKEN`, or `SNOWFLAKE_USER` and `SNOWFLAKE_PRIVATE_KEY_PATH` (and `SNOWFLAKE_PRIVATE_KEY_PASSPHRASE`) |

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

Never write a secret in the file. Use an environment variable.

## Sources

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

**What gets asked.** Snowflake only lets a dimension split a metric when the dimension's table is the metric's own table or one it points to. Countermark asks about the metrics that can be split by the view's date, with the dimensions all of them can use. `doctor` lists the metrics it leaves out. It needs a time dimension for questions about years, quarters and months, and writes those as functions of the date.

**Two views with the same metric.** If two semantic views both have a `revenue` metric, each gets its own questions, and the question names the view: "What was the revenue (orders_sv) in 2025?".

**Verified queries.** Their SQL names logical tables, like `FROM __orders`. Countermark maps each one to its base table with the expressions in the semantic view, then runs the query.

## Limits Countermark keeps to

| Limit | Value | What Countermark does |
|---|---|---|
| Cortex Analyst messages | No published rate limit | Asks 4 at a time by default. On HTTP 429, waits for `Retry-After` or backs off, up to six times |
| SQL API | HTTP 429 "depending on the current server load" | Backs off with a random wait, as the docs advise, and resends with the same request ID |
| Statement results | Answered within 45 seconds, or polled | Polls every 1 to 5 seconds, and cancels the statement if the run is stopped. Puts up to 25 one-number questions in one statement |

## What's in the report

Cortex Analyst sends back its SQL, so when a test fails, the report shows it next to the right query and names the cause where it can, such as a wrong metric or a missing filter.
