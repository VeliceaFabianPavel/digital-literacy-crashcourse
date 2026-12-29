import { blockText, cutRuns, joinRuns, ordered, type Block, type Doc, type Paragraph, type Point, type Run, type Span, type Table } from './doc.ts';

/* What the keyboard does in the word processor. Every function gives back the new text and the new place of the cursor. */

export interface Edit { doc: Doc; sel: Span }

export const caret = (block: number, offset: number): Span => ({ from: { block, offset }, to: { block, offset } });
export const isCaret = (sel: Span): boolean => sel.from.block === sel.to.block && sel.from.offset === sel.to.offset;

const lengthOf = (block: Block | undefined): number => (block?.kind === 'p' ? blockText(block).length : 0);
const withBlocks = (doc: Doc, blocks: Block[]): Doc => ({ ...doc, blocks });

/** Keeps a selection inside the text, for example after an undo. */
export function inside(doc: Doc, sel: Span | null): Span {
  const fit = ({ block, offset }: Point): Point => {
    const wanted = Math.min(block, doc.blocks.length - 1);
    const near = doc.blocks[wanted]?.kind === 'p' ? wanted : Math.max(0, doc.blocks.findIndex((b) => b.kind === 'p'));
    return { block: near, offset: Math.min(near === block ? offset : 0, lengthOf(doc.blocks[near])) };
  };
  return sel ? { from: fit(sel.from), to: fit(sel.to) } : caret(fit({ block: 0, offset: 0 }).block, 0);
}

export const wholeDoc = (doc: Doc): Span => {
  const last = doc.blocks.findLastIndex((b) => b.kind === 'p');
  return { from: { block: Math.max(0, doc.blocks.findIndex((b) => b.kind === 'p')), offset: 0 }, to: { block: last, offset: lengthOf(doc.blocks[last]) } };
};

export function removeSpan(doc: Doc, sel: Span): Edit {
  const { from, to } = ordered(sel);
  const first = doc.blocks[from.block];
  const last = doc.blocks[to.block];
  if (first?.kind !== 'p' || last?.kind !== 'p') return { doc, sel };
  const runs = joinRuns([...cutRuns(first.runs, 0, from.offset), ...cutRuns(last.runs, to.offset, lengthOf(last))]);
  return { doc: withBlocks(doc, [...doc.blocks.slice(0, from.block), { ...first, runs }, ...doc.blocks.slice(to.block + 1)]), sel: { from, to: from } };
}

/** Enter. An empty line of a list ends the list, and the line after a heading is normal text. */
export function splitLine(doc: Doc, sel: Span): Edit {
  const cleared = isCaret(sel) ? { doc, sel } : removeSpan(doc, sel);
  const { block, offset } = cleared.sel.from;
  const line = cleared.doc.blocks[block];
  if (line?.kind !== 'p') return cleared;
  const length = lengthOf(line);
  if (line.list && length === 0) {
    const { list: _list, ...plain } = line;
    return { doc: withBlocks(cleared.doc, cleared.doc.blocks.with(block, plain)), sel: cleared.sel };
  }
  const head: Paragraph = { ...line, runs: cutRuns(line.runs, 0, offset) };
  const tail: Paragraph = { ...line, style: offset === length ? 'normal' : line.style, runs: cutRuns(line.runs, offset, length) };
  return { doc: withBlocks(cleared.doc, cleared.doc.blocks.toSpliced(block, 1, head, tail)), sel: caret(block + 1, 0) };
}

/** Typed or pasted text. It takes the look of the letter before it, or the look that he chose for the next letters. */
export function insertText(doc: Doc, sel: Span, text: string, look?: Partial<Run>): Edit {
  let now: Edit = isCaret(sel) ? { doc, sel } : removeSpan(doc, sel);
  text.replaceAll('\r', '').split('\n').forEach((part, i) => {
    if (i > 0) now = splitLine(now.doc, now.sel);
    const { block, offset } = now.sel.from;
    const line = now.doc.blocks[block];
    if (line?.kind !== 'p' || !part) return;
    const { text: _text, comment: _comment, ...near } = cutRuns(line.runs, Math.max(0, offset - 1), Math.max(1, offset))[0] ?? { text: '' };
    const runs = joinRuns([...cutRuns(line.runs, 0, offset), { ...near, ...look, text: part }, ...cutRuns(line.runs, offset, lengthOf(line))]);
    now = { doc: withBlocks(now.doc, now.doc.blocks.with(block, { ...line, runs })), sel: caret(block, offset + part.length) };
  });
  return now;
}

