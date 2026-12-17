---
platform: foundry
kind: reference
title: Microsoft Foundry agents
description: Test prompt agents, hosted agents and published agent applications in a Foundry project.
---

Countermark asks a Microsoft Foundry agent each test question, one request per question with no conversation carried over, and scores the agent's final answer as a person would see it. The right answers come from the data platform the agent's answers come from, such as a Power BI semantic model, a Databricks metric view or a Snowflake semantic view.

<!-- demo -->
<p class="demo-note">Shown on Databricks. The steps are the same for Microsoft Foundry: connect, run, read the report, fix.</p>
<figure class="demo-video">
<video controls preload="none" playsinline width="1920" height="1080" poster="/media/countermark-demo-databricks-2026-12-17-poster.webp" aria-describedby="foundry-demo-cap">
<source src="https://stcountermarkmedia.blob.core.windows.net/media/countermark-demo-databricks-2026-12-17.mp4" type="video/mp4" />
<track kind="captions" srclang="en" label="English" src="/media/countermark-demo-databricks-2026-12-17.vtt" default />
</video>
<figcaption id="foundry-demo-cap">The Databricks Genie demo, 3 min, with sound and captions. Real runs of Countermark 0.2.4 on our own Genie test space over a metric view, recorded December 17, 2026: a score of 83, the fiscal calendar added to the space's instructions in Genie, then 100. Not a customer. <a href="/media/countermark-demo-databricks-2026-12-17-transcript.txt">Read the transcript</a>.</figcaption>
</figure>
<!-- /demo -->

## Prerequisites

:::danger[Warning]
Each question runs the agent's model and tools, billed to your Foundry project. See [Cost](#cost) before a full run.
:::

- **A Foundry project** with the agent in it, and its project endpoint, like `https://<resource>.services.ai.azure.com/api/projects/<project>`. Copy it from the Foundry portal.
- **Roles.**
  - Foundry User on the project (it was called Azure AI User). It reads agents and deployments, and asks questions.
  - For a published agent application, Foundry User on the application itself. Microsoft's page says the Foundry Agent Consumer role doesn't grant access to applications.
