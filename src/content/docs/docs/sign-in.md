---
title: Sign in, sign out and switch accounts
description: How Countermark signs in on each platform, where it keeps your sign-in, and how to sign out or use another account.
kind: how-to
---

At the end, you'll be signed in as the account you want, know where that sign-in is kept, and know how to remove it.

## Before you start

- Countermark installed, and `countermark.yaml` from `countermark init`.
- An account on your platform with the access its page lists: [Microsoft Fabric and Power BI](/docs/fabric), [Databricks Genie](/docs/databricks), [Microsoft Foundry](/docs/foundry), [Snowflake Cortex Analyst](/docs/snowflake).
- A browser on the same machine for a browser sign-in. Without one, Microsoft sign-in can use a code instead.
- Time: about 5 minutes.
- Cost: none. Signing in asks your agent nothing.

## Steps

### 1. Pick a sign-in method

`auth.method` in `countermark.yaml` says how Countermark signs in. Each platform takes some methods:

| Platform | Methods | Default |
|---|---|---|
| Microsoft Fabric and Power BI | `user`, `service-principal`, `token`, `env`, `azure-cli` | `user` |
| Microsoft Foundry | `user`, `service-principal`, `env`, `azure-cli` | `user` |
| Databricks Genie | `user`, `service-principal`, `token`, `env`, `azure-cli`, `databricks-cli` | `user` |
| Snowflake Cortex Analyst and Cortex Agents | `keypair`, `token`, `oauth`, `env` | none: set one |
| SQL Server and Azure SQL | `password`, `user`, `service-principal`, `token`, `env`, `azure-cli` | `user` |
| Postgres | `password`, `service-principal`, `env`, `azure-cli` | none: set one |
| BigQuery | `google`: Google's Application Default Credentials | `google` |
| HTTP agents | No sign-in. Countermark sends the `headers` you set, from environment variables | |
| MCP agents | No sign-in. `headers` for a server URL, `env` for a command | |

`user` is you, in a browser. Use `service-principal`, `token`, `keypair` or `env` in CI, where nobody can sign in. See [Use a service principal](/docs/service-principal).

Set it when you run `init`:

```sh
countermark init --agent fabric:"Sales Agent" --workspace "Sales Analytics" --auth azure-cli
```

Or write it in `countermark.yaml`:

```yaml
auth:
  method: user
```

Secrets never go in the file. Write `${VARIABLE}` and set the variable.

On Microsoft Entra, `token` takes an access token the caller already has, from an environment variable, as in a Fabric notebook. The file names the variable, never the token:

```yaml
auth:
  method: token
  token_env: CM_TOKEN           # Fabric and Power BI
  sql_token_env: CM_TOKEN_SQL   # https://database.windows.net
  kusto_token_env: CM_TOKEN_KUSTO  # KQL databases, Eventhouses and Log Analytics
```

`sql_token_env` is needed for SQL Server, Azure SQL and the Fabric SQL endpoints, and `kusto_token_env` for KQL. The token in `token_env` is never sent to them: without the variable, Countermark stops and names the setting to add.

To give one of a data agent's sources its own token, name the source as the agent names it under `token_env_by_source`. It wins over the other three for that source's queries. Finding the agent and reading its definition still use `token_env`.

```yaml
auth:
  method: token
  token_env: CM_TOKEN
  token_env_by_source:
    Logs: CM_LOGS_TOKEN         # the agent's KQL database named Logs
```

The variable is read each time a token is needed, so a caller can put a new one in it during a run. `countermark init --auth token` writes `token_env: CM_TOKEN`, and `doctor` says which variables it read and when each token expires. The token never goes into a file, a log or a report.

### 2. Sign in

With `user`, the first command that needs your platform opens your browser. `doctor` is a good one, because it checks the sign-in and everything after it:

```sh
countermark doctor
```

On Microsoft Fabric and Microsoft Foundry, you sign in to the "Countermark" app. Over SSH, in a container or in CI, Countermark shows a code to enter at microsoft.com/devicelogin instead. To ask for a code yourself:

```sh
countermark doctor --device-code
```

On Databricks, the browser signs you in to the workspace and comes back to `http://localhost:8020`. `--device-code` is for Microsoft sign-in only.

