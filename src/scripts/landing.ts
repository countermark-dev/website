// The landing page's moving parts, ported from design/website.html.
// The page reads fine without this: every number, the first chat example and
// the filled grid are already in the HTML. This only adds motion and buttons.

import { copyButtons } from './copy';

interface Try { q: string; a: string; ok: boolean; right: string; query: string; why: string; stamp: string }

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

export function landing(): void {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  copyButtons();

  // Install switcher, with Windows picked on Windows.
  const installs = JSON.parse($('#installs')?.textContent ?? '{}') as Record<string, string>;
  const heroCmd = $('#heroCmd');
  const alts = $$<HTMLButtonElement>('.Lalt button');
  alts.forEach((b) =>
    b.addEventListener('click', () => {
      alts.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      if (heroCmd) heroCmd.textContent = installs[b.dataset.os ?? 'curl'];
    }),
  );
  if (/Win/.test(navigator.platform || navigator.userAgent)) alts.find((b) => b.dataset.os === 'scoop')?.click();

  // Hero receipt: slash, stamp, count up to the right answer.
  const proof = $('#proof');
  const good = $('#pGood');
  const to = Number(good?.dataset.to);
  const right = good?.textContent ?? '';
  const fmt = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function countUp(ms: number) {
    if (!good || !Number.isFinite(to)) return;
    if (reduce) { good.textContent = right; return; }
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      good.textContent = k < 1 ? fmt(to * e) : right;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function runProof(replay: boolean) {
    if (!proof || !good) return;
    if (replay) {
      // Restart the animation. Reading offsetWidth forces a layout, so only
      // on a replay, never while the page is still loading.
      proof.classList.remove('go');
      void proof.offsetWidth;
    }
    proof.classList.add('go');
    if (!reduce && Number.isFinite(to)) good.textContent = fmt(0);
    setTimeout(() => countUp(900), reduce ? 0 : 1700);
  }
  $('#pReplay')?.addEventListener('click', () => runProof(true));
  runProof(false);

  // Try it: play back an answer from the sample run.
  const tries = JSON.parse($('#tries')?.textContent ?? '[]') as Try[];
  const chat = $('#chat');
  let tok = 0;
  async function ask(i: number) {
    if (!chat) return;
    const my = ++tok;
    const d = tries[i];
    chat.innerHTML = '';
    const add = (h: string) => {
      if (my !== tok) return null;
      chat.insertAdjacentHTML('beforeend', h);
      return chat.lastElementChild as HTMLElement;
    };
    add(`<div class="Lmsg u"><span class="who">you</span>${esc(d.q)}</div>`);
    await sleep(350);
    const t = add('<div class="Lmsg a"><span class="who">SalesAgent</span><span class="Ltyping" aria-label="typing"><i></i><i></i><i></i></span></div>');
    await sleep(900);
    if (my !== tok || !t) return;
    t.innerHTML = `<span class="who">SalesAgent</span>${esc(d.a)}`;
    await sleep(600);
    add('<div class="Lrun">$ countermark checks it against your model…</div>');
    await sleep(800);
    add(
      `<div class="Lverdict"><div class="vh"><span class="Lstamp sm ${d.ok ? 'green' : 'red'}" style="font-size:13px">${esc(d.stamp)}</span>` +
        `<span>right answer <span class="num" style="color:#0B6E4F">${esc(d.right)}</span></span></div><p>${esc(d.why)}</p>` +
        (d.query ? `<pre style="font:12px var(--mono);color:#5F646D;margin:10px 0 0;white-space:pre-wrap">${esc(d.query)}</pre>` : '') +
        '</div>',
    );
  }
  const chips = $$<HTMLButtonElement>('.Lchips button');
  chips.forEach((b) =>
    b.addEventListener('click', () => {
      chips.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      void ask(Number(b.dataset.q));
    }),
  );
  const tryEl = $('#try');
  if (tryEl && !reduce) {
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting) { void ask(0); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(tryEl);
  }

  // Test grid: tips on hover and focus, and a fill when it scrolls in.
  const cells = $('#cells');
  const tip = $('#tip');
  const label: Record<string, string> = {
    p: '<b style="color:#0B6E4F">✓ pass</b>',
    f: '<b style="color:#B42318">✗ fail</b>',
    u: '<b style="color:#B54708">? unclear</b>',
    c: '<span style="color:#5F646D">grade C, not in the score</span>',
  };
  const show = (e: Event) => {
    const el = e.target as HTMLElement;
    if (!tip || !el.dataset.id) return;
    const k = [...el.classList].find((c) => c in label) ?? el.dataset.k ?? 'p';
    const note = k === 'f' && el.dataset.note ? ' · ' + esc(el.dataset.note) : '';
    tip.innerHTML = `${esc(el.dataset.id)} · "${esc(el.dataset.q ?? '')}" · ${label[k]}${note}`;
  };
  ['mouseover', 'focusin', 'click'].forEach((ev) => cells?.addEventListener(ev, show));
  if (cells && !reduce) {
    const els = [...cells.children] as HTMLElement[];
    const kinds = els.map((el) => [...el.classList].find((c) => c in label) ?? 'p');
    els.forEach((el, i) => { el.dataset.k = kinds[i]; el.classList.remove(kinds[i]); });
    const score = $('#gScore'), gp = $('#gP'), gf = $('#gF'), gu = $('#gU');
    const finals = [score, gp, gf, gu].map((x) => x?.textContent ?? '');
    [score, gp, gf, gu].forEach((x) => { if (x) x.textContent = '0'; });
    const fill = async () => {
      let p = 0, f = 0, u = 0;
      for (let j = 0; j < els.length; j++) {
        els[j].classList.add(kinds[j]);
        if (kinds[j] === 'p') p++; else if (kinds[j] === 'f') f++; else if (kinds[j] === 'u') u++;
        if (j % 4 === 0) {
          if (gp) gp.textContent = String(p);
          if (gf) gf.textContent = String(f);
          if (gu) gu.textContent = String(u);
          if (score) score.textContent = String(Math.round((100 * p) / Math.max(1, p + f + u)));
          await new Promise((r) => setTimeout(r, 16));
        }
      }
      [score, gp, gf, gu].forEach((x, i) => { if (x) x.textContent = finals[i]; });
    };
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting) { void fill(); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(cells);
  }

  // Sticky install bar once the hero is gone, and C to copy.
  const hero = $('.Lhero');
  const sticky = $('#sticky');
  if (hero && sticky) {
    new IntersectionObserver((es) => {
      const off = !es[0].isIntersecting;
      sticky.classList.toggle('on', off);
      sticky.setAttribute('aria-hidden', String(!off));
    }, { threshold: 0 }).observe(hero);
  }
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'c' || e.key === 'C') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const a = document.activeElement;
      if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
      $<HTMLButtonElement>('.Lhero .Lcmd button')?.click();
    }
  });
}
