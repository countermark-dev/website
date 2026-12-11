// The landing page's buttons. The page reads fine without this: the install
// command, every failure and the demo's output are already in the HTML.
import { copyButtons } from './copy';
import { tryCli } from './try-cli';

const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];

export function home(): void {
  copyButtons();

  // Install command for each system, with Windows picked on Windows.
  const installs = JSON.parse(document.getElementById('installs')?.textContent ?? '{}') as Record<string, string>;
  const cmd = document.getElementById('heroCmd');
  const tabs = $$<HTMLButtonElement>('.Htabs button');
  const pick = (b: HTMLButtonElement) => {
    tabs.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (cmd) cmd.textContent = installs[b.dataset.os ?? 'curl'];
  };
  tabs.forEach((b) => b.addEventListener('click', () => pick(b)));
  if (/Win/.test(navigator.platform || navigator.userAgent)) {
    const w = tabs.find((b) => b.dataset.os === 'ps');
    if (w) pick(w);
  }

  // The live run's failures, by cause.
  const filters = $$<HTMLButtonElement>('.Hfilter button');
  const items = $$<HTMLLIElement>('#fails > li');
  filters.forEach((b) =>
    b.addEventListener('click', () => {
      filters.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const c = b.dataset.cause;
      let first = true;
      for (const li of items) {
        const show = c === 'all' || li.dataset.cause === c;
        li.hidden = !show;
        const d = li.querySelector('details');
        if (d && c !== 'all') { d.open = show && first; }
        if (show) first = false;
      }
    }),
  );

  tryCli();
}
