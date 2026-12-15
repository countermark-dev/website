---
title: Test with row-level security
description: Test an agent as a person whose access is limited by row-level security, so both the agent's answers and the right answers see the same rows.
kind: how-to
---

At the end, you'll have a run where the agent's answers and the right answers come from the same identity, so the score shows how the agent answers for a person who sees only some rows.

## Before you start

Countermark doesn't have a setting that asks an agent as someone else. It asks the agent as whoever is signed in, and works out the right answers as that same identity, unless you say otherwise. So to test what a person with limited access sees, sign in as that person, or as a test account with the same access.

What each platform supports today:

| Platform | The agent is asked as | Right answers are worked out as |
|---|---|---|
| Microsoft Fabric and Power BI | The signed-in identity | The signed-in identity. Or, with `agent.impersonate`, the user you name, for DAX on a semantic model only |
| Databricks Genie | The signed-in identity | The signed-in identity, on the space's SQL warehouse |
| Snowflake Cortex Analyst and Cortex Agents | The signed-in user | The signed-in user, with `agent.role` sent with each SQL statement |
| HTTP and MCP agents | Whatever your agent does with the `headers` (or `env`) you set | The `engine:` platform's sign-in. `engine.powerbi` also takes `impersonate` |

What doesn't work:

- Countermark can't ask a Fabric data agent, a Genie space or a Cortex agent as another person. `agent.impersonate` changes only the right answers, not who the agent answers.
- A service principal can't work out right answers on a Fabric semantic model that has row-level security. `executeQueries` doesn't support it, and `doctor` warns.
- One run is one identity. To test several people, use one config and one tests file each.
- We haven't tested Snowflake row access policies.

You also need:

- Countermark set up for your agent. See [Your first real test](/docs/first-test).
- A test account in the row-level security role you want to test, with access to the agent. Using a real person's account means signing in as them: use a test account.
- Time: about 20 minutes per identity.
- Cost: each identity is a full run of your tests. See [Keep costs down](/docs/costs).

:::danger[Warning]
Making a test account and adding it to a security role needs admin rights on your directory and on the semantic model or tables. Each identity's run asks every test, and some platforms bill for each answer.
:::

## Steps

### 1. Make a config and a tests file for the identity

Right answers are worked out when `gen` writes the tests, and saved in the tests file. So each identity needs its own tests file, written while signed in as that identity. Copy `countermark.yaml` to a file for the identity, and point `gen.tests` and `report.out` at its own files:

```yaml
version: 1
agent:
  kind: fabric
  workspace: Sales Analytics
  name: Sales Agent
sources:
  - auto
gen:
  tests: tests/emea.tests.yaml
report:
  out: countermark-report-emea.html
auth:
  method: user
```

Save it as `countermark.emea.yaml`. Expected result: two config files, one for you and one for the test identity.

### 2. Sign in as the test identity

Sign out first, so Countermark doesn't use your own saved sign-in, then sign in as the test account in the browser.

```sh
countermark auth signout
countermark doctor --config countermark.emea.yaml
```

Expected result: `doctor` shows it's signed in as the test account. On Databricks with a service principal, or Snowflake with a service user, use that identity's credentials instead: see [Use a service principal](/docs/service-principal).

### 3. Write the tests as that identity

```sh
countermark gen --config countermark.emea.yaml
```

Expected result: `tests/emea.tests.yaml`, with right answers from the rows the test account can see.

### 4. Run them as that identity

```sh
countermark run --config countermark.emea.yaml
```

Expected result: a score for the test account, and `countermark-report-emea.html`. A test fails when the agent's answer for the test account doesn't match what the test account's data says.

### 5. Optional: work out right answers as another user on Fabric

With `agent.impersonate`, Countermark passes the user to Power BI's `executeQueries` as `impersonatedUserName`, so DAX on the semantic model runs with that user's row-level security. Your own account needs permission to impersonate on the model.

```yaml
agent:
  kind: fabric
  workspace: Sales Analytics
  name: Sales Agent
  impersonate: emea.tester@contoso.com
```

The data agent still answers as you. Use this to check what a user's right answers are, or with an agent you built that answers as the user you name (step 6). Table mode on a lakehouse or warehouse doesn't use it: those queries run as the signed-in identity.

### 6. Optional: an agent you built that takes the user from a header

If your HTTP agent applies row-level security for a user it reads from a header, send that user in `headers`, and work out the right answers as the same user with `engine.powerbi`:

```yaml
agent:
  kind: http
  url: https://agent.contoso.com/ask
  headers: { X-User: "emea.tester@contoso.com" }
engine:
  powerbi: { workspace: Sales Analytics, impersonate: emea.tester@contoso.com }
sources:
  - model: Sales Model
```

The header's name and what it does are up to your agent. Countermark only sends it.

## Check it worked

- `countermark doctor --config countermark.emea.yaml` names the test account.
- Open `tests/emea.tests.yaml` and your own tests file, and compare a right answer for a total the test account can't fully see. The test account's should be smaller.
- In the report, failures with the cause "Agent can't access the data" mean the agent refused the test account, not that its numbers were wrong.

## Undo or clean up

- `countermark auth signout`, then sign in as yourself again with `countermark doctor`.
- Delete the identity's config, tests file and report: `countermark.emea.yaml`, `tests/emea.tests.yaml`, `countermark-report-emea.html`.
- Remove `agent.impersonate` or `engine.powerbi.impersonate` if you added them.
- Remove the test account from the security role, or delete it, when you're done.

## Troubleshooting

### "the model uses RLS, and executeQueries doesn't support service principals on RLS models"

Cause: `doctor` found row-level security on a semantic model while signed in as a service principal.

Fix: sign in as a user instead: `auth.method: user`, then sign in as the test account.

How to confirm it's fixed: `doctor`'s row-level security check passes.

### Every right answer is the same as yours

Cause: the tests file was written while you were signed in, or the identity's config points at your tests file.

Fix: check `gen.tests` in the identity's config, sign out, sign in as the test account, and run `countermark gen --refresh --config countermark.emea.yaml`.

How to confirm it's fixed: right answers in the identity's tests file differ from yours where its access is limited.

### Countermark uses the wrong saved account

Cause: you've signed in with more than one Microsoft account, and Countermark picked one by `auth.tenant`.

Fix: run `countermark auth signout`, then sign in again as the account you want.

How to confirm it's fixed: `doctor` names the right account.

## Next steps

- [Sign in, sign out and switch accounts](/docs/sign-in): how Countermark picks and keeps sign-ins.
- [Microsoft Fabric and Power BI](/docs/fabric): permissions and sign-in for Fabric.
- [Compare two runs](/docs/compare-runs): compare runs for two identities by run ID.
- [Test an agent you built (HTTP)](/docs/test-http): headers and `engine:` for your own agent.
