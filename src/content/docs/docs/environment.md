---
title: Environment variables
description: "Every environment variable Countermark reads, what it changes, and an example."
kind: reference
---

Countermark reads these environment variables. Most are optional: `countermark.yaml` and the flags come first, and a variable fills in only what they leave out. Secrets for `countermark.yaml` work differently: any `${NAME}` in the file is read from the environment, under whatever name you choose. See [countermark.yaml](/docs/config).

## Countermark

| Variable | What it does | Example |
|---|---|---|
| `COUNTERMARK_TENANT` | Your Microsoft Entra directory (tenant) for `countermark init`, the same as `--tenant`. Read only when you run `init` | `COUNTERMARK_TENANT=contoso.onmicrosoft.com` |
| `DO_NOT_TRACK` | Any value but `0`, `false` or `no` turns usage data off, whatever `countermark telemetry` saved | `DO_NOT_TRACK=1` |
| `NO_COLOR` | Set to anything, it turns colour off, the same as `--no-color` | `NO_COLOR=1` |
| `TERM` | `dumb` turns colour off | `TERM=dumb` |
| `CI` | `true` or `1` gives plain output: one line per step, no colour, no animation, and no questions. Usage data records whether a run was in CI | `CI=true` |
| `COUNTERMARK_TELEMETRY_URL` | Sends usage data to another address, for testing. Changes nothing in a build with no usage data key | `COUNTERMARK_TELEMETRY_URL=http://localhost:8080` |
| `GITHUB_TOKEN` | `countermark self-update` sends it when it asks GitHub for the latest release, so shared machines don't hit GitHub's rate limit | `GITHUB_TOKEN=${{ secrets.GITHUB_TOKEN }}` |

## Signing in without a browser

A browser sign-in can't work in CI, over SSH, in a container or with no display. When Countermark sees one of these, it says so instead of opening a browser. Use `--device-code`, a service principal, or a token instead. See [Sign in, sign out and switch accounts](/docs/sign-in).

| Variable | Countermark takes it to mean |
|---|---|
| `CI`, `GITHUB_ACTIONS`, `TF_BUILD`, `GITLAB_CI`, `BUILDKITE`, `JENKINS_URL` | A CI job. Any value but `false` or `0` |
| `SSH_CONNECTION`, `SSH_TTY`, `SSH_CLIENT` | An SSH session |
| `container` (Linux) | A container |
| `DISPLAY`, `WAYLAND_DISPLAY`, `WSL_DISTRO_NAME` (Linux) | A display. With none of them set, there's no browser to open |

## Microsoft Fabric, Power BI and Microsoft Foundry

| Variable | What it does | Example |
|---|---|---|
| `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` | With `auth.method: env`, the service principal to sign in as. The Azure SDK reads them, and also takes `AZURE_CLIENT_CERTIFICATE_PATH` and `AZURE_CLIENT_CERTIFICATE_PASSWORD` in place of a secret | `AZURE_CLIENT_ID=${{ secrets.AZURE_CLIENT_ID }}` |
| `AZURE_USERNAME` | With `auth.method: env`, tells Countermark the environment credential is a user, not a service principal. The Azure SDK reads it with `AZURE_PASSWORD` | `AZURE_USERNAME=ana@contoso.com` |
| `FOUNDRY_PROJECT_ENDPOINT` | The Foundry project endpoint, when neither `agent.endpoint` nor `--endpoint` gives one | `FOUNDRY_PROJECT_ENDPOINT=https://<resource>.services.ai.azure.com/api/projects/<project>` |

## Databricks Genie

| Variable | What it does | Example |
|---|---|---|
| `DATABRICKS_HOST` | The workspace URL, when `agent.workspace` doesn't give one | `DATABRICKS_HOST=https://adb-1234567890123456.7.azuredatabricks.net` |
| `DATABRICKS_TOKEN` | With `auth.method: env`, a personal access token | `DATABRICKS_TOKEN=${{ secrets.DATABRICKS_TOKEN }}` |
| `DATABRICKS_CLIENT_ID`, `DATABRICKS_CLIENT_SECRET` | With `auth.method: env` and no `DATABRICKS_TOKEN`, a service principal's OAuth client ID and secret | `DATABRICKS_CLIENT_ID=${{ secrets.DATABRICKS_CLIENT_ID }}` |

## Snowflake Cortex Analyst and Cortex Agents