- **A data platform for the right answers**, named under `engine:`, with your own access to it. See [Where the right answers come from](/docs/http#where-the-right-answers-come-from).
- **Sign-in.** A Microsoft Entra ID sign-in: a browser, a device code, a service principal or the Azure CLI. See [Sign-in options](#sign-in-options).
- **Model deployment limits.** Raise the deployment's tokens-per-minute limit before a full run. See [How long a run takes](#how-long-a-run-takes).
- **Cost.** Not measured by us yet. See [Cost](#cost).

[`countermark doctor`](/docs/commands/doctor) checks each of these and says how to fix what fails.

## Set up

### 1. Connect the agent

Run `init` with the agent's name, the project endpoint and the data platform for the right answers:

```sh
countermark init --agent foundry:SalesAgent --endpoint https://<resource>.services.ai.azure.com/api/projects/<project> --engine powerbi
```

`init` writes the agent part of `countermark.yaml`.

### 2. Name the engine and the sources

Set the engine's `workspace` and name your sources in `countermark.yaml`:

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

Set the agent part to match the kind of agent you have:

| You have | Set | How it's asked |
|---|---|---|
| A prompt agent | `name:`, and `version:` to pin one | The project's Responses API, with an agent reference |
| A hosted agent | `name:` | Its own Responses endpoint. Countermark tells from the agent which kind it is |
| A hosted agent with its own protocol | `name:`, `protocol: invocations`, `body:`, `answer:` | Its invocations endpoint: your JSON in, your JSON out, read with JSONPath as for [HTTP agents](/docs/http) |
| A published agent application | `application:` | The application's Responses endpoint. Applications are stateless |

Right answers come from `engine:` and your sources, as for [HTTP agents](/docs/http#where-the-right-answers-come-from).

### 3. Check access

```sh
countermark doctor
```

`doctor` checks, in order:

- sign-in;
- the agent: its kind, latest version and tools;
- the version you pinned;
- the model deployment the agent uses;
- one question asked ("What data can you answer questions about?");
- then the data platform under `engine:`.

## Run your first test

### 1. Write the tests

```sh
countermark gen
```

`gen` writes the questions and works out each right answer on the data platform under `engine:`. It never asks your agent.

### 2. Ask a few questions first

:::danger[Warning]
This step sends questions to the agent, and each one is billed to your project.
:::

```sh
countermark run --sample 5
```

`run` says how many questions it asks, then asks them. When the run finishes, Countermark writes `countermark-report.html` and prints the score. Note how long the questions take before a full run: see [How long a run takes](#how-long-a-run-takes).

### 3. Read the results

Tool calls in the reply (function, MCP, code interpreter, Foundry tools) are read for a SQL, DAX or KQL query. Code interpreter code is shown in the report as Python, but it isn't compared with the right query. The query only explains failures; the score comes from the answer.

### How long a run takes

Each question counts against the tokens-per-minute (TPM) limit of the model deployment the agent uses. An agent with code interpreter or other tools uses many tokens per question, because it reads data and writes code before it answers. When the limit is reached, Foundry answers 429 with a `Retry-After` header, and Countermark waits that long before asking again. The run still finishes, but slowly.

What we measured, on a prompt agent with code interpreter over three CSV files (gpt-5.4-mini, Global Standard):

| Deployment limit | Result |
|---|---|
| 1,000 TPM (capacity 1) | No question finished: each one used more than a minute's tokens. |
| 10,000 TPM (capacity 10) | About 3.4 minutes a question: 12 questions in 41 minutes. A full 176-question run would take about 10 hours. |

There is no single default limit: the deployment form suggests one based on your subscription's quota for that model and region. To estimate your run, divide the number of questions by your questions per minute.

Before a full run:

1. In the Foundry portal, open **Models + endpoints**, select the deployment, choose **Edit**, and raise **Tokens per Minute Rate Limit**. On Global Standard you pay per token, not for the limit, so a higher limit costs nothing more for the same questions.
2. If the form won't go higher, request more quota for that model and region.
3. Start with `countermark run --sample 20` to check the time per question, then run everything.

## Sign-in options

Foundry uses a Microsoft Entra ID sign-in, with the same settings as [Microsoft Fabric](/docs/fabric#sign-in-options). Countermark asks for the `https://ai.azure.com/.default` scope. Set `auth.method`:

| Method | When to use it | Setup |
|---|---|---|
| `user` (default) | You, on your own machine | Optional `tenant`. Countermark opens your browser. Over SSH, in CI or with `--device-code`, it shows a code to enter at microsoft.com/devicelogin instead |
| `service-principal` | CI and servers | `tenant`, `client_id`, and `client_secret` or `certificate` |
| `env` | CI that already sets Azure variables | `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` (or `AZURE_CLIENT_CERTIFICATE_PATH`) |
| `azure-cli` | Machines where you've run `az login` | Optional `tenant` |

With a personal Microsoft account, name your directory:

```sh
countermark init --tenant <directory ID>
```

A personal account has a directory once it has an Azure subscription, so this works for Foundry. See [A personal Microsoft account or a guest](/docs/fabric#a-personal-microsoft-account-or-a-guest). To sign in as someone else, run `countermark auth signout`.

## CI setup

Follow [Add Countermark to GitHub Actions](/docs/github-actions) or [Add Countermark to Azure DevOps](/docs/azure-devops), and [Use a service principal](/docs/service-principal) for the sign-in. For Foundry:

- Give the service principal Foundry User on the project, or on the published agent application.
- Give it read access to the data platform under `engine:` too, or set `auth` under the engine if it signs in another way.
- Raise the deployment's tokens-per-minute limit first, so the run finishes in the time your CI allows.

## Permissions

| Permission | Why Countermark needs it | Read-only? |
|---|---|---|
| Foundry User on the project | Reads agents and deployments, and asks questions | Countermark only reads agents and asks questions |
| Foundry User on a published agent application | Asks the application questions | Countermark only asks questions |
| `user_impersonation` on Azure Machine Learning Services (in the Countermark app's consent) | Asks Microsoft Foundry agents the test questions, as you | Yes |
| Read access to the data platform under `engine:` | Works out the right answers | Yes |

Countermark asks Foundry not to keep test answers (`store: false`). If the agent turns that down, `doctor` warns that it keeps each test answer in your project for up to 60 days, and `run` says so at the end.

## Cost

We haven't measured the cost of a Foundry test in dollars. What we know:

- Each question runs the agent's model and tools, billed to the project.
- Questions also count against the model deployment's rate limits.
- On Global Standard you pay per token, not for the tokens-per-minute limit.
- An agent with code interpreter or other tools uses many tokens per question. In our measurement, 12 questions took 41 minutes at 10,000 TPM.

Ask a few questions with `countermark run --sample 5`, then check the project's cost in the Azure portal before a full run. [Keep costs down](/docs/costs) has more ways to spend less.

## Limitations

- A hosted agent's endpoint serves one version at a time, so `version:` isn't used for hosted agents.
- Code interpreter code is shown in the report, but it isn't compared with the right query.
- An agent that uses the Fabric data agent tool: Microsoft stopped supporting it on November 6, 2026, and says to move to the Fabric IQ tool. `doctor` says so, and whether your agent still answers.
- Workflow agents were retired on December 1, 2026. `doctor` says so if it finds one.

## Troubleshooting

[Troubleshooting](/docs/troubleshooting) and [Messages](/docs/messages) list every message with its fix.

| Symptom | Cause | Fix |
|---|---|---|
| Questions get 429 answers and the run is slow | The model deployment's tokens-per-minute limit is reached | Raise the limit, as [How long a run takes](#how-long-a-run-takes) says, or lower `run.concurrency` (the default is 4) |
| "agent.endpoint is missing" | No project endpoint in `countermark.yaml` | Set it to the project endpoint from the Foundry portal, like `https://<resource>.services.ai.azure.com/api/projects/<project>` |
| "Agent found" fails | `agent.name` doesn't match an agent in the project, or you can't reach the project | Check `agent.name` against the agents in the Foundry project, and sign in as someone with access to it |
| "Agent found" warns "can't read the agent" | Reading an agent needs more than asking it | Countermark asks it as a prompt agent. The question `doctor` asks shows whether asking works |
| "Model deployment …" fails | The agent's model deployment is missing | Deploy the model again, or point the agent at another deployment |
| "Test answers kept" warns | Foundry turned down `store: false` for this agent | If that matters, ask the project owner to delete the answers after a run |
| "Agent kind" says workflow agents were retired | Microsoft keeps running workflows only when they're deployed as hosted agents | Deploy the workflow's YAML as a hosted agent, and test that |
| "Version …" says `agent.version` isn't used | A hosted agent's endpoint serves one version at a time | Remove `agent.version`, or point the endpoint at that version in Foundry |
| "agent has both a name and an application" | Both are set | Keep `name:` for an agent in the project, or `application:` for a published agent application |

## Related pages

- [Test a Microsoft Foundry agent](/docs/test-foundry): go from install to a first report, step by step.
- [Use a service principal](/docs/service-principal): set up sign-in for CI and servers.
- [Add Countermark to GitHub Actions](/docs/github-actions): test the agent on every pull request.
- [Add Countermark to Azure DevOps](/docs/azure-devops): the same in Azure Pipelines.
- [HTTP agents](/docs/http#where-the-right-answers-come-from): the data platforms `engine:` can use.
- [Release stages](/docs/release-stages): what the stage under the title means.
