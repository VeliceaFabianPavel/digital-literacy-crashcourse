export type ParaStyle = 'normal' | 'title' | 'h1' | 'h2';
export type Align = 'left' | 'center' | 'right';
export type ListKind = 'bullet' | 'number';

export interface Run {
  text: string;
  b?: boolean;
  i?: boolean;
  u?: boolean;
  size?: number;
  comment?: string;
}

export interface Paragraph {
  kind: 'p';
  style: ParaStyle;
  runs: Run[];
  list?: ListKind;
  align?: Align;
}
export interface Table {
  kind: 'table';
  rows: string[][];
  header: boolean;
}
export interface PageBreak {
  kind: 'break';
}
export interface Picture {
  kind: 'picture';
  image: string;
  alt: string;
}
export type Block = Paragraph | Table | PageBreak | Picture;

export interface Comment {
  id: string;
  author: string;
  text: string;
  resolved: boolean;
}

export interface Doc {
  blocks: Block[];
  comments: Comment[];
}

/** A place in the document: block number and character number inside the block. */
export interface Point {
  block: number;
  offset: number;
}
export interface Span {
  from: Point;
  to: Point;
}

export const para = (text: string, style: ParaStyle = 'normal', extra: Partial<Paragraph> = {}): Paragraph => ({
  kind: 'p',
  style,
  runs: text ? [{ text }] : [],
  ...extra,
});

export const docOf = (blocks: Block[]): Doc => ({ blocks, comments: [] });

export const blockText = (block: Block): string =>
  block.kind === 'p' ? block.runs.map((r) => r.text).join('') : block.kind === 'table' ? block.rows.flat().join(' ') : '';

export const docText = (doc: Doc): string => doc.blocks.map(blockText).join('\n');

export const headings = (doc: Doc): { style: ParaStyle; text: string }[] =>
  doc.blocks.flatMap((b) => (b.kind === 'p' && b.style !== 'normal' ? [{ style: b.style, text: blockText(b) }] : []));

export const wordCount = (doc: Doc): number => docText(doc).split(/\s+/).filter((w) => /\w/.test(w)).length;

export function ordered(span: Span): Span {
  const { from, to } = span;
  const back = from.block > to.block || (from.block === to.block && from.offset > to.offset);
  return back ? { from: to, to: from } : span;
}

const sameLook = (a: Run, b: Run) =>
  !a.b === !b.b && !a.i === !b.i && !a.u === !b.u && a.size === b.size && a.comment === b.comment;

export function joinRuns(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const run of runs) {
    const last = out.at(-1);
    if (!run.text) continue;
    if (last && sameLook(last, run)) out[out.length - 1] = { ...last, text: last.text + run.text };
    else out.push(run);
  }
  return out;
}

export function cutRuns(runs: Run[], from: number, to: number): Run[] {
  let at = 0;
  return runs.flatMap((run) => {
    const start = Math.max(0, from - at);
    const end = Math.min(run.text.length, to - at);
    at += run.text.length;
    return end > start ? [{ ...run, text: run.text.slice(start, end) }] : [];
  });
}

/** The part of each paragraph that the selection covers. */
function covered(doc: Doc, span: Span): { index: number; from: number; to: number }[] {
  const { from, to } = ordered(span);
  const parts: { index: number; from: number; to: number }[] = [];
  for (let index = from.block; index <= to.block; index += 1) {
    const block = doc.blocks[index];
    if (block?.kind !== 'p') continue;
    const length = blockText(block).length;
    parts.push({ index, from: index === from.block ? from.offset : 0, to: index === to.block ? to.offset : length });
  }
  return parts;
}

export function eachParagraph(doc: Doc, span: Span, change: (p: Paragraph) => Paragraph): Doc {
  const touched = new Set(covered(doc, span).map((c) => c.index));
  return { ...doc, blocks: doc.blocks.map((b, i) => (touched.has(i) && b.kind === 'p' ? change(b) : b)) };
}

export const setStyle = (doc: Doc, span: Span, style: ParaStyle): Doc =>
  eachParagraph(doc, span, (p) => ({ ...p, style, runs: p.runs.map(({ size: _size, ...run }) => run) }));

export const setAlign = (doc: Doc, span: Span, align: Align): Doc => eachParagraph(doc, span, (p) => ({ ...p, align }));

export function toggleList(doc: Doc, span: Span, list: ListKind): Doc {
  const parts = covered(doc, span).map((c) => doc.blocks[c.index]);
  const on = parts.every((b) => b?.kind === 'p' && b.list === list);
  return eachParagraph(doc, span, ({ list: _list, ...p }) => (on ? p : { ...p, list }));
}

export type Mark = 'b' | 'i' | 'u';

export function toggleMark(doc: Doc, span: Span, mark: Mark): Doc {
  const parts = covered(doc, span).filter((c) => c.to > c.from);
  const on = parts.every((c) => {
    const block = doc.blocks[c.index];
    return block?.kind === 'p' && cutRuns(block.runs, c.from, c.to).every((r) => r[mark]);
  });
  return changeRuns(doc, span, (run) => ({ ...run, [mark]: !on }));
}

