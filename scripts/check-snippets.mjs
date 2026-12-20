// Checks every command, flag and config snippet on the site against the real
// CLI. Any mismatch fails CI.
//
//   node scripts/check-snippets.mjs path/to/countermark     (after npm run build)
//
// - Every `countermark ...` line in a code block or in inline code is run
//   with --help added. The CLI parses the whole line first, so an unknown
//   command, flag or bad flag value fails, and nothing else happens.
// - Every --flag in inline code exists on some command, or globally.
// - Every countermark.yaml snippet uses only keys the CLI's config schema has,
//   and every dotted key in prose (`run.concurrency`) exists.
// - Output shown after `$ countermark demo` is what the CLI prints, line for
//   line. Only times and the home folder may differ.
// - The test file example is a real entry from `gen` on the demo's data.
//
// Runs in an empty folder with usage data off.
import { readFileSync, readdirSync, statSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join, relative, sep, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import YAML from 'yaml';

const bin = resolve(process.argv[2] ?? '');
if (!process.argv[2]) { console.error('Usage: node scripts/check-snippets.mjs path/to/countermark'); process.exit(2); }
const ref = JSON.parse(readFileSync('src/data/cli/reference.json', 'utf8'));
const DIST = 'dist';
const env = { ...process.env, DO_NOT_TRACK: '1', NO_COLOR: '1', CI: 'true', COUNTERMARK_NO_UPDATE_CHECK: '1' };
const work = mkdtempSync(join(tmpdir(), 'cm-snippets-'));
const run = (args, cwd = work) => spawnSync(bin, args, { cwd, env, encoding: 'utf8', timeout: 120000 });

const problems = [];
const fail = (where, what) => problems.push(`${where}: ${what}`);
let ran = 0, flagsChecked = 0, yamlChecked = 0, keysChecked = 0, outputsChecked = 0;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}
const decode = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const pages = walk(DIST).map((f) => ({ page: '/' + relative(DIST, f).split(sep).join('/').replace(/index\.html$/, ''), html: readFileSync(f, 'utf8') }))
  .filter((p) => p.page !== '/example-report/full/');
if (pages.length < 30) { console.error('Run npm run build first.'); process.exit(2); }

// Shell words, enough for the site's commands: quotes, and backslash line ends.
function words(line) {
  const out = [];
  let cur = '', q = null, any = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === q) q = null; else cur += c; continue; }
    if (c === '"' || c === "'") { q = c; any = true; continue; }
    if (/\s/.test(c)) { if (any || cur) out.push(cur); cur = ''; any = false; continue; }
    if (c === '#' && !cur && !any) break; // a comment
    cur += c;
  }
  if (any || cur) out.push(cur);
  return out;
}

// The countermark commands in a block of text: one per line (or per && part).
function commands(text) {
  const joined = text.replace(/\\\n\s*/g, ' ');
  const out = [];
  for (let line of joined.split('\n')) {
    line = line.replace(/^\s*\$\s+/, '').replace(/^\s*-?\s*(run|script):\s*/, '');
    for (const part of line.split(/&&|\|\||;|\|/)) {
      const w = words(part.trim());
      // `countermark 0.2.2 (...)` is what `countermark version` prints, not a command.
      if (w[0] === 'countermark' && !/^\d+\.\d+\.\d+/.test(w[1] ?? '')) out.push(w.slice(1));
    }
  }
  return out;
}

const flagNames = new Set([...ref.global_flags.map((f) => f.name), ...ref.commands.flatMap((c) => (c.flags ?? []).map((f) => f.name)), 'help', 'version']);
const commandNames = new Set(ref.commands.map((c) => c.name));
const tried = new Map();
function checkCommand(page, args) {
  const shown = ['countermark', ...args].join(' ');
  if (args.some((a) => /[<>]|\.\.\./.test(a))) return; // a pattern like <command>, not a command
  if (args[0] && !args[0].startsWith('-') && !commandNames.has(args[0])) { fail(page, `\`${shown}\`: no command "${args[0]}"`); return; }
  const key = args.join('\u0000');
  if (!tried.has(key)) {
    const r = run([...args, '--help']);
    ran++;
    tried.set(key, r.status === 0 ? null : (r.stderr || r.stdout).trim().split('\n').slice(0, 2).join(' '));
  }
  const err = tried.get(key);
  if (err) fail(page, `\`${shown}\` doesn't parse: ${err}`);
}

