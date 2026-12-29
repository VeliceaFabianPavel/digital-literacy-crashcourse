import {
  contentSize, createFolder, deliver, docOf, emptySheet, find, para, PDF_PRINTER, readEntry, type Attachment, type Block, type Book, type Cell, type Doc, type FileContent, type FsNode, type MailPart, type Pc, type Person, type Sheet,
} from '@lumen/sim';
import { COMPANY, euro, shortDate } from './company.ts';

/** Makes a folder and every folder above it, and gives back its id. */
export function folder(pc: Pc, path: string): string {
  const known = find(pc.fs, path);
  if (known) return known.id;
  const parts = path.split('/');
  const name = parts.pop() ?? '';
  const made = createFolder(pc.fs, folder(pc, parts.join('/')), pc.now, name);
  forget(pc);
  return made.id;
}

/** Files that were there before the task began cannot be undone with Ctrl+Z. */
const forget = (pc: Pc): void => {
  pc.fs.undo = [];
};

export function put(pc: Pc, path: string, content: FileContent, modified = pc.now): FsNode {
  const parts = path.split('/');
  const name = parts.pop() ?? '';
  const parent = folder(pc, parts.join('/'));
  const id = `n${pc.fs.nextId}`;
  pc.fs.nextId += 1;
  const node: FsNode = { id, name, kind: 'file', parent, modified, size: contentSize(content), content };
  pc.fs.nodes[id] = node;
  return node;
}

export const words = (text: string): FileContent => ({ type: 'text', text });
export const wordDoc = (doc: Doc): FileContent => ({ type: 'doc', doc });
export const pdf = (doc: Doc): FileContent => ({ type: 'pdf', doc });
export const photo = (image: string, alt: string): FileContent => ({ type: 'image', image, alt });
export const letter = (...lines: (string | Block)[]): Doc => docOf(lines.map((l) => (typeof l === 'string' ? para(l) : l)));

export interface InvoiceLine { name: string; count: number; price: number }
export interface Invoice { no: string; from: string; to?: string; date: string; lines: InvoiceLine[]; due?: string }

const totalOf = (lines: InvoiceLine[]): number => lines.reduce((sum, l) => sum + l.count * l.price, 0);

export const invoiceDoc = ({ no, from, to = COMPANY.name, date, lines, due }: Invoice): Doc =>
  docOf([
    para(from, 'title'),
    para(`Invoice ${no}`, 'h1'),
    para(`Date: ${shortDate(date)}`),
    para(`To: ${to}${to === COMPANY.name ? `, ${COMPANY.address}` : ''}`),
    { kind: 'table', header: true, rows: [['Item', 'Quantity', 'Price', 'Total'], ...lines.map((l) => [l.name, String(l.count), euro(l.price), euro(l.count * l.price)])] },
    para(`Total to pay: ${euro(totalOf(lines))}`, 'normal', { runs: [{ text: `Total to pay: ${euro(totalOf(lines))}`, b: true }] }),
    para(due ? `Please pay by ${shortDate(due)}.` : 'Please pay within 30 days.'),
  ]);

export type Entry = string | number | Partial<Cell>;

/** A worksheet from rows of plain values. The first row is bold when `header` is on. */
export function sheetOf(name: string, rows: Entry[][], { header = true, widths = {}, currency = [] }: { header?: boolean; widths?: Record<string, number>; currency?: string[] } = {}): Sheet {
  const cells: Record<string, Cell> = {};
  rows.forEach((row, r) => {
    row.forEach((entry, c) => {
      if (entry === '') return;
      const col = String.fromCharCode(65 + c);
      const cell: Cell = typeof entry === 'object' ? { raw: '', ...entry } : { raw: String(entry) };
      if (header && r === 0) cell.bold = true;
      if (currency.includes(col) && r > 0 && cell.raw !== '') cell.format = 'currency';
      const { format } = readEntry(cell.raw);
      if (format && !cell.format) cell.format = format;
      cells[`${col}${r + 1}`] = cell;
    });
  });
  return { ...emptySheet(name), cells, widths };
}
export const bookOf = (...sheets: Sheet[]): Book => ({ sheets });
export const sheetFile = (...sheets: Sheet[]): FileContent => ({ type: 'sheet', book: bookOf(...sheets) });

export const attach = (name: string, content: FileContent): Attachment => ({ name, size: contentSize(content), content });

interface Mail { id: string; from: Person; subject: string; body: MailPart[]; at?: string; read?: boolean; to?: Person[]; cc?: Person[]; attachments?: Attachment[]; folder?: string }

/** Puts a message in the mailbox, as if it arrived at that time. */
export function mail(pc: Pc, { at = pc.now, ...rest }: Mail): void {
  deliver(pc.mail, { ...rest, at });
}

export const printerOf = (pc: Pc) => pc.system.printers.find((p) => p.id !== PDF_PRINTER) as Pc['system']['printers'][number];
