// Which visits aren't people: Lighthouse, headless browsers, search and AI
// crawlers, link previews and HTTP libraries. pv.js sends nothing for them.
// Only this yes or no is used; the user agent itself is never sent or kept.
const AUTOMATED = new RegExp([
  'chrome-lighthouse', 'headlesschrome', 'phantomjs', 'playwright', 'puppeteer', 'selenium', 'webdriver',
  'bot\\b', 'bot/', 'crawler', 'crawl', 'spider', 'slurp', 'archiver',
  'google-inspectiontool', 'mediapartners-google', 'apis-google', 'feedfetcher', 'bingpreview',
  'facebookexternalhit', 'embedly', 'quora link preview', 'outbrain', 'skypeuripreview',
  'baiduspider', 'petalbot', 'bytespider', 'gptbot', 'claudebot', 'claude-web', 'anthropic-ai',
  'ccbot', 'perplexitybot', 'amazonbot', 'ahrefs', 'semrush', 'mj12bot', 'dotbot', 'dataforseo',
  'curl/', 'wget/', 'python-requests', 'python-urllib', 'aiohttp', 'httpx', 'go-http-client', 'okhttp',
  'java/', 'node-fetch', 'axios/', 'undici', 'libwww-perl', 'postmanruntime', 'insomnia',
  'uptimerobot', 'pingdom', 'statuscake', 'checkly', 'lychee',
].join('|'), 'i');

export function isAutomated(ua) {
  const s = typeof ua === 'string' ? ua.trim() : '';
  return s === '' || AUTOMATED.test(s);
}
