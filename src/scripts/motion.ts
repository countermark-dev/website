// Motion. Three things stop everything that moves, each on its own: a pause
// button, "Stop animations" in the accessibility panel, and the system's
// reduced motion setting. When stopped, every drawing shows its finished
// state and videos stay paused.
//
// Pause buttons: each <button class="pause"> pauses the section it sits in
// ([data-motion-scope]); one with data-global pauses the whole page. It sets
// data-paused there, which stops CSS animations (site.css), and scripts that
// animate check paused() before each step.
//
// Drawings: a drawing's moving parts run only while it's on screen
// (data-onscreen on the <svg>); its line drawing plays once, the first time
// it's seen (data-seen).
import { motionOff } from './prefs';

export function paused(el: Element): boolean {
  return motionOff() || !!el.closest('[data-paused]');
}

export function pauseButtons(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('button.pause')) {
    const scope = b.hasAttribute('data-global') ? document.documentElement : b.closest<HTMLElement>('[data-motion-scope]');
    if (!scope) continue;
    const label = b.dataset.what ?? 'the animation';
    const set = (p: boolean) => {
      scope.toggleAttribute('data-paused', p);
      b.setAttribute('aria-label', `${p ? 'Play' : 'Pause'} ${label}`);
    };
    set(motionOff());
    b.addEventListener('click', () => { set(!scope.hasAttribute('data-paused')); document.dispatchEvent(new CustomEvent('cm:pause', { detail: scope.hasAttribute('data-paused') })); });
    document.addEventListener('cm:prefs', () => set(motionOff()));
  }
}

export function drawingsOnScreen(): void {
  const arts = [...document.querySelectorAll<SVGElement>('svg.art:not(.still)')];
  if (!arts.length || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((seen) => {
    for (const e of seen) {
      e.target.toggleAttribute('data-onscreen', e.isIntersecting);
      if (e.isIntersecting) e.target.setAttribute('data-seen', '');
    }
  }, { rootMargin: '40px 0px' });
  arts.forEach((a) => io.observe(a));
}

/** Eyes that follow the pointer (.look in a drawing), on a desktop with a
 *  mouse only, and never while motion is stopped. */
export function eyesFollow(): void {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (!document.querySelector('.look')) return;
  const root = document.documentElement;
  let queued = false, x = 0, y = 0;
  const draw = () => {
    queued = false;
    if (paused(root)) { root.style.removeProperty('--ex'); root.style.removeProperty('--ey'); return; }
    root.style.setProperty('--ex', `${(x * 9).toFixed(1)}px`);
    root.style.setProperty('--ey', `${(y * 6).toFixed(1)}px`);
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = Math.max(-1, Math.min(1, (e.clientX / innerWidth) * 2 - 1));
    y = Math.max(-1, Math.min(1, (e.clientY / innerHeight) * 2 - 1));
    if (!queued) { queued = true; requestAnimationFrame(draw); }
  }, { passive: true });
}
