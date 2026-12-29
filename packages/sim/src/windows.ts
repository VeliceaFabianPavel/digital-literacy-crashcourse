import { docOf, para } from './doc.ts';
import { find, splitName, type FsNode } from './fs.ts';
import { emptyBook } from './sheet/book.ts';
import type { AppData, AppId, Pc, Rect, Win, WinOf, Zone } from './pc.ts';
import { HOME } from './web.ts';

export const APP_NAMES: Record<AppId, string> = {
  explorer: 'File Explorer',
  notepad: 'Notepad',
  settings: 'Settings',
  browser: 'Browser',
  mail: 'Mail',
  word: 'Word processor',
  sheet: 'Spreadsheet',
  viewer: 'Viewer',
  meet: 'Meetings',
  chat: 'Team chat',
  assistant: 'AI assistant',
  taskmgr: 'Task Manager',
  snip: 'Snipping Tool',
  security: 'Windows Security',
  passwords: 'Password manager',
};

/** Apps that Windows opens once. Clicking their icon again brings the same window forward. */
const SINGLE = new Set<AppId>(['settings', 'mail', 'meet', 'chat', 'assistant', 'taskmgr', 'security', 'passwords', 'snip']);

const SIZES: Partial<Record<AppId, { w: number; h: number }>> = {
  notepad: { w: 600, h: 420 },
  snip: { w: 620, h: 420 },
  taskmgr: { w: 740, h: 480 },
  passwords: { w: 760, h: 500 },
  assistant: { w: 620, h: 540 },
  explorer: { w: 820, h: 500 },
};

function startData(app: AppId): AppData[AppId] {
  const blankDoc = docOf([para('')]);
  const data: AppData = {
    explorer: { folder: 'home', back: [], forward: [], selected: [], anchor: null, sort: { key: 'name', down: false }, view: 'details', query: '', renaming: null },
    notepad: { file: null, text: '', saved: '' },
    settings: { page: 'home', back: [] },
    browser: { tabs: [{ id: 't1', url: HOME, back: [], forward: [], private: false }], active: 't1', panel: null, typed: null, next: 2, full: false },
    mail: { folder: 'inbox', open: null, query: '', compose: null, writing: false, rules: false },
    word: { file: null, doc: blankDoc, saved: blankDoc, undo: [], redo: [], sel: null, tab: 'Home', panel: null, zoom: 100 },
    sheet: { file: null, book: emptyBook(), saved: emptyBook(), undo: [], redo: [], sheet: 0, cell: 'A1', range: 'A1', editing: null, tab: 'Home', panel: null },
    viewer: { file: null, zoom: 100 },
    meet: { view: 'lobby', picker: false },
    chat: { channel: '', draft: '', picture: null },
    assistant: { draft: '', attached: null },
    taskmgr: { page: 'processes', selected: null },
    snip: { mode: 'rectangle', image: null, choosing: false },
    security: { page: 'home' },
    passwords: { open: null, adding: false },
  };
  return data[app];
}

export const TASKBAR = 48;

/** Where a new window goes on a screen of this size. */
function startRect(pc: Pc, app: AppId, screen: { w: number; h: number }): Rect {
  const wanted = SIZES[app] ?? { w: 900, h: 560 };
  const room = { w: screen.w, h: screen.h - TASKBAR };
  const w = Math.min(wanted.w, room.w - 24);
  const h = Math.min(wanted.h, room.h - 24);
  const step = (pc.windows.filter((v) => v.state !== 'min').length % 5) * 26;
  const x = Math.max(12, Math.min(room.w - w - 8, Math.round((room.w - w) / 2) - 40 + step));
  const y = Math.max(8, Math.min(room.h - h - 8, Math.round((room.h - h) / 2) - 30 + step));
  return { x, y, w, h };
}

export const DEFAULT_SCREEN = { w: 1000, h: 688 };

export const win = (pc: Pc, id: string): Win | undefined => pc.windows.find((w) => w.id === id);

export function winOf<A extends AppId>(pc: Pc, app: A): WinOf<A> | undefined {
  const open = pc.windows.filter((w) => w.app === app) as unknown as WinOf<A>[];
  return open.sort((a, b) => b.z - a.z)[0];
}

export const active = (pc: Pc): Win | undefined =>
  pc.windows.filter((w) => w.state !== 'min').sort((a, b) => b.z - a.z)[0];

