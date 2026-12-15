// The download page's tabs, one per computer. The tab for the visitor's
// computer opens first (or the one the address names, like /download#linux).
// It follows the ARIA tabs pattern: arrow keys, Home and End move between
// tabs, and Tab moves into the open panel. Without JavaScript there are no
// tabs and every panel shows, each under its own heading.
import { detectOS } from './install-bar';

export function osTabs(): void {
  const root = document.querySelector<HTMLElement>('[data-ostabs]');
  if (!root) return;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role=tab]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls') ?? ''));
  if (!tabs.length || panels.some((p) => !p)) return;
  panels.forEach((p, i) => {
    p!.setAttribute('role', 'tabpanel');
    p!.setAttribute('aria-labelledby', tabs[i].id);
  });
  const show = (i: number, focus = false) => {
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(i === j));
      t.tabIndex = i === j ? 0 : -1;
      panels[j]!.hidden = i !== j;
    });
    if (focus) tabs[i].focus();
  };
  const want = location.hash.slice(1) || { mac: 'macos', windows: 'windows', linux: 'linux', other: '' }[detectOS()];
  const start = Math.max(0, panels.findIndex((p) => p!.id === want));
  show(start);
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(i));
    t.addEventListener('keydown', (e) => {
      const n = tabs.length;
      const go = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (go === undefined) return;
      e.preventDefault();
      show(go, true);
    });
  });
}
