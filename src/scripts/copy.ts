// Copy buttons: <button data-copy="id"> copies the text of #id.
// They're hidden without JavaScript (class js-only), since they can't work.

export function copyButtons(): void {
  document.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]');
    if (!b) return;
    const el = document.getElementById(b.dataset.copy ?? '');
    if (!el) return;
    // The label can sit in a [data-label] span, so an icon beside it stays.
    const label = b.querySelector<HTMLElement>('[data-label]') ?? b;
    const before = label.textContent;
    try {
      await navigator.clipboard.writeText(el.textContent ?? '');
      label.textContent = 'Copied';
    } catch {
      label.textContent = 'Select and copy';
    }
    setTimeout(() => { label.textContent = before; }, 1400);
  });
}

// A Copy button on every code block in the docs. Added by script, so pages
// without JavaScript show no button that can't work.
export function codeBlockButtons(root: ParentNode = document): void {
  let n = 0;
  for (const pre of root.querySelectorAll<HTMLPreElement>('.dbody pre')) {
    if (pre.parentElement?.classList.contains('codewrap') || pre.closest('.prompt')) continue;
    pre.id ||= `code-${++n}`;
    const wrap = document.createElement('div');
    wrap.className = 'codewrap';
    pre.replaceWith(wrap);
    wrap.append(pre);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'codecopy';
    b.dataset.copy = pre.id;
    b.textContent = 'Copy';
    b.setAttribute('aria-label', 'Copy this code');
    wrap.append(b);
  }
}
