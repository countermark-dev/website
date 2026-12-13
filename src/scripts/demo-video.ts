// The home page demo video. Without this script it's a plain <video> with the
// browser's own controls, which loads nothing until you press play. With it:
// the video starts muted, with captions, when it scrolls into view, and stops
// when it leaves. With motion off (reduced motion, or the panel) it never
// starts by itself: the poster shows with a play button. Our own buttons
// replace the browser's: play or pause, and sound on or off.
// "Watch the full 3-minute demo" opens the full cut in a dialog, with its
// captions; without this script the link opens the video file itself.
import { motionOff } from './prefs';

function captionsOn(v: HTMLVideoElement): void {
  for (const t of Array.from(v.textTracks)) if (t.kind === 'captions') t.mode = 'showing';
}

function shortVideo(box: HTMLElement): HTMLVideoElement | null {
  const v = box.querySelector<HTMLVideoElement>('video');
  const play = box.querySelector<HTMLButtonElement>('[data-vplay]');
  const mute = box.querySelector<HTMLButtonElement>('[data-vmute]');
  const big = box.querySelector<HTMLButtonElement>('[data-vbig]');
  if (!v || !play || !mute || !big) return null;
  v.controls = false;
  v.muted = true;
  captionsOn(v);
  // Set once the visitor presses pause, so scrolling back doesn't restart it.
  let held = false;
  let inView = false;

  const show = () => {
    const on = !v.paused;
    box.toggleAttribute('data-playing', on);
    play.setAttribute('aria-label', `${on ? 'Pause' : 'Play'} the demo video`);
    box.toggleAttribute('data-sound', !v.muted);
    mute.setAttribute('aria-label', v.muted ? 'Turn on sound' : 'Turn off sound');
  };
  const start = () => { captionsOn(v); v.play().catch(() => show()); };
  const toggle = () => {
    if (v.paused) { held = false; start(); } else { held = true; v.pause(); }
  };
  play.addEventListener('click', toggle);
  big.addEventListener('click', toggle);
  mute.addEventListener('click', () => { v.muted = !v.muted; show(); });
  for (const e of ['play', 'pause', 'volumechange']) v.addEventListener(e, show);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView && !held && !motionOff() && v.paused) start();
      else if (!inView && !v.paused) v.pause();
    }, { threshold: 0.5 }).observe(v);
  }
  // Turning motion off stops it; turning it back on doesn't start it.
  document.addEventListener('cm:prefs', () => { if (motionOff() && !v.paused) { held = true; v.pause(); } });
  show();
  return v;
}

function fullDemo(short: HTMLVideoElement | null): void {
  const link = document.querySelector<HTMLAnchorElement>('a[data-watch]');
  const dlg = document.querySelector<HTMLDialogElement>('dialog.vdlg');
  const v = dlg?.querySelector<HTMLVideoElement>('video');
  const close = dlg?.querySelector<HTMLButtonElement>('[data-vclose]');
  if (!link || !dlg || !v || !close || typeof dlg.showModal !== 'function') return;
  link.addEventListener('click', (e) => {
    e.preventDefault();
    short?.pause();
    dlg.showModal();
    captionsOn(v);
    v.play().catch(() => {});
  });
  close.addEventListener('click', () => dlg.close());
  // A click on the dark area around the video closes it too.
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { v.pause(); link.focus(); });
}

export function demoVideo(): void {
  const box = document.querySelector<HTMLElement>('[data-video]');
  fullDemo(box ? shortVideo(box) : null);
}
