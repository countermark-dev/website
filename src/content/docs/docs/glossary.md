---
title: Glossary
description: "The words the Countermark docs and CLI use, each with one meaning."
kind: reference
---

The docs and the CLI use these words, each with one meaning.

| Term | Meaning | More |
|---|---|---|
| Agent | The AI system being tested: a Fabric data agent, a Genie space, your HTTP agent | [Platforms](/docs/fabric) |
| Source of truth | Where right answers come from: a semantic model, a metric view, a semantic view, tables, a test file | [Sources of truth](/docs/sources) |
| Test | One question with its right answer | [Test file format](/docs/tests-file) |
| Phrasing | One way of asking a test's question | [Tests, grades and phrasings](/docs/tests-and-grades) |
| Run | One pass of asking the agent the tests | [countermark run](/docs/commands/run) |
| Score | The share of tests answered right, out of 100 | [Scoring and tolerance](/docs/scoring) |
| Right every time | With `--repeat`, the tests answered right in every attempt | [Consistency and flip rate](/docs/consistency) |
| Flip rate | With `--repeat`, the share of tests whose answers changed between attempts | [Consistency and flip rate](/docs/consistency) |
| Cause | Countermark's reason a test failed: a fiscal calendar, a wrong measure, units | [Why it failed](/docs/why-it-failed) |
| Gate | A minimum score, or a maximum flip rate, that fails CI | [Block a pull request when the score drops](/docs/gates) |
| Report | The HTML, JSON or Markdown output of a run | [Output formats](/docs/output) |
| Release stage | How far a platform's support has come: Generally available, Public preview or Planned | [Release stages](/docs/release-stages) |

## Words we use, and words we don't

| Use | Not |
|---|---|
| sign in | log in |
| service principal | SP, robot |
| semantic model | dataset |
| release stage | status |

Product names are written as their owners write them: Microsoft Fabric, Power BI, Azure Databricks, Databricks Genie, Snowflake Cortex Analyst, Snowflake Cortex Agents, Microsoft Foundry, dbt, GitHub Actions and Azure DevOps.

## Related pages

- [How Countermark works](/docs/how-it-works): the words in context.
- [What Countermark does](/docs/what-it-does): the short version.
