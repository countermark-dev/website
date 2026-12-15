// The landing page's moving parts (Copy buttons come with the install bar,
// install-bar.ts). The page reads the same without this:
// every number, step and the demo's output are already in the HTML.
import { tryCli } from './try-cli';
import { demoVideo } from './demo-video';
import { paused } from './motion';
import { motionOff } from './prefs';

/** Runs each section's entrance once, when it comes into view. */
function entrances(): void {
  const scopes = [...document.querySelectorAll<HTMLElement>('.home [data-motion-scope]')];
  if (motionOff() || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((seen) => {
    for (const e of seen) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      if (!paused(e.target)) e.target.setAttribute('data-play', '');
    }
  }, { threshold: 0.25 });
  scopes.forEach((s) => io.observe(s));
}

/** The hero's question counter counts up once. Screen readers get the number. */
function counter(): void {
  const el = document.querySelector<HTMLElement>('[data-count]');
  if (!el || paused(el)) return;
  const end = Number(el.dataset.count);
  const t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / 1500);
    el.textContent = String(paused(el) ? end : Math.round(end * k));
    if (k < 1 && !paused(el)) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** The four steps: a tab list that moves on by itself until paused or picked. */
function steps(): void {
  const root = document.querySelector<HTMLElement>('.steps');
  if (!root) return;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role=tab]')];
  const panels = [...root.querySelectorAll<HTMLElement>('[role=tabpanel]')];
  let cur = 0;
  const show = (i: number, focus = false) => {
    cur = (i + tabs.length) % tabs.length;
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === cur));
      t.tabIndex = j === cur ? 0 : -1;
    });
    panels.forEach((p, j) => {
      p.hidden = j !== cur;
      p.setAttribute('aria-labelledby', `tab-${j}`);
    });
    // Replay the lines' entrance on the panel now shown.
    if (root.hasAttribute('data-play')) {
      root.removeAttribute('data-play');
      void root.offsetWidth;
      root.setAttribute('data-play', '');
    }
    if (focus) tabs[cur].focus();
  };
  const stop = () => {
    const b = root.querySelector<HTMLButtonElement>('button.pause');
    if (b && !root.hasAttribute('data-paused')) b.click();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { stop(); show(i); });
    t.addEventListener('keydown', (e) => {
      const go = { ArrowRight: cur + 1, ArrowDown: cur + 1, ArrowLeft: cur - 1, ArrowUp: cur - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (go === undefined) return;
      e.preventDefault();
      stop();
      show(go, true);
    });
  });
  show(0);
  // Moves on every 7 seconds while it's in view and not paused. Focus inside
  // also holds it, so it never moves under someone reading with a keyboard.
  let inView = false;
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.4 }).observe(root);
  setInterval(() => {
    if (inView && !paused(root) && !root.contains(document.activeElement) && !root.matches(':hover')) show(cur + 1);
  }, 7000);
}

export function home(): void {
  entrances();
  counter();
  steps();
  tryCli();
  demoVideo();
}
