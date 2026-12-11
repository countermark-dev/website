---
title: Nobody knows how accurate their data agent is
description: Why Countermark exists, and what it finds on a sample agent.
date: 2027-01-31
author: Abdulrafiu Izuafa
---

Ask a team that just shipped a data agent how often it's right. You'll often get a pause, then "it seems pretty good".

That's not their fault. To test a data agent properly, someone has to write hundreds of questions and the correct answer to each one. Every eval tool starts there. Genie has benchmarks, Fabric has an evaluation SDK, Cortex has evaluations, and they begin with "first, write your questions and expected answers".

So it's easy to write twenty, check them by eye, and ship.

## The answers already exist

Here's the thing that bugged me. The company already agreed what revenue means. It's in the semantic model. The team already wrote the queries they trust. They're in the agent's example queries. The finance team often has a spreadsheet of numbers they check every month.

Countermark reads those, writes the questions, and gets every right answer by running the real query on the company's own platform. Then it asks the agent and compares numbers with numbers. No AI grading AI.

## What it finds on the sample

The demo ships a sample sales model and a sample agent that makes the mistakes real agents make. `countermark demo --full` asks it 176 questions. It scores 81. Eleven of its 24 failures are one mistake: it uses Sales Amount, which is before discounts, when people ask for revenue.

That's the point of grouping failures by cause. Once you can see the pattern, you know which fix to make first.

## Try it

```
curl -fsSL countermark.sh/install | sh
countermark demo
```

It's free, open source, and runs on your machine. If it finds something embarrassing in your own agent, I'd like to hear about it.
