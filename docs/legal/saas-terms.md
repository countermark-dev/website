# Countermark for Fabric terms (draft for review)

**Status: draft for the owner's review. Not published. Not legal advice.**

## How these terms fit with Microsoft's Standard Contract

Countermark for Fabric is sold as a SaaS offer in Microsoft Marketplace.
Partner Center lets a publisher use Microsoft's **Standard Contract for
Microsoft Marketplace**, optionally with amendments, instead of writing a
whole contract. This draft assumes we do that:

- The Standard Contract is the contract between Izusoft Technologies
  Limited and the customer.
- The text below is a **Universal Amendment** to it: the parts specific to
  Countermark for Fabric.
- Where the two conflict, the Standard Contract's own order of precedence
  applies. **Flag:** check that order against the current Standard
  Contract text before publishing; Microsoft revises it.
- Private offers (Enterprise, founding offers) can add a custom
  amendment per customer.

**To be completed:** the Standard Contract version and date we accept in
Partner Center.

## Amendment: Countermark for Fabric

### 1. The service

1.1 Countermark for Fabric is a Microsoft Fabric workload. Its Agent check
item tests a Fabric data agent: it asks the agent questions, scores each
answer against the customer's trusted definitions and keeps the history.

1.2 Runs happen on the customer's own Fabric capacity, in the customer's
workspace, as the person who starts the run or saved the schedule. Results
are written to the customer's OneLake.

1.3 Izusoft Technologies Limited ("we") runs a licence service and an
account site that keep track of the customer's plan, the trial, alert
emails, support tickets and, if the customer turns it on, scores shared
with a partner.

### 2. Plans and the trial

2.1 Plans are Team, Business, Partner and Enterprise, as listed in the
Marketplace offer. Each plan includes a number of active checks. An active
check is an Agent check that isn't archived and has been used in the last
30 days.

2.2 On Team and Business, active checks above the plan's number are billed
through Marketplace after each month at the listed price per check, for
the most checks active at once in that month. If that number rises by
more than 5, or to double the month before, we may hold it and confirm
with the customer before it is billed.

2.3 Each organization (Microsoft Entra tenant) can use one 7-day trial of
the Team plan. An organization that has had a paid plan can't start one.
The trial needs no payment details.

2.4 From day 8 of a trial without a plan, and while a plan is cancelled,
suspended or unpaid, the service is read-only: past runs and reports stay
available, new runs and schedules stop. We don't delete customer data
because a plan ends; it is in the customer's own OneLake.

### 3. Partner plan

3.1 A Microsoft partner we approve may buy a Partner plan per client
tenant. The plan starts only when an admin of the client's organization
(Global Administrator, Fabric Administrator or Privileged Role
Administrator) approves it.

3.2 The client decides whether to share scores with the partner, and can
stop at any time on account.countermark.sh. We delete shared scores 90
days after sharing stops or the subscription ends.

3.3 **Flag:** the partner is a separate customer of ours. Decide whether
the client's approval page is enough of an agreement between us and the
client, or whether the client also needs to accept these terms.

### 4. Customer data

4.1 Customer data processed in the customer's own tenant (questions,
answers, results, and the data answers are worked out from) stays there.
We don't receive it.

4.2 What our service receives is listed in the privacy policy and in the
data processing agreement (dpa.md): tenant ID, plan, counts, check
fingerprints, versions, error codes, support tickets the customer writes,
alert email addresses, the check name and score in each alert email, and
shared scores if turned on.

4.3 **Flag:** a support ticket is free text. A person could paste
questions, answers or data into it. The terms should say tickets are
processed as the customer sends them, and ask customers not to include
personal or confidential data they don't need to.

### 5. Customer responsibilities

5.1 The customer is responsible for the permissions it grants (see
/docs/fabric-workload/permissions), for its Fabric capacity and its
costs, and for who in its organization uses the item.

5.2 The customer must not use the service to test a data agent it isn't
allowed to access, or to get around Fabric's or Microsoft's own limits.

### 6. Availability and support

6.1 There is no service level agreement yet (see /sla, a draft). **To be
completed:** an availability target and any credits, from the
infrastructure proposal.

6.2 If our service can't be reached, the item keeps working from a signed
copy of the plan for 7 days. After that, schedules pause until the
service can be reached again; runs started by hand still work.

6.3 Support replies: Team 2 business days, Business and Partner 1
business day, Enterprise as agreed per deal.

### 7. Changes

7.1 We may change the service. We'll give **To be completed** days'
notice of a change that removes a feature a plan lists, by email to the
Marketplace buyer contact.

### 8. Company details

Izusoft Technologies Limited. **To be completed:** registered number,
registered address and governing law, if the Standard Contract's choice
of law is amended.
