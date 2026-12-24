# Subprocessors (draft for review)

**Status: draft for the owner's review. Not published. Not legal advice.**

Who processes personal data for Izusoft Technologies Limited, for
Countermark for Fabric and for countermark.sh. Checked against what runs
today.

## Countermark for Fabric

| Subprocessor | What for | Data | Where |
|---|---|---|---|
| Microsoft Azure | The licence service (Azure Container Apps), its database (Azure SQL), keys (Key Vault), monitoring (Application Insights), and the account and console sites (Azure Static Web Apps) | Everything in dpa.md section 2 | UK South |
| Resend | Sending alert, confirmation, plan and partner emails, from mail.countermark.sh | Recipient address, and the email's content: for alerts, the check name and score | **To be completed** (Resend's default is the United States) |
| ImprovMX | Forwarding mail sent to our countermark.sh addresses (support, hello, security, privacy). **Flag:** confirm every address goes through it | The sender's address and the message | **To be completed** |
| **To be completed** | The mailbox ImprovMX forwards to, where we read and answer support email | The same | **To be completed** |

Microsoft Fabric and Microsoft Marketplace are not our subprocessors: the
customer uses them directly under its own agreement with Microsoft.
Marketplace sends us the buyer contact under Microsoft's publisher terms.

## countermark.sh, the website

| Provider | What for | Data | Where |
|---|---|---|---|
| Microsoft Azure | Hosting the site (Azure Static Web Apps, with its one function, /api/pv) and the demo videos (Azure Storage) | The visitor's IP address, to send the page; we don't keep server logs | West Europe for the site. **To be completed:** the storage account's region |
| PostHog | Counting page views | One event per page view: the page, the referring domain and the time. No IP address, location, cookie or ID | United States |
| Vercel | DNS for countermark.sh | DNS lookups only, no personal data we can see | **To be completed** |
| GitHub | Source code, releases, issues and discussions | What people choose to post in issues and discussions, under GitHub's own terms | United States |

**Flag:** the brief listed Microsoft Azure, Resend, Vercel (DNS) and
GitHub. The code shows two more that handle personal data: PostHog (page
views, already named on /privacy) and ImprovMX (mail forwarding). Vercel
and GitHub don't handle Countermark for Fabric customer data; listing
them as subprocessors of the Fabric service would overstate what they
do, so they're under the website.

