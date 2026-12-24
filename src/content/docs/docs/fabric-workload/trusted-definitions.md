---
title: Trusted definitions
description: Where each trusted definition in an Agent check comes from, how sure Countermark is of it, and how your team confirms, edits, adds or skips a measure.
kind: how-to
---

A trusted definition is what an answer is scored against: a measure in a semantic model, a SQL or KQL query, or a value you enter. Countermark works out the right answer to each question from it, then compares the agent's answer.

A semantic model already holds its measures' definitions, so on a model there's nothing to confirm: the Measures page says "From your semantic model". On a lakehouse, warehouse or KQL database, Countermark needs to know how your team works out each measure: which table, which expression, which date column, and which rows to leave out.

## Where a definition comes from

| Label | Where it came from | Confidence |
|---|---|---|
| Confirmed by you | Someone on your team confirmed or wrote it | High |
| From your agent's examples | One of the agent's own example queries works it out | High |
| Suggested from query history | Your team's past queries work it out this way | Medium |
| Suggested | The table's columns only | Low, or Medium when one query answers it |

Answers on High and Medium definitions count toward the score. Answers on Low ones are shown but not counted, and the Overview says how many there were. Key columns are never proposed as measures.

## Confirm, edit or skip

On each row of the Measures page:

- **Confirm** keeps the definition as it is, under your name and today's date.
- **Edit** opens the expression, table, date column and rows to leave out. **Check and save** runs it once, read-only, in cm_runner (usually 1 to 3 minutes) and saves it only if it returns a number.
- **Skip** leaves the measure out of every run until you bring it back.
- **Confirm all suggested** confirms every suggestion at once.

The page, the run results and the sign-off report say who confirmed each definition and when, and how much of the score rests on confirmed ones, like "20 of 20 questions use definitions your team confirmed". A confirmed definition stays yours when you run Find measures again.

## Add a measure

1. On the Measures page, choose **Add a measure**.
2. Name it with the word your team uses, like "Customers".
3. Write the expression in the source's own language, like `COUNT(DISTINCT CustomerKey)`, and name the table. Add the date column and any rows to leave out.
4. Choose **Check and save**. If it returns a number, the measure is saved, confirmed by you and ticked for the next run. If not, the dialog says why.

Adding a measure needs the same access as running a check. Countermark only reads; it never changes your data.

## Only ticked measures are tested

Untick a measure to leave it out of the next run. Its definition is kept for when you tick it again.
