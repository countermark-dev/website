// The changelog's filters: everything, or only the releases with new
// features, breaking changes or fixes. Without this every release shows.
export function changelogFilters(): void {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-show]')];
  const rels = [...document.querySelectorAll<HTMLElement>('.rel')];
  const said = document.querySelector<HTMLElement>('[data-shown]');
  if (!buttons.length || !rels.length) return;
  const show = (id: string) => {
    let n = 0;
    for (const r of rels) {
      const on = id === 'all' || (r.dataset.tags ?? '').split(' ').includes(id);
      r.hidden = !on;
      if (on) n++;
    }
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.show === id)));
    if (said) said.textContent = `Showing ${n} of ${rels.length} releases.`;
  };
  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.show!)));
  // A link to one version shows it, whatever the filter.
  addEventListener('hashchange', () => {
    const el = document.getElementById(location.hash.slice(1));
    if (el?.closest('.rel[hidden]')) { show('all'); el.scrollIntoView(); }
  });
}
