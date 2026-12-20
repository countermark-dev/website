---
title: Power BI report visuals as a source of truth
description: "How Countermark turns the cards, tables and charts in a Power BI report into tests, works out each right answer with the visual's own filters, and which visuals it skips."
kind: explanation
---

:::note
Report visuals are in Public preview, from Countermark 0.4.0. They work with a Microsoft Fabric data agent, on reports saved in the PBIR format.
:::

The numbers people trust are often the ones on a Power BI report. Name a report as a source, and Countermark reads it, turns each visual that shows a number into questions, and works out each right answer on the report's semantic model with the filters that visual has. Then it asks your data agent the same questions. If the agent's answer doesn't match the report, you see which visual it disagrees with.

```yaml
agent:
  kind: fabric
  workspace: Sales Analytics
  name: Sales Agent
  discovery: true
sources:
  - report: Sales Overview
```

`report:` takes the report's name or ID. Add `workspace:` under it when the report is in another workspace than the agent, `model_workspace:` when its semantic model is in a third one, and `max:` to cap the tests from it. `countermark init --source "report=Sales Overview"` writes the same source. See [countermark.yaml](/docs/config).

## What Countermark reads

Countermark reads the report's definition with Microsoft's [Get Report Definition](https://learn.microsoft.com/en-us/rest/api/fabric/report/items/get-report-definition) API. It never changes the report. It reads:

- `definition.pbir`, to find the report's semantic model. If the model can't be found, Countermark stops and says why.
- The report, page and visual filters, and each slicer's saved selection.
- Each visual's type, title, measures and fields.
- Which slicers a page's visual interactions say don't apply to a visual.

The right answers come from DAX queries on the semantic model, through the Power BI `executeQueries` API, like every other Fabric source. Countermark also reads the model's definition, with the same OK, for hierarchy levels, calculation groups and units. Without it, the report is still read, and visuals on a hierarchy are skipped.

A report saved in the older PBIR-Legacy format (one `report.json` file) is refused, with a note. Open the report in the Power BI service and save it again, and Power BI saves it as PBIR. See Microsoft's [PBIR format](https://learn.microsoft.com/en-us/power-bi/developer/projects/projects-report).

## Which visuals give tests

| Visual | Questions |
|---|---|
| Card, new card | One for each measure on it |
| KPI | The indicator at the last point of its axis, when the axis is dates or numbers |
| Table, matrix | Up to three of its rows, for up to two measures |
| Bar, column and line charts | Up to three of its bars or points |

Every test from a report is grade A and in the score. Its evidence names the report, the page and the visual's title, like `Report Sales Overview, page Overview, visual Total revenue (card)`. A visual with no title is named by what it shows: `an untitled card of Orders`.

## Filters

Countermark applies every filter that applies to the visual, in the DAX and in the question's words:

- Report, page and visual filters: basic (in, not in), advanced (is, is not, greater than, less than, contains, starts with, blank), and between.
- Slicers, at the selection the report was saved with. A slicer the page's visual interactions turn off for a visual isn't applied to it.
- Relative date filters, worked out as of the run. The question says the dates, like "from 21 September 2026 to 20 December 2026", so it stays true after the window moves.

## What Countermark skips

A visual is skipped, and counted, when its number can't be reproduced exactly in DAX. Each one has a reason in plain words. Countermark skips:

- Visuals with a visual calculation, which Power BI works out inside the visual.
- Custom visuals, and R and Python visuals.
- Visuals with field parameters or calculation groups.
- Visuals on a measure defined in the report itself, not in the model.
- Top N filters, and relative time filters in hours or minutes.
- Filters built on a query of their own.
- Visuals on drillthrough and tooltip pages, which show numbers only for what someone drills through from or points at.
- KPIs whose axis is text, since their last point depends on a sort order the report doesn't hold.
- Pie, donut and other chart types Countermark doesn't turn into questions yet.

`countermark gen` lists every skipped visual and why, and `gen --json` has them under `skipped`.

## An example

This is a test run on the fake Fabric service in the CLI's own tests, not a real tenant. Its report has 3 pages and one visual for each case Countermark skips. `doctor` reads the report first:

```text
  [ok] Report Sales Overview read              PBIR, 3 pages, semantic model Sales Model
  [ok] Report Sales Overview visuals           6 visuals give 10 questions, 7 skipped. First skipped: Revenue target on Overview, because it uses Revenue Target, a measure defined in the report itself, not in the semantic model
```

`gen` writes the tests, and lists what it skipped. You'll see something like:

```text
[ok] writing questions: 10 questions, 3 ways each
[ok] getting right answers: 10 right answers
tests=10 added=0 changed=0 removed=0 failed=0 conflicts=0 file=tests/countermark.tests.yaml
note: skipped page Overview, visual Delivery plan in Sales Overview report: it's a custom visual, so how it works out its numbers isn't known
note: skipped page Overview, visual Running revenue in Sales Overview report: it uses a visual calculation, which Power BI works out inside the visual, not in the semantic model
note: skipped page Trends, visual Orders by category in Sales Overview report: a visual filter keeps only the top or bottom items, and which items that is depends on how Power BI orders it against the other filters, so Countermark doesn't rebuild it
```

One of the tests, from an untitled card on a page where a slicer was saved on Bikes, under a report filter for FY2026 and a page filter that leaves out Germany. You'll see something like:

```yaml
- id: t-0002
  grade: A
  source: report:Sales Overview
  kind: report
  question: How many orders were there for Bikes in FY2026 where Country isn't Germany?
  phrasings:
    - Orders for Bikes in FY2026 where Country isn't Germany?
  query_text: |-
    -- on: Sales Model
    EVALUATE ROW("v",
      CALCULATE([Orders],
        TREATAS({"FY2026"}, 'Date'[Fiscal Year]),
        FILTER(ALL('Customer'[Country]), NOT ('Customer'[Country] IN {"Germany"})),
        TREATAS({"Bikes"}, 'Product'[Category])))
  unit: count
  notes: 'Filters: report filter: in FY2026; page filter: Country isn''t Germany; slicer Category: for Bikes.'
  evidence: Report Sales Overview, page Overview, visual an untitled card of Orders
```

## Permissions

| What | Why |
|---|---|
| `agent.discovery: true`, or a yes when `doctor` asks | Microsoft's API asks for `Item.ReadWrite.All` to read a report's definition, the same permission Countermark uses to read an agent's. |
| Contributor (or higher) on the report's workspace | Microsoft's API asks for read and write permission on the report, even to read it. |
| Read and Build on the report's semantic model | For the DAX queries that work out the right answers. |

Countermark never writes: its Fabric client refuses any request that isn't a read before it's sent. With `agent.discovery: false`, a report source is refused. `doctor` says which of these is missing. See [Permissions that Fabric asks for to read a setup](/docs/fabric#permissions-that-fabric-asks-for-to-read-a-setup).

## Why it matters

A report is what your team already checked and signed off. Testing the agent against it catches the answers that would disagree with the dashboard people use every day, with the filter that made the difference written in the test. Skipping what can't be reproduced exactly, and saying so, keeps every right answer one you can trust.

## Related pages

- [Sources of truth](/docs/sources): every source and its grade.
- [Microsoft Fabric](/docs/fabric): setting up a Fabric data agent, and its permissions.
- [Edge cases](/docs/edge-cases#report-visuals): the report cases each pull request is tested against.
- [countermark.yaml](/docs/config): the `report` source and its keys.
