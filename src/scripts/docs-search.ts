// Docs search: fetches /docs-search.json on first use and ranks pages by
// where the words appear (title, headings, description, text). Keyboard:
// / focuses the first box on the page, arrows move, Enter opens, Escape closes.
type Page = { url: string; title: string; description: string; headings: string[]; text: string };
let index: Promise<Page[]> | null = null;
const load = () => (index ??= fetch('/docs-search.json').then((r) => r.json()));

function rank(pages: Page[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out: { p: Page; score: number; where?: string }[] = [];
  for (const p of pages) {
    let score = 0;
    let where: string | undefined;
    const t = p.title.toLowerCase(), d = p.description.toLowerCase(), x = p.text.toLowerCase();
    for (const w of words) {
      let s = 0;
      if (t.includes(w)) s += 10;
      const h = p.headings.find((h) => h.toLowerCase().includes(w));
      if (h) { s += 5; where ??= h; }
      if (d.includes(w)) s += 3;
      if (x.includes(w)) s += 1;
      if (!s) { score = 0; break; }
      score += s;
    }
    if (score) out.push({ p, score, where });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 8);
}

export function docsSearch() {
  for (const root of document.querySelectorAll<HTMLElement>('[data-docs-search]')) {
    if (root.dataset.ready) continue;
    root.dataset.ready = '1';
    const input = root.querySelector('input')!;
    const list = root.querySelector('ul')!;
    const status = root.querySelector<HTMLElement>('[data-status]')!;
    let active = -1;
    const items = () => [...list.querySelectorAll<HTMLLIElement>('li')];
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
    const setActive = (i: number) => {
      const li = items();
      li.forEach((el, k) => el.setAttribute('aria-selected', String(k === i)));
      active = i;
      if (li[i]) { input.setAttribute('aria-activedescendant', li[i].id); li[i].scrollIntoView({ block: 'nearest' }); }
    };
    const show = async () => {
      const q = input.value.trim();
      if (!q) { close(); status.textContent = ''; return; }
      const res = rank(await load(), q);
      list.replaceChildren(...res.map((r, i) => {
        const li = document.createElement('li');
        li.id = `${list.id}-${i}`;
        li.setAttribute('role', 'option');
        const a = document.createElement('a');
        a.href = r.p.url;
        a.tabIndex = -1;
        const b = document.createElement('span'); b.className = 't'; b.textContent = r.p.title;
        const s = document.createElement('span'); s.className = 'd'; s.textContent = r.where ? `Section: ${r.where}` : r.p.description;
        a.append(b, s);
        li.append(a);
        li.addEventListener('mousedown', (e) => { e.preventDefault(); location.href = r.p.url; });
        return li;
      }));
      if (!res.length) {
        const li = document.createElement('li');
        li.className = 'none';
        li.textContent = 'No page matches. Try fewer words, or a command name like run.';
        list.append(li);
      }
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      status.textContent = res.length ? `${res.length} result${res.length === 1 ? '' : 's'}` : 'No results';
      setActive(-1);
    };
    input.addEventListener('input', show);
    input.addEventListener('focus', () => { load(); });
    input.addEventListener('blur', () => setTimeout(close, 150));
    input.addEventListener('keydown', (e) => {
      const li = items().filter((x) => x.getAttribute('role') === 'option');
      if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) show(); else setActive(Math.min(active + 1, li.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active - 1, 0)); }
      else if (e.key === 'Enter') {
        const target = li[active >= 0 ? active : 0]?.querySelector('a');
        if (target) { e.preventDefault(); location.href = target.href; }
      } else if (e.key === 'Escape') { if (!list.hidden) { e.preventDefault(); close(); } else input.value = ''; }
    });
  }
  if (!(window as any).__docsSlash) {
    (window as any).__docsSlash = true;
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return;
      const box = [...document.querySelectorAll<HTMLInputElement>('[data-docs-search] input')].find((i) => i.getClientRects().length > 0);
      if (box) { e.preventDefault(); box.focus(); }
    });
  }
}
