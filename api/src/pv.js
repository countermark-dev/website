// POST /api/pv: counts one page view. The browser sends only the page path
// and the domain it came from. This function adds the PostHog project key
// (the app setting POSTHOG_PROJECT_KEY, so no key is in the site's files)
// and sends the event from Azure, so PostHog never sees the visitor's IP
// address. Nothing about the request is kept here. Visits from Lighthouse,
// crawlers and other automated agents send nothing: the User-Agent header is
// only checked here, never sent or kept (agents.js). See /privacy.
import { app } from '@azure/functions';
import { isAutomated } from './agents.js';

const PATH = /^\/[A-Za-z0-9\-._~\/]{0,200}$/;
const DOMAIN = /^[a-z0-9.-]{1,100}$/;

app.http('pv', {
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: async (req) => {
    const key = process.env.POSTHOG_PROJECT_KEY;
    let body;
    try { body = JSON.parse(await req.text()); } catch { return { status: 400 }; }
    const path = typeof body?.path === 'string' ? body.path : '';
    let ref = typeof body?.ref === 'string' ? body.ref.toLowerCase() : '';
    if (!PATH.test(path) || path.startsWith('/_')) return { status: 400 };
    if (!DOMAIN.test(ref)) ref = '';
    // Our own test views say so, and the analytics job leaves them out.
    const internal = body?.internal === true;
    if (!key || (!internal && isAutomated(req.headers.get('user-agent')))) return { status: 204 };
    try {
      await fetch('https://us.i.posthog.com/i/v0/e/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: key,
          event: '$pageview',
          distinct_id: 'countermark.sh',
          properties: {
            $current_url: 'https://countermark.sh' + path,
            $pathname: path,
            $referring_domain: ref,
            $process_person_profile: false,
            $geoip_disable: true,
            $ip: null,
            ...(internal ? { internal: true } : {}),
          },
        }),
        signal: AbortSignal.timeout(3000),
      });
    } catch { /* a lost count is fine */ }
    return { status: 204 };
  },
});
