import { docOf, docText, para, type Doc } from './doc.ts';
import { childByName, createFile, splitName, writeFile, type FileContent, type FsNode } from './fs.ts';
import { note, notify, PDF_PRINTER, type Dialog, type Pc, type Scope, type Win } from './pc.ts';
import { readRecipients } from './mail.ts';
import { calculate } from './sheet/calc.ts';
import { todaySerial, usedCells } from './sheet/edit.ts';
import { cellName } from './sheet/refs.ts';
import { formatValue } from './sheet/values.ts';
import type { Book } from './sheet/book.ts';
import { shotName, snipImage } from './snip.ts';
import { closeWindow, titleOf, win } from './windows.ts';
import { commitEntry } from './workbook.ts';

const EXT: Partial<Record<Win['app'], string>> = { notepad: 'txt', word: 'docx', sheet: 'xlsx', snip: 'png' };

/** A printed page of a spreadsheet: every filled cell, as the screen shows it. */
function sheetToDoc(book: Book, index: number, today: number): Doc {
  const sheet = book.sheets[index];
  if (!sheet) return docOf([]);
  const results = calculate(book, today);
  const used = usedCells(sheet);
  if (!used.length) return docOf([]);
  const cols = Math.max(...used.map((c) => c.col)) + 1;
  const rows = Math.max(...used.map((c) => c.row)) + 1;
  const shown = (col: number, row: number) => {
    const name = cellName({ col, row });
    return formatValue(results.value(sheet.name, name), sheet.cells[name]?.format);
  };
  return docOf([{ kind: 'table', header: true, rows: Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => shown(c, r))) }]);
}

function contentOf(pc: Pc, w: Win): FileContent | null {
  if (w.app === 'notepad') return { type: 'text', text: w.data.text };
  if (w.app === 'word') return { type: 'doc', doc: w.data.doc };
  if (w.app === 'sheet') return { type: 'sheet', book: w.data.book };
  if (w.app === 'snip' && w.data.image) return snipImage(w.data.image);
  const node = 'file' in w.data && w.data.file ? pc.fs.nodes[w.data.file] : undefined;
  return node?.content ?? null;
}

/** What comes out of the printer, or goes into a PDF. */
export function pagesOf(pc: Pc, w: Win): Doc {
  if (w.app === 'sheet') return sheetToDoc(w.data.book, w.data.sheet, todaySerial(pc.now));
  const content = contentOf(pc, w);
  if (content?.type === 'doc' || content?.type === 'pdf') return content.doc;
  if (content?.type === 'text') return docOf(content.text.split('\n').map((line) => para(line)));
  if (content?.type === 'image') return docOf([{ kind: 'picture', image: content.image, alt: content.alt }]);
  return docOf([]);
}

const fileName = (pc: Pc, w: Win): string => {
  const node = 'file' in w.data && w.data.file ? pc.fs.nodes[w.data.file] : undefined;
  if (node) return splitName(node.name).base;
  if (w.app === 'snip') return shotName(pc);
  return w.app === 'sheet' ? 'Book1' : w.app === 'notepad' ? 'Untitled' : w.app === 'word' ? suggestedName(w.data.doc) : titleOf(pc, w);
};

/** Word suggests the first line of the document as its name. */
const suggestedName = (doc: Doc): string => docText(doc).split('\n').find((l) => l.trim())?.replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 40) || 'Document1';

export function askSaveAs(pc: Pc, id: string, type: 'same' | 'pdf' = 'same'): void {
  const w = win(pc, id);
  if (!w || (w.app === 'sheet' && !commitEntry(pc, id))) return;
  const node = 'file' in w.data && w.data.file ? pc.fs.nodes[w.data.file] : undefined;
  const folder = node?.parent && node.parent !== 'bin' ? node.parent : w.app === 'snip' ? 'pictures' : 'documents';
  pc.dialog = { kind: 'save-as', win: id, name: fileName(pc, w), folder, type, replace: false };
}

function markSaved(pc: Pc, w: Win, node: FsNode): void {
  if (w.app === 'notepad') Object.assign(w.data, { file: node.id, saved: w.data.text });
  if (w.app === 'word') {
    Object.assign(w.data, { file: node.id, saved: w.data.doc });
    const versions = pc.versions[node.id] ?? [];
    pc.versions[node.id] = [...versions, { at: pc.now, by: pc.user, doc: w.data.doc }];
  }
  if (w.app === 'sheet') Object.assign(w.data, { file: node.id, saved: w.data.book });
}

/** Ctrl+S. A new document asks for a name and a folder first. */
export function save(pc: Pc, id: string): void {
  const w = win(pc, id);
  if (!w || (w.app === 'sheet' && !commitEntry(pc, id))) return;
  const node = 'file' in w.data && w.data.file ? pc.fs.nodes[w.data.file] : undefined;
  const content = contentOf(pc, w);
  if (!content || w.app === 'viewer') return;
  // The first save of a document that was there before keeps the old text as a version too.
  if (node && w.app === 'word' && !pc.versions[node.id]) pc.versions[node.id] = [{ at: node.modified, by: pc.user, doc: w.data.saved }];
  if (!node?.parent) askSaveAs(pc, id);
  else markSaved(pc, w, writeFile(pc.fs, node.parent, node.name, content, pc.now));
}

export const saveName = (w: Win | undefined, d: Extract<Dialog, { kind: 'save-as' }>): string => {
  const ext = d.type === 'pdf' ? 'pdf' : (w && EXT[w.app]) || 'pdf';
  const typed = d.name.trim();
  return typed.toLowerCase().endsWith(`.${ext}`) ? typed : `${typed}.${ext}`;
};

