# Cookies (draft for review)

**Status: draft for the owner's review.**

**Result: no cookie notice is needed today, because nothing we run sets a
cookie.**

What we checked:

- **countermark.sh.** /privacy says the site sets no cookies, and CI checks
  it: scripts/check-pages.mjs fails any page that leaves a cookie in the
  browser. The site keeps two things in the browser's local storage, not
  cookies: the accessibility panel's choices (`cm-prefs`), which the
  visitor sets themselves, and `cm-me`, which only we set on our own
  browsers to leave our visits out of page counts.
- **The Fabric item.** It sets no cookies (fabric-workload
  docs/fabric/attestation.md, Privacy). It keeps a copy of the signed plan
  record so it works when our service can't be reached.
- **account.countermark.sh and console.countermark.sh.** Sign-in uses
  MSAL with `cacheLocation: "sessionStorage"` (console-api
  web/shared/auth.tsx), so tokens are in session storage, not cookies.
  Microsoft's sign-in page sets its own cookies on Microsoft's domain,
  under Microsoft's terms.
- **The API.** It sets no cookies.

**Flag:** if any of these changes (for example a chat widget, an
analytics script in the browser, or cookie-based sign-in), a cookie
notice and, in the UK and EU, consent for anything not strictly necessary
will be needed.