export function closeFlyouts(pc: Pc): void {
  Object.assign(pc.shell, { start: false, allApps: false, query: '', panel: null, menu: null, snapFor: null });
}

export function focus(pc: Pc, id: string): void {
  const w = win(pc, id);
  if (!w) return;
  if (w.state === 'min') w.state = 'normal';
  if (active(pc)?.id !== id || w.z < pc.topZ) {
    pc.topZ += 1;
    w.z = pc.topZ;
  }
}

export function openApp<A extends AppId>(pc: Pc, app: A, data?: Partial<AppData[A]>, screen = DEFAULT_SCREEN): WinOf<A> {
  closeFlyouts(pc);
  const old = SINGLE.has(app) ? winOf(pc, app) : undefined;
  if (old) {
    if (data) Object.assign(old.data, data);
    focus(pc, old.id);
    return old;
  }
  pc.topZ += 1;
  const id = `w${pc.nextWin}`;
  pc.nextWin += 1;
  const made = {
    id, app, title: APP_NAMES[app], rect: startRect(pc, app, screen), state: 'normal' as const, zone: null, z: pc.topZ, frozen: false,
    data: { ...startData(app), ...data },
  } as unknown as WinOf<A>;
  pc.windows.push(made as Win);
  return winOf(pc, app) as WinOf<A>;
}

/** Clicking a taskbar icon: opens the app, brings it forward, or minimises it when it is already in front. */
export function taskbarClick(pc: Pc, app: AppId, screen = DEFAULT_SCREEN): void {
  const open = winOf(pc, app);
  const front = active(pc);
  closeFlyouts(pc);
  if (!open) openApp(pc, app, undefined, screen);
  else if (front?.id === open.id) open.state = 'min';
  else focus(pc, open.id);
}

export function closeWindow(pc: Pc, id: string): void {
  pc.windows = pc.windows.filter((w) => w.id !== id);
}

const differs = (a: unknown, b: unknown): boolean => a !== b && JSON.stringify(a) !== JSON.stringify(b);

export function isDirty(w: Win): boolean {
  if (w.app === 'notepad') return w.data.text !== w.data.saved;
  if (w.app === 'word') return differs(w.data.doc, w.data.saved);
  if (w.app === 'sheet') return differs(w.data.book, w.data.saved);
  return false;
}

export function requestClose(pc: Pc, id: string): void {
  const w = win(pc, id);
  if (!w) return;
  if (w.frozen) pc.dialog = { kind: 'hung', win: id };
  else if (isDirty(w)) pc.dialog = { kind: 'unsaved', win: id };
  else closeWindow(pc, id);
}

const ZONES: Record<Zone, [number, number, number, number]> = {
  left: [0, 0, 1 / 2, 1],
  right: [1 / 2, 0, 1 / 2, 1],
  'top-left': [0, 0, 1 / 2, 1 / 2],
  'top-right': [1 / 2, 0, 1 / 2, 1 / 2],
  'bottom-left': [0, 1 / 2, 1 / 2, 1 / 2],
  'bottom-right': [1 / 2, 1 / 2, 1 / 2, 1 / 2],
  'third-left': [0, 0, 1 / 3, 1],
  'third-middle': [1 / 3, 0, 1 / 3, 1],
  'third-right': [2 / 3, 0, 1 / 3, 1],
  'two-thirds-left': [0, 0, 3 / 5, 1],
  'third-end': [3 / 5, 0, 2 / 5, 1],
};

export function zoneRect(zone: Zone, room: { w: number; h: number }): Rect {
  const [x, y, w, h] = ZONES[zone];
  return { x: Math.round(x * room.w), y: Math.round(y * room.h), w: Math.round(w * room.w), h: Math.round(h * room.h) };
}

const OPPOSITE: Partial<Record<Zone, Zone>> = { left: 'right', right: 'left', 'two-thirds-left': 'third-end', 'third-end': 'two-thirds-left' };

export function snap(pc: Pc, id: string, zone: Zone): void {
  const w = win(pc, id);
  if (!w) return;
  w.zone = zone;
  w.state = 'normal';
  focus(pc, id);
  pc.shell.snapFor = null;
  const other = OPPOSITE[zone];
  const free = other && !pc.windows.some((v) => v.id !== id && v.zone === other && v.state === 'normal');
  const candidates = pc.windows.filter((v) => v.id !== id && v.zone !== zone);
  pc.shell.assist = other && free && candidates.length ? { zone: other, besides: id } : null;
}