// Config keys, from the CLI's JSON schema.
const schema = ref.config_schema;
const deref = (n) => (n && n.$ref ? n.$ref.split('/').slice(1).reduce((o, k) => o[k], schema) : n);
function keyErrors(node, value, path) {
  node = deref(node);
  if (!node || value === null || typeof value !== 'object') return [];
  const alts = node.anyOf ?? node.oneOf;
  if (alts) {
    // Only the alternatives of the same shape: a list, or a map.
    const shape = alts.map(deref).filter((a) => (Array.isArray(value) ? a.type === 'array' || a.items : a.type === 'object' || a.properties));
    if (!shape.length) return [];
    // A map that names an alternative's required key is that alternative. A
    // map can name more than one, like a report source with model:, so take
    // the one that fits.
    const named = shape.filter((a) => (a.required ?? []).some((k) => k in value));
    if (named.length) {
      const fits = named.map((a) => keyErrors(a, value, path));
      return fits.find((t) => t.length === 0) ?? fits.reduce((a, b) => (b.length < a.length ? b : a));
    }
    const tries = shape.map((a) => keyErrors(a, value, path));
    return tries.some((t) => t.length === 0) ? [] : tries.reduce((a, b) => (b.length < a.length ? b : a));
  }
  if (Array.isArray(value)) return node.items ? value.flatMap((v, i) => keyErrors(node.items, v, `${path}[${i}]`)) : [];
  const errs = [];
  for (const [k, v] of Object.entries(value)) {
    const sub = node.properties?.[k] ?? (node.additionalProperties && typeof node.additionalProperties === 'object' ? node.additionalProperties : undefined);
    if (!sub) {
      if (node.additionalProperties === false || node.properties) errs.push(`${path ? path + '.' : ''}${k}`);
      continue;
    }
    errs.push(...keyErrors(sub, v, `${path ? path + '.' : ''}${k}`));
  }
  return errs;
}
function keyExists(dotted) {
  let node = schema;
  for (const k of dotted.split('.')) {
    node = deref(node);
    const alts = node.anyOf ?? node.oneOf;
    if (alts) node = alts.map(deref).find((a) => a.properties?.[k]) ?? node;
    if (node.items && !node.properties) node = deref(node.items);
    // An object that lists no keys, like engine.powerbi, takes any key.
    const open = node.type === 'object' && !node.properties && node.additionalProperties !== false;
    const next = node.properties?.[k] ?? (open ? {} : undefined);
    if (!next) return false;
    node = next;
  }
  return true;
}
const topKeys = new Set(Object.keys(schema.properties));

for (const { page, html } of pages) {
  // Code blocks.
  for (const m of html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)) {
    const text = decode(m[1]);
    for (const args of commands(text)) checkCommand(page, args);

    // A countermark.yaml snippet: a map whose keys are all config sections.
    let doc;
    try { doc = YAML.parse(text); } catch { doc = null; }
    if (doc && typeof doc === 'object' && !Array.isArray(doc)) {
      const keys = Object.keys(doc);
      if (keys.length && keys.every((k) => topKeys.has(k)) && keys.some((k) => k !== 'version')) {
        yamlChecked++;
        for (const bad of keyErrors(schema, doc, '')) fail(page, `config snippet has a key the CLI doesn't know: ${bad}`);
      }
    }
  }

  // Inline code: commands, flags and dotted config keys.
  for (const m of html.matchAll(/<code[^>]*>([\s\S]*?)<\/code>/g)) {
    if (/<pre[^>]*>\s*$/.test(html.slice(Math.max(0, m.index - 40), m.index))) continue; // inside a code block
    const text = decode(m[1]).trim();
    if (/^countermark\s/.test(text) && !text.includes('\n')) for (const args of commands(text)) checkCommand(page, args);
    if (/^(countermark\s|--)/.test(text)) {
      // Words, so a quoted value like "./my-agent --stdio" isn't read as a flag.
      for (const w of words(text)) {
        const f = w.match(/^--([a-z][a-z-]*)/);
        if (!f) continue;
        flagsChecked++;
        if (!flagNames.has(f[1])) fail(page, `\`${text}\`: no flag --${f[1]}`);
      }
    }
    const dotted = text.match(/^([a-z_]+)\.([a-z_.]+)(:.*)?$/);
    if (dotted && topKeys.has(dotted[1]) && !/\.(yaml|yml|json|html|svg|xml|csv|xlsx|md|txt|sh|exe)$/.test(text.split(':')[0])) {
      keysChecked++;
      if (!keyExists(`${dotted[1]}.${dotted[2]}`)) fail(page, `\`${text}\`: the config has no ${dotted[1]}.${dotted[2]}`);
    }
  }
}

