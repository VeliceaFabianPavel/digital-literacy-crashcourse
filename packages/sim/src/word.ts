import { addComment, insertBlock, resolveComment, type Doc, type Span } from './doc.ts';
import type { Pc, WordData } from './pc.ts';
import { save } from './saving.ts';
import { snipImage } from './snip.ts';
import { caret, insertText, inside, isCaret, removeSpan, selectedText, type Edit } from './typing.ts';
import { win } from './windows.ts';

/* The word processor window: every change goes through here, so that Undo always works. */

const UNDO_STEPS = 60;

const wordOf = (pc: Pc, id: string): WordData | undefined => {
  const w = win(pc, id);
  return w?.app === 'word' ? w.data : undefined;
};

/** Changes the text. With `goesOn`, the change belongs to the one before it, as letters of one word do. */
export function editWord(pc: Pc, id: string, make: (doc: Doc, sel: Span) => Edit, goesOn = false): void {
  const d = wordOf(pc, id);
  if (!d) return;
  const old = d.doc;
  const next = make(old, inside(old, d.sel));
  d.sel = next.sel;
  if (next.doc === old) return;
  if (!goesOn || !d.undo.length) d.undo = [...d.undo.slice(1 - UNDO_STEPS), old];
  d.redo = [];
  d.doc = next.doc;
}

/** A change that leaves the selection where it is. */
export const changeWord = (pc: Pc, id: string, make: (doc: Doc, sel: Span) => Doc): void => editWord(pc, id, (doc, sel) => ({ doc: make(doc, sel), sel }));

export function undoWord(pc: Pc, id: string, way: 'undo' | 'redo'): void {
  const d = wordOf(pc, id);
  const back = d?.[way].pop();
  if (!d || !back) return;
  d[way === 'undo' ? 'redo' : 'undo'].push(d.doc);
  d.doc = back;
  d.sel = inside(back, d.sel);
}

export function comment(pc: Pc, id: string, text: string): void {
  if (text.trim()) changeWord(pc, id, (doc, sel) => (isCaret(sel) ? doc : addComment(doc, sel, pc.user, text.trim())));
}
export const settleComment = (pc: Pc, id: string, which: string): void => changeWord(pc, id, (doc) => resolveComment(doc, which));

export function restoreVersion(pc: Pc, id: string, index: number): void {
  const file = wordOf(pc, id)?.file;
  const version = file ? pc.versions[file]?.[index] : undefined;
  if (!version) return;
  changeWord(pc, id, () => version.doc);
  save(pc, id);
}

export function copyWords(pc: Pc, id: string): void {
  const d = wordOf(pc, id);
  if (d?.sel && !isCaret(d.sel)) pc.clipboard = { kind: 'text', text: selectedText(d.doc, d.sel) };
}
export function cutWords(pc: Pc, id: string): void {
  copyWords(pc, id);
  editWord(pc, id, removeSpan);
}
/** Insert > Pictures. The cursor goes to the line under the picture. */
export function insertPicture(pc: Pc, id: string, { image, alt }: { image: string; alt: string }): void {
  editWord(pc, id, (doc, sel) => ({ doc: insertBlock(doc, sel.from, { kind: 'picture', image, alt }), sel: caret(sel.from.block + (sel.from.offset > 0 ? 2 : 1), 0) }));
}
export const removeBlock = (pc: Pc, id: string, block: number): void => editWord(pc, id, (doc) => ({ doc: { ...doc, blocks: doc.blocks.toSpliced(block, 1) }, sel: caret(Math.max(0, block - 1), 0) }));

export function pasteWords(pc: Pc, id: string): void {
  const { clipboard } = pc;
  if (clipboard?.kind === 'snip') insertPicture(pc, id, snipImage(clipboard.snip));
  const text = clipboard?.kind === 'text' || clipboard?.kind === 'cells' ? clipboard.text : '';
  if (text) editWord(pc, id, (doc, sel) => insertText(doc, sel, text));
}