export function changeRuns(doc: Doc, span: Span, change: (run: Run) => Run): Doc {
  const blocks = [...doc.blocks];
  for (const c of covered(doc, span)) {
    const block = blocks[c.index];
    if (block?.kind !== 'p') continue;
    const length = blockText(block).length;
    const runs = [
      ...cutRuns(block.runs, 0, c.from),
      ...cutRuns(block.runs, c.from, c.to).map(change),
      ...cutRuns(block.runs, c.to, length),
    ];
    blocks[c.index] = { ...block, runs: joinRuns(runs) };
  }
  return { ...doc, blocks };
}

export function replaceText(doc: Doc, block: number, from: number, to: number, text: string): Doc {
  return {
    ...doc,
    blocks: doc.blocks.map((b, i) => {
      if (i !== block || b.kind !== 'p') return b;
      const look = cutRuns(b.runs, from, to)[0] ?? { text: '' };
      const runs = [...cutRuns(b.runs, 0, from), { ...look, text }, ...cutRuns(b.runs, to, blockText(b).length)];
      return { ...b, runs: joinRuns(runs) };
    }),
  };
}

export function insertBlock(doc: Doc, after: Point, block: Block): Doc {
  const at = doc.blocks[after.block];
  const blocks = [...doc.blocks];
  if (at?.kind !== 'p') blocks.splice(after.block + 1, 0, block);
  else {
    const length = blockText(at).length;
    const head: Block = { ...at, runs: cutRuns(at.runs, 0, after.offset) };
    const tail: Block = { ...at, runs: cutRuns(at.runs, after.offset, length) };
    const keepHead = after.offset > 0 ? [head] : [];
    blocks.splice(after.block, 1, ...keepHead, block, tail);
  }
  return { ...doc, blocks };
}

export function addComment(doc: Doc, span: Span, author: string, text: string): Doc {
  const id = `c${doc.comments.length + 1}`;
  const marked = changeRuns(doc, span, (run) => ({ ...run, comment: id }));
  return { ...marked, comments: [...doc.comments, { id, author, text, resolved: false }] };
}

export const resolveComment = (doc: Doc, id: string): Doc => ({
  ...doc,
  comments: doc.comments.map((c) => (c.id === id ? { ...c, resolved: true } : c)),
});

/** Common misspellings and their corrections. The word processor underlines only these. */
export const MISSPELLINGS: Record<string, string> = {
  recieve: 'receive', recieved: 'received', adress: 'address', wich: 'which', becuase: 'because', becouse: 'because',
  seperate: 'separate', definately: 'definitely', tommorow: 'tomorrow', tomorow: 'tomorrow', delivary: 'delivery',
  delivry: 'delivery', quantaty: 'quantity', acount: 'account', invoce: 'invoice', invioce: 'invoice', thier: 'their',
  teh: 'the', adn: 'and', untill: 'until', occured: 'occurred', begining: 'beginning', beleive: 'believe',
  buisness: 'business', calender: 'calendar', comming: 'coming', diferent: 'different', enviroment: 'environment',
  experiance: 'experience', goverment: 'government', happend: 'happened', immediatly: 'immediately',
  knowlege: 'knowledge', libary: 'library', neccessary: 'necessary', necesary: 'necessary', ocasion: 'occasion',
  payed: 'paid', posible: 'possible', prefered: 'preferred', prodcut: 'product', prodcuts: 'products',
  recomend: 'recommend', refered: 'referred', reponse: 'response', responsability: 'responsibility',
  sincerly: 'sincerely', succesful: 'successful', suprise: 'surprise', truely: 'truly', usefull: 'useful',
  wenesday: 'Wednesday', wensday: 'Wednesday', writting: 'writing', custumer: 'customer',
  custumers: 'customers', orderd: 'ordered', shedule: 'schedule', schedual: 'schedule', managment: 'management',
  excelent: 'excellent', availible: 'available', avaliable: 'available', confrim: 'confirm',
  discription: 'description', greatful: 'grateful', erlier: 'earlier', informations: 'information', oportunity: 'opportunity',
  packege: 'package', packeges: 'packages', regrads: 'regards', reguards: 'regards', somthing: 'something',
  thankyou: 'thank you', warehosue: 'warehouse', warehouze: 'warehouse',
};

export interface Typo {
  block: number;
  from: number;
  to: number;
  word: string;
  fix: string;
}

export function typosIn(text: string): Omit<Typo, 'block'>[] {
  return [...text.matchAll(/[A-Za-z']+/g)].flatMap((m) => {
    const fix = MISSPELLINGS[m[0].toLowerCase()];
    if (!fix) return [];
    const capital = m[0][0] !== m[0][0]?.toLowerCase();
    const word = capital ? fix[0]?.toUpperCase() + fix.slice(1) : fix;
    return [{ from: m.index, to: m.index + m[0].length, word: m[0], fix: word }];
  });
}

export const typos = (doc: Doc): Typo[] =>
  doc.blocks.flatMap((b, block) => (b.kind === 'p' ? typosIn(blockText(b)).map((t) => ({ block, ...t })) : []));
