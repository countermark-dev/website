---
title: Run the demo
description: See a full run on sample data in under a minute.
---

`countermark demo` ships inside the binary: a small sales semantic model, the sample agent's example queries, a question file and a sample agent that makes the same mistakes real agents make. No accounts, and nothing leaves your machine.

```
$ countermark demo
Using the built-in sample: a sales model and a sample agent
[ok] Wrote 48 tests from 3 sources
[ok] done
wrote countermark-demo-report.html
score=77 pass=37 fail=8 unclear=3 gate=0
```

That's the plain output, as CI shows it. In a terminal the same run draws progress and the result in colour, and the sample agent answers at a believable pace, so it takes about 10 seconds.

## What to look at

- "Why it failed" groups the 8 failures into 4 causes: wrong measure, fiscal year, filter value and units.
- Open a failure to see the right query next to the agent's query.
- Try `countermark demo --fix` to run it again with the sample agent fixed and see the score change.
- `countermark demo --full` is the bigger sample: 176 tests from 4 sources. It's the run the [home page](/) and its numbers come from.

Next: [connect your own agent](/docs/quickstart).
