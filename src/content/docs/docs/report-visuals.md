---
title: Power BI report visuals as a source of truth
description: "How Countermark turns the visuals in a Power BI report into tests, from its project folder or Fabric, works out each right answer with the visual's own filters, and which visuals it skips."
kind: explanation
---

:::note
Report visuals are in Public preview, from Countermark 0.4.0. They work with a Microsoft Fabric data agent, or any agent with `engine: powerbi`, on reports saved in the PBIR format.
:::

The numbers people trust are often the ones on a Power BI report. Point Countermark at the report, and it turns each visual that shows a number into questions, works out each right answer on the report's semantic model with the filters that visual has, and asks your agent the same questions. If the agent's answer doesn't match the report, you see which visual it disagrees with.

## Read the report from its project folder

Countermark reads the report from its Power BI project (PBIP) folder, on your machine or in your repository. This is the default, and it needs no write permission: right answers need only Build on the published semantic model.

```yaml
sources:
  - report: Sales
    path: reports/Sales.Report      # the report's folder, the folder above it, or the .pbip file
    model: Sales Model              # the published semantic model, by name or ID
    workspace: Sales Analytics      # its workspace; the agent's when left out
```

- `report:` is the name tests use as evidence.
- `path:` is a `<name>.Report` folder, a folder that holds one, or the `.pbip` file. To get one, save the report in Power BI Desktop as a Power BI project (File, Save as, `.pbip`), or use the folder Fabric Git integration writes.
- `model:` names the published model to ask. It's needed when the report binds to a model folder beside it (`byPath` in `definition.pbir`), which is how Power BI Desktop saves a project. A report bound to a published model (`byConnection`) finds it by itself.
- `max:` caps the tests from the report.

`countermark init --source report=reports/Sales.Report` writes the source. Add `model:` and `workspace:` under it. See [countermark.yaml](/docs/config).

From the folder, Countermark reads `definition.pbir`, the report, page and visual filters, each slicer's saved selection, each visual's type, title, measures and fields, and which slicers a page's visual interactions turn off for a visual. When the model folder is beside the report, it also reads the model's TMDL files there, for hierarchy levels, calculation groups and units. From Fabric, it reads only the workspace's item list, to find the model, and runs DAX queries through the Power BI `executeQueries` API, like every other Fabric source.

A report saved in the older PBIR-Legacy format (one `report.json` file) is refused, with a note. Open it in Power BI Desktop with the PBIR preview on, or in the Power BI service, and save it again. See Microsoft's [PBIR format](https://learn.microsoft.com/en-us/power-bi/developer/projects/projects-report).

## Read the report from Fabric instead

With `api: true` in place of `path:`, Countermark reads the report from Fabric with Microsoft's [Get Report Definition](https://learn.microsoft.com/en-us/rest/api/fabric/report/items/get-report-definition) API:

```yaml
agent:
  discovery: true
sources:
  - report: Sales Overview          # the report's name or ID in Fabric
    api: true
```

Use it only when you can't get the project folder, and run it against a test workspace. Microsoft asks for more permission for this call than Countermark needs: see [Permissions for the API route](#permissions-for-the-api-route). A report source with neither `path:` nor `api: true` is refused, with a note that points at the folder route.

## Which visuals give tests

| Visual | Questions |
|---|---|
| Card, new card | One for each measure on it |
| KPI | The indicator at the last point of its axis, when the axis is dates or numbers |
| Table, matrix | Up to three of its rows, for up to two measures |
| Bar, column and line charts | Up to three of its bars or points |

Every test from a report is grade A and in the score. Its evidence names the report, the page and the visual's title, like `Report Sales, page Overview, visual Total revenue (card)`. A visual with no title is named by what it shows: `an untitled card of Orders`.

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

This is a live run on a test workspace, December 20, 2026. It reads the sample Power BI project in the CLI repository, `testdata/report-visuals/sample`, whose data is made up, and works out the right answers on a copy of its semantic model published to the workspace. The report has 2 pages: cards, a slicer saved on Bikes that a page interaction keeps off one card, a column chart, a line chart, a card with a visual filter, and a table and a matrix Countermark skips. The agent is a stand-in that answers from the tests file and gets every fourth answer 15% too high, so the run has something to fail. The script is `testdata/report-visuals/live.sh`.

`doctor`, with the stand-in agent running. It has no tests file yet, because `gen` hasn't written one. The folder path is shortened here:

```text
  [ok] Agent answers                           asked "What data can you answer questions about?", got "I have no tests file yet, so I can't answer questions."
  [ok] Right answers from                      engine: powerbi
  [ok] Signed in to Microsoft Entra ID         auth.method azure-cli
  [ok] Workspace found                         Countermark Foundry Test
  [ok] Report Countermark Sample Sales read    PBIR from the folder .../testdata/report-visuals/sample/Sales.Report, 2 pages, semantic model Countermark Sample Sales
  [ok] Report Countermark Sample Sales visuals 5 visuals give 8 questions, 2 skipped. First skipped: Running revenue on Overview, because it uses a visual calculation, which Power BI works out inside the visual, not in the semantic model
  [ok] Model Countermark Sample Sales answers DAX queries executeQueries, up to 120 queries a minute

  7 ready
```

`gen --only report` writes 8 tests, and lists the 2 visuals it skipped with the reason for each:

