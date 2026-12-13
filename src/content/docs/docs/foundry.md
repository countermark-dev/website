---
title: Microsoft Foundry agents
description: Test prompt agents, hosted agents and published agent applications in a Foundry project.
---

<div class="status" role="note"><p><span class="badge ok">Tested live</span> Prompt agents have run against a real Foundry project. Hosted agents and published agent applications are built from Microsoft's documentation and haven't run against a real project yet.</p></div>

Countermark asks a Foundry agent each question through the Responses API, one request per question, with no conversation carried over. It scores the agent's final answer, as a person would see it.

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

Or:

```sh
countermark init --agent foundry:SalesAgent --endpoint https://<resource>.services.ai.azure.com/api/projects/<project> --engine powerbi
```

`init` writes the agent part. Then set the engine's `workspace` and name your sources in `countermark.yaml`, as above, and run `countermark doctor`.

## Four kinds of agent

| You have | Set | How it's asked |
|---|---|---|
| A prompt agent | `name:`, and `version:` to pin one | The project's Responses API, with an agent reference |
| A hosted agent | `name:` | Its own Responses endpoint. Countermark tells from the agent which kind it is |
| A hosted agent with its own protocol | `name:`, `protocol: invocations`, `body:`, `answer:` | Its invocations endpoint: your JSON in, your JSON out, read with JSONPath as for [HTTP agents](/docs/http) |
| A published agent application | `application:` | The application's Responses endpoint. Applications are stateless |

Right answers come from `engine:` and your sources, as for [HTTP agents](/docs/http#where-the-right-answers-come-from).

## Before you start

- **Sign-in** is Microsoft Entra ID: `user` (a browser sign-in, or a device code over SSH, in CI or with `--device-code`), `service-principal`, `azure-cli` or `env`. Countermark asks for the `https://ai.azure.com/.default` scope. With a personal Microsoft account, name your directory: `countermark init --tenant <directory ID>`. See [A personal Microsoft account](/docs/fabric#sign-in). To sign in as someone else, run `countermark auth signout`.
- **Roles.** Foundry User on the project (it was called Azure AI User) reads agents and deployments, and asks questions. For a published application, Foundry User on the application itself. Microsoft's page says the Foundry Agent Consumer role doesn't grant access to applications.
- **Cost.** Each question runs the agent's model and tools, billed to the project. Questions also count against the model deployment's rate limits. If you see 429s, lower `run.concurrency` (the default is 4).
- **Raise the deployment's tokens-per-minute limit before a full run.** See below.

## How long a run takes

Each question counts against the tokens-per-minute (TPM) limit of the model deployment the agent uses. An agent with code interpreter or other tools uses many tokens per question, because it reads data and writes code before it answers. When the limit is reached, Foundry answers 429 with a `Retry-After` header, and Countermark waits that long before asking again. The run still finishes, but slowly.

What we measured, on a prompt agent with code interpreter over three CSV files (gpt-5.4-mini, Global Standard):

| Deployment limit | Result |
|---|---|
| 1,000 TPM (capacity 1) | No question finished: each one used more than a minute's tokens. |
| 10,000 TPM (capacity 10) | About 3.4 minutes a question: 12 questions in 41 minutes. A full 176-question run would take about 10 hours. |

There is no single default limit: the deployment form suggests one based on your subscription's quota for that model and region. To estimate your run, divide the number of questions by your questions per minute. Ask a few with `countermark run --sample 5` and see how long they take.

Before a full run:

1. In the Foundry portal, open **Models + endpoints**, select the deployment, choose **Edit**, and raise **Tokens per Minute Rate Limit**. On Global Standard you pay per token, not for the limit, so a higher limit costs nothing more for the same questions.
2. If the form won't go higher, request more quota for that model and region.
3. Start with `countermark run --sample 20` to check the time per question, then run everything.

## What doctor checks

- Sign-in.
- The agent: its kind, latest version and tools.
- The version you pinned.
- The model deployment the agent uses.
- One question asked ("What data can you answer questions about?").
- Then the data platform under `engine:`.

## Watch out for

- An agent that uses the Fabric data agent tool: Microsoft stopped supporting it on November 6, 2026, and says to move to the Fabric IQ tool. `doctor` says so, and whether your agent still answers.
- Workflow agents were retired on December 1, 2026. `doctor` says so if it finds one.
- Countermark asks Foundry not to keep test answers (`store: false`). If the agent turns that down, `doctor` warns that it keeps each test answer in your project for up to 60 days, and `run` says so at the end.
- A hosted agent's endpoint serves one version at a time, so `version:` isn't used for hosted agents.
- If you can ask the agent but not read it, `doctor` warns and asks it as a prompt agent.
- Tool calls in the reply (function, MCP, code interpreter, Foundry tools) are read for a SQL, DAX or KQL query. Code interpreter code is shown in the report as Python, but it isn't compared with the right query. The query only explains failures; the score comes from the answer.