// Output shown on the site, against a real run.
const norm = (s) => s.replace(/\r/g, '').split('\n').map((l) => l
  .replace(/\b\d+(\.\d+)?(ms|s)\b/g, '<time>')
  .replace(/^wrote .*[\\/]countermark[\\/]demo[\\/](quick|full)[\\/]\d{8}-\d{6}\.\d{3}\.json$/, 'wrote <cache>/countermark/demo/$1/<stamp>.json')
  .trimEnd()).filter((l) => l !== '');
const demoRuns = new Map();
for (const { page, html } of pages) {
  for (const m of html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)) {
    const lines = decode(m[1]).replace(/\r/g, '').split('\n');
    const first = lines.findIndex((l) => /^\$ countermark demo\b/.test(l));
    if (first < 0) continue;
    const shownOut = lines.slice(first + 1).filter((l) => !l.startsWith('$ '));
    if (!shownOut.some((l) => l.trim())) continue;
    const args = words(lines[first].slice(2)).slice(1);
    const key = args.join(' ');
    if (!demoRuns.has(key)) {
      const dir = mkdtempSync(join(tmpdir(), 'cm-demo-'));
      const r = run([...args, '--no-open'], dir);
      demoRuns.set(key, r.status === 0 ? norm(r.stdout + r.stderr) : null);
      if (r.status !== 0) fail(page, `\`countermark ${key}\` exited ${r.status}: ${r.stderr.trim().slice(0, 200)}`);
    }
    const want = demoRuns.get(key);
    if (!want) continue;
    outputsChecked++;
    const got = norm(shownOut.join('\n'));
    if (got.join('\n') !== want.join('\n')) {
      fail(page, `the output shown for \`countermark ${key}\` isn't what the CLI prints.\n  site:\n    ${got.join('\n    ')}\n  CLI:\n    ${want.join('\n    ')}`);
    }
  }
}

// The test file example, against `gen` on the demo's data.
{
  const dir = mkdtempSync(join(tmpdir(), 'cm-gen-'));
  const init = run(['init', '--yes', '--agent', 'http', '--workspace', 'http://127.0.0.1:8000/ask', '--engine', 'demo'], dir);
  const gen = init.status === 0 ? run(['gen'], dir) : init;
  if (gen.status !== 0) fail('/docs/tests-file/', `couldn't run gen on the demo data: ${(gen.stderr || gen.stdout).trim().slice(0, 200)}`);
  else {
    const tests = YAML.parse(readFileSync(join(dir, 'tests', 'countermark.tests.yaml'), 'utf8'));
    const page = pages.find((p) => p.page === '/docs/tests-file/');
    const block = [...page.html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map((m) => decode(m[1])).find((t) => /^- id: t-\d+/.test(t.trim()));
    if (!block) fail('/docs/tests-file/', 'no test example found');
    else {
      const shown = YAML.parse(block)[0];
      const real = tests.find((t) => t.id === shown.id);
      outputsChecked++;
      if (!real) fail('/docs/tests-file/', `gen wrote no test ${shown.id}`);
      else if (JSON.stringify(shown) !== JSON.stringify(real)) fail('/docs/tests-file/', `test ${shown.id} isn't what gen writes:\n  site: ${JSON.stringify(shown)}\n  gen:  ${JSON.stringify(real)}`);
    }
  }
}

if (problems.length) {
  console.log(problems.join('\n'));
  console.log(`\n${problems.length} problems.`);
  process.exit(1);
}
console.log(`Ran ${ran} commands from the site with --help: all parse. ${flagsChecked} flags in prose, ${yamlChecked} config snippets and ${keysChecked} config keys match the CLI. ${outputsChecked} outputs match a real run.`);
