---
title: Using AI coding tools
description: Built your agent with Cursor, Claude Code or similar? Let it set Countermark up.
---

<div class="Lpcard" style="box-shadow:none"><div class="Lprh">Paste into your coding tool <button class="js-only" type="button" data-copy="aiprompt">Copy</button></div>

<pre id="aiprompt" tabindex="0">Add Countermark tests to this project.

1. Install it: curl -fsSL countermark.sh/install | sh
2. Connect the agent:
   countermark init --agent http --workspace http://localhost:8000/ask \
     --source file=tests/questions.xlsx
   Set answer: in countermark.yaml to where the reply has the answer.
3. Write and run the tests: countermark gen &amp;&amp; countermark run
4. Read countermark-report.html. Fix the top cause.
   Run again until the score is above 85.

Never change the expected answers. Change the agent.</pre></div>

## Fix prompts

Every failure in the report has a **Copy fix prompt** button: the question, both numbers and both queries, written for a coding tool.

> The last line of the prompt matters. Without it, some tools edit your test file to make the score go up.
