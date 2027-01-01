// The platforms page: a link to /platforms#<id> opens that platform's row
// and brings it into view. The rows are <details>, so they open and close
// without this, and find in page opens a closed row where the browser can.
// The first row is open by default; a link to another row opens that one
// instead.
export function platformRows(): void {
  const open = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const row = document.getElementById(id);
    if (!(row instanceof HTMLDetailsElement) || !row.matches('.prow')) return;
    document.querySelectorAll<HTMLDetailsElement>('details.prow[data-default]').forEach((d) => { if (d !== row) d.open = false; d.removeAttribute('data-default'); });
    row.open = true;
    row.scrollIntoView({ block: 'start' });
    row.querySelector('summary')?.focus({ preventScroll: true });
  };
  open();
  addEventListener('hashchange', open);
}
