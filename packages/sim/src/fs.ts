import type { Book } from './sheet/book.ts';
import type { Doc } from './doc.ts';

export interface ZipEntry {
  name: string;
  kind: 'folder' | 'file';
  modified: string;
  size: number;
  content?: FileContent;
  children?: ZipEntry[];
}

export type FileContent =
  | { type: 'text'; text: string }
  | { type: 'doc'; doc: Doc }
  | { type: 'sheet'; book: Book }
  | { type: 'pdf'; doc: Doc }
  | { type: 'image'; image: string; alt: string }
  | { type: 'zip'; entries: ZipEntry[] }
  /** `error`: a known program that only shows this message. */
  | { type: 'program'; title: string; bad: boolean; error?: string }
  | { type: 'damaged' };

export interface FsNode {
  id: string;
  name: string;
  kind: 'folder' | 'file' | 'drive';
  parent: string | null;
  modified: string;
  size: number;
  content?: FileContent;
  /** Where a file in the Recycle Bin came from, and when it was deleted. */
  origin?: { parent: string; path: string; deleted: string };
}

interface Snapshot {
  label: string;
  nodes: Record<string, FsNode>;
}

export interface Fs {
  nodes: Record<string, FsNode>;
  nextId: number;
  undo: Snapshot[];
  redo: Snapshot[];
}

export type FsError = 'empty' | 'characters' | 'exists' | 'missing' | 'inside-itself' | 'full';
export type FsResult = { ok: true; ids: string[] } | { ok: false; error: FsError };

export const ROOTS = {
  desktop: 'Desktop',
  downloads: 'Downloads',
  documents: 'Documents',
  pictures: 'Pictures',
  music: 'Music',
  videos: 'Videos',
} as const;
export type RootId = keyof typeof ROOTS;

