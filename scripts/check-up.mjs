// Weekly: is the site up, and does its certificate have more than 21 days left?
//
//   node scripts/check-up.mjs https://countermark.sh
//
// Node built-ins only, so it runs without npm ci.
import { connect } from 'node:tls';

const url = new URL(process.argv[2] ?? 'https://countermark.sh');
const MIN_DAYS = 21;
const problems = [];

const r = await fetch(url, { signal: AbortSignal.timeout(20000) }).catch((e) => ({ status: 0, error: e.message }));
if (r.status !== 200) problems.push(`${url} returned ${r.status || r.error}`);

const cert = await new Promise((resolve, reject) => {
  const s = connect({ host: url.hostname, port: 443, servername: url.hostname, timeout: 20000 }, () => {
    const c = s.getPeerCertificate();
    s.end();
    resolve(c);
  });
  s.on('error', reject);
  s.on('timeout', () => { s.destroy(); reject(new Error('timed out')); });
}).catch((e) => problems.push(`no TLS connection to ${url.hostname}: ${e.message}`));

if (cert?.valid_to) {
  const days = Math.floor((new Date(cert.valid_to) - Date.now()) / 86400000);
  console.log(`${url.hostname}: certificate from ${cert.issuer?.O ?? 'unknown issuer'}, ${days} days left (until ${cert.valid_to}).`);
  if (days <= MIN_DAYS) problems.push(`the certificate for ${url.hostname} has ${days} days left; it should have more than ${MIN_DAYS}`);
}

if (problems.length) {
  console.log(problems.join('\n'));
  process.exit(1);
}
console.log(`${url} is up.`);
