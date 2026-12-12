// The accessibility panel. Each choice sets data-<key> on <html>, which
// tokens.css and site.css read, and is kept in localStorage. Head.astro
// applies saved choices before the page paints. Nothing is sent anywhere.

export const KEY = 'cm-prefs';
type Prefs = Record<string, string>;

function load(): Prefs {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Prefs; } catch { return {}; }
}
function save(p: Prefs): void {
  try {
    if (Object.keys(p).length) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch { /* private mode: the choice lasts for this page */ }
}

/** What applies now, chosen or from the system. */
function current(key: string, p: Prefs): string {
  if (p[key]) return p[key];
  const m = (q: string) => matchMedia(q).matches;
  switch (key) {
    case 'size': return '1';
    case 'theme': return m('(prefers-color-scheme: dark)') ? 'dark' : 'light';
    case 'contrast': return m('(prefers-contrast: more)') ? 'high' : 'standard';
    case 'spacing': return 'normal';
    case 'font': return 'standard';
    case 'motion': return m('(prefers-reduced-motion: reduce)') ? 'off' : 'on';
  }
  return '';
}

/** True when animations should not run: chosen off, or reduced by the system. */
export function motionOff(): boolean {
  return current('motion', load()) === 'off';
}

export function a11yPanel(): void {
  const fab = document.querySelector<HTMLButtonElement>('.a11y-fab');
  const panel = document.getElementById('a11y');
  if (!fab || !panel) return;
  const heading = panel.querySelector<HTMLElement>('h2')!;
  const status = panel.querySelector<HTMLElement>('[role=status]')!;
  const buttons = [...panel.querySelectorAll<HTMLButtonElement>('[data-pref]')];
  const root = document.documentElement;

  const sync = () => {
    const p = load();
    for (const b of buttons) b.setAttribute('aria-pressed', String(current(b.dataset.pref!, p) === b.dataset.value));
  };
  const open = (yes: boolean) => {
    panel.hidden = !yes;
    fab.setAttribute('aria-expanded', String(yes));
    if (yes) { sync(); heading.focus(); } else fab.focus();
  };

  fab.addEventListener('click', () => open(panel.hidden));
  panel.querySelector('.x')!.addEventListener('click', () => open(false));
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); open(false); } });
  for (const b of buttons) {
    b.addEventListener('click', () => {
      const p = load();
      const key = b.dataset.pref!, value = b.dataset.value!;
      p[key] = value;
      root.setAttribute(`data-${key}`, value);
      save(p);
      sync();
      status.textContent = `${b.closest('fieldset')!.querySelector('legend')!.textContent}: ${b.textContent}.`;
      document.dispatchEvent(new CustomEvent('cm:prefs'));
    });
  }
  panel.querySelector('.reset')!.addEventListener('click', () => {
    for (const k of Object.keys(load())) root.removeAttribute(`data-${k}`);
    save({});
    sync();
    status.textContent = 'Back to the defaults, which follow your system.';
    document.dispatchEvent(new CustomEvent('cm:prefs'));
  });
}
