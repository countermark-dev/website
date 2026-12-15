---
title: Run behind a proxy or in a locked-down network
description: Send Countermark through your company proxy, trust your proxy's certificate, and allow only the hosts it calls on each platform.
kind: how-to
---

At the end, Countermark reaches your agent and platform through your company's proxy and firewall, calling only the hosts you allowed.

## Before you start

- The address of your HTTPS proxy, if you have one, and its root certificate if it checks HTTPS traffic. Your IT team has both.
- Someone who can change the firewall or proxy allow list, for step 4.
- Countermark installed. If the machine can't download it, see step 5.
- Time: about 15 minutes, plus waiting for firewall changes.
- Cost: none.

What Countermark does, from its code:

- Every HTTPS request uses Go's standard proxy settings: `HTTPS_PROXY`, `HTTP_PROXY` and `NO_PROXY` (or the same names in lower case). Requests to `localhost` and `127.0.0.1` never use the proxy.
- Certificates are checked against the operating system's trusted roots. There's no setting to turn certificate checks off.
- Table mode on Microsoft Fabric connects to SQL on TCP port 1433 directly. That connection doesn't go through `HTTPS_PROXY`.

:::danger[Warning]
Adding a root certificate to a machine's trusted roots, and changing a firewall or proxy, need admin rights, and affect every program on that machine or network. Add only the certificate your IT team gives you.
:::

## Steps

### 1. Set the proxy

Set `HTTPS_PROXY` to your proxy's address, in the shell or CI job that runs Countermark. List hosts that must not go through the proxy in `NO_PROXY`, separated by commas.

```sh
export HTTPS_PROXY=http://proxy.contoso.com:8080
export NO_PROXY=agent.internal.contoso.com
countermark doctor
```

On Windows PowerShell, use `$env:HTTPS_PROXY = "http://proxy.contoso.com:8080"`. In CI, set them as environment variables on the job.

Expected result: `doctor` reaches your platform. If the proxy can't be reached, `doctor` says so:

```text
  [fail] Agent answers                           Can't reach the proxy.
    -> Fix: Check HTTPS_PROXY and HTTP_PROXY, or ask IT for the proxy address.
```

### 2. Trust your proxy's certificate

A proxy that checks HTTPS traffic signs it with its own root certificate. Until the machine trusts that certificate, Countermark refuses the connection and says why. On Windows:

```text
  [fail] Agent answers                           This machine doesn't trust the certificate from 127.0.0.1.
    -> Fix: On a company network a proxy may be checking traffic: ask IT for its root certificate and add it to Windows.
```

Add the root certificate where your OS keeps trusted roots:

- **Windows:** import it into the trusted root certification authorities store. Your IT team may already push it with group policy.
- **macOS:** add it to the System keychain in Keychain Access, and set it to be trusted.
- **Linux:** add it to the system's certificate bundle (for example with `update-ca-certificates`), or set `SSL_CERT_FILE` to a file that holds it. `SSL_CERT_DIR` works for a folder of certificates.

Expected result: `doctor` no longer shows the certificate message.

### 3. Find the hosts Countermark calls

Allow only what your platform needs. These are the hosts in Countermark's code:

| What | Host | Used for |
|---|---|---|
| Microsoft sign-in | `login.microsoftonline.com` | `user`, `service-principal` and `env` sign-in on Microsoft Fabric, Microsoft Foundry, and Azure Databricks with a Microsoft Entra ID service principal. A device code sign-in also needs `microsoft.com/devicelogin` in a browser, on any device |
| Microsoft Fabric and Power BI | `api.fabric.microsoft.com`, `api.powerbi.com` | Workspaces, items, definitions, the data agent, and DAX queries |
| Microsoft Fabric table mode | `*.datawarehouse.fabric.microsoft.com`, TCP port 1433 | T-SQL on the SQL analytics endpoint. Only for `tables:` sources |
| Microsoft Foundry | `<resource>.services.ai.azure.com`, from `agent.endpoint` | The agent |
| Databricks Genie | Your workspace URL, from `agent.workspace` | Genie, the SQL warehouse, and Databricks sign-in |
| Snowflake | `<account>.snowflakecomputing.com` (or `.snowflakecomputing.cn`), from `agent.account` | Cortex, SQL, and sign-in |
| HTTP agents | Your `agent.url` | The agent |
| MCP agents | Your `agent.server`, or none for a `command` | The agent |
| Usage data | `us.i.posthog.com` | Anonymous usage data, unless it's off |
| Updates | `api.github.com` and GitHub's release downloads | `countermark self-update` only |