export function toggleMax(pc: Pc, id: string): void {
  const w = win(pc, id);
  if (!w) return;
  const big = w.state === 'max' || w.zone !== null;
  w.state = big ? 'normal' : 'max';
  w.zone = null;
  focus(pc, id);
}

export function showDesktop(pc: Pc): void {
  for (const w of pc.windows) w.state = 'min';
  closeFlyouts(pc);
}

/** Windows + arrow keys. */
export function arrow(pc: Pc, key: 'Left' | 'Right' | 'Up' | 'Down'): void {
  const w = active(pc);
  if (!w) return;
  if (key === 'Left' || key === 'Right') {
    const zone = key === 'Left' ? 'left' : 'right';
    if (w.zone && OPPOSITE[w.zone] === zone && w.zone !== zone) w.zone = null;
    else snap(pc, w.id, zone);
  } else if (key === 'Up') {
    if (w.zone === 'left' || w.zone === 'right') w.zone = `top-${w.zone}`;
    else {
      w.zone = null;
      w.state = 'max';
    }
  } else if (w.state === 'max') w.state = 'normal';
  else if (w.zone === 'left' || w.zone === 'right') w.zone = `bottom-${w.zone}`;
  else w.state = 'min';
}

/** Open windows in Alt+Tab order: the last used first. */
export const switchOrder = (pc: Pc): Win[] => [...pc.windows].sort((a, b) => b.z - a.z);

export function openPath(pc: Pc, path: string): void {
  const node = find(pc.fs, path);
  if (node) openNode(pc, node);
}

export function openNode(pc: Pc, node: FsNode, screen = DEFAULT_SCREEN): void {
  if (node.kind !== 'file') {
    openApp(pc, 'explorer', { folder: node.id }, screen);
    return;
  }
  const already = pc.windows.find((w) => 'file' in w.data && w.data.file === node.id);
  if (already) {
    focus(pc, already.id);
    return;
  }
  const { content, name, id } = node;
  const type = splitName(name).ext;
  if (type === 'exe' && content?.type === 'program') {
    pc.dialog = content.error ? { kind: 'note', icon: 'error', title: content.title, text: content.error } : { kind: 'run', file: id };
    return;
  }
  const mismatch: Partial<Record<string, string>> = { doc: 'docx', sheet: 'xlsx', pdf: 'pdf' };
  if (!content || content.type === 'damaged' || (mismatch[content.type] && mismatch[content.type] !== type)) {
    pc.dialog = { kind: 'note', icon: 'error', title: name, text: damagedText(content?.type === 'damaged', type, name) };
    return;
  }
  if (content.type === 'text') openApp(pc, 'notepad', { file: id, text: content.text, saved: content.text }, screen);
  if (content.type === 'doc') openApp(pc, 'word', { file: id, doc: content.doc, saved: content.doc, panel: content.doc.comments.some((c) => !c.resolved) ? 'comments' : null }, screen);
  if (content.type === 'sheet') openApp(pc, 'sheet', { file: id, book: content.book, saved: content.book }, screen);
  if (content.type === 'pdf' || content.type === 'image') openApp(pc, 'viewer', { file: id }, screen);
  if (content.type === 'zip') openApp(pc, 'explorer', { folder: id }, screen);
}

function damagedText(damaged: boolean, ext: string, name: string): string {
  if (damaged) return `${name} cannot be opened. The file is damaged: it was not completely written.`;
  if (!ext) return `Windows does not know which app opens ${name}. The end of the name, such as .pdf, is missing.`;
  return `${name} cannot be opened. The end of the name says .${ext}, but the file is another type.`;
}

export function titleOf(pc: Pc, w: Win): string {
  if ('file' in w.data) {
    const node = w.data.file ? pc.fs.nodes[w.data.file] : undefined;
    const name = node ? (pc.system.extensions || node.kind !== 'file' ? node.name : splitName(node.name).base) : w.app === 'notepad' ? 'Untitled' : w.app === 'sheet' ? 'Book1' : 'Document1';
    return w.app === 'notepad' ? `${isDirty(w) ? '*' : ''}${name} - Notepad` : `${name} - ${APP_NAMES[w.app]}`;
  }
  if (w.app === 'explorer') {
    const { folder } = w.data;
    if (folder === 'home') return 'Home';
    if (folder === 'thispc') return 'This PC';
    return pc.fs.nodes[folder]?.name ?? 'File Explorer';
  }
  return w.title;
}
