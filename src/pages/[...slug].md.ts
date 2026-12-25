// Every docs page as Markdown, at its own URL plus .md (/docs/fabric.md), for
// "Copy page as Markdown" and for coding agents. /llms.txt lists them.
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import platformsData from '../data/platforms.json';
import release from '../data/release.json';
import { fillFacts, mdxFacts } from '../data/facts';

export const getStaticPaths: GetStaticPaths = async () => {
  const docs = await getCollection('docs');
  return docs.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
};

export const GET: APIRoute = ({ props }) => {
  const { entry } = props as any;
  const d = entry.data;
  const p = d.platform ? platformsData.platforms.find((x: any) => x.id === d.platform) : undefined;
  const head = [`# ${d.title}`, ''];
  if (d.description) head.push(d.description, '');
  if (p) {
    head.push(`Release stage: ${(platformsData.stages as any)[p.stage].name}`);
    if (p.limitations) head.push(`Limitations: ${p.limitations}`);
  }
  head.push(`Written for Countermark ${release.version}. Source: https://countermark.sh/${entry.id}`, '');
  // MDX imports and component tags aren't useful in plain Markdown.
  const body = fillFacts(mdxFacts(String(entry.body ?? '')), entry.id)
    .replace(/^import .*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return new Response(head.join('\n') + '\n' + body + '\n', { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
