// The short silent clips. Without this script each is a plain <video> with
// the browser's own controls, which loads nothing until you press play.
// With it:
//   [data-hero-clip]   the home page loop: autoplay, muted, looping, no
//                      controls, a small pause button in its corner (WCAG 2.2.2).
//                      An inline script after it turns autoplay on only when
//                      motion is allowed, so with motion off nothing downloads.
//   video[data-clip]   a docs page clip: plays muted while in view, keeps its
//                      controls so readers can pause it.
//   video[data-hover]  a platforms card: plays muted while hovered or focused.
// With motion off (reduced motion, or the panel) none of them starts by
// itself: the poster shows, and the reader can still press play.
import { motionOff } from './prefs';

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
  const btn = box.querySelector<HTMLButtonElement>('[data-clip-toggle]');
  if (!v || !btn) return;
  v.muted = true;
  // Set once the reader presses pause, so scrolling back doesn't restart it.
  let held = false;
  const show = () => {
    const on = !v.paused;
    box.toggleAttribute('data-playing', on);
    btn.setAttribute('aria-label', on ? 'Pause the clip' : 'Play the clip');
  };
  btn.addEventListener('click', () => {
    if (v.paused) { held = false; v.play().catch(show); } else { held = true; v.pause(); }
  });
  for (const e of ['play', 'pause']) v.addEventListener(e, show);
  whileInView(v, () => held, show);
  // Turning motion off stops it; turning it back on doesn't start it.
  document.addEventListener('cm:prefs', () => { if (motionOff() && !v.paused) { held = true; v.pause(); } });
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

/**
 * A YouTube walkthrough: a link with our own poster until the reader presses
 * it, then YouTube's privacy-enhanced player in its place. Nothing loads from
 * YouTube before that. Without this script the link opens YouTube.
 */
function youTube(a: HTMLAnchorElement): void {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(a.dataset.yt ?? '')}?autoplay=1&rel=0&cc_load_policy=1`;
    f.title = a.textContent?.trim() || 'Video';
    f.width = '1280';
    f.height = '720';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    a.replaceWith(f);
    f.focus();
  });
}

export function clips(): void {
  document.querySelectorAll<HTMLAnchorElement>('a[data-yt]').forEach(youTube);
  document.querySelectorAll<HTMLElement>('[data-hero-clip]').forEach(heroClip);
  document.querySelectorAll<HTMLVideoElement>('video[data-clip]').forEach(docsClip);
  document.querySelectorAll<HTMLVideoElement>('video[data-hover]').forEach(hoverClip);
}
