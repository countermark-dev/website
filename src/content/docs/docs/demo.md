---
title: Run the demo
description: See a full run on sample data, with nothing to set up.
---

`countermark demo` ships inside the binary: a small sales semantic model, the sample agent's example queries, a question file and a sample agent built to make common mistakes. No accounts. The only thing sent anywhere is one anonymous usage count, which you can turn off with `DO_NOT_TRACK=1`.

```
$ countermark demo
Using the built-in sample: a sales model and a sample agent
[ok] Wrote 48 tests from 3 sources
[....] asking 48 questions.
[ok] done in 115ms
wrote countermark-demo-report.html
wrote /home/you/.cache/countermark/demo/quick/20261211-164403.882.json
score=77 pass=37 fail=8 unclear=3 gate=0
```

That's the plain output, as CI shows it, from a real run (the home folder is shown as `/home/you`). In a terminal the same run draws progress and the result in colour, and the sample agent waits 0.4 to 1.1 seconds before each answer, four questions at a time, like a real agent would.

## What to look at

- "Why it failed" groups the 8 failures into 4 causes: wrong measure, fiscal year, filter value and units.
- Open a failure to see the right query next to the agent's query.
- Try `countermark demo --fix` to run it again with the sample agent fixed and see the score change.
- `countermark demo --full` is the bigger sample: 176 tests from 4 sources. It's the run the [home page](/) and its numbers come from.

To see a report from a real agent, open [the example report](/example-report): a live run against a test agent on Microsoft Foundry.

Next: [connect your own agent](/docs/quickstart).
