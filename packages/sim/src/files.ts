import {
  children, clashes, copy, createFile, createFolder, emptyBin, extractAll, move, pathOf, plugUsb, pullUsb, recycle, redo, removeForever, rename, restore,
  search, sorted, splitName, undo, unplugUsb, USB_ID, windowsPath, zip, type FsError, type FsNode, type OnClash,
} from './fs.ts';
import { note, notify, type ExplorerData, type Pc } from './pc.ts';
import { openNode, win } from './windows.ts';

/** The part of the state that holds a selection: one File Explorer window, or the desktop. */
export type Place = { win: string } | 'desktop';

export const selection = (pc: Pc, place: Place): { selected: string[]; anchor: string | null; renaming: string | null } => {
  if (place === 'desktop') return pc.desktop;
  const w = win(pc, place.win);
  if (w?.app !== 'explorer') throw new Error('No File Explorer window here.');
  return w.data;
};

export const folderOf = (pc: Pc, place: Place): string => {
  if (place === 'desktop') return 'desktop';
  const w = win(pc, place.win);
  return w?.app === 'explorer' ? w.data.folder : 'desktop';
};

const NOT_A_FOLDER = new Set(['home', 'thispc']);

/** The items that a File Explorer window shows, in the order that it shows them. */
export function shownItems(pc: Pc, data: Pick<ExplorerData, 'folder' | 'query' | 'sort'>): FsNode[] {
  const { fs } = pc;
  if (data.query.trim()) return sorted(search(fs, NOT_A_FOLDER.has(data.folder) ? 'c' : data.folder, data.query), data.sort);
  if (data.folder === 'home') {
    return Object.values(fs.nodes).filter((n) => n.kind === 'file' && !pathOf(fs, n.id).startsWith('Recycle Bin')).sort((a, b) => b.modified.localeCompare(a.modified)).slice(0, 12);
  }
  if (data.folder === 'thispc') return ['c', USB_ID].flatMap((id) => fs.nodes[id] ?? []);
  return sorted(children(fs, data.folder), data.sort);
}

export function goTo(data: ExplorerData, folder: string): void {
  if (folder === data.folder && !data.query) return;
  data.back.push(data.folder);
  data.forward = [];
  Object.assign(data, { folder, query: '', selected: [], anchor: null, renaming: null });
}

export function goBack(data: ExplorerData, way: 'back' | 'forward'): void {
  if (way === 'back' && data.query) {
    data.query = '';
    return;
  }
  const next = data[way].pop();
  if (!next) return;
  data[way === 'back' ? 'forward' : 'back'].push(data.folder);
  Object.assign(data, { folder: next, query: '', selected: [], anchor: null, renaming: null });
}

export function goUp(pc: Pc, data: ExplorerData): void {
  if (data.folder === 'home') return;
  goTo(data, data.folder === 'thispc' ? 'home' : (pc.fs.nodes[data.folder]?.parent ?? 'thispc'));
}

export type PickMode = 'one' | 'toggle' | 'range';

export function pick(pc: Pc, place: Place, id: string | null, how: PickMode, order: string[]): void {
  const at = selection(pc, place);
  at.renaming = null;
  if (id === null) at.selected = [];
  else if (how === 'toggle') {
    at.selected = at.selected.includes(id) ? at.selected.filter((s) => s !== id) : [...at.selected, id];
    at.anchor = id;
  } else if (how === 'range') {
    const a = Math.max(0, order.indexOf(at.anchor ?? id));
    const b = order.indexOf(id);
    at.selected = order.slice(Math.min(a, b), Math.max(a, b) + 1);
  } else {
    at.selected = [id];
    at.anchor = id;
  }
}

const isFixed = (id: string): boolean => ['c', 'bin', USB_ID, 'desktop', 'downloads', 'documents', 'pictures', 'music', 'videos'].includes(id);

export function startRename(pc: Pc, place: Place): void {
  const at = selection(pc, place);
  const id = at.selected[0];
  if (id && !isFixed(id) && pc.fs.nodes[id]?.parent !== 'bin') at.renaming = id;
}

