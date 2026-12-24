// What a reader sees in a built page, for the copy checks
// (check-placeholders.mjs, check-facts.mjs).

const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Decodes HTML entities in one pass, so "&amp;lt;" stays "&lt;". */
export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n >= 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return named[e.toLowerCase()] ?? m;
  });
}

/** The page without its scripts and styles (any spacing or attributes in
 * the tags), then without its tags. */
export function stripTags(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\b[^>]*>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ');
}

/** Visible text: decoded, curly apostrophes made straight, spaces collapsed. */
export function textOf(html) {
  return decodeEntities(stripTags(html)).replace(/[‘’ʼ]/g, "'").replace(/\s+/g, ' ');
}
