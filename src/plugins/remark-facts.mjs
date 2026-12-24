// Fills {{facts.some.key}} in the Markdown docs with the value from
// src/data/facts.ts, in text, link addresses and link titles. A key that
// isn't there fails the build.
import { fillFacts } from '../data/facts.ts';

export default function remarkFacts() {
  return (tree, file) => {
    const where = file?.path ?? 'a Markdown page';
    const visit = (node) => {
      if ((node.type === 'text' || node.type === 'inlineCode' || node.type === 'html') && typeof node.value === 'string' && node.value.includes('{{')) {
        node.value = fillFacts(node.value, where);
      }
      if (node.type === 'link') {
        if (node.url?.includes('{{') || node.url?.includes('%7B%7B')) node.url = fillFacts(node.url.replace(/%7B/gi, '{').replace(/%7D/gi, '}'), where);
        if (node.title?.includes('{{')) node.title = fillFacts(node.title, where);
      }
      for (const c of node.children ?? []) visit(c);
    };
    visit(tree);
  };
}