With `azure-cli` or `databricks-cli`, sign in with that tool first (`az login`, or `databricks auth login --host <workspace URL>`). Countermark uses its sign-in and keeps none of its own.

Expected result: `doctor` shows who you're signed in as, and its sign-in check passes.

### 3. Know where your sign-in is kept

With `user`, Countermark keeps the sign-in, so you don't sign in on every run. It's a file in the `countermark` folder of your user cache folder, encrypted with a key held in your OS keychain:

| OS | Folder | Keychain |
|---|---|---|
| Windows | `%LOCALAPPDATA%\countermark` | Credential Manager |
| macOS | `~/Library/Caches/countermark` | Keychain |
| Linux | `~/.cache/countermark` (or `$XDG_CACHE_HOME/countermark`) | the Secret Service |

Microsoft sign-ins are in `entra-tokens.bin` and Databricks sign-ins in `databricks-tokens.bin`. Without the keychain key, the files can't be read. On a machine with no keychain, nothing is kept: you sign in on each run, and `doctor` says so.

Other methods keep nothing. Service principal secrets, tokens and keys come from environment variables on each run.

### 4. Sign out

`auth signout` deletes the Microsoft and Databricks sign-ins Countermark saved, and the keychain key that encrypts them.

```sh
countermark auth signout
```

You'll see one of these:

```text
[ok] Signed out. The next command asks who to sign in as.
```

```text
[ok] No saved sign-ins. The next command asks you to sign in.
```

It doesn't sign you out of the Azure CLI or the Databricks CLI. Sign out there with that tool.

### 5. Switch to another account

Sign out, then sign in as the other account:

```sh
countermark auth signout
countermark doctor
```

Expected result: the browser asks which account to use, and `doctor` shows the new one.

For Microsoft sign-in, `auth.tenant` also picks the account when you've signed in with more than one. Countermark uses the saved account whose home directory is `auth.tenant`, or, when `tenant` is a domain like `contoso.com`, the account in that domain. Set `tenant` for a personal Microsoft account or when you're a guest in another organization's tenant:

```sh
countermark init --tenant <directory ID>
```

If `countermark.yaml` is already there, this sets `auth.tenant` and keeps everything else.

## Check it worked

Run `countermark doctor`. Its sign-in check names the account you meant to use.

## Undo or clean up

- `countermark auth signout` removes every sign-in Countermark saved on this machine.
- For `azure-cli` or `databricks-cli`, sign out in that tool.
- To take away the Countermark app's access to your Microsoft account, remove it from your account's app permissions, or ask an admin to remove its consent in Microsoft Entra ID.
- Unset the environment variables you set for a service principal, token or key.

## Troubleshooting

### "Couldn't sign in"

Cause: the sign-in didn't finish, or the account, tenant or secret is wrong.

Fix:

1. Run `countermark doctor`. It names the step that failed and how to fix it.
2. On a machine with no browser, add `--device-code` (Microsoft sign-in).
3. To start over, run `countermark auth signout` and sign in again.

How to confirm it's fixed: `doctor`'s sign-in check passes.

### Microsoft says you can only use a work or school account

Cause: you signed in with a personal Microsoft account (outlook.com, hotmail.com, live.com) without naming your directory.

Fix: run `countermark init --tenant <directory ID>`. Your directory ID is the **Tenant ID** on the Overview page of **Microsoft Entra ID** in the Azure portal. Fabric and Power BI need a work or school account; this works for Microsoft Foundry.

How to confirm it's fixed: `doctor` shows you signed in.

### You're asked to sign in on every run

Cause: there's no OS keychain on this machine, for example a Linux server without the Secret Service, so nothing is kept.

Fix: use a service principal, a token or a key pair there. See [Use a service principal](/docs/service-principal).

How to confirm it's fixed: runs no longer open a browser or show a code.

### The Databricks browser sign-in doesn't come back

Cause: something else on your machine uses port 8020, where the sign-in comes back to.

Fix: use `auth.method: token` or `databricks-cli` instead.

How to confirm it's fixed: `doctor` shows you signed in to Databricks.

## Next steps

- [Use a service principal](/docs/service-principal): sign in without a person, for CI.
- [Test with row-level security](/docs/row-level-security): sign in as the person whose view you want to test.
- [Security](/docs/security): what Countermark keeps, and what it sends.
- [countermark auth signout](/docs/commands/auth-signout): the command reference.
