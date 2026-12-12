// Pause buttons. Each <button class="pause"> pauses the section it sits in:
// it sets data-paused there, which stops its CSS animations, and scripts that
// animate check paused() before each step. With motion off (the panel, or
// reduced motion), nothing animates and the end state shows at once.
import { motionOff } from './prefs';

export function paused(el: Element): boolean {
  return motionOff() || !!el.closest('[data-paused]');
}

export function pauseButtons(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('button.pause')) {
    const scope = b.closest<HTMLElement>('[data-motion-scope]');
    if (!scope) continue;
    const label = b.dataset.what ?? 'the animation';
    const set = (p: boolean) => {
      scope.toggleAttribute('data-paused', p);
      b.setAttribute('aria-label', `${p ? 'Play' : 'Pause'} ${label}`);
    };
    set(motionOff());
    b.addEventListener('click', () => { set(!scope.hasAttribute('data-paused')); scope.dispatchEvent(new CustomEvent('cm:pause')); });
    document.addEventListener('cm:prefs', () => set(motionOff()));
  }
}
