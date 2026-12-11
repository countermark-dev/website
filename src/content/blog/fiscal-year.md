---
title: The fiscal year mistake data agents make
description: Ask about Q3 and an agent may pick the wrong three months. Here's how Countermark spots it.
date: 2027-02-10
author: Abdulrafiu Izuafa
---

Ask "what was gross margin in Q3?" and an agent has to decide which Q3 you mean.

If your financial year starts in April, fiscal Q3 is October to December. An agent that reads it as July to September gives a real number for the wrong three months, and it reads as completely believable.

It goes the other way too. In a live test of a Microsoft Foundry agent over the demo data, the agent read "calendar year 2026" as fiscal 2026 and answered for the wrong twelve months.

Countermark spots both. When it writes the tests, it also works out the answer for the other kind of year. When the agent's number matches that one, the report says "fiscal year read as calendar year", or the reverse, instead of just "wrong".

The fix is usually a line in the agent's instructions saying which month the fiscal year starts in, and that a year on its own means the calendar year.
