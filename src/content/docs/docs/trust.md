---
title: What Countermark guarantees
description: "The eight guarantees Countermark makes, each with the tests that hold it in place, and how to check a report with countermark verify."
kind: explanation
---

Countermark tells you whether a data agent gives the right numbers. You should be able to check that claim, not take it on trust. Countermark makes eight guarantees. Each one names the tests that hold it in place, and those tests run on every pull request in CI. If one stops being true, the build fails.

The same list is in [TRUST.md](https://github.com/countermark-dev/countermark/blob/main/TRUST.md) in the code repository.

## 1. Countermark only reads

Every query Countermark sends to a database goes through a guard first, including a query the agent shares that Countermark runs to explain a miss. The guard lets through one read statement and refuses everything else: writes, schema changes, several statements at once, and anything it can't parse for certain. HTTP calls to agent platforms are checked the same way.

- [`TestCheckRefusesWrites` and `TestCheckSelectRefusesTheRest`](https://github.com/countermark-dev/countermark/blob/main/internal/readonly/readonly_test.go)
- [`TestEveryHTTPCallOnlyReads` and `TestTheScanFindsAWrite`](https://github.com/countermark-dev/countermark/blob/main/internal/readonly/http_test.go)
- [`TestReadersOnlyRead` and `TestProberQueriesOnlyRead`](https://github.com/countermark-dev/countermark/blob/main/internal/discover/dbread/dbread_test.go): every query discovery sends, on every database
- [`TestCheckAgentQuery`](https://github.com/countermark-dev/countermark/blob/main/internal/score/agentquery_test.go) and [`TestAgentQueryIntegration`](https://github.com/countermark-dev/countermark/blob/main/internal/cli/agentquery_test.go): a query the agent shares runs only after the guard lets it through, and a write it shares never runs
- The `read_only` subtests of [`TestPostgresIntegration`](https://github.com/countermark-dev/countermark/blob/main/internal/platform/postgres_integration_test.go), [`TestSQLServerIntegration`](https://github.com/countermark-dev/countermark/blob/main/internal/platform/sqlserver_integration_test.go) and [`TestBigQueryIntegration`](https://github.com/countermark-dev/countermark/blob/main/internal/platform/bigquery_integration_test.go), run against real databases

## 2. Countermark never asks for more access

Discovery reads tables, keys, views, routines and query history only where your sign-in can already read them. When something is out of reach, it carries on with what it can see and tells you what it couldn't read. It never asks you to grant anything.

- [`TestReadersSayWhatIsUnread`](https://github.com/countermark-dev/countermark/blob/main/internal/discover/dbread/dbread_test.go)
- Edge case [023, partial permissions](/docs/edge-cases#023-partial-permissions), run by [`TestEdgeCases`](https://github.com/countermark-dev/countermark/blob/main/internal/discover/edgecases/edgecases_test.go) and on Postgres, SQL Server and DuckDB by the [`TestDiscoveryIntegration` tests](https://github.com/countermark-dev/countermark/blob/main/internal/platform/discover_integration_test.go)

## 3. No model decides a right answer

Right answers come from queries Countermark writes and runs on your data. Verdicts come from comparing numbers. Discovery reads your schema and SQL with a parser. None of these steps calls a language model or any remote service, and the code that does them can't reach the network at all.

- [`TestRightAnswersCannotReachTheNetwork`](https://github.com/countermark-dev/countermark/blob/main/internal/trust/offline_test.go): the packages that work out right answers, judge replies, discover measures, parse SQL and write reports have no network packages among their dependencies

## 4. A right answer matches a direct query on your data

For every edge case, every measure discovery proposes is turned into a query, run on a real database, and checked against the same number worked out separately from the case's rows. Counts and sums must match exactly.

- [`TestDiscoveryIntegrationPostgres`, `TestDiscoveryIntegrationSQLServer` and `TestDiscoveryIntegrationDuckDB`](https://github.com/countermark-dev/countermark/blob/main/internal/platform/discover_integration_test.go), on Postgres 17, SQL Server and DuckDB
- [`TestPostgresIntegration`](https://github.com/countermark-dev/countermark/blob/main/internal/platform/postgres_integration_test.go), [`TestSQLServerIntegration`](https://github.com/countermark-dev/countermark/blob/main/internal/platform/sqlserver_integration_test.go), [`TestFilesIntegration`](https://github.com/countermark-dev/countermark/blob/main/internal/platform/files_test.go) and [`TestBigQueryIntegration`](https://github.com/countermark-dev/countermark/blob/main/internal/platform/bigquery_integration_test.go): every generated test and every candidate answer, checked against a direct query

## 5. What isn't certain isn't scored

- A measure found from the schema alone is grade C. It's shown but never counts in the score.
- When two definitions of a measure are both supported, the answer is marked ambiguous, gets its own section in the report, and is left out of the score. `score.fail_on_ambiguous` turns it into a gate.
- SQL the parser can't read with certainty is skipped and counted, never guessed at.
- A reply with no number in it is unclear, never a pass.

The tests:

- [`TestSummarize` and `TestJudge`](https://github.com/countermark-dev/countermark/blob/main/internal/score/judge_test.go), [`TestQueryFailedStaysUnclear`](https://github.com/countermark-dev/countermark/blob/main/internal/score/noaccess_test.go)
- Edge cases [030, unreadable SQL skipped](/docs/edge-cases#030-unreadable-sql-skipped) and [005, soft delete with no evidence](/docs/edge-cases#005-soft-delete-no-evidence), run by [`TestEdgeCases`](https://github.com/countermark-dev/countermark/blob/main/internal/discover/edgecases/edgecases_test.go)

## 6. Your data stays with you

Rows from your data are never sent anywhere. Reports are written to your machine. Usage counts carry a fixed list of fields and no data (see 8). `--debug` logs hide values unless you ask otherwise. `gen --from-history` never writes the text of a query from your history to the tests file or a report. It records only how many queries a test is based on.

- [`TestOnlyAllowedFields` and `TestOff`](https://github.com/countermark-dev/countermark/blob/main/internal/telemetry/telemetry_test.go)
- [`TestLogRedacts`](https://github.com/countermark-dev/countermark/blob/main/internal/httplog/httplog_test.go), [`TestDebugLogKeepsDataOut`](https://github.com/countermark-dev/countermark/blob/main/internal/cli/cli_test.go), and a `DebugLogRedacted` test for every agent platform in [internal/platform](https://github.com/countermark-dev/countermark/tree/main/internal/platform)
- [`TestHistoryQueryTextIsNeverWritten`](https://github.com/countermark-dev/countermark/blob/main/internal/gen/history_trust_test.go): no history query text in the tests file, or in a report in any format

## 7. Every report can be checked again

Every report records the Countermark version, the sha256 of `countermark.yaml` and the test file, and a fingerprint of each table it used. `countermark verify` checks each of these again and works the score out again from the recorded answers. The same inputs always give the same tests and the same report.

- [`TestVerify`](https://github.com/countermark-dev/countermark/blob/main/internal/cli/verify_test.go): a clean report checks out, and a changed score, answer or config is named
- [`TestFingerprintAndRecheck` and `TestFileSHA256`](https://github.com/countermark-dev/countermark/blob/main/internal/trust/trust_test.go)
- [`TestGenerateIsDeterministic`](https://github.com/countermark-dev/countermark/blob/main/internal/gen/gen_test.go), [`TestOutputIsStable`](https://github.com/countermark-dev/countermark/blob/main/tools/siteref/main_test.go), and the report tests [`TestHTML` and `TestMarkdownAndJSON`](https://github.com/countermark-dev/countermark/blob/main/internal/report/report_test.go)

## 8. Usage data is only sent from a terminal, and you can turn it off

Countermark sends anonymous usage counts only when a person is at a terminal, and only after it has shown its notice there once. In CI, from a pipe or a script, with `--yes`, or with `--json` before the notice has been seen, nothing is sent. `DO_NOT_TRACK=1` turns it off for any command, and `countermark telemetry off` turns it off for good on that machine. `countermark telemetry status` says whether it's on and why.

When it's on, each command sends exactly this: a random install ID, the CLI version, the OS and CPU type, the command name, the agent kind, the number of tests, a score band like 70-84 (never the score), the run time in seconds, a short error code like `auth`, and whether `COUNTERMARK_INTERNAL` marks it as our own run. Never names, questions, answers, queries, numbers from your data, file paths or credentials. [Usage data](/docs/usage-data) shows the event field by field.

- [`TestNothingSentWithoutATerminal`](https://github.com/countermark-dev/countermark/blob/main/internal/telemetry/telemetry_test.go): no terminal, `--yes`, every CI variable, `DO_NOT_TRACK`, `telemetry off`, and before the notice
- [`TestUsageDataOnlyFromATerminal`](https://github.com/countermark-dev/countermark/blob/main/internal/cli/usagedata_test.go): the same through the command line, with the notice first in a terminal
- [`TestReleaseBuildSendsNothingWithoutATerminal` and `TestSourceBuildSendsNothing`](https://github.com/countermark-dev/countermark/blob/main/cmd/countermark/main_test.go): a real release build run from a pipe and in CI, and a build with no usage data key, send nothing

## Check a report with countermark verify

Give `verify` a JSON report from `countermark run --json`, or a saved run from `.countermark/runs`:

```sh
countermark verify countermark-results.json
```

You'll see something like this, from a run on two CSV files:

```text
  [ok] Config: same. countermark.yaml sha256 6b34a90293db
  [ok] Tests: same. tests/countermark.tests.yaml sha256 ae0d18d8a674
  [ok] Data: same. 1 table, every measure gives the same whole-table value
  [ok] Score: same. 0, worked out again from the recorded answers; 0 verdicts checked against the right answers
```

When one row of `orders.csv` changed after the run, the data check names the table and the measure, and `verify` exits with 1:

```text
  [fail] Data: changed. orders amount was 599918.2399999985, now 699865.759999998
```

`verify --offline` checks the files and the score without connecting to the data. Every check, its flag and its exit codes are on [countermark verify](/docs/commands/verify).

## What these guarantees don't cover

- Whether the agent's question was the right question to ask. Countermark checks numbers, not judgement.
- Measures you write by hand in `countermark.yaml`. Countermark runs them as written and grades them A, because you chose them.
- Data that changes between the run and the check. `countermark verify` tells you it changed, and which tables.

If you find a case where a guarantee doesn't hold, that's a bug. Report it with the [Break Countermark form](https://github.com/countermark-dev/countermark/issues/new?template=break-countermark.yml).

## Why it matters

A score is only useful if you believe it. Each guarantee here is a claim you can check: read the test, run it, or run `countermark verify` on your own report.

## Related pages

- [Read-only by design](/docs/read-only): what Countermark reads on each platform.
- [Privacy and what leaves your machine](/docs/privacy): what stays local and what usage data holds.
- [Edge cases](/docs/edge-cases): the data built to catch a wrong right answer.
- [countermark verify](/docs/commands/verify): check a report against its config, tests and data.
