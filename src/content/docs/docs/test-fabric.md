---
title: Test a Microsoft Fabric data agent
description: Connect Countermark to a published Fabric data agent, write tests from its semantic model, run a small paid test and read the score.
kind: how-to
---

At the end, you'll have a score for your Fabric data agent, a report that says why each wrong answer was wrong, and a test file you can run again after every change.

## Before you start

- **Countermark** installed. See [Install](/docs/install).
- **A published Fabric data agent** on an F2 or higher capacity (or P1 or higher). Only published agents can be called.
- **A work or school account** with read access to the workspace, and Read and Build permission on each semantic model the agent uses.
- **The tenant setting "Dataset Execute Queries REST API"** turned on. A Fabric or Power BI admin sets it. The full list is in the Fabric page's [Prerequisites](/docs/fabric#prerequisites).
- **Time.** In our live test (December 2026), `doctor` took about 2 minutes, `gen` took 220 seconds, and 40 questions asked 3 times each took about 12 minutes.
- **Cost.** Each test is one data agent answer, billed to the capacity's Copilot and AI usage. We measured about $0.05 an answer (F2, East US, December 13 and 14, 2026: about 300 answers, $15.46 of Copilot and AI capacity usage). The capacity's running hours are billed on top. See [Cost](/docs/fabric#cost).

## Steps

### 1. Check that Countermark runs

Make sure the command is on your path and see which version you have.

```sh
countermark version
```

It prints the version number, 0.2.3 at the time of writing, then the build's commit, date and platform.

### 2. Make sure the tenant setting is on

:::danger[Warning]
Changing a tenant setting needs a Fabric or Power BI admin. Settings can take up to an hour to apply.
:::

Countermark works out each right answer by running DAX on your semantic model, and that needs the `executeQueries` API. Ask your admin to turn on **Dataset Execute Queries REST API** in the admin portal, under **Tenant settings**, **Integration settings**. If you're not sure, skip ahead: `doctor` in step 4 says whether it's on.

### 3. Connect the agent

Tell Countermark which data agent to test and which workspace it's in. Use the names you see in Fabric, or their IDs.

```sh
countermark init --agent fabric:"Sales Agent" --workspace "Sales Analytics"
```

Your browser opens so you can sign in to the "Countermark" app. Microsoft's consent screen shows it as published by Izusoft Technologies Limited, with the verified publisher badge, and the first sign-in asks only for read permissions. Then `init` writes `countermark.yaml`:

```yaml
version: 1
agent:
  kind: fabric
  workspace: Sales Analytics   # the workspace name or ID
  name: Sales Agent            # the data agent name or ID
sources:
  - auto                       # every source in the agent's definition
```

Over SSH, in a container, or with `--device-code`, Countermark shows a code to enter at microsoft.com/devicelogin instead. With a personal Microsoft account or as a guest in another tenant, add `--tenant <directory ID>`: see [Sign-in options](/docs/fabric#sign-in-options).

### 4. Check access

Check every connection and permission before you send any questions.

```sh
countermark doctor
```

`doctor` checks sign-in, the workspace, the agent, the agent's definition, each model's definition, DAX queries on each model, and each lakehouse's SQL endpoint. Each check that fails says why and what to run. It also shows who you're signed in as. In our live test, signed in through the Azure CLI, it showed 7 checks ready.

The first time, `doctor` may ask for two more permissions so it can read the agent's and the model's setup. Fabric requires write permissions for that, even though Countermark only reads. Say yes to let Countermark find the sources by itself, or no and [name the sources by hand](/docs/fabric#set-up). `run` never asks for them.

### 5. Write the tests

Turn the agent's sources of truth into questions with right answers.

```sh
countermark gen
```

`gen` writes `tests/countermark.tests.yaml`. Commit it with `countermark.yaml`, so every run asks the same questions. In our live test, the agent's model gave 188 tests, three phrasings each, all with right answers.

### 6. Ask a few questions first

:::danger[Warning]
This step sends questions to your data agent, and each answer is billed to the capacity.
:::

Start small, so you see the cost and the time per answer before a full run.

```sh
countermark run --sample 10
```

Before it asks, `run` says how many questions it sends to the "Fabric data agent", that Fabric bills each answer as Copilot and AI usage, and the cost we measured. In a terminal it asks `Go on? [y/N]`. When the run ends, it prints the score and opens `countermark-report.html`.

Then check the capacity's cost in Azure Cost Management before you run more.

### 7. Run a bigger sample

:::danger[Warning]
`--sample 40 --repeat 3` asks for 120 answers: about $6 at the rate we measured.
:::

Ask more questions, each three times, so you also see answers that change between runs.

```sh
countermark run --sample 40 --repeat 3
```

In our live test, this run took 11 minutes 49 seconds and scored 78: right every time on 31 of 40 questions, with a flip rate of 10%. Four of the 9 failures answered for December when the right answer was November.

## Check it worked

Open `countermark-report.html`. You should see:

- the score out of 100, with pass, fail and unclear counts;
- "Why it failed", which groups the failures by cause, with the top cause first;
- each failure with the agent's answer, the right answer and, when Countermark found it, the query the agent ran.

To fix what failed, follow [Fix what failed and re-run only the failures](/docs/fix-and-rerun). In our live test, three date rules in the agent's instructions took the score from 78 to 93.

## Undo or clean up

- Forget the sign-in Countermark saved:

  ```sh
  countermark auth signout
  ```

  It prints "Signed out. The next command asks who to sign in as." It deletes the saved Microsoft and Databricks sign-ins and the keychain key that encrypts them.
- Delete the saved runs and the report: the `.countermark/runs` folder and `countermark-report.html`.
- To stop testing this agent, delete `countermark.yaml` and the `tests` folder.
- If you made a capacity only for testing, pause it in the Azure portal. It bills by the second while it's active.

Countermark never changes anything in Fabric, so there's nothing to undo there.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Microsoft's sign-in page says you can only use a work or school account | You signed in with a personal Microsoft account and no tenant | Run `countermark init --tenant <directory ID>`. Fabric itself needs a work or school account |
| `doctor` fails the DAX check on a model | The "Dataset Execute Queries REST API" tenant setting is off, or you lack Read or Build on the model | Ask your admin for the setting, and the model's owner for Read and Build |
| The workspace isn't found, and the error names an account you didn't expect | Countermark used another saved sign-in | Run `countermark auth signout`, then `countermark doctor` to sign in again |
| Answers show as "Agent can't access the data" | The identity you run as can't read the agent's sources | Give that account access to the semantic model or lakehouse the agent uses |
| A service principal gets no answers from an agent over a semantic model | Fabric data agents answer service principals only on lakehouse sources | Sign in as a user, or see [CI setup](/docs/fabric#ci-setup) |

The Fabric page's [Troubleshooting](/docs/fabric#troubleshooting) lists more.

## Next steps

- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): put the fix in the agent's instructions and check it worked.
- [Catch answers that change between runs](/docs/repeat): find questions the agent answers differently each time.
- [Add Countermark to GitHub Actions](/docs/github-actions): score the agent on every pull request.
- [Microsoft Fabric and Power BI](/docs/fabric): every setting, permission and limit.
