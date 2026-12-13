---
title: Security and privacy
description: What Countermark can reach, what it keeps, and what it sends.
---

Countermark runs on your machine or in your CI. It talks to your agent and your data platform, and to nothing else unless you turn on usage data.

## It only reads

Countermark never creates, changes or deletes anything on your data platform. It lists workspaces and items, reads definitions when you let it, runs read-only queries (DAX `EVALUATE`, `SELECT`), and asks your agent questions.

One thing needs saying plainly. On Microsoft Fabric, the API that reads an agent's or a semantic model's setup asks for a write permission (`Item.ReadWrite.All` or `SemanticModel.ReadWrite.All`), even to read. Countermark uses that API only to find your sources, and only reads with it. Your first sign-in asks for read permissions only. Countermark asks for a write permission later, says why first, and goes on without it if you say no. To never be asked, run `countermark init --no-discovery` and name your sources. See [Microsoft Fabric](/docs/fabric#without-write-permission).

## Sign-in and secrets

- Secrets come from environment variables, never from the config file in plain text.
- On your own machine, Microsoft sign-ins are kept in a token cache file encrypted with a key in your OS keychain. Without a keychain, nothing is kept. `countermark auth signout` deletes them.
- Fabric requires the `Item.ReadWrite.All` and `SemanticModel.ReadWrite.All` permissions to read an agent's or a model's setup. Countermark asks for them only with your OK, and never writes: its Fabric client refuses any request that isn't a read before it's sent ([the code](https://github.com/countermark-dev/countermark/blob/main/internal/fabric/client.go)). See [Without write permission](/docs/fabric#without-write-permission).
- The "Countermark" Entra app is a public client: it has no secret of its own. Microsoft's consent screen shows it as published by Izusoft Technologies Limited, a verified publisher: Microsoft has checked the company that publishes the app. [Microsoft Fabric](/docs/fabric#sign-in) lists every permission it asks for, and what each is for.

## Logs

`--debug` writes requests and answers with every value replaced by its type and length, and with tokens and auth headers taken out. It's safe to attach to a bug report. `--debug=full` keeps questions, queries, results and answers, warns you first, and is for your eyes only.

## Your results

Test runs, questions and answers are written to `.countermark/` in your project, on your disk. Countermark never uploads them.

Reports show the reply for each unclear answer with its numbers and IDs hidden, unless you run with `--debug=full`. Check what a report holds before you share it or upload it from CI.

## Usage data

Countermark sends anonymous usage data: the command, the platform kind, the number of tests, a score band, how long it took and a short error code. Never names, questions, queries, results or the exact score. Turn it off with `countermark telemetry off` or `DO_NOT_TRACK=1`. See [Usage data](/docs/usage-data).

## Report a problem

Email security@countermark.sh, or use [GitHub's private reporting](https://github.com/countermark-dev/countermark/security/advisories/new). The [Security](/security) page says what to include and when we reply. Please don't post security problems in public.