/** The Save button in "Save as". Returns false when the dialog stays open. */
export function finishSaveAs(pc: Pc): boolean {
  const d = pc.dialog;
  if (d?.kind !== 'save-as') return false;
  const w = win(pc, d.win);
  if (!w || !d.name.trim() || /[\\/:*?"<>|]/.test(d.name)) return false;
  const name = saveName(w, d);
  if (childByName(pc.fs, d.folder, name) && !d.replace) {
    d.replace = true;
    return false;
  }
  const content: FileContent | null = d.type === 'pdf' ? { type: 'pdf', doc: pagesOf(pc, w) } : contentOf(pc, w);
  if (!content) return false;
  const node = writeFile(pc.fs, d.folder, name, content, pc.now);
  if (d.type === 'same') markSaved(pc, w, node);
  pc.dialog = null;
  if (d.close) closeWindow(pc, w.id);
  return true;
}

/** "Do you want to save changes?" */
export function answerUnsaved(pc: Pc, answer: 'save' | 'discard' | 'cancel'): void {
  if (pc.dialog?.kind !== 'unsaved') return;
  const id = pc.dialog.win;
  pc.dialog = null;
  if (answer === 'discard') {
    note(pc, 'discarded-changes');
    closeWindow(pc, id);
  }
  if (answer !== 'save') return;
  save(pc, id);
  const next = pc.dialog as Dialog | null;
  if (next?.kind === 'save-as') next.close = true;
  else closeWindow(pc, id);
}

export function print(pc: Pc, id: string, printerId: string, copies: number): void {
  const w = win(pc, id);
  pc.dialog = null;
  if (!w) return;
  // "Let Windows manage my default printer": the one that was used last.
  if (pc.system.manageDefault) pc.system.defaultPrinter = printerId;
  if (printerId === PDF_PRINTER) {
    askSaveAs(pc, id, 'pdf');
    return;
  }
  const name = titleOf(pc, w).replace(/^\*/, '').replace(/ - [^-]+$/, '');
  sendToPrinter(pc, name, printerId, copies);
}

export function sendToPrinter(pc: Pc, name: string, printerId: string, copies = 1): void {
  const printer = pc.system.printers.find((p) => p.id === printerId);
  if (!printer) return;
  const id = `job${pc.system.printed.length + printer.jobs.length + 1}-${name}`;
  printer.jobs.push({ id, name, status: 'waiting' });
  for (let i = 1; i < copies; i += 1) printer.jobs.push({ id: `${id}-${i}`, name, status: 'waiting' });
  runQueue(pc, printerId);
  if (printer.jobs.length) notify(pc, 'Printers', `${name} was not printed`, printer.online ? 'The printer needs your attention.' : 'The printer is offline.');
}

/** Prints what is waiting. A job with an error, an empty paper tray or a printer that is off stops everything behind it. */
export function runQueue(pc: Pc, printerId: string): void {
  const printer = pc.system.printers.find((p) => p.id === printerId);
  if (!printer) return;
  const names = new Set<string>();
  while (printer.online && printer.paper && printer.jobs[0] && printer.jobs[0].status !== 'error') {
    const done = printer.jobs.shift();
    if (!done) break;
    pc.system.printed.push({ name: done.name, printer: printerId });
    names.add(done.name);
  }
  if (!names.size) return;
  // The older message says that nothing was printed, and that is not true any more.
  for (const n of pc.notices) if (n.app === 'Printers') n.banner = false;
  for (const name of names) notify(pc, 'Printers', 'Document printed', `${name} was sent to ${printer.name}.`);
}

export function cancelJobs(pc: Pc, printerId: string, job?: string): void {
  const printer = pc.system.printers.find((p) => p.id === printerId);
  if (!printer) return;
  printer.jobs = job ? printer.jobs.filter((j) => j.id !== job) : [];
  runQueue(pc, printerId);
}

export const SCOPES: Record<Scope, string> = {
  anyone: 'Anyone with the link',
  company: 'People in Lumen Bakery Supplies with the link',
  people: 'Only people you choose',
};

/** "Send" or "Copy link" in the Share window. */
export function share(pc: Pc, how: 'send' | 'link'): string | null {
  const d = pc.dialog;
  if (d?.kind !== 'share') return null;
  const { people, problems } = readRecipients(pc.mail, d.who);
  if (problems[0]) return `We could not find "${problems[0]}". Check the name or the address.`;
  if (how === 'send' && !people.length) return 'Add a name or an email address first.';
  if (how === 'link' && d.scope === 'people' && !people.length) return 'Add the people who may open the file first.';
  const node = pc.fs.nodes[d.file];
  if (!node) return null;
  pc.shares[d.file] = { scope: d.scope, access: d.access, who: people, link: how === 'link' };
  if (how === 'link') pc.clipboard = { kind: 'text', text: shareLink(node) };
  else notify(pc, 'Shared files', `${node.name} is shared`, `${people.map((p) => p.name).join(', ')} got an email with the link.`);
  pc.dialog = null;
  return null;
}

export const shareLink = (node: FsNode): string => `https://files.lumenbakery.example/s/${node.id}`;

/** A file that came from the web or an email lands in Downloads. */
export function download(pc: Pc, name: string, content: FileContent, from: string): FsNode {
  const node = createFile(pc.fs, 'downloads', name, content, pc.now);
  pc.web.downloads.unshift({ name: node.name, from, at: pc.now, file: node.id, blocked: false });
  return node;
}