const wordStart = (text: string, at: number): number => at - (/(\S+\s*|\s+)$/.exec(text.slice(0, at))?.[0].length ?? 0);
const wordEnd = (text: string, at: number): number => at + (/^(\s*\S+|\s+)/.exec(text.slice(at))?.[0].length ?? 0);

export function backspace(doc: Doc, sel: Span, word = false): Edit {
  if (!isCaret(sel)) return removeSpan(doc, sel);
  const { block, offset } = sel.from;
  const line = doc.blocks[block];
  if (line?.kind !== 'p') return { doc, sel };
  if (offset > 0) return removeSpan(doc, { from: { block, offset: word ? wordStart(blockText(line), offset) : offset - 1 }, to: sel.from });
  if (line.list) {
    const { list: _list, ...plain } = line;
    return { doc: withBlocks(doc, doc.blocks.with(block, plain)), sel };
  }
  const before = doc.blocks[block - 1];
  if (!before || before.kind === 'table') return { doc, sel };
  if (before.kind !== 'p') return { doc: withBlocks(doc, doc.blocks.toSpliced(block - 1, 1)), sel: caret(block - 1, 0) };
  if (lengthOf(before) === 0) return { doc: withBlocks(doc, doc.blocks.toSpliced(block - 1, 1)), sel: caret(block - 1, 0) };
  return removeSpan(doc, { from: { block: block - 1, offset: lengthOf(before) }, to: sel.from });
}

export function deleteNext(doc: Doc, sel: Span, word = false): Edit {
  if (!isCaret(sel)) return removeSpan(doc, sel);
  const { block, offset } = sel.from;
  const length = lengthOf(doc.blocks[block]);
  if (offset < length) return removeSpan(doc, { from: sel.from, to: { block, offset: word ? wordEnd(blockText(doc.blocks[block] as Block), offset) : offset + 1 } });
  const next = doc.blocks[block + 1];
  if (!next || next.kind === 'table') return { doc, sel };
  if (next.kind !== 'p') return { doc: withBlocks(doc, doc.blocks.toSpliced(block + 1, 1)), sel };
  return removeSpan(doc, { from: sel.from, to: { block: block + 1, offset: 0 } });
}

/** The selected words, with a line end between paragraphs. */
export function selectedText(doc: Doc, sel: Span): string {
  const { from, to } = ordered(sel);
  return doc.blocks.slice(from.block, to.block + 1).map((b, i) => {
    const text = blockText(b);
    const start = i === 0 ? from.offset : 0;
    return b.kind === 'p' ? text.slice(start, i + from.block === to.block ? to.offset : text.length) : text;
  }).join('\n');
}

/** The look of the selected words, for the buttons that show if bold is on. */
export function lookAt(doc: Doc, sel: Span): { paragraph: Paragraph | null; run: Omit<Run, 'text'> } {
  const { from, to } = ordered(sel);
  const paragraph = doc.blocks[from.block];
  if (paragraph?.kind !== 'p') return { paragraph: null, run: {} };
  const start = isCaret(sel) ? Math.max(0, from.offset - 1) : from.offset;
  const end = isCaret(sel) ? Math.max(1, from.offset) : from.block === to.block ? to.offset : lengthOf(paragraph);
  return { paragraph, run: cutRuns(paragraph.runs, start, end)[0] ?? {} };
}

/* Tables */

export const emptyTable = (cols: number, rows: number): Table => ({ kind: 'table', header: true, rows: Array.from({ length: rows }, () => Array.from({ length: cols }, () => '')) });

const changeTable = (doc: Doc, block: number, change: (rows: string[][]) => string[][]): Doc =>
  withBlocks(doc, doc.blocks.map((b, i) => (i === block && b.kind === 'table' ? { ...b, rows: change(b.rows) } : b)));

export const setTableCell = (doc: Doc, block: number, row: number, col: number, text: string): Doc =>
  changeTable(doc, block, (rows) => rows.map((line, r) => (r === row ? line.with(col, text) : line)));

export const addTableRow = (doc: Doc, block: number, after: number): Doc =>
  changeTable(doc, block, (rows) => rows.toSpliced(after + 1, 0, (rows[0] ?? []).map(() => '')));

/** Deletes a row. The last row takes the table with it. */
export function deleteTableRow(doc: Doc, block: number, row: number): Doc {
  const table = doc.blocks[block];
  if (table?.kind !== 'table') return doc;
  return table.rows.length === 1 ? withBlocks(doc, doc.blocks.toSpliced(block, 1)) : changeTable(doc, block, (rows) => rows.toSpliced(row, 1));
}
