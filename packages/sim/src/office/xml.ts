/** A small XML reader for files that come from outside. It ignores DOCTYPE and custom entities, so a file cannot make it load or expand anything. */
export interface Xml {
  name: string;
  attrs: Record<string, string>;
  children: (Xml | string)[];
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

const decode = (text: string): string =>
  text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, code: string) => {
    if (code[0] !== '#') return ENTITIES[code] ?? all;
    const n = code[1]?.toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number(code.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  });

export const encode = (text: string): string =>
  text
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c)
    // biome-ignore lint/suspicious/noControlCharactersInRegex: XML 1.0 forbids these characters
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

const MAX_DEPTH = 200;

export function parseXml(source: string): Xml {
  const root: Xml = { name: '', attrs: {}, children: [] };
  const stack = [root];
  const pattern = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<[?!][^>]*>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=>/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const m of source.matchAll(pattern)) {
    const top = stack.at(-1) as Xml;
    if (m[6] !== undefined) top.children.push(decode(m[6]));
    else if (m[1] !== undefined) top.children.push(m[1]);
    else if (m[2] !== undefined) {
      if (stack.length > 1) stack.pop();
    } else if (m[3] !== undefined) {
      const attrs: Record<string, string> = {};
      for (const a of (m[4] ?? '').matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) attrs[a[1] ?? ''] = decode(a[2] ?? a[3] ?? '');
      const node: Xml = { name: m[3], attrs, children: [] };
      top.children.push(node);
      if (!m[5]) {
        if (stack.length > MAX_DEPTH) throw new Error('The file is nested too deeply.');
        stack.push(node);
      }
    }
  }
  return root;
}

export const elements = (node: Xml): Xml[] => node.children.filter((c): c is Xml => typeof c !== 'string');
export const child = (node: Xml | undefined, name: string): Xml | undefined => node && elements(node).find((c) => c.name === name);
export const all = (node: Xml, name: string): Xml[] =>
  elements(node).flatMap((c) => (c.name === name ? [c, ...all(c, name)] : all(c, name)));
export const textOf = (node: Xml | undefined): string => (node ? node.children.map((c) => (typeof c === 'string' ? c : textOf(c))).join('') : '');