| Variable | What it does | Example |
|---|---|---|
| `SNOWFLAKE_ACCOUNT` | The account, when neither `agent.workspace` nor `agent.account` gives one | `SNOWFLAKE_ACCOUNT=myorg-myaccount` |
| `SNOWFLAKE_TOKEN` | With `auth.method: env`, a programmatic access token | `SNOWFLAKE_TOKEN=${{ secrets.SNOWFLAKE_TOKEN }}` |
| `SNOWFLAKE_USER` | With `auth.method: env` and a key pair, the user | `SNOWFLAKE_USER=COUNTERMARK` |
| `SNOWFLAKE_PRIVATE_KEY`, `SNOWFLAKE_PRIVATE_KEY_PATH` | With `auth.method: env` and no `SNOWFLAKE_TOKEN`, the private key, or the path to its file | `SNOWFLAKE_PRIVATE_KEY_PATH=keys/rsa_key.p8` |
| `SNOWFLAKE_PRIVATE_KEY_PASSPHRASE` | The passphrase of an encrypted private key | `SNOWFLAKE_PRIVATE_KEY_PASSPHRASE=${{ secrets.SNOWFLAKE_KEY_PASSPHRASE }}` |
| `SNOWFLAKE_WAREHOUSE` | The warehouse for right answers, when `agent.warehouse` isn't set | `SNOWFLAKE_WAREHOUSE=COMPUTE_WH` |
| `SNOWFLAKE_ROLE` | The role to use, when `agent.role` isn't set | `SNOWFLAKE_ROLE=ANALYST` |

## SQL Server and Azure SQL

| Variable | What it does | Example |
|---|---|---|
| The one you name in `auth.password` | With `auth.method: password`, the SQL login's password. Countermark reads no fixed name: write `password: ${SQLSERVER_PASSWORD}` and set that variable. A password written into the file is refused | `SQLSERVER_PASSWORD=${{ secrets.SQLSERVER_PASSWORD }}` |
| `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` | With `auth.method: env`, the service principal to sign in to Azure SQL as | `AZURE_CLIENT_ID=${{ secrets.AZURE_CLIENT_ID }}` |

## Postgres

| Variable | What it does | Example |
|---|---|---|
| The one you name in `auth.password` | With `auth.method: password`, the role's password. Countermark reads no fixed name: write `password: ${PGPASSWORD}` and set that variable. A password written into the file is refused | `PGPASSWORD=${{ secrets.PGPASSWORD }}` |
| `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` | With `auth.method: env`, the service principal to sign in to Azure Database for PostgreSQL as | `AZURE_CLIENT_ID=${{ secrets.AZURE_CLIENT_ID }}` |

## BigQuery

| Variable | What it does | Example |
|---|---|---|
| `GOOGLE_APPLICATION_CREDENTIALS` | The path to a Google credentials file: a service account key, or the file workload identity federation writes. Read by Google's Application Default Credentials. Without it, Countermark uses what `gcloud auth application-default login` saved, or the machine's service account on Google Cloud | `GOOGLE_APPLICATION_CREDENTIALS=/tmp/sa.json` |

## CSV, Parquet and Excel files

Files need no variables. Countermark finds `duckdb` on your `PATH`, or uses `engine.files.command`. It leaves `AI_AGENT` out of what `duckdb` sees, because DuckDB 2 changes how it prints results when that variable is set.

## Network

These are read by Go's own network code, which Countermark uses for every request.

| Variable | What it does | Example |
|---|---|---|
| `HTTPS_PROXY`, `HTTP_PROXY` | The proxy to send requests through | `HTTPS_PROXY=http://proxy.contoso.com:8080` |
| `NO_PROXY` | Hosts to reach without the proxy, separated by commas | `NO_PROXY=localhost,127.0.0.1` |
| `SSL_CERT_FILE`, `SSL_CERT_DIR` | Linux and other Unix systems only: extra root certificates to trust, like a company proxy's. On Windows and macOS, add the certificate to the system's own store instead | `SSL_CERT_FILE=/etc/ssl/certs/company-root.pem` |

## Related pages

- [Run behind a proxy or in a locked-down network](/docs/proxy): the full proxy setup.
- [Use a service principal](/docs/service-principal): sign in without a person, for CI.
- [Global flags](/docs/global-flags): flags that do some of the same.
- [Usage data](/docs/usage-data): what `DO_NOT_TRACK` turns off.
