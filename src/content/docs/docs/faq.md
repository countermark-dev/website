---
title: FAQ
description: Short answers to what people ask first about Countermark, from trying it out to running it in CI and getting it approved.
kind: reference
---

Short answers, each with a link to the page that has the detail.

## About Countermark

### What does Countermark do?

It tests an AI agent that answers questions about your data. It writes test questions from your sources of truth, like a semantic model, and works out each right answer by running a real query on your own platform. Then it asks your agent the same questions, scores it out of 100 and explains each failure by its cause. [What Countermark does](/docs/what-it-does) explains it in plain words.

### Is an AI grading the answers?

No. The right answer comes from your own platform, and numbers are compared with numbers. No LLM judges anything. [How Countermark works](/docs/how-it-works) shows each step.

### Is it free?

Yes. The CLI is open source under the Apache 2.0 licence and does the whole job on your machine. Your data platform may bill for the agent's answers and the queries Countermark runs. [Keep costs down](/docs/costs) shows what was measured.

### Can I try it without an account?

Yes. `countermark demo` runs on a built-in sample model with a sample agent that makes the mistakes real agents make. It needs no account, no setup and no network.

```sh
countermark demo
```

[Quickstart](/docs/quickstart) walks you through it.

### Which platforms does it work with?

Microsoft Fabric and Power BI data agents, Databricks Genie, Microsoft Foundry, Snowflake Cortex Analyst, Snowflake Cortex Agents, your own agent over HTTP, and MCP agents. Each one has a release stage. [Release stages](/docs/release-stages) lists them all.

### My agent isn't listed. Can I still test it?

If it has an HTTP endpoint or answers through an MCP tool, yes. [Test an agent you built (HTTP)](/docs/test-http) and [Test an MCP agent](/docs/test-mcp) show how.

### Can I use it for an agent that isn't a data agent?

Yes, if the agent answers with numbers or facts you can check. Write your own questions and right answers in a test file, and point Countermark at the agent over HTTP or MCP. Countermark doesn't write the questions for you unless there's a supported source of truth. [Use cases](/docs/use-cases) has examples.

### Which operating systems does it run on?

macOS, Linux and Windows, on amd64 or arm64. It's one binary with no runtime needed. There's also a Docker image. [Install](/docs/install) has every method.

## Testing your agent

### Do I need a semantic model?

No. Countermark also works from your agent's example queries, question files and plain tables. Each test carries a grade that says how far to trust it: A from a semantic layer or a verified query, B from a question file, C from plain tables. [Sources of truth](/docs/sources) lists each source.

### Why don't some tests count in the score?

By default, the score counts grade A and B tests only. Grade C tests, from plain tables, are shown in the report but don't change the score. Change which grades count with `score.headline_grades`. [Scoring and tolerance](/docs/scoring) shows how the score is worked out.

### Can I bring my own questions?

Yes. Put them in a CSV, Excel, YAML or JSON file with a `question` column and an `answer` column, and list the file under `sources:`. [Write your own test file](/docs/write-tests) shows how.

### How do I run only a few tests first?

Use `--sample`. It asks only that many tests, picked across every source and kind.

```sh
countermark run --sample 10
```

### How much does a run cost?

Countermark itself is free. Your platform may bill for each answer. We measured about $0.05 an answer for a Fabric data agent, and about $0.036 an answer for a Databricks Genie space asked by a service principal, plus the warehouse's running time. Before it asks an agent that may bill, `run` says so and, in a terminal, asks before it goes on. [Keep costs down](/docs/costs) has the dates and the details.

### My agent gives different answers each time. Can Countermark show that?

Yes. `run --repeat` asks each question up to 5 times, each in a new conversation. A question passes only when every attempt is right, and the report shows the flip rate.

```sh
countermark run --repeat 3
```

[Catch answers that change between runs](/docs/repeat) shows how to read the results.

### How do I re-run only what failed?

```sh
countermark run --only failed
```

It asks only the tests that failed or were unclear last time. [Fix what failed and re-run only the failures](/docs/fix-and-rerun) walks through the whole loop.

### Can I run it in CI?

Yes. `run --gate` fails the run, with exit code 1, when the score is below the number you set, so the CI check fails.

```sh
countermark run --gate 75
```

[Add Countermark to GitHub Actions](/docs/github-actions) and [Add Countermark to Azure DevOps](/docs/azure-devops) show the setup. Each platform page lists its sign-in methods for CI and any limitations.

## Security and data

### Does Countermark need write access?

No. It only reads, and `countermark doctor` lists what it needs. On Microsoft Fabric, the API that reads an agent's or a semantic model's setup asks for a write permission even to read. Countermark asks for it only with your OK, never writes, and works without it if you name your sources. [Security](/docs/security) explains it.

### Does any of my data leave my machine?

No data from your company comes to us. Countermark talks to your agent and your data platform. Test runs, questions and answers stay in `.countermark/` in your project. The only thing sent to us is anonymous usage data. [Privacy and what leaves your machine](/docs/privacy) has the detail.

### What usage data does it send, and how do I turn it off?

One anonymous event when a command finishes in a terminal, never in CI, from a pipe or with `--yes`: the command, the platform kind, the number of tests, a score band, how long it took and a short error code. Never names, questions, answers, queries or numbers. Turn it off with `countermark telemetry off` or `DO_NOT_TRACK=1`. [Usage data](/docs/usage-data) shows the exact event.

### Where does it keep my credentials?

Secrets come from environment variables and never go in `countermark.yaml`. On your own machine, sign-ins are kept in a file encrypted with a key in your OS keychain. `countermark auth signout` deletes them. [Security](/docs/security) has the detail.

### Who publishes the Microsoft sign-in app?

The "Countermark" Microsoft Entra app is published by Izusoft Technologies Limited, a verified publisher. It's a public client with no secret of its own. [Microsoft Fabric](/docs/fabric) lists every permission it asks for.

### Are debug logs safe to share?

A `--debug` log is. It replaces every value with its type and length, and takes out tokens and auth headers. A `--debug=full` log keeps your questions, queries, results and answers, so keep it to yourself.

### Does it work behind a company proxy?

Yes. Countermark uses the proxy set in the `HTTPS_PROXY` and `HTTP_PROXY` environment variables. If your proxy checks traffic with its own certificate, ask IT for its root certificate and make your machine trust it: on Linux, set `SSL_CERT_FILE` to the CA file; on Windows, import it into Trusted Root Certification Authorities; on macOS, add it to the System keychain and trust it. [Run behind a proxy or in a locked-down network](/docs/proxy) has the detail.

### How do I check a download is genuine?

Every release has a `checksums.txt` file and a Sigstore signature, made by the release workflow in the public repository. [Install](/docs/install#verify-your-download) shows the commands.

### How do I report a security problem?

Email security@countermark.sh or use GitHub's private vulnerability reporting. Please don't post it in public. [Security](/security) says what to include and when we reply.

## Related pages

- [Troubleshooting](/docs/troubleshooting): find what you see and follow the fix.
- [Glossary](/docs/glossary): the words the docs use, and what each means.
- [Get help](/docs/get-help): where to ask when your question isn't here.
