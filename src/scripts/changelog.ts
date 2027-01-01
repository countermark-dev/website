// The changelog. The newest three releases show in full; each earlier one is
// a row (details.rx) that opens to its full text. An inline script on the
// page folds the rows before it paints; without JavaScript they stay open.
// - The filters: everything, or only the releases with new features,
//   breaking changes or fixes. A filter opens the releases it shows, folded
//   or not; "Everything" folds the earlier ones again.
// - "Show all N releases" opens every release, and folds them again.
// - A link to a version (#v0.2.5) opens that release and brings it into view.
export function changelogFilters(): void {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-show]')];
  const rels = [...document.querySelectorAll<HTMLElement>('.rel')];
  const rows = [...document.querySelectorAll<HTMLDetailsElement>('details.rx')];
  const all = document.querySelector<HTMLButtonElement>('[data-showall]');
  const said = document.querySelector<HTMLElement>('[data-shown]');
  if (!rels.length) return;
  const allLabel = all?.textContent ?? '';
  let expanded = false;

  const fold = (open: boolean) => rows.forEach((d) => { d.open = open; });
  const setAll = (on: boolean) => {
    expanded = on;
    if (!all) return;
    all.setAttribute('aria-expanded', String(on));
    all.textContent = on ? 'Show only the newest three in full' : allLabel;
  };

  const show = (id: string) => {
    let n = 0;
    for (const r of rels) {
      const on = id === 'all' || (r.dataset.tags ?? '').split(' ').includes(id);
      r.hidden = !on;
      if (on) n++;
      const d = r.querySelector<HTMLDetailsElement>('details.rx');
      if (d) d.open = id === 'all' ? expanded : on;
    }
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.show === id)));
    const box = all?.closest<HTMLElement>('.showall');
    if (box) box.hidden = id !== 'all';
    if (said) said.textContent = `Showing ${n} of ${rels.length} releases.`;
  };
  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.show!)));

  all?.addEventListener('click', () => {
    setAll(!expanded);
    fold(expanded);
    if (said) said.textContent = expanded ? `All ${rels.length} releases are open.` : 'The earlier releases are folded.';
  });

  // A link to one version opens it, whatever the filter.
  const openHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id ? document.getElementById(id) : null;
    const rel = el?.closest<HTMLElement>('.rel');
    if (!el || !rel) return;
    if (rel.hidden) show('all');
    const d = rel.querySelector<HTMLDetailsElement>('details.rx');
    if (d) d.open = true;
    el.scrollIntoView({ block: 'start' });
  };
  addEventListener('hashchange', openHash);
  if (location.hash) openHash();
}
