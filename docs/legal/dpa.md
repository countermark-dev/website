# Data processing agreement for Countermark for Fabric (draft for review)

**Status: draft for the owner's review. Not published. Not legal advice.**

Between the customer (the controller) and Izusoft Technologies Limited
(the processor), for Countermark for Fabric bought through Microsoft
Marketplace. It forms part of the agreement in saas-terms.md.

## 1. Scope

1.1 This agreement covers personal data our service processes for the
customer. It does not cover data processed in the customer's own Fabric
tenant by the Agent check item and cm_runner: that stays in the
customer's tenant and we never receive it.

1.2 **Flag:** decide whether we are a processor for all of the data in
section 2, or a controller for some (for example the Marketplace buyer
contact, which Microsoft sends us to run the subscription, and partner
applications). The usual split: processor for data the customer's users
put in (tickets, alert addresses, shared scores), controller for account
and billing contacts.

## 2. What we process

| Data | Whose | Why | Kept for |
|---|---|---|---|
| Tenant ID, plan, subscription state, active check count, check fingerprints (SHA-256 hashes of the tenant ID and the item's ID), versions, error codes | The organization (not personal on its own) | Run the plan and the licence | While the subscription is active. **To be completed:** after it ends |
| Marketplace buyer contact (name, email) | The buyer | Run the subscription, send plan emails | **To be completed** |
| Support tickets: the text a person writes, and the reply address of the signed-in person | People who send tickets | Answer them | **To be completed** |
| Alert email addresses, and the check name and score in each alert | People the customer adds | Send alerts | Unconfirmed addresses: deleted after 7 days. Confirmed: **To be completed** |
| Shared scores: check label, score, pass mark, run time | The organization | Show them to its partner, only if turned on | Deleted 90 days after sharing stops or the subscription ends |
| Partner applications: organization, contact name and email | Partner contacts | Decide on the application | 2 years after last contact |
| Audit log of actions in our console | Our staff, and the tenant the action was about | Security | **To be completed** |

We never receive questions, answers, query results, agent output, or the
names of items, models or people from the customer's workspace, with two
exceptions the customer controls: the check name in alert emails, and the
check label in shared scores.

## 3. Our obligations

3.1 Process the data only on the customer's documented instructions,
which are this agreement and the customer's use of the item's settings.

3.2 Make sure staff with access are bound to confidentiality.

3.3 Keep the measures in section 6.

3.4 Use only the subprocessors in subprocessors.md, and give **To be
completed** days' notice of a new one by email to the Marketplace buyer
contact, during which the customer can object.

3.5 Help the customer answer requests from people about their data. Most
can be met by the customer itself: removing an alert address in the
item, or stopping score sharing on account.countermark.sh.

3.6 Tell the customer about a personal data breach affecting their data
without undue delay. **To be completed:** the number of hours we commit
to.

3.7 At the end of the subscription, delete the data in section 2 as the
"Kept for" column says, unless the law requires us to keep it.

3.8 Make available what the customer needs to check we keep to this
agreement. **To be completed:** how audits work (a written answer to a
questionnaire is usual for a company our size).

## 4. Where the data is

Our service runs on Microsoft Azure in the UK South region. Email goes
through Resend. **To be completed:** Resend's processing region. See
subprocessors.md for each subprocessor and its location.

## 5. Transfers

**To be completed:** the transfer mechanism for each subprocessor outside
the customer's country (for example the UK International Data Transfer
Addendum or the EU Standard Contractual Clauses), once the customer
countries we sell to are known. **Flag:** Izusoft Technologies Limited is
in Nigeria; check whether Nigeria's Data Protection Act 2023 adds
requirements.

## 6. Security measures

- Microsoft Entra sign-in for every call from the item, with the token's
  signature, expiry, audience, issuer, tenant and scope checked.
- Licences signed with ES256; the private key stays in Azure Key Vault.
- Encryption in transit (HTTPS everywhere) and at rest (Azure SQL).
- Secret scanning, pinned dependencies and pinned CI actions on every
  change.
- Rate limits: at most 50 alert emails and 20 confirmation emails per
  organization per day; at most 10 client approval requests per partner
  per day.
- Check fingerprints are SHA-256 hashes of the tenant ID and the item's
  ID, not content. Unsubscribe and alert address records are kept as
  salted hashes.

**To be completed:** access control for staff, backup and restore,
logging retention, and incident response, from the infrastructure owner.
