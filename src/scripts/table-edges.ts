// Tables that scroll sideways in their own box (phones, mostly) show a soft
// edge on the side where there is more to see. Each box gets a frame that
// carries the edge; the box keeps its own scrolling, focus and label.
export function tableEdges(): void {
  for (const box of document.querySelectorAll<HTMLElement>('.tblw, .tablewrap')) {
    if (box.parentElement?.classList.contains('tbl-frame')) continue;
    const frame = document.createElement('div');
    frame.className = 'tbl-frame';
    frame.style.margin = getComputedStyle(box).margin;
    box.before(frame);
    frame.append(box);
    markLongColumns(box);
    const update = () => {
      const more = box.scrollWidth - box.clientWidth;
      frame.classList.toggle('more-left', more > 1 && box.scrollLeft > 1);
      frame.classList.toggle('more-right', more > 1 && box.scrollLeft < more - 1);
    };
    box.addEventListener('scroll', update, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(box);
    update();
  }
}

// A column of long text gets the class "long" (docs tables have it from the
// build), so it is never a tall, thin strip (site.css).
function markLongColumns(box: HTMLElement): void {
  for (const table of box.querySelectorAll<HTMLTableElement>('table:not(.reft)')) {
    const longest: number[] = [];
    for (const row of table.rows) [...row.cells].forEach((c, i) => { longest[i] = Math.max(longest[i] ?? 0, (c.textContent ?? '').trim().length); });
    for (const row of table.rows) [...row.cells].forEach((c, i) => { if (longest[i] > 45) c.classList.add('long'); else if (i === 0 && longest[i] > 25) c.classList.add('mid'); });
  }
}
