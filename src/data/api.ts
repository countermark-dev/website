// Countermark's own service, which takes partner applications from
// /partners. The site's Content-Security-Policy allows calls to it
// (src/plugins/swa-config.mjs), and nothing else outside the site.
export const apiOrigin = 'https://api.countermark.sh';
export const partnerApplyUrl = `${apiOrigin}/v1/partners/apply`;
