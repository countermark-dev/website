---
title: Use Countermark with AI coding tools
description: Give Cursor, Claude Code or another coding tool the Countermark docs, let it set up your tests, and fix failures with the report's fix prompts.
kind: how-to
---

At the end, your coding tool will have set up Countermark in your project, and you'll fix failed tests by pasting the report's fix prompts into it.

## Before you start

- A coding tool that can run commands in your project, such as Cursor or Claude Code.
- An agent to test. This guide uses an HTTP agent you built; for other platforms, start from that platform's page.
- Time: about 15 minutes.
- Cost: the tool's own usage, plus your agent's answers when it runs the tests. See [Keep costs down](/docs/costs).

:::danger[Warning]
A coding tool that runs `countermark run` sends every test to your agent, as many times as it runs it. On a platform that bills each answer, ask it to use `--sample 10` until the setup works.
:::

## Steps

### 1. Give the tool the docs

Coding tools do better with the real docs than with what they remember.

- **The whole docs:** point the tool at [/llms.txt](/llms.txt). It lists every docs page, in the menu's order, with a link to each page as Markdown.
- **One page:** select **Copy page as Markdown** under the page's title and paste it into the tool. **View as Markdown** opens the same text. Every docs page is also served as Markdown at its URL plus `.md`, for example `/docs/http.md`.

Expected result: the tool can answer questions about Countermark commands and settings from the pages you gave it.

### 2. Paste the setup prompt

Copy this prompt into your coding tool. Change the agent's address and the test file to yours.

<div class="prompt"><div class="ph">Paste into your coding tool <button class="js-only" type="button" data-copy="aiprompt">Copy</button></div>

<pre id="aiprompt" tabindex="0">Add Countermark tests to this project.

1. Install it: curl -fsSL https://countermark.sh/install | sh
2. Connect the agent:
   countermark init --agent http --workspace http://localhost:8000/ask \
     --source file=tests/questions.xlsx
   Set answer: in countermark.yaml to where the reply has the answer.
3. Write and run the tests: countermark gen &amp;&amp; countermark run
4. Read countermark-report.html. Fix the top cause.
   Run again until the score is above 85.

Never change the expected answers. Change the agent.</pre></div>

The last line matters. Without it, some tools edit your test file to make the score go up.

Expected result: the tool writes `countermark.yaml`, runs `countermark gen` and `countermark run`, and tells you the score.

### 3. Fix failures with the report's fix prompts

Every failed test in the HTML report has a **Copy fix prompt** button. It copies the question, the agent's answer, the right answer and where it came from, and what went wrong, written for a coding tool. A real one, from the built-in sample agent:

```text
My data agent answered "What was the returns rate for clothing in 2026?" with 387. The correct answer is 4.155% from example queries on SalesAgent. The agent's query used SUM(Sales[ReturnQuantity]) instead. Update the agent's instructions so this question is answered as a rate, then run `countermark run --only failed`.
```

Paste it into your coding tool. Expected result: the tool changes your agent, then runs `countermark run --only failed`, which asks only the tests that failed or were unclear.

### 4. Review what the tool changed

Read the tool's changes before you keep them. Check that it changed the agent, its instructions or its code, and not your tests file or the right answers in it.

```sh
git diff --stat
```

Expected result: no changes to `tests/countermark.tests.yaml` that you didn't ask for.

## Check it worked

- `countermark.yaml` and `tests/countermark.tests.yaml` exist in your project.
- `countermark run` finishes with a score, and the report opens.
- After a fix prompt, `countermark diff` lists the tests that got fixed.

## Undo or clean up

- Undo the tool's changes with your version control, for example `git restore` on the files it changed.
- To remove Countermark from the project, delete `countermark.yaml`, the `tests` folder it wrote, `.countermark/` and the reports.

## Troubleshooting

### The score went up, but the agent didn't change

Cause: the tool edited the tests file or the right answers instead of the agent.

Fix: undo its changes to the tests file, and say in the prompt: "Never change the expected answers. Change the agent." To write the tests again from your sources, run `countermark gen --refresh`.

How to confirm it's fixed: the tests file has no changes in `git diff`, and the score still went up.

### The tool uses flags that don't exist

Cause: it's working from memory, not from the docs.

Fix: give it [/llms.txt](/llms.txt) or the page's Markdown, as in step 1, and ask it to check `countermark <command> --help`.

How to confirm it's fixed: the commands it runs succeed.

## Next steps

- [Fix what failed and re-run only the failures](/docs/fix-and-rerun): the loop the fix prompts start.
- [Test an agent you built (HTTP)](/docs/test-http): every setting for an HTTP agent.
- [Write your own test file](/docs/write-tests): bring your own questions and right answers.
- [Add the README badge](/docs/badge): show the score in your project.
