---
title: Scoring and tolerance
description: How Countermark reads a reply, decides pass, fail or unclear within a tolerance, and works out the score out of 100.
kind: explanation
---

Countermark reads the number in each reply, compares it with the right answer, and marks the test pass, fail or unclear. The score is the share of tests that passed, out of 100.

## Pass, fail and unclear

| Result | When |
|---|---|
| **pass** | The number in the reply matches the right answer within the tolerance. For a list, like a top 3, every name is there in the right order |
| **fail** | There's a number and it's wrong, or a list has wrong or missing names, or the right names in the wrong order |
| **unclear** | No number, a refusal, or the agent asks a question back |

A question the agent never answered, because of a timeout or an error, isn't scored at all. Nor is a reply in which the agent says it can't access its data: that's its own cause, and the run ends unfinished. See [Exit codes](/docs/exit-codes).

The JSON, HTML and JUnit reports show the agent's reply for each unclear answer, so you can see why. Every number in it shows as `#` and every ID as `[id]`, so no figure or ID from your data is in the report. Run with `--debug=full` to keep the reply as it is. Replies are cut at 400 characters.

## The score

```text
score = pass / (pass + fail + unclear) × 100    # grade A and B tests only
```

The score is rounded to a whole number. Grade C tests and source conflicts are shown in the report but never change the score. To change which grades count, set `score.headline_grades`.

For example, in the built-in demo's bigger sample, `countermark demo --full`, 164 tests are grade A or B and not in a source conflict. Of those, 133 pass, 24 fail and 7 are unclear, and 133 / 164 is 81. Its 12 grade C tests and the 2 tests in its one source conflict don't count.

## Tolerance

The tolerance is how far an answer may be from the right one and still pass. The default is 0.5% of the right answer: for a right answer of 681.23, anything from about 677.82 to 684.64 passes.

Set it with `score.tolerance` in `countermark.yaml`:

```yaml
score:
  tolerance: 1%
```

A percentage, like `1%`, is relative to the right answer. A plain number, like `2`, is absolute, in the answer's own unit. A test in a question file can carry its own `tolerance`, which wins for that test.

Right answers close to zero get a small floor, so a right answer of 0 doesn't demand exactly 0.0000. The floor is half a unit of anything counted in hundredths, like half a cent, or 0.05 percentage points for a percentage.

The same tolerance decides when two sources agree, and with `--repeat`, when two answers from the agent count as the same. See [Consistency and flip rate](/docs/consistency).

## Reading numbers out of replies

"$4.8M", "4,812,336", "about 4.8 million" and "4.8m" all read as the same number. Percentages, thousands and currency symbols are read before comparing. Years and other numbers that are already in the question, like the 3 in "top 3", are skipped. When the platform returns the agent's query result, that result is read first, before the text.

A bare number isn't scaled. "387" for a rate of 4.155% fails as units, not as 387%.

## Gates

A gate is a minimum score. With `--gate 75`, or `score.gate: 75` in `countermark.yaml`, `run` exits with code 1 when the score is below 75, so CI can fail the build. See [Block a pull request when the score drops](/docs/gates).

## Why it matters

A score only means something if it's worked out the same way every time. Countermark reads every reply by the same rules and compares it within a tolerance you choose, so a run today and a run next week are measured the same way. And because unclear answers count against the score, an agent can't score well by avoiding questions.

## Related pages

- [Why it failed](/docs/why-it-failed): the cause Countermark names for each failure.
- [Tests, grades and phrasings](/docs/tests-and-grades): which tests count in the score.
- [Consistency and flip rate](/docs/consistency): scoring when each question is asked more than once.
- [countermark.yaml](/docs/config): every `score` key.
