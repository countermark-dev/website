// /llms.txt: the docs index for coding agents, in the docs menu's order.
// Each line: - [Title](https://countermark.sh/docs/page.md): description.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { sidebar } from '../docs-sidebar.mjs';

export const GET: APIRoute = async () => {
  const docs = new Map((await getCollection('docs')).map((e) => [e.id, e]));
  const line = (slug: string, label: string) => {
    const e = docs.get(slug);
    const desc = e?.data.description ? `: ${e.data.description}` : '';
    return `- [${label}](https://countermark.sh/${slug}.md)${desc}`;
  };
  const out = [
    '# Countermark docs',
    '',
    '> Countermark tests data agents: it asks your agent questions and checks each answer against your own sources of truth. A free, open-source CLI for macOS, Linux and Windows. Every page is also served as Markdown at its URL plus .md.',
    '',
  ];
  const walk = (items: any[], depth: number) => {
    for (const it of items) {
      if (it.items) {
        out.push('', `${'#'.repeat(depth)} ${it.label}`);
        walk(it.items, depth + 1);
      } else if (it.slug) out.push(line(it.slug, it.label));
      else if (it.link) out.push(`- [${it.label}](https://countermark.sh${it.link})`);
    }
  };
  walk(sidebar as any[], 2);
  return new Response(out.join('\n').replace(/\n{3,}/g, '\n\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
