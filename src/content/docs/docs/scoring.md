---
title: Grades and scoring
description: How a reply becomes pass, fail or unclear, and how the score is worked out.
---

## Pass, fail, unclear

| Result | When |
|---|---|
| **pass** | The number in the reply matches the expected answer within the tolerance (0.5% by default) |
| **fail** | There's a number and it's wrong, or a list has the wrong names |
| **unclear** | No number, a refusal, or the agent asks a question back |

The JSON, HTML and JUnit reports show the agent's reply for each unclear answer, so you can see why. Every number in it shows as `#` and every ID as `[id]`, so no figure or ID from your data is in the report. Run with `--debug=full` to keep the reply as it is. Replies are cut at 400 characters.

## The score

```
score = pass / (pass + fail + unclear) × 100    # grade A and B tests only
```

Grade C tests and source conflicts are shown in the report but never change the score. Change which grades count with `score.headline_grades`. In the sample run: 133 pass, 24 fail and 7 unclear make 164 tests in the score, and 133 / 164 is 81.

## Reading numbers out of replies

"$4.8M", "4,812,336", "about 4.8 million" and "4.8m" all read as the same number. Percentages, thousands and currency symbols are read before comparing. A bare number isn't scaled: "387" for a rate of 4.155% fails as units, not as 387%.

## Failure causes

When a test fails, the report names a cause: wrong measure, fiscal vs calendar year, filter value, missed filter, different period, change as a count, units, double count, rounding, different answers between runs (with `run --repeat`), or unknown. [Why it failed](/docs/why-it-failed) has each one with a real example.
