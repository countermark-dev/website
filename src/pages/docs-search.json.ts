// The docs search index: every page's title, description, headings and the
// start of its text, built with the site. src/scripts/docs-search.ts reads it.
// No third-party service and no WebAssembly, so the docs keep the site's
// strict Content-Security-Policy.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { fillFacts, mdxFacts } from '../data/facts';

const plain = (s: string) =>
  s
    .replace(/^import .*$/gm, '')
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```\w*/g, ' '))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>|]+/g, ' ')
    .replace(/(^|\s)[:-]+(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const GET: APIRoute = async () => {
  const docs = await getCollection('docs');
  const pages = docs.map((e) => {
    const body = fillFacts(mdxFacts(String(e.body ?? '')), e.id);
    const headings = [...body.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1].replace(/[`*]/g, ''));
    return { url: `/${e.id}`.replace(/\/index$/, ''), title: e.data.title, description: e.data.description ?? '', headings, text: plain(body).slice(0, 4000) };
  });
  return new Response(JSON.stringify(pages), { headers: { 'Content-Type': 'application/json' } });
};