const SAY: Record<FsError, string> = {
  empty: 'You must type a file name.',
  characters: 'A file name can\'t contain any of the following characters:  \\ / : * ? " < > |',
  exists: 'There is already a file with the same name in this location.',
  missing: 'This item is no longer here. Check where it is and try again.',
  'inside-itself': 'The destination folder is a subfolder of the source folder.',
  full: 'There is not enough space on the drive.',
};

const complain = (pc: Pc, title: string, error: FsError): void => {
  pc.dialog = { kind: 'note', icon: 'error', title, text: SAY[error] };
};

/** He pressed Enter after typing a name. The hidden extension stays, as in Windows. */
export function commitRename(pc: Pc, place: Place, typed: string): void {
  const at = selection(pc, place);
  const node = at.renaming ? pc.fs.nodes[at.renaming] : undefined;
  at.renaming = null;
  if (!node || !typed.trim()) return;
  const { ext } = splitName(node.name);
  const hidden = node.kind === 'file' && !pc.system.extensions && ext !== '';
  const name = hidden ? `${typed.trim()}.${ext}` : typed.trim();
  if (node.kind === 'file' && !hidden && splitName(name).ext !== ext) pc.dialog = { kind: 'extension', id: node.id, name };
  else renameTo(pc, node.id, name);
}

export function renameTo(pc: Pc, id: string, name: string): void {
  const done = rename(pc.fs, id, name);
  if (!done.ok) complain(pc, done.error === 'exists' ? 'Rename File' : 'Rename', done.error);
}

export function newFolder(pc: Pc, place: Place): void {
  const parent = folderOf(pc, place);
  if (NOT_A_FOLDER.has(parent) || parent === 'bin') return;
  const made = createFolder(pc.fs, parent, pc.now);
  Object.assign(selection(pc, place), { selected: [made.id], anchor: made.id, renaming: made.id });
}

export function newTextFile(pc: Pc, place: Place): void {
  const made = createFile(pc.fs, folderOf(pc, place), 'New Text Document.txt', { type: 'text', text: '' }, pc.now);
  Object.assign(selection(pc, place), { selected: [made.id], anchor: made.id, renaming: made.id });
}

export function toClipboard(pc: Pc, ids: string[], cut: boolean): void {
  const movable = ids.filter((id) => !isFixed(id));
  if (movable.length) pc.clipboard = { kind: 'files', ids: movable, cut };
}

export function copyPath(pc: Pc, id: string): void {
  pc.clipboard = { kind: 'text', text: `"${windowsPath(pc.fs, id)}"` };
}

/** Moves or copies. Asks first when a file with the same name is already there. */
export function transfer(pc: Pc, ids: string[], dest: string, cut: boolean, onClash?: OnClash): string[] {
  const here = ids.filter((id) => pc.fs.nodes[id]);
  if (!here.length || NOT_A_FOLDER.has(dest) || !pc.fs.nodes[dest]) return [];
  const twin = clashes(pc.fs, here, dest)[0];
  if (twin && !onClash) {
    pc.dialog = { kind: 'clash', ids: here, dest, cut, name: twin.name };
    return [];
  }
  const done = (cut ? move : copy)(pc.fs, here, dest, onClash);
  if (!done.ok) {
    complain(pc, 'Interrupted Action', done.error);
    return [];
  }
  if (pathOf(pc.fs, dest).startsWith('USB')) pc.usb.writing = [...pc.usb.writing, ...done.ids];
  return done.ids;
}

export function paste(pc: Pc, dest: string): string[] {
  const { clipboard } = pc;
  if (clipboard?.kind !== 'files') return [];
  const done = transfer(pc, clipboard.ids, dest, clipboard.cut);
  if (clipboard.cut) pc.clipboard = null;
  return done;
}

