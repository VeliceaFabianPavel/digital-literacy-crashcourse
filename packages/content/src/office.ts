import { activeSheet, blockText, calculate, docText, openPath, shownIn, todaySerial, winOf, type Block, type Doc, type Pc } from '@lumen/sim';
import { problemIn, readerOf, type Look, type Reader, type Wanted } from './sheetcheck.ts';
import { at, press } from './steps.ts';
import type { Step } from './types.ts';

/* What the tasks ask about documents and spreadsheets */

/** Opens a file in a large window, so that a task can begin in the middle of the work. */
export function openLarge(pc: Pc, path: string): void {
  openPath(pc, path);
  const w = pc.windows.at(-1);
  if (w) w.state = 'max';
}

/** The document as it stands on the screen, or else as it is saved. */
export function docOfFile(pc: Pc, path: string): Doc | undefined {
  const node = at(pc, path);
  const open = pc.windows.find((w) => w.app === 'word' && w.data.file !== null && w.data.file === node?.id);
  return open?.app === 'word' ? open.data.doc : savedDoc(pc, path);
}
export function savedDoc(pc: Pc, path: string): Doc | undefined {
  const content = at(pc, path)?.content;
  return content?.type === 'doc' || content?.type === 'pdf' ? content.doc : undefined;
}
export const isSaved = (pc: Pc, path: string): boolean => docOfFile(pc, path) === savedDoc(pc, path);
export const saved = (path: string) => (pc: Pc): boolean => Boolean(at(pc, path)) && isSaved(pc, path);
export const save = (path: string, say = 'Press Ctrl and S. The file is saved.'): Step => press('Ctrl+S', say, saved(path));
export const NOT_SAVED = 'Everything on the screen is right, but the file is not saved yet. Press Ctrl+S.';

type Paragraph = Extract<Block, { kind: 'p' }>;
export const lines = (doc: Doc | undefined): Paragraph[] => (doc?.blocks ?? []).filter((b): b is Paragraph => b.kind === 'p');
export const line = (doc: Doc | undefined, start: string): Paragraph | undefined => lines(doc).find((p) => blockText(p).trim().startsWith(start));
export const textOf = (doc: Doc | undefined): string => (doc ? docText(doc) : '');
export const styleOf = (doc: Doc | undefined, start: string) => line(doc, start)?.style;
/** Bold or large letters look like a heading, but the program does not know that it is one. */
export const looksLikeHeading = (p: Paragraph | undefined): boolean => Boolean(p?.style === 'normal' && p.runs.some((r) => r.b || (r.size ?? 11) > 12));
export const tables = (doc: Doc | undefined) => (doc?.blocks ?? []).filter((b): b is Extract<Block, { kind: 'table' }> => b.kind === 'table');

export function pdfs(pc: Pc): { name: string; parent: string | null; doc: Doc }[] {
  return Object.values(pc.fs.nodes).flatMap((n) => (n.content?.type === 'pdf' ? [{ name: n.name, parent: n.parent, doc: n.content.doc }] : []));
}

/** The spreadsheet as it stands on the screen, or else as it is saved. */
function readerFor(pc: Pc, path: string): Reader | null {
  const node = at(pc, path);
  const open = pc.windows.find((w) => w.app === 'sheet' && w.data.file !== null && w.data.file === node?.id);
  if (open?.app === 'sheet') return readerOf(open.data.book, open.data.sheet, todaySerial(pc.now));
  return node?.content?.type === 'sheet' ? readerOf(node.content.book, 0, todaySerial(pc.now)) : null;
}
export const look = (pc: Pc, path: string): Look | null => readerFor(pc, path)?.() ?? null;
export const sheetSaved = (pc: Pc, path: string): boolean => {
  const node = at(pc, path);
  const open = pc.windows.find((w) => w.app === 'sheet' && w.data.file !== null && w.data.file === node?.id);
  return !open || (open.app === 'sheet' && node?.content?.type === 'sheet' && open.data.book === node.content.book && !open.data.editing);
};

export function checkCells(pc: Pc, path: string, wanted: Wanted[]): string | null {
  const reader = readerFor(pc, path);
  return reader ? problemIn(reader, wanted) : 'The spreadsheet is not there any more. Click "Start again".';
}

export const sheetOpen = (pc: Pc) => winOf(pc, 'sheet')?.data;
export const wordOpen = (pc: Pc) => winOf(pc, 'word')?.data;
/** The result that a cell on the screen has right now, for the steps of a guide. */
export function cellShows(pc: Pc, cell: string): string {
  const d = sheetOpen(pc);
  return d && !d.editing ? shownIn(calculate(d.book, todaySerial(pc.now)), activeSheet(d))(cell) : '';
}
