// Refreshes the docs screenshots from the product's own screen harnesses.
// Every image is listed in src/data/docs-screens.json with the repository,
// the harness screen, the CI run and commit it came from, the crop box and
// the callout points. This takes the screens from a CI run's artifacts (or
// from fabric-workload's ci-shots branch), cuts each one to its box, writes
// src/assets/docs/<id>-light.png and <id>-dark.png, and records the run and
// commit in the manifest. Callout points are in the source screen's pixels,
// so they stay right as long as the screen's layout does: look at the
// changed images before you commit.
//
// Needs the GitHub CLI signed in with read access to the two private
// repositories. A maintainer runs it by hand at each release: see
// docs-authoring.md, "Docs screenshots".
//
//   node scripts/sync-docs-screens.mjs                   the latest successful main run of each
//   node scripts/sync-docs-screens.mjs --fabric 51793369673 --console 51769265579
//   node scripts/sync-docs-screens.mjs --fabric-ci-shots 35     fabric-workload's ci-shots/pr-35
//   node scripts/sync-docs-screens.mjs --fabric-dir ./screens --console-dir ./console-art
//        (folders already downloaded: <dir>/<artifact>/<file>, or <dir>/<file>)
//   --only id,id     just these images
//   --source fabric  just one source
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { readPng, writePng, crop } from './lib/png.mjs';

const MANIFEST = 'src/data/docs-screens.json';
const OUT = 'src/assets/docs';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const only = opt('only')?.split(',').map((s) => s.trim()).filter(Boolean);
const onlySource = opt('source');
const today = new Date().toISOString().slice(0, 10);

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 300000 }).trim();
const ghBytes = (...a) => execFileSync('gh', a, { stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 * 1024 * 1024, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 300000 });

const work = mkdtempSync(join(tmpdir(), 'docs-screens-'));
const wanted = manifest.images.filter((im) => (!only || only.includes(im.id)) && (!onlySource || im.source === onlySource));
if (only) for (const id of only) if (!manifest.images.some((im) => im.id === id)) { console.error(`${id} isn't in ${MANIFEST}`); process.exit(2); }
if (!wanted.length) { console.error('Nothing to sync.'); process.exit(2); }

// Where each source's files come from: { find(image, file) -> path, run, commit }.
const origins = {};
for (const name of new Set(wanted.map((im) => im.source))) {
  const src = manifest.sources[name];
  if (!src) { console.error(`Source ${name} isn't in the manifest's sources.`); process.exit(2); }
  const dir = opt(`${name}-dir`);
  const ciShots = opt(`${name}-ci-shots`);
  if (dir) {
    // Folders already on disk: <dir>/<artifact>/<subdir>/<file>, <dir>/<subdir>/<file> or <dir>/<file>.
    const find = (im, file) => {
      const sub = src.artifacts[im.artifact] ?? '';
      for (const p of [join(dir, im.artifact, sub, file), join(dir, sub, file), join(dir, file)]) if (existsSync(p)) return p;
      throw new Error(`${im.id}: ${file} isn't in ${dir}`);
    };
    origins[name] = { find, run: opt(`${name}-run-id`) ? Number(opt(`${name}-run-id`)) : null, commit: opt(`${name}-commit`) ?? null, label: dir };
  } else if (ciShots) {
    if (!src.ciShots) { console.error(`${name} has no ci-shots branch.`); process.exit(2); }
    // The branch keeps each pull request's latest screens under pr-<n>/.
    const head = gh('api', `repos/${src.repo}/commits/${src.ciShots}`, '--jq', '.sha + " " + (.commit.message | split("\n")[0])');
    const [shotsSha, ...msg] = head.split(' ');
    const prSha = (msg.join(' ').match(/ at ([0-9a-f]{7,40})$/) ?? [])[1] ?? null;
    const find = (im, file) => {
      const p = join(work, name, 'ci-shots', file);
      if (!existsSync(p)) {
        mkdirSync(join(work, name, 'ci-shots'), { recursive: true });
        writeFileSync(p, ghBytes('api', '-H', 'Accept: application/vnd.github.raw', `repos/${src.repo}/contents/pr-${ciShots}/${file}?ref=${shotsSha}`));
      }
      return p;
    };
    origins[name] = { find, run: null, commit: prSha, ciShots: `${src.ciShots}@${shotsSha.slice(0, 12)}/pr-${ciShots}`, label: `${src.ciShots}/pr-${ciShots}` };
  } else {
    let run = opt(name);
    if (!run || run === 'latest') {
      const list = JSON.parse(gh('run', 'list', '-R', src.repo, '--workflow', src.workflow, '--branch', src.branch, '--status', 'success', '-L', '1', '--json', 'databaseId'));
      if (!list.length) { console.error(`No successful ${src.workflow} run on ${src.repo} ${src.branch}.`); process.exit(1); }
      run = String(list[0].databaseId);
    }
    const commit = gh('run', 'view', run, '-R', src.repo, '--json', 'headSha', '--jq', '.headSha');
    const got = new Set();
    const find = (im, file) => {
      const base = join(work, name, im.artifact);
      if (!got.has(im.artifact)) {
        mkdirSync(base, { recursive: true });
        gh('run', 'download', run, '-R', src.repo, '-n', im.artifact, '-D', base);
        got.add(im.artifact);
      }
      const p = join(base, src.artifacts[im.artifact] ?? '', file);
      if (!existsSync(p)) throw new Error(`${im.id}: ${file} isn't in artifact ${im.artifact} of run ${run}. Is the harness screen ${im.screen} still captured?`);
      return p;
    };
    origins[name] = { find, run: Number(run), commit, label: `${src.repo} run ${run} (${commit.slice(0, 7)})` };
  }
  console.log(`${name}: ${origins[name].label}`);
}

mkdirSync(OUT, { recursive: true });
const changed = [];
try {
  for (const im of wanted) {
    const o = origins[im.source];
    for (const [theme, file] of Object.entries(im.files)) {
      const img = readPng(readFileSync(o.find(im, file)));
      const png = writePng(crop(img, im.crop));
      const out = join(OUT, `${im.id}-${theme}.png`);
      const before = existsSync(out) ? readFileSync(out) : null;
      if (!before || !before.equals(png)) { writeFileSync(out, png); changed.push(out); }
    }
    if (o.run !== null) im.run = o.run;
    if (o.commit) im.commit = o.commit;
    if (o.ciShots) im.ciShots = o.ciShots; else delete im.ciShots;
    im.syncedOn = today;
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`${wanted.length} images synced, ${changed.length} files changed${changed.length ? ':\n  ' + changed.join('\n  ') : '.'}`);
console.log('Look at the changed images, and check the callout points still sit on their buttons, before you commit.');