/** Dragging moves on the same drive and copies to another drive. */
export function dropOn(pc: Pc, ids: string[], dest: string, copyInstead: boolean): string[] {
  const movable = ids.filter((id) => !isFixed(id) && id !== dest);
  if (dest === 'bin') {
    recycle(pc.fs, movable, pc.now);
    return [];
  }
  const target = pc.fs.nodes[dest];
  if (target?.kind === 'file') return [];
  const onUsb = (id: string) => pathOf(pc.fs, id).startsWith('USB');
  const other = movable.some((id) => onUsb(id) !== onUsb(dest));
  return transfer(pc, movable, dest, !(copyInstead || other));
}

export function deleteItems(pc: Pc, ids: string[], forever: boolean): void {
  const items = ids.filter((id) => !isFixed(id));
  if (!items.length) return;
  const gone = forever || items.some((id) => pc.fs.nodes[id]?.parent === 'bin' || pathOf(pc.fs, id).startsWith('USB'));
  if (gone) pc.dialog = { kind: 'confirm-delete', ids: items };
  else recycle(pc.fs, items, pc.now);
}

/** After "Yes" in the question about deleting for good. `null` empties the whole Recycle Bin. */
export function deleteForever(pc: Pc, ids: string[] | null): void {
  if (ids) removeForever(pc.fs, ids);
  else emptyBin(pc.fs);
  note(pc, 'deleted-forever');
}

export function restoreItems(pc: Pc, ids: string[]): void {
  restore(pc.fs, ids);
  for (const w of pc.windows) if (w.app === 'explorer') w.data.selected = w.data.selected.filter((id) => !ids.includes(id));
}

export const undoFiles = (pc: Pc): string | null => undo(pc.fs);
export const redoFiles = (pc: Pc): string | null => redo(pc.fs);

export function zipItems(pc: Pc, place: Place): void {
  const at = selection(pc, place);
  const made = zip(pc.fs, at.selected, pc.now);
  if (made) Object.assign(at, { selected: [made.id], anchor: made.id, renaming: made.id });
}

export function extract(pc: Pc, id: string, name: string): void {
  const made = extractAll(pc.fs, id, pc.now, name.trim() || undefined);
  if (made) openNode(pc, made);
}

export const desktopItems = (pc: Pc): FsNode[] => [
  ...(pc.fs.nodes.bin ? [pc.fs.nodes.bin] : []),
  ...sorted(children(pc.fs, 'desktop'), { key: 'type', down: false }),
];

export function plugIn(pc: Pc, name = 'USB Drive'): void {
  if (pc.usb.plugged) return;
  plugUsb(pc.fs, name, pc.now);
  Object.assign(pc.usb, { plugged: true, writing: [], ejected: false });
}

export const finishWriting = (pc: Pc): void => {
  pc.usb.writing = [];
};

/** The drive leaves File Explorer. What is on it stays readable for the check at the end of the task. */
function takeOff(pc: Pc): void {
  for (const node of Object.values(unplugUsb(pc.fs))) if (node.id !== USB_ID) pc.usb.shelf[node.name] = node;
  for (const w of pc.windows) {
    if (w.app !== 'explorer' || NOT_A_FOLDER.has(w.data.folder) || pc.fs.nodes[w.data.folder]) continue;
    Object.assign(w.data, { folder: 'thispc', selected: [], query: '' });
  }
}

/** "Eject" in the tray. Windows refuses while a file is still being written. */
export function eject(pc: Pc): void {
  if (pc.usb.writing.length) {
    pc.dialog = {
      kind: 'note', icon: 'warning', title: 'Problem Ejecting USB Mass Storage Device',
      text: 'This device is currently in use. Close any programs or windows that might be using the device, and then try again.',
    };
    return;
  }
  takeOff(pc);
  pc.usb.ejected = true;
  notify(pc, 'Safe To Remove Hardware', 'Safe To Remove Hardware', "The 'USB Mass Storage Device' device can now be safely removed from the computer.");
}

/** Pulling the stick out of the PC. */
export function pullOut(pc: Pc): void {
  if (!pc.usb.plugged) return;
  if (!pc.usb.ejected) note(pc, 'usb-not-ejected');
  if (pullUsb(pc.fs, pc.usb.writing).length) note(pc, 'usb-damaged');
  takeOff(pc);
  Object.assign(pc.usb, { plugged: false, writing: [], ejected: false });
}
