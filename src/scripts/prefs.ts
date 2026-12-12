// The accessibility panel. Each setting sets data-<key> on <html>, which
// tokens.css and site.css read, and is kept in localStorage on this device.
// The inline script in Head.astro (boot.ts) applies saved settings before the
// page paints. Nothing is sent anywhere.

export const KEY = 'cm-prefs';
/** Every saved setting. boot.ts has the same list. */
export const KEYS = ['theme', 'contrast', 'size', 'mono', 'sat', 'leading', 'tracking', 'words', 'font', 'align', 'guide', 'links', 'focus', 'cursor', 'outline', 'motion'] as const;
type Prefs = Record<string, string>;

function load(): Prefs {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? '{}') as Prefs) || {}; } catch { return {}; }
}
function save(p: Prefs): void {
  try {
    if (Object.keys(p).length) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch { /* private mode: the setting lasts for this page */ }
}

/** True when animations should not run: stopped in the panel, or reduced by the system. */
export function motionOff(): boolean {
  return load().motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const root = document.documentElement;
const changed = () => document.dispatchEvent(new CustomEvent('cm:prefs'));

/** Set one setting, or clear it when value is empty (the default). */
function set(key: string, value: string): void {
  const p = load();
  if (value) p[key] = value; else delete p[key];
  save(p);
  if (key === 'theme') root.setAttribute('data-theme', value || 'light');
  else if (value) root.setAttribute(`data-${key}`, value);
  else root.removeAttribute(`data-${key}`);
  themeColor();
  changed();
}

/** The browser bar colour follows the page background. */
function themeColor(): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  if (meta && bg) meta.content = bg;
}

/** A ruler across the page that follows the pointer, or the focused element. */
function readingGuide(): void {
  const guide = document.createElement('div');
  guide.className = 'rguide';
  guide.setAttribute('aria-hidden', 'true');
  document.body.append(guide);
  const at = (y: number) => { guide.style.top = `${Math.round(y - guide.offsetHeight / 2)}px`; };
  addEventListener('pointermove', (e) => { if (root.dataset.guide === 'on' && e.pointerType === 'mouse') at(e.clientY); }, { passive: true });
  document.addEventListener('focusin', (e) => {
    if (root.dataset.guide !== 'on' || !(e.target instanceof Element) || e.target.closest('#a11y')) return;
    const r = e.target.getBoundingClientRect();
    at(r.top + Math.min(r.height, 40) / 2);
  });
}

/** Read the page's main content aloud with the browser's own speech. */
function readAloud(panel: HTMLElement, say: (t: string) => void): void {
  const box = panel.querySelector<HTMLElement>('.speak');
  if (!box) return;
  if (!('speechSynthesis' in window)) {
    box.querySelector('.controls')?.remove();
    box.querySelector('.none')?.removeAttribute('hidden');
    return;
  }
  const synth = window.speechSynthesis;
  let current: Element | null = null;
  const mark = (el: Element | null) => { current?.classList.remove('speaking'); current = el; el?.classList.add('speaking'); };
  const blocks = () => {
    const main = document.querySelector('main');
    if (!main) return [];
    return [...main.querySelectorAll('h1, h2, h3, h4, p, li, dt, dd, th, td, figcaption, blockquote')].filter((el) =>
      !el.closest('[aria-hidden="true"], [hidden], nav, .sr, .sr-only, button') && !el.querySelector('p, li') && el.getClientRects().length && (el.textContent ?? '').trim());
  };
  const play = () => {
    if (synth.paused && synth.speaking) { synth.resume(); say('Reading resumed.'); return; }
    synth.cancel();
    const list = blocks();
    list.forEach((el, i) => {
      const u = new SpeechSynthesisUtterance((el.textContent ?? '').replace(/\s+/g, ' ').trim());
      u.lang = 'en';
      u.onstart = () => mark(el);
      if (i === list.length - 1) u.onend = () => mark(null);
      synth.speak(u);
    });
    say('Reading the page aloud.');
  };
  box.querySelector('[data-speak=play]')!.addEventListener('click', play);
  box.querySelector('[data-speak=pause]')!.addEventListener('click', () => { if (synth.speaking) { synth.pause(); say('Reading paused.'); } });
  box.querySelector('[data-speak=stop]')!.addEventListener('click', () => { synth.cancel(); mark(null); say('Reading stopped.'); });
  addEventListener('pagehide', () => synth.cancel());
}

/** The jump list of the page's headings, shown in the panel when it's on. */
function outline(panel: HTMLElement, close: () => void): () => void {
  const nav = panel.querySelector<HTMLElement>('.toc');
  const list = nav?.querySelector('ol');
  return () => {
    if (!nav || !list) return;
    const on = root.dataset.outline === 'on';
    nav.hidden = !on;
    if (!on) return;
    list.replaceChildren();
    const heads = [...document.querySelectorAll<HTMLElement>('main h1, main h2, main h3')].filter((h) => h.getClientRects().length && !h.closest('[aria-hidden="true"]'));
    heads.forEach((h, i) => {
      if (!h.id) h.id = `heading-${i + 1}`;
      const li = document.createElement('li');
      li.className = `l${h.tagName[1]}`;
      const a = document.createElement('a');
      a.href = `#${h.id}`;
      a.textContent = (h.textContent ?? '').replace(/\s+/g, ' ').trim();
      a.addEventListener('click', (e) => {
        e.preventDefault();
        close();
        if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
        h.scrollIntoView({ block: 'start' });
        h.focus({ preventScroll: true });
        history.replaceState(null, '', `#${h.id}`);
      });
      li.append(a);
      list.append(li);
    });
    if (!heads.length) list.innerHTML = '<li>This page has no headings.</li>';
  };
}

export function a11yPanel(): void {
  const fab = document.querySelector<HTMLButtonElement>('.a11y-fab');
  const panel = document.getElementById('a11y');
  if (!fab || !panel) return;
  themeColor();
  readingGuide();
  const heading = panel.querySelector<HTMLElement>('h2')!;
  const status = panel.querySelector<HTMLElement>('[role=status]')!;
  const say = (t: string) => { status.textContent = ''; setTimeout(() => { status.textContent = t; }, 50); };
  const radios = [...panel.querySelectorAll<HTMLInputElement>('input[type=radio][data-pref]')];
  const switches = [...panel.querySelectorAll<HTMLInputElement>('input[role=switch][data-pref]')];
  const sliders = [...panel.querySelectorAll<HTMLInputElement>('input[type=range][data-pref]')];
  const outsiders: Element[] = [];

  const sync = () => {
    const p = load();
    for (const r of radios) r.checked = (p[r.dataset.pref!] || 'light') === r.value;
    for (const s of switches) s.checked = p[s.dataset.pref!] === s.dataset.on;
    for (const s of sliders) {
      const values = s.dataset.values!.split(','), labels = s.dataset.labels!.split(',');
      const i = Math.max(0, values.indexOf(p[s.dataset.pref!] ?? values[0]));
      s.value = String(i);
      s.setAttribute('aria-valuetext', labels[i]);
      const out = panel.querySelector(`output[for="${s.id}"]`);
      if (out) out.textContent = labels[i];
    }
    renderOutline();
  };

  // While the panel is open, the rest of the page is inert: screen readers
  // and Tab stay inside it.
  const setInert = (on: boolean) => {
    if (on) {
      for (let el: Element | null = panel; el && el !== document.body; el = el.parentElement) {
        for (const sib of el.parentElement?.children ?? []) {
          if (sib !== el && !sib.hasAttribute('inert') && !['SCRIPT', 'STYLE'].includes(sib.tagName)) { sib.setAttribute('inert', ''); outsiders.push(sib); }
        }
      }
    } else {
      for (const el of outsiders.splice(0)) el.removeAttribute('inert');
    }
  };
  const isOpen = () => !panel.hidden;
  const open = (yes: boolean) => {
    if (yes === isOpen()) return;
    panel.hidden = !yes;
    fab.setAttribute('aria-expanded', String(yes));
    setInert(yes);
    if (yes) { sync(); heading.focus(); } else fab.focus();
  };
  const renderOutline = outline(panel, () => open(false));

  fab.addEventListener('click', () => open(!isOpen()));
  panel.querySelector('.x')!.addEventListener('click', () => open(false));
  document.addEventListener('keydown', (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.code === 'KeyA' || e.key === 'a' || e.key === 'A')) {
      e.preventDefault();
      open(!isOpen());
    }
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); open(false); return; }
    if (e.key !== 'Tab') return;
    const items = [...panel.querySelectorAll<HTMLElement>('button, a[href], input, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => !el.hasAttribute('disabled') && el.getClientRects().length && !el.closest('[hidden]'));
    // A radio group is one Tab stop: only the checked one counts.
    const stops = items.filter((el) => !(el instanceof HTMLInputElement && el.type === 'radio' && !el.checked));
    if (!stops.length) return;
    // The dialog moves focus itself, so it wraps round in every browser,
    // Safari included, which otherwise skips buttons and links on Tab.
    e.preventDefault();
    const active = document.activeElement;
    const at = stops.indexOf(active as HTMLElement);
    const from = at >= 0 ? at : active instanceof HTMLInputElement && active.type === 'radio' ? stops.findIndex((el) => el instanceof HTMLInputElement && el.name === active.name) : -1;
    const n = stops.length;
    const next = e.shiftKey ? (from <= 0 ? n - 1 : from - 1) : (from + 1) % n;
    stops[next].focus();
  });
  document.addEventListener('pointerdown', (e) => {
    if (isOpen() && e.target instanceof Node && !panel.contains(e.target) && !fab.contains(e.target)) open(false);
  });

  for (const r of radios) r.addEventListener('change', () => {
    if (!r.checked) return;
    set(r.dataset.pref!, r.value === 'light' ? '' : r.value);
    say(`Theme: ${r.labels?.[0]?.textContent?.trim()}.`);
  });
  for (const s of switches) s.addEventListener('change', () => {
    set(s.dataset.pref!, s.checked ? s.dataset.on! : '');
    if (s.dataset.pref === 'outline') renderOutline();
    say(`${s.labels?.[0]?.textContent?.trim()}: ${s.checked ? 'on' : 'off'}.`);
  });
  for (const s of sliders) s.addEventListener('input', () => {
    const values = s.dataset.values!.split(','), labels = s.dataset.labels!.split(',');
    const i = Number(s.value);
    set(s.dataset.pref!, i === 0 ? '' : values[i]);
    s.setAttribute('aria-valuetext', labels[i]);
    const out = panel.querySelector(`output[for="${s.id}"]`);
    if (out) out.textContent = labels[i];
  });
  panel.querySelector('.reset')!.addEventListener('click', () => {
    save({});
    for (const k of KEYS) if (k !== 'theme') root.removeAttribute(`data-${k}`);
    root.setAttribute('data-theme', 'light');
    themeColor();
    sync();
    changed();
    say('All settings are back to the defaults.');
  });
  readAloud(panel, say);
}
