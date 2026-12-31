// The short silent clips. Without this script each is a plain <video> with
// the browser's own controls, which loads nothing until you press play.
// With it:
//   [data-hero-clip]   the home page loop: muted, looping, no controls, the
//                      page's pause button in its corner (WCAG 2.2.2). It
//                      starts after the page has loaded, only when motion is
//                      allowed, so with motion off nothing downloads.
//   video[data-clip]   a docs page clip: plays muted while in view, keeps its
//                      controls so readers can pause it.
//   video[data-hover]  a platforms card: plays muted while hovered or focused.
// With motion off (reduced motion, or the panel) none of them starts by
// itself: the poster shows, and the reader can still press play.
import { motionOff } from './prefs';
import { paused } from './motion';

/** Plays while at least half in view, unless motion is off or the reader paused it. */
function whileInView(v: HTMLVideoElement, held: () => boolean, onShow = () => {}): void {
  if (!('IntersectionObserver' in window)) return;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !held() && !motionOff() && v.paused) v.play().catch(onShow);
    else if (!e.isIntersecting && !v.paused) v.pause();
  }, { threshold: 0.5 }).observe(v);
}

function heroClip(box: HTMLElement): void {
  const v = box.querySelector<HTMLVideoElement>('video');
  if (!v) return;
  v.muted = true;
  // The page's pause button (data-global, motion.ts) stops the clip too, and
  // its play starts it again. Scrolling away pauses it; scrolling back plays
  // it only if nobody paused the page.
  const held = () => paused(box);
  const show = () => box.toggleAttribute('data-playing', !v.paused);
  for (const e of ['play', 'pause']) v.addEventListener(e, show);
  // A press on Play is a choice to watch, so it plays even with motion off.
  document.addEventListener('cm:pause', (e) => { if ((e as CustomEvent<boolean>).detail) v.pause(); else v.play().catch(show); });
  document.addEventListener('cm:prefs', () => { if (motionOff() && !v.paused) v.pause(); });
  // The robot and the stamp follow the clip: from the second the fixed run
  // starts, they show 100 instead of 83 ([data-right] on the stage).
  const stage = box.closest<HTMLElement>('[data-stage-art]');
  const at = Number(box.dataset.switchAt);
  if (stage && at) {
    const sync = () => stage.toggleAttribute('data-right', v.currentTime >= at);
    const rvfc = (v as HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }).requestVideoFrameCallback;
    if (rvfc) {
      const tick = () => { sync(); rvfc.call(v, tick); };
      rvfc.call(v, tick);
    }
    v.addEventListener('timeupdate', sync);
    v.addEventListener('seeked', sync);
  }
  // Starts after the page has loaded, so the clip never holds up first view.
  const go = () => whileInView(v, held, show);
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  show();
}

function docsClip(v: HTMLVideoElement): void {
  v.muted = true;
  // A pause the reader makes holds it until they play it again; a pause
  // because it scrolled away doesn't.
  let held = false;
  let auto = false;
  v.addEventListener('pause', () => { if (auto) auto = false; else held = true; });
  v.addEventListener('play', () => { held = false; });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!held && !motionOff() && v.paused) v.play().catch(() => {}); }
      else if (!v.paused) { auto = true; v.pause(); }
    }, { threshold: 0.5 }).observe(v);
  }
  document.addEventListener('cm:prefs', () => { if (motionOff() && !v.paused) v.pause(); });
}

function hoverClip(v: HTMLVideoElement): void {
  v.muted = true;
  const on = () => { if (!motionOff()) v.play().catch(() => {}); };
  const off = () => { v.pause(); };
  const box = v.closest<HTMLElement>('[data-hover-box]') ?? v;
  box.addEventListener('mouseenter', on);
  box.addEventListener('mouseleave', off);
  v.addEventListener('focus', on);
  v.addEventListener('blur', off);
  // Touch screens have no hover: a tap plays or pauses it.
  v.addEventListener('click', () => { if (v.paused) v.play().catch(() => {}); else v.pause(); });
}

export function clips(): void {
  document.querySelectorAll<HTMLElement>('[data-hero-clip]').forEach(heroClip);
  document.querySelectorAll<HTMLVideoElement>('video[data-clip]').forEach(docsClip);
  document.querySelectorAll<HTMLVideoElement>('video[data-hover]').forEach(hoverClip);
}
