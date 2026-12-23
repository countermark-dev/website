---
title: Confirm measure definitions
description: Keep the measure definitions your team trusts in definitions.yaml, so questions on a lakehouse, warehouse or KQL database are scored at High confidence.
kind: how-to
---

A semantic model says how each measure is worked out. A lakehouse, a warehouse or a KQL database doesn't, so Countermark has to find a definition: from your agent's example queries, your views and your team's queries. Until someone who knows the data confirms it, it's a suggestion. `definitions.yaml` holds the definitions your team trusts, and `countermark definitions` keeps it.

At the end, you'll have a `definitions.yaml` next to `countermark.yaml`, and questions on the measures in it graded High.

## Before you start

- Countermark 0.6.0 or later, and `countermark.yaml` with an `engine:` that has `measures:`, from `countermark init` or `countermark discover`.
- Read access to the tables the measures use. Confirming a definition runs it once, read-only.
- Time: a minute or two for each measure.
- Cost: one small query for each definition you confirm, edit or check. Your agent isn't asked anything.

## Where a definition comes from

Each measure has a source, and the source sets how far its answers are trusted:

| Source | Where it came from | Grade of its questions |
|---|---|---|
| `confirmed` | Someone on your team confirmed it, with `definitions confirm` or `edit` | A (High) |
| `agent-example` | One of your agent's own example queries works it out. From `discover --examples` | A (High) |
| `history` | Suggested from query history: the most people worked it out this way. Never confirmed by history alone | B (Medium) |
| none | Suggested by discovery from views, routines or the table's columns | B for a question one query answers, otherwise C |

A question one query answers, on one table and its dates, with one sum, count, average, minimum or maximum and only the filters it names, is graded Medium and scored. Other questions on a suggested measure are Low, shown but not scored, and the report says why.

## Steps

### 1. See what's there

```sh
countermark definitions list
```

Each measure is listed with how it's worked out, its table and date column, where it came from, and who confirmed it and when.

### 2. Confirm the ones that are right

```sh
countermark definitions confirm Sales
```

Countermark runs the definition once, read-only, and keeps it only if it returns one number. It writes your sign-in name and today's date. To write another name, add `--by "Ada Lovelace"`. When you've read every suggestion and they're all right, `countermark definitions confirm --all-suggested` confirms them together.

### 3. Fix the ones that aren't

```sh
countermark definitions edit Sales --expr "SUM(NetSalesAmount)" --date-column OrderDate --filter "Status <> 'Cancelled'"
```

`--table` moves it to another table or view. An edit is checked the same way and is confirmed once it passes. When the new definition doesn't return a number, nothing is saved and the error says why.

`countermark definitions remove Sales` takes a measure out of the file. Its questions go back to the grade their suggestion has.

### 4. Commit the file

`definitions.yaml` sits next to `countermark.yaml`. Commit it, so reviews show who changed a definition and when.

## The file

```yaml
version: 1
definitions:
  - name: Sales
    expr: SUM(SalesAmount)
    table: dbo.sales
    date_column: OrderDate
    filter: Status <> 'Cancelled'
    source: confirmed
    confirmed_by: Ada Lovelace
    confirmed_at: 2026-12-23
```

`name`, `expr`, `table`, `date_column` and `source` are required. A `confirmed` definition also needs `confirmed_by` and `confirmed_at`. An `agent-example` one keeps the example's `question` and `query`, and a `history` one says how many `queries` worked it out that way. A definition here wins over the measure of the same name in `countermark.yaml`.

## Check it worked

```sh
countermark doctor
```

`doctor` has a Measure definitions line with how many are confirmed, suggested and unconfirmed. `countermark definitions check` runs every definition, read-only, and stops at the first that no longer returns a number, for example after a column was renamed, with why and how to fix it. It exits with 2 when one fails, so it can run in CI.

## Your agent's example queries

A Fabric data agent keeps example questions with the query that answers each one. Give them to discovery and an example that works out a measure becomes its definition:

```sh
countermark discover --examples fewshots.json
```

The file is the agent's `fewshots.json`, from its definition, or a list of `question` and `query`. When two examples, or an example and a view, work a measure out differently and give different numbers, discovery shows both and doesn't score it until you pick one with `definitions edit`. On a Fabric lakehouse SQL endpoint or warehouse, discovery also reads `queryinsights.frequently_run_queries` as evidence. That needs Contributor on the workspace, and without it discovery says so and goes on.

## Two readings

When a question has two plausible definitions that give different numbers, and neither is confirmed, its verdict is "two readings", with both values and both queries, and it isn't scored. Confirm the one your team means and run again.

## Undo or clean up

Delete `definitions.yaml`, or remove one measure with `countermark definitions remove`. Nothing else changes.

## Related pages

- [Find measures with discovery](/docs/discover): where suggestions come from.
- [countermark definitions](/docs/commands/definitions): every flag.
- [Tests, grades and phrasings](/docs/tests-and-grades#grades): what each grade means.
- [Read-only by design](/docs/read-only): what confirming a definition runs.
