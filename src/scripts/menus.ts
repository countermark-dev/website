// Escape closes an open menu (the site menu on phones, the docs menu on
// phones) and puts focus back on its button.
export function escapeClosesMenus(): void {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    for (const d of document.querySelectorAll<HTMLDetailsElement>('details.mnav[open], details.dmenu[open]')) {
      if (d.classList.contains('dmenu') && innerWidth > 900) continue; // the docs menu is always open on wide screens
      d.open = false;
      d.querySelector('summary')?.focus();
    }
  });
}