const BAD_CHARACTERS = /[\\/:*?"<>|]/;
const UNDO_LIMIT = 30;

export function emptyFs(now: string): Fs {
  const nodes: Record<string, FsNode> = {
    c: { id: 'c', name: 'Local Disk (C:)', kind: 'drive', parent: null, modified: now, size: 0 },
    bin: { id: 'bin', name: 'Recycle Bin', kind: 'folder', parent: null, modified: now, size: 0 },
  };
  for (const [id, name] of Object.entries(ROOTS)) {
    nodes[id] = { id, name, kind: 'folder', parent: 'c', modified: now, size: 0 };
  }
  return { nodes, nextId: 1, undo: [], redo: [] };
}

export function splitName(name: string): { base: string; ext: string } {
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return { base: name, ext: '' };
  return { base: name.slice(0, dot), ext: name.slice(dot + 1).toLowerCase() };
}

const TYPE_NAMES: Record<string, string> = {
  txt: 'Text Document',
  docx: 'Microsoft Word Document',
  xlsx: 'Microsoft Excel Worksheet',
  pdf: 'PDF Document',
  jpg: 'JPG File',
  png: 'PNG File',
  zip: 'Compressed (zipped) Folder',
  exe: 'Application',
  csv: 'Microsoft Excel Comma Separated Values File',
};

export function typeName(node: Pick<FsNode, 'kind' | 'name'>): string {
  if (node.kind === 'drive') return node.name.startsWith('Local') ? 'Local Disk' : 'USB Drive';
  if (node.kind === 'folder') return 'File folder';
  const { ext } = splitName(node.name);
  return TYPE_NAMES[ext] ?? (ext ? `${ext.toUpperCase()} File` : 'File');
}

export function sizeInKb(bytes: number): string {
  return `${Math.max(1, Math.ceil(bytes / 1024)).toLocaleString('en-GB')} KB`;
}

export function children(fs: Fs, parent: string): FsNode[] {
  return Object.values(fs.nodes).filter((n) => n.parent === parent);
}

export function childByName(fs: Fs, parent: string, name: string): FsNode | undefined {
  const wanted = name.toLowerCase();
  return children(fs, parent).find((n) => n.name.toLowerCase() === wanted);
}

/** Finds "Documents/Invoices/March.pdf". The first part is a known folder, "Recycle Bin", "USB" or "C". */
export function find(fs: Fs, path: string): FsNode | undefined {
  const parts = path.split('/').filter(Boolean);
  const head = parts.shift()?.toLowerCase();
  if (!head) return undefined;
  const start =
    fs.nodes[head === 'recycle bin' ? 'bin' : head] ??
    Object.values(fs.nodes).find((n) => n.name.toLowerCase() === head && (n.parent === null || n.parent === 'c'));
  return parts.reduce<FsNode | undefined>((at, part) => at && childByName(fs, at.id, part), start);
}

export function pathOf(fs: Fs, id: string): string {
  const names: string[] = [];
  for (let at: FsNode | undefined = fs.nodes[id]; at && at.id !== 'c'; at = at.parent ? fs.nodes[at.parent] : undefined) {
    names.unshift(at.name);
  }
  return names.join('/');
}

/** The address as Windows shows it when he clicks into the address bar. */
export function windowsPath(fs: Fs, id: string, user = 'Office'): string {
  const path = pathOf(fs, id);
  const node = fs.nodes[id];
  if (id === 'c') return 'C:\\';
  if (path.startsWith('USB')) return `E:\\${path.split('/').slice(1).join('\\')}`;
  if (!node) return '';
  return `C:\\Users\\${user}\\${path.replaceAll('/', '\\')}`;
}

export function descendants(fs: Fs, id: string): FsNode[] {
  return children(fs, id).flatMap((n) => [n, ...descendants(fs, n.id)]);
}

export function folderSize(fs: Fs, id: string): number {
  return descendants(fs, id).reduce((sum, n) => sum + n.size, 0);
}

export function checkName(name: string): FsError | null {
  if (!name.trim()) return 'empty';
  return BAD_CHARACTERS.test(name) ? 'characters' : null;
}

function remember(fs: Fs, label: string): void {
  fs.undo.push({ label, nodes: { ...fs.nodes } });
  if (fs.undo.length > UNDO_LIMIT) fs.undo.shift();
  fs.redo = [];
}

function put(fs: Fs, node: Omit<FsNode, 'id'>): FsNode {
  const id = `n${fs.nextId}`;
  fs.nextId += 1;
  const made = { ...node, id };
  fs.nodes[id] = made;
  return made;
}

function touch(fs: Fs, id: string, change: Partial<FsNode>): void {
  const node = fs.nodes[id];
  if (node) fs.nodes[id] = { ...node, ...change };
}

export function freeName(fs: Fs, parent: string, wanted: string): string {
  if (!childByName(fs, parent, wanted)) return wanted;
  const { base, ext } = splitName(wanted);
  for (let n = 2; ; n += 1) {
    const name = `${base} (${n})${ext ? `.${ext}` : ''}`;
    if (!childByName(fs, parent, name)) return name;
  }
}

function copyName(fs: Fs, parent: string, wanted: string): string {
  if (!childByName(fs, parent, wanted)) return wanted;
  const { base, ext } = splitName(wanted);
  const tail = ext ? `.${ext}` : '';
  const first = `${base} - Copy${tail}`;
  if (!childByName(fs, parent, first)) return first;
  for (let n = 2; ; n += 1) {
    const name = `${base} - Copy (${n})${tail}`;
    if (!childByName(fs, parent, name)) return name;
  }
}

export function contentSize(content: FileContent | undefined): number {
  if (!content) return 0;
  switch (content.type) {
    case 'text':
      return content.text.length;
    case 'doc':
      return 14_200 + JSON.stringify(content.doc).length;
    case 'sheet':
      return 9_800 + JSON.stringify(content.book).length;
    case 'pdf':
      return 41_000 + JSON.stringify(content.doc).length;
    case 'image':
      return 1_840_000;
    case 'zip':
      return Math.round(content.entries.reduce((sum, e) => sum + entrySize(e), 0) * 0.82);
    case 'program':
      return 3_100_000;
    case 'damaged':
      return 0;
  }
}

function entrySize(entry: ZipEntry): number {
  return entry.size + (entry.children ?? []).reduce((sum, e) => sum + entrySize(e), 0);
}

export function createFolder(fs: Fs, parent: string, now: string, name = 'New folder'): FsNode {
  remember(fs, 'New');
  return put(fs, { name: freeName(fs, parent, name), kind: 'folder', parent, modified: now, size: 0 });
}

export function createFile(fs: Fs, parent: string, name: string, content: FileContent, now: string): FsNode {
  remember(fs, 'New');
  const size = contentSize(content);
  return put(fs, { name: freeName(fs, parent, name), kind: 'file', parent, modified: now, size, content });
}

/** Saves over an existing file, or makes a new one. Used by "Save" and "Save as". */
export function writeFile(fs: Fs, parent: string, name: string, content: FileContent, now: string): FsNode {
  const old = childByName(fs, parent, name);
  if (old?.kind !== 'file') return createFile(fs, parent, name, content, now);
  touch(fs, old.id, { content, size: contentSize(content), modified: now });
  return fs.nodes[old.id] as FsNode;
}

export function rename(fs: Fs, id: string, name: string): FsResult {
  const node = fs.nodes[id];
  if (!node?.parent) return { ok: false, error: 'missing' };
  const bad = checkName(name);
  if (bad) return { ok: false, error: bad };
  const clean = name.trim();
  if (clean === node.name) return { ok: true, ids: [id] };
  const twin = childByName(fs, node.parent, clean);
  if (twin && twin.id !== id) return { ok: false, error: 'exists' };
  remember(fs, 'Rename');
  touch(fs, id, { name: clean });
  return { ok: true, ids: [id] };
}

function isInside(fs: Fs, id: string, folder: string): boolean {
  for (let at: string | null = folder; at; at = fs.nodes[at]?.parent ?? null) if (at === id) return true;
  return false;
}

export function clashes(fs: Fs, ids: string[], dest: string): FsNode[] {
  return ids.flatMap((id) => {
    const node = fs.nodes[id];
    const twin = node && childByName(fs, dest, node.name);
    return twin && twin.id !== id ? [twin] : [];
  });
}

export type OnClash = 'replace' | 'skip';

export function move(fs: Fs, ids: string[], dest: string, onClash: OnClash = 'replace'): FsResult {
  if (ids.some((id) => isInside(fs, id, dest))) return { ok: false, error: 'inside-itself' };
  const moving = ids.filter((id) => fs.nodes[id] && fs.nodes[id].parent !== dest);
  if (!moving.length) return { ok: true, ids };
  remember(fs, 'Move');
  const done: string[] = [];
  for (const id of moving) {
    const node = fs.nodes[id] as FsNode;
    const twin = childByName(fs, dest, node.name);
    if (twin && onClash === 'skip') continue;
    if (twin) drop(fs, twin.id);
    touch(fs, id, { parent: dest });
    done.push(id);
  }
  return { ok: true, ids: done };
}

function cloneInto(fs: Fs, node: FsNode, parent: string, name: string): FsNode {
  const { id, ...rest } = node;
  const made = put(fs, { ...rest, parent, name });
  for (const child of children(fs, id)) cloneInto(fs, child, made.id, child.name);
  return made;
}

export function copy(fs: Fs, ids: string[], dest: string, onClash: OnClash = 'replace'): FsResult {
  if (ids.some((id) => fs.nodes[id]?.kind === 'folder' && isInside(fs, id, dest))) {
    return { ok: false, error: 'inside-itself' };
  }
  remember(fs, 'Copy');
  const done: string[] = [];
  for (const id of ids) {
    const node = fs.nodes[id];
    if (!node) continue;
    const sameFolder = node.parent === dest;
    const twin = childByName(fs, dest, node.name);
    if (twin && !sameFolder && onClash === 'skip') continue;
    if (twin && !sameFolder) drop(fs, twin.id);
    done.push(cloneInto(fs, node, dest, sameFolder ? copyName(fs, dest, node.name) : node.name).id);
  }
  return { ok: true, ids: done };
}

function drop(fs: Fs, id: string): void {
  for (const child of children(fs, id)) drop(fs, child.id);
  delete fs.nodes[id];
}

export function recycle(fs: Fs, ids: string[], now: string): void {
  remember(fs, 'Delete');
  for (const id of ids) {
    const node = fs.nodes[id];
    if (!node?.parent || node.parent === 'c') continue;
    // Files on a USB drive do not go to the Recycle Bin. Windows deletes them at once.
    if (pathOf(fs, id).startsWith('USB')) drop(fs, id);
    else touch(fs, id, { parent: 'bin', origin: { parent: node.parent, path: pathOf(fs, node.parent), deleted: now } });
  }
}

export function restore(fs: Fs, ids: string[]): void {
  remember(fs, 'Restore');
  for (const id of ids) {
    const node = fs.nodes[id];
    if (!node?.origin) continue;
    const parent = fs.nodes[node.origin.parent] ? node.origin.parent : 'desktop';
    const { origin: _origin, ...rest } = node;
    fs.nodes[id] = { ...rest, parent, name: freeName(fs, parent, node.name) };
  }
}

export function removeForever(fs: Fs, ids: string[]): void {
  for (const id of ids) drop(fs, id);
  // Windows cannot undo a permanent delete, so older steps that would bring the files back are gone too.
  fs.undo = [];
  fs.redo = [];
}

export function emptyBin(fs: Fs): void {
  removeForever(fs, children(fs, 'bin').map((n) => n.id));
}

export function undo(fs: Fs): string | null {
  const last = fs.undo.pop();
  if (!last) return null;
  fs.redo.push({ label: last.label, nodes: { ...fs.nodes } });
  fs.nodes = last.nodes;
  return last.label;
}

export function redo(fs: Fs): string | null {
  const last = fs.redo.pop();
  if (!last) return null;
  fs.undo.push({ label: last.label, nodes: { ...fs.nodes } });
  fs.nodes = last.nodes;
  return last.label;
}

export type SortKey = 'name' | 'modified' | 'type' | 'size';
export interface Sort {
  key: SortKey;
  down: boolean;
}

export function sorted(nodes: FsNode[], sort: Sort): FsNode[] {
  const byName = (a: FsNode, b: FsNode) => a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' });
  const compare: Record<SortKey, (a: FsNode, b: FsNode) => number> = {
    name: byName,
    modified: (a, b) => a.modified.localeCompare(b.modified) || byName(a, b),
    type: (a, b) => typeName(a).localeCompare(typeName(b)) || byName(a, b),
    size: (a, b) => a.size - b.size || byName(a, b),
  };
  const direction = sort.down ? -1 : 1;
  const foldersFirst = (n: FsNode) => (n.kind === 'file' ? 1 : 0);
  return [...nodes].sort(
    (a, b) => (foldersFirst(a) - foldersFirst(b)) * direction || compare[sort.key](a, b) * direction,
  );
}

function textIn(content: FileContent | undefined): string {
  if (content?.type === 'text') return content.text;
  if (content?.type === 'doc' || content?.type === 'pdf') {
    return content.doc.blocks
      .map((b) => (b.kind === 'p' ? b.runs.map((r) => r.text).join('') : b.kind === 'table' ? b.rows.flat().join(' ') : ''))
      .join('\n');
  }
  return '';
}

/** Searches names first and then the text inside files, as File Explorer does for indexed folders. */
export function search(fs: Fs, root: string, text: string): FsNode[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const all = descendants(fs, root).filter((n) => n.kind !== 'drive' && !isInside(fs, 'bin', n.id));
  return all.filter((n) => {
    const name = n.name.toLowerCase();
    if (words.every((w) => (w.startsWith('*.') ? name.endsWith(w.slice(1)) : name.includes(w)))) return true;
    const inside = textIn(n.content).toLowerCase();
    return inside !== '' && words.every((w) => inside.includes(w));
  });
}

function toEntry(fs: Fs, node: FsNode): ZipEntry {
  if (node.kind === 'file') {
    return { name: node.name, kind: 'file', modified: node.modified, size: node.size, ...(node.content && { content: node.content }) };
  }
  return {
    name: node.name,
    kind: 'folder',
    modified: node.modified,
    size: 0,
    children: children(fs, node.id).map((n) => toEntry(fs, n)),
  };
}

export function zip(fs: Fs, ids: string[], now: string): FsNode | undefined {
  const nodes = ids.flatMap((id) => fs.nodes[id] ?? []);
  const first = nodes[0];
  if (!first?.parent) return undefined;
  const base = first.kind === 'file' ? splitName(first.name).base : first.name;
  return createFile(fs, first.parent, `${base}.zip`, { type: 'zip', entries: nodes.map((n) => toEntry(fs, n)) }, now);
}

function fromEntry(fs: Fs, entry: ZipEntry, parent: string): void {
  const { name, kind, modified, size, content } = entry;
  const made = put(fs, { name: freeName(fs, parent, name), kind, parent, modified, size, ...(content && { content }) });
  for (const child of entry.children ?? []) fromEntry(fs, child, made.id);
}

/** "Extract All": puts the contents in a folder with the zip's name, next to the zip. */
export function extractAll(fs: Fs, id: string, now: string, folderName?: string): FsNode | undefined {
  const node = fs.nodes[id];
  if (!node?.parent || node.content?.type !== 'zip') return undefined;
  remember(fs, 'Extract');
  const name = folderName ?? splitName(node.name).base;
  const folder =
    childByName(fs, node.parent, name) ??
    put(fs, { name: freeName(fs, node.parent, name), kind: 'folder', parent: node.parent, modified: now, size: 0 });
  for (const entry of node.content.entries) fromEntry(fs, entry, folder.id);
  return folder;
}

export const USB_ID = 'usb';

export function plugUsb(fs: Fs, name: string, now: string): void {
  fs.nodes[USB_ID] = { id: USB_ID, name: `${name} (E:)`, kind: 'drive', parent: null, modified: now, size: 0 };
}

/** Files still being written when the drive is pulled out arrive damaged. */
export function pullUsb(fs: Fs, stillWriting: string[]): string[] {
  const damaged = stillWriting.filter((id) => fs.nodes[id]);
  for (const id of damaged) touch(fs, id, { content: { type: 'damaged' }, size: 0 });
  return damaged;
}

export function unplugUsb(fs: Fs): Record<string, FsNode> {
  const gone = Object.fromEntries([fs.nodes[USB_ID], ...descendants(fs, USB_ID)].flatMap((n) => (n ? [[n.id, n]] : [])));
  drop(fs, USB_ID);
  return gone;
}