With `auth.method: azure-cli` or `databricks-cli`, that tool signs in and needs its own hosts.

A Databricks browser sign-in comes back to `http://localhost:8020` on your own machine, so nothing outside needs to allow it.

Expected result: a list of hosts to send to your IT team.

### 4. Turn off what you don't need

Usage data is anonymous, but a locked-down network may not allow it. Turn it off, and the host isn't called:

```sh
countermark telemetry off
```

Or set `DO_NOT_TRACK=1` in the environment. Don't run `countermark self-update` on a machine that can't reach GitHub: install updates the way you installed Countermark.

### 5. Install on a machine that can't download

The install scripts download from GitHub's releases. Where that's blocked:

- Download the archive for the machine's OS from the [releases page](https://github.com/countermark-dev/countermark/releases) on another machine, check it against `checksums.txt` (see [Install](/docs/install)), and copy the `countermark` binary across.
- Or host the release files on an internal mirror. The install script for macOS and Linux reads `CM_DOWNLOAD_URL`, and the GitHub Action takes `release-url`.

```yaml
- uses: countermark-dev/setup-countermark@v1
  with:
    release-url: https://mirror.contoso.com/countermark/releases/download
```

Expected result: `countermark version` runs on the machine.

## Check it worked

Run `countermark doctor` with the proxy set. Every check passes, and no check mentions the proxy, a certificate or a host it can't reach.

## Undo or clean up

- Unset `HTTPS_PROXY`, `HTTP_PROXY` and `NO_PROXY`, or remove them from the CI job.
- Turn usage data back on with `countermark telemetry on` if you want to.
- Remove allow-list entries and certificates you added only for Countermark.

## Troubleshooting

### "Can't reach the proxy."

Cause: `HTTPS_PROXY` or `HTTP_PROXY` points at an address that doesn't answer.

Fix: check the address and port with your IT team, and that the proxy allows this machine.

How to confirm it's fixed: `doctor` gets past the first check.

### "This machine doesn't trust the certificate from ..."

Cause: a proxy is checking HTTPS traffic, and its root certificate isn't trusted on this machine. Or the host's certificate is self-signed.

Fix: add the root certificate as in step 2.

How to confirm it's fixed: the message is gone from `doctor`.

### Fabric table mode fails, but everything else works

Cause: table mode uses TCP port 1433, which doesn't go through the HTTPS proxy, and the firewall blocks it.

Fix: open port 1433 to `*.datawarehouse.fabric.microsoft.com`, or leave out `tables:` sources.

How to confirm it's fixed: `doctor`'s SQL endpoint check passes.

### "can't reach Microsoft's sign-in (login.microsoftonline.com)"

Cause: the machine can't reach Microsoft's sign-in host directly or through the proxy.

Fix: allow `login.microsoftonline.com`, and check `HTTPS_PROXY`.

How to confirm it's fixed: sign-in finishes.

## Next steps

- [Security](/docs/security): what Countermark reaches, keeps and sends.
- [Usage data](/docs/usage-data): exactly what's sent, and how to turn it off.
- [Install](/docs/install): every install method, and how to check a download.
- [Troubleshooting](/docs/troubleshooting): more messages, by symptom.