```text
writing tests for HTTP agent
[ok] reading the sources: 1 sources
[ok] sampling real values: no dimensions to sample
[ok] writing questions: 8 questions, 3 ways each
[ok] getting right answers: 8 right answers
note: skipped page Overview, visual Running revenue in Countermark Sample Sales report: it uses a visual calculation, which Power BI works out inside the visual, not in the semantic model
note: skipped page Trends, visual Orders by category in Countermark Sample Sales report: a visual filter keeps only the top or bottom items, and which items that is depends on how Power BI orders it against the other filters, so Countermark doesn't rebuild it
tests=8 added=8 changed=0 removed=0 failed=0 conflicts=0 file=tests/countermark.tests.yaml
```

One of the tests, from the Orders card. The slicer was saved on Bikes, the report filter keeps 2025, and the page filter leaves out Germany:

```yaml
- id: t-0001
  grade: A
  source: report:Countermark Sample Sales
  kind: report
  question: How many orders were there for Bikes in 2025 where Country isn't Germany?
  phrasings:
    - Orders for Bikes in 2025 where Country isn't Germany?
  query_text: |-
    -- on: Countermark Sample Sales
    EVALUATE ROW("v",
      CALCULATE([Orders],
        TREATAS({2025}, 'Date'[Year]),
        FILTER(ALL('Customer'[Country]), NOT ('Customer'[Country] IN {"Germany"})),
        TREATAS({"Bikes"}, 'Product'[Category])))
  unit: count
  expected: 5
  computed_by: Fabric (DAX on the semantic model, with the report visual's filters)
  notes: 'Filters: report filter: in 2025; page filter: Country isn''t Germany; slicer Category: for Bikes.'
  evidence: Report Countermark Sample Sales, page Overview, visual Orders (card)
```

The Total revenue card's test has no Bikes filter, because the page's visual interactions keep the slicer off that card.

A test from the Revenue by month line chart. Its month is said the way people say it, and the report filter's year isn't said twice:

```yaml
- id: t-0006
  grade: A
  source: report:Countermark Sample Sales
  kind: report
  question: What was revenue in April 2025?
  phrasings:
    - Revenue in April 2025?
  query_text: |-
    -- on: Countermark Sample Sales
    EVALUATE ROW("v",
      CALCULATE([Revenue],
        TREATAS({2025}, 'Date'[Year]),
        TREATAS({"2025-04"}, 'Date'[Month])))
  unit: currency
  expected: 2666
  computed_by: Fabric (DAX on the semantic model, with the report visual's filters)
  notes: 'Filters: report filter: in 2025.'
  evidence: Report Countermark Sample Sales, page Trends, visual Revenue by month (line chart)
```

`run` asks the 8 questions. The stand-in agent got 2 of them wrong on purpose:

```text
score=75 pass=6 fail=2 unclear=0 gate=0
```

`verify` on the saved report finds the version, config, tests and score the same. It doesn't check the data for report tests yet:

```text
  [ok] Countermark version: same. dev
  [ok] Config: same. countermark.yaml sha256 492435a38bbf
  [ok] Tests: same. tests/countermark.tests.yaml sha256 92cde0568833
  [warn] Data: not checked. the run recorded no data fingerprint
  [ok] Score: same. 75, worked out again from the recorded answers; 8 verdicts checked against the right answers
```

The same report read from Fabric with `api: true` gives the same 8 tests, with the same 2 visuals skipped. Its `doctor` shows 7 ready and this warning:

```text
  [warn] Report Countermark Sample Sales read with Microsoft's API api: true reads the report with Get Report Definition. Microsoft requires Contributor on the workspace and the write-capable Item.ReadWrite.All scope for that call, even though Countermark only reads
```

## Permissions

The folder route needs:

| What | Why |
|---|---|
| Read access to the project folder | The report's files are read from disk. Nothing is sent anywhere. |
| Read and Build on the published semantic model | For the DAX queries that work out the right answers. |
| The tenant setting "Dataset Execute Queries REST API" on | Microsoft's `executeQueries` API needs it. |

### Permissions for the API route

Microsoft requires more for Get Report Definition than Countermark needs. Even though Countermark only reads, the call needs:

| What | Why |
|---|---|
| Contributor (or higher) on the report's workspace | Microsoft's API asks for read and write permission on the report, even to read it. |
| The `Item.ReadWrite.All` scope, which can write | Microsoft names it for this call. Countermark asks for it only with `agent.discovery: true` or your yes when `doctor` asks, the same permission it uses to read an agent's setup. |
| Read and Build on the report's semantic model | For the DAX queries that work out the right answers. |

Countermark never writes: its Fabric client refuses any request that isn't a read before it's sent. Still, run the API route against a test workspace, or use the folder route. `doctor` says this for every `api: true` source, and names any permission that's missing. With `agent.discovery: false`, an `api: true` source is refused. See [Permissions that Fabric asks for to read a setup](/docs/fabric#permissions-that-fabric-asks-for-to-read-a-setup).

## Why it matters

A report is what your team already checked and signed off. Testing the agent against it catches the answers that would disagree with the dashboard people use every day, with the filter that made the difference written in the test. Reading the report from its folder keeps the permissions to what working out a number needs, and skipping what can't be reproduced exactly, and saying so, keeps every right answer one you can trust.

## Related pages

- [Sources of truth](/docs/sources): every source and its grade.
- [Microsoft Fabric](/docs/fabric): setting up a Fabric data agent, and its permissions.
- [Edge cases](/docs/edge-cases#report-visuals): the report cases each pull request is tested against.
- [countermark.yaml](/docs/config): the `report` source and its keys.
