import {
  active, arrow, closeFlyouts, desktopItems, deleteItems, focus, newFolder, openApp, openNode, paste, pick, redoFiles, requestClose, showDesktop, startRename, switchOrder, toClipboard, undoFiles,
  win, type Pc, type Place,
} from '@lumen/sim';
import type { PcStore } from './store.ts';

export const isTyping = (event: KeyboardEvent): boolean => {
  const at = event.target;
  return at instanceof HTMLElement && (at.isContentEditable || at.tagName === 'TEXTAREA' || (at.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button'].includes((at as HTMLInputElement).type)));
};

const ARROWS: Record<string, 'Left' | 'Right' | 'Up' | 'Down'> = { ArrowLeft: 'Left', ArrowRight: 'Right', ArrowUp: 'Up', ArrowDown: 'Down' };

/** Copy, cut, paste, rename, delete, undo and the arrow keys for a list of files. */
export function fileKeys(event: KeyboardEvent, store: PcStore, place: Place, items: string[], columns: number, folder: string): boolean {
  if (isTyping(event)) return false;
  const list = place === 'desktop' ? store.get().desktop : (win(store.get(), place.win)?.data as { selected: string[]; anchor: string | null } | undefined);
  if (!list) return false;
  const { selected, anchor } = list;
  const run = (change: (pc: Pc) => void) => {
    store.update(change);
    return true;
  };
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (event.ctrlKey && event.shiftKey && key === 'n') return run((pc) => newFolder(pc, place));
  if (event.ctrlKey) {
    if (key === 'a') return run((pc) => { (place === 'desktop' ? pc.desktop : (win(pc, place.win)?.data as { selected: string[] })).selected = items; });
    if (key === 'c') return run((pc) => toClipboard(pc, selected, false));
    if (key === 'x') return run((pc) => toClipboard(pc, selected, true));
    if (key === 'v') return run((pc) => { paste(pc, folder); });
    if (key === 'z') return run((pc) => { undoFiles(pc); });
    if (key === 'y') return run((pc) => { redoFiles(pc); });
    if (key === 'd') return run((pc) => deleteItems(pc, selected, false));
    return false;
  }
  if (event.altKey) {
    if (key === 'Enter' && selected[0]) return run((pc) => { pc.dialog = { kind: 'properties', id: selected[0] ?? '' }; });
    return false;
  }
  if (key === 'F2') return run((pc) => startRename(pc, place));
  if (key === 'Delete') return run((pc) => deleteItems(pc, selected, event.shiftKey));
  if (key === 'Enter') {
    return run((pc) => {
      for (const id of selected.slice(0, 5)) {
        const node = pc.fs.nodes[id];
        const w = place === 'desktop' ? undefined : win(pc, place.win);
        if (!node) continue;
        if (w?.app === 'explorer' && node.kind !== 'file' && selected.length === 1) {
          w.data.back.push(w.data.folder);
          Object.assign(w.data, { folder: node.id, forward: [], selected: [], query: '' });
        } else openNode(pc, node, store.screen);
      }
    });
  }
  const way = ARROWS[key];
  if (way && items.length) {
    const at = items.indexOf(selected.at(-1) ?? anchor ?? '');
    const step = { Up: -columns, Down: columns, Left: columns > 1 ? -1 : 0, Right: columns > 1 ? 1 : 0 }[way];
    const next = at < 0 ? 0 : Math.max(0, Math.min(items.length - 1, at + step));
    return run((pc) => pick(pc, place, items[next] ?? null, event.shiftKey ? 'range' : 'one', items));
  }
  if (key.length === 1 && /[a-z0-9]/.test(key)) {
    const names = items.map((id) => store.get().fs.nodes[id]?.name.toLowerCase() ?? '');
    const from = items.indexOf(selected[0] ?? '') + 1;
    const hit = [...names.keys()].map((i) => (i + from) % names.length).find((i) => names[i]?.startsWith(key));
    if (hit !== undefined) return run((pc) => pick(pc, place, items[hit] ?? null, 'one', items));
  }
  return false;
}

/** Shortcuts that work everywhere in Windows. Returns true when the key was used. */
export function shellKeys(event: KeyboardEvent, store: PcStore): boolean {
  const run = (change: (pc: Pc) => void) => {
    store.update(change);
    return true;
  };
  const { shell, dialog } = store.get();
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (event.key === 'Escape' && !event.ctrlKey) {
    if (shell.switcher !== null || shell.menu || shell.start || shell.panel || shell.snapFor || shell.assist) {
      return run((pc) => { closeFlyouts(pc); Object.assign(pc.shell, { assist: null, switcher: null }); });
    }
    return false;
  }
  // A screenshot of an error message works while the message is open.
  if (event.metaKey && event.shiftKey && key === 's') return run((pc) => { openApp(pc, 'snip', { choosing: true }, store.screen); });
  if (dialog) return false;
  if (event.altKey && key === 'Tab') {
    return run((pc) => {
      const count = pc.windows.length;
      if (count) pc.shell.switcher = ((pc.shell.switcher ?? 0) + (event.shiftKey ? -1 : 1) + count) % count;
    });
  }
  if (event.altKey && key === 'F4') return run((pc) => { const w = active(pc); if (w) requestClose(pc, w.id); });
  if (event.ctrlKey && event.shiftKey && key === 'Escape') return run((pc) => { openApp(pc, 'taskmgr', undefined, store.screen); });
  if (!event.metaKey) return false;
  const way = ARROWS[key];
  if (way) return run((pc) => arrow(pc, way));
  switch (key) {
    case 'x': return run((pc) => { closeFlyouts(pc); pc.shell.menu = { kind: 'quicklink', x: 4, y: store.screen.h }; });
    case 'e': return run((pc) => { openApp(pc, 'explorer', undefined, store.screen); });
    case 'd': return run(showDesktop);
    case 'm': return run(showDesktop);
    case 'i': return run((pc) => { openApp(pc, 'settings', { page: 'home', back: [] }, store.screen); });
    case 'l': return run((pc) => { closeFlyouts(pc); pc.shell.locked = true; });
    case 's': return run((pc) => { closeFlyouts(pc); pc.shell.start = true; });
    case 'a': return run((pc) => { closeFlyouts(pc); pc.shell.panel = 'quick'; });
    case 'n': return run((pc) => { closeFlyouts(pc); pc.shell.panel = 'notices'; });
    case 'z': return run((pc) => { pc.shell.snapFor = active(pc)?.id ?? null; });
    default: return false;
  }
}

/** Letting go of Alt picks the window in the Alt+Tab list. */
export function altUp(store: PcStore): void {
  if (store.get().shell.switcher === null) return;
  store.update((pc) => {
    const next = switchOrder(pc)[pc.shell.switcher ?? 0];
    pc.shell.switcher = null;
    if (next) focus(pc, next.id);
  });
}

export const desktopKeys = (event: KeyboardEvent, store: PcStore): boolean =>
  fileKeys(event, store, 'desktop', desktopItems(store.get()).map((n) => n.id), 1, 'desktop');
