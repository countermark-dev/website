// Copy buttons: <button data-copy="id"> copies the text of #id.
// They're hidden without JavaScript (class js-only), since they can't work.

export function copyButtons(): void {
  document.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]');
    if (!b) return;
    const el = document.getElementById(b.dataset.copy ?? '');
    if (!el) return;
    const before = b.textContent;
    try {
      await navigator.clipboard.writeText(el.textContent ?? '');
      b.textContent = 'Copied';
    } catch {
      b.textContent = 'Select and copy';
    }
    setTimeout(() => { b.textContent = before; }, 1400);
  });
}
