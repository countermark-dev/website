---
title: Test a Microsoft Foundry agent
description: Connect Countermark to a Foundry agent, name the data platform its answers should match, raise the deployment limit and run a first test.
kind: how-to
---

At the end, you'll have a score for your Microsoft Foundry agent, checked against the data platform its answers come from, and a test file you can run again after every change.

## Before you start

- **Countermark** installed. See [Install](/docs/install).
- **A Foundry project** with the agent in it, and its project endpoint, like `https://<resource>.services.ai.azure.com/api/projects/<project>`. Copy it from the project's overview page in the Foundry portal.
- **The Foundry User role** on the project (it was called Azure AI User). For a published agent application, Foundry User on the application too.
- **A data platform with the right answers**, such as a Power BI semantic model, a Databricks metric view or a Snowflake semantic view, and your own read access to it. A Foundry agent has no data of its own for Countermark to read.
- **Time.** Mostly set by the model deployment's tokens-per-minute limit. On a prompt agent with code interpreter at 10,000 tokens a minute, we measured about 3.4 minutes a question. See [How long a run takes](/docs/foundry#how-long-a-run-takes).
- **Cost.** Each question runs the agent's model and tools, billed to your project. We haven't measured a cost per answer yet. See [Cost](/docs/foundry#cost).

## Steps

### 1. Check that Countermark runs

Make sure the command is on your path and see which version you have.

```sh
countermark version
```

It prints the version number, 0.2.5 at the time of writing, then the build's commit, date and platform.

### 2. Connect the agent

Tell Countermark the agent's name, the project endpoint, and which data platform holds the right answers (`powerbi`, `databricks` or `snowflake`).

```sh
countermark init --agent foundry:SalesAgent --endpoint https://<resource>.services.ai.azure.com/api/projects/<project> --engine powerbi
```

You sign in with Microsoft Entra ID in your browser, or with a code at microsoft.com/devicelogin over SSH or with `--device-code`. `init` writes the agent part of `countermark.yaml`.

### 3. Name the sources of truth

Open `countermark.yaml`, set the engine's workspace and list the sources the agent answers from. For a Power BI semantic model:

```yaml
agent:
  kind: foundry
  endpoint: https://<resource>.services.ai.azure.com/api/projects/<project>
  name: SalesAgent
sources:
  - model: Sales Model
engine:
  powerbi: { workspace: Northwind Sales }
auth:
  method: user
```

Name each source: `auto` works only with the built-in sample. For hosted agents, agent applications and the settings for Databricks and Snowflake, see [Set up](/docs/foundry#set-up).

### 4. Check access

Check the agent, its model deployment and the data platform before you write any tests.

```sh
countermark doctor
```

`doctor` checks sign-in, the agent (its kind, latest version and tools), the model deployment it uses, then asks it one question, "What data can you answer questions about?". Last, it checks the data platform under `engine:`. Each check that fails says why and what to run.

### 5. Write the tests

Turn your sources into questions with right answers. `gen` works the answers out on the data platform and never asks your agent.

```sh
countermark gen
```

`gen` writes `tests/countermark.tests.yaml`. Commit it with `countermark.yaml`.

### 6. Raise the deployment's tokens-per-minute limit

Every question counts against the limit of the model deployment the agent uses. At a low limit, Foundry answers 429 and Countermark waits, so a run finishes, but slowly. At 1,000 tokens a minute, no question finished in our test.

In the Foundry portal, open **Models + endpoints**, select the deployment, choose **Edit**, and raise **Tokens per Minute Rate Limit**. On Global Standard you pay per token, not for the limit. If the form won't go higher, request more quota for that model and region.

### 7. Ask a few questions first

:::danger[Warning]
This step sends questions to the agent. Each one runs the agent's model and tools, billed to your project.
:::

Start small, so you see the time per question before a full run.

```sh
countermark run --sample 5
```

`run` says how many questions it asks, asks them, then prints the score and opens `countermark-report.html`. Divide your number of tests by the questions you get a minute to estimate a full run.

Our [example report](/example-report) is a real run of 60 questions against a Foundry test agent over sample data, on December 11, 2026: it took 1 minute 23 seconds and scored 85.

## Check it worked

Open `countermark-report.html`. You should see:

- the score out of 100, with pass, fail and unclear counts;
- "Why it failed", which groups the failures by cause;
- each failure with the agent's answer and the right one. When the agent's tool calls hold a SQL, DAX or KQL query, the report shows it to explain the failure. Code interpreter code shows as Python.

## Undo or clean up

- Forget the sign-in Countermark saved:

  ```sh
  countermark auth signout
  ```

  It prints "Signed out. The next command asks who to sign in as."
- Delete the saved runs and the report: the `.countermark/runs` folder and `countermark-report.html`.
- To stop testing this agent, delete `countermark.yaml` and the `tests` folder.
- If you raised the deployment's tokens-per-minute limit only for testing, set it back in **Models + endpoints**.
- Countermark asks Foundry not to keep test answers (`store: false`). If the agent turns that down, `doctor` warns that it keeps each test answer in your project for up to 60 days.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Questions take minutes each, or the run seems stuck | The deployment's tokens-per-minute limit is low, and Countermark waits after each 429 | Raise the limit (step 6), or lower `run.concurrency` |
| `doctor` warns about the Fabric data agent tool | Microsoft stopped supporting that tool on November 6, 2026 | Move the agent to the Fabric IQ tool, as Microsoft says |
| `doctor` warns that it can ask the agent but not read it | Your role can call the agent but not read its setup | It asks the agent as a prompt agent. Ask for Foundry User on the project |
| A personal Microsoft account can't sign in | No directory named | Run `countermark init --tenant <directory ID>` |

The Foundry page's [Troubleshooting](/docs/foundry#troubleshooting) lists more.

## Next steps

- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): change the agent's instructions and check the fix.
- [Compare two runs](/docs/compare-runs): compare two models or two versions of the agent on the same questions.
- [Add Countermark to GitHub Actions](/docs/github-actions): score the agent on every pull request.
- [Microsoft Foundry](/docs/foundry): every kind of agent, setting and limit.
