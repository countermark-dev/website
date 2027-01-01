// The landing page's moving parts. Copy buttons come from copy.ts, the clip
// from clips.ts, drawings and the pause button from motion.ts. Without this
// the page still reads: the first miss is shown, and every install command
// is listed under its computer's name.
import { tryCli } from './try-cli';
import { detectOS } from './install-bar';

/** The 60 results: pick a tile to see its question, or a cause to see its misses. */
function results(): void {
  const root = document.querySelector<HTMLElement>('[data-results]');
  if (!root) return;
  const tiles = [...root.querySelectorAll<HTMLButtonElement>('[data-tiles] button')];
  const filters = [...root.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const d = (k: string) => root.querySelector<HTMLElement>(`[data-d-${k}]`)!;
  const stamp: Record<string, string> = { right: 'Right', wrong: 'Wrong', unclear: 'Unclear', out: 'Right' };
  let cur = Math.max(0, tiles.findIndex((t) => t.getAttribute('aria-pressed') === 'true'));
  let cause = '';

  const show = (i: number, focus = false) => {
    cur = (i + tiles.length) % tiles.length;
    const t = tiles[cur];
    tiles.forEach((b, j) => { b.setAttribute('aria-pressed', String(j === cur)); b.tabIndex = j === cur ? 0 : -1; });
    const k = t.dataset.k!;
    d('n').textContent = String(cur + 1);
    d('stamp').textContent = stamp[k];
    d('stamp').className = `vstamp v-${k}`;
    d('q').textContent = t.dataset.q!;
    d('said').textContent = t.dataset.said!;
    d('said').className = `v-${k}`;
    d('right').textContent = t.dataset.right!;
    d('why').textContent = t.dataset.why!;
    d('why').className = `dwhy v-${k}`;
    if (focus) t.focus();
  };
  const filter = (c: string) => {
    cause = c;
    filters.forEach((f) => f.setAttribute('aria-pressed', String(f.dataset.filter === c)));
    tiles.forEach((t) => t.classList.toggle('dim', !!c && t.dataset.cause !== c));
  };

  // One tab stop for the grid; arrows move within it.
  const cols = () => {
    const tops = tiles.map((t) => t.offsetTop);
    return Math.max(1, tops.filter((y) => y === tops[0]).length);
  };
  tiles.forEach((t, i) => {
    t.addEventListener('click', () => { filter(''); show(i); });
    t.addEventListener('keydown', (e) => {
      const c = cols();
      const go = { ArrowRight: cur + 1, ArrowLeft: cur - 1, ArrowDown: cur + c, ArrowUp: cur - c, Home: 0, End: tiles.length - 1 }[e.key];
      if (go === undefined) return;
      e.preventDefault();
      filter('');
      show(Math.min(tiles.length - 1, Math.max(0, go)), true);
    });
  });
  root.querySelector('[data-prev]')?.addEventListener('click', () => { filter(''); show(cur - 1); });
  root.querySelector('[data-next]')?.addEventListener('click', () => { filter(''); show(cur + 1); });
  filters.forEach((f) => f.addEventListener('click', () => {
    const c = f.dataset.filter!;
    if (cause === c) { filter(''); return; }
    filter(c);
    show(tiles.findIndex((t) => t.dataset.cause === c));
  }));

  // The tiles pop in once, just before they come into view.
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((seen) => {
      if (seen.some((e) => e.isIntersecting)) { root.setAttribute('data-seen', ''); io.disconnect(); }
    }, { rootMargin: '0px 0px 160px 0px' });
    io.observe(root);
  }
}

/** "Check yours.": the visitor's computer first, the others a press away. */
function installPicker(): void {
  const root = document.querySelector<HTMLElement>('[data-ostabs-home]');
  if (!root) return;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('.ostabs button')];
  const items = [...root.querySelectorAll<HTMLElement>('.endcmds li')];
  const pick = (os: string) => {
    if (!buttons.some((b) => b.dataset.os === os)) os = buttons[0]?.dataset.os ?? '';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.os === os)));
    items.forEach((li) => { li.hidden = li.dataset.os !== os; });
  };
  root.setAttribute('data-picked', '');
  buttons.forEach((b) => b.addEventListener('click', () => pick(b.dataset.os!)));
  pick(detectOS());
}

export function home(): void {
  results();
  installPicker();
  tryCli();
}
