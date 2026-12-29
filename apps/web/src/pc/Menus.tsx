import {
  ArrowSort16Regular, ArrowSync16Regular, ArrowUndo16Regular, ClipboardPaste16Regular, Copy16Regular, Cut16Regular, Delete16Regular, DocumentAdd16Regular, FolderAdd16Regular,
  FolderOpen16Regular, FolderZip16Regular, Grid16Regular, Info16Regular, Link16Regular, MoreHorizontal16Regular, Pin16Regular, Rename16Regular, Share16Regular, PaintBrush16Regular,
} from '@fluentui/react-icons';
import {
  APP_NAMES, askRestart, transfer, copyPath, deleteItems, eject, folderOf, newFolder, newTextFile, openApp, openNode, paste, requestClose, restoreItems, showDesktop, splitName, startRename,
  toClipboard, undoFiles, win, winOf, zipItems, type Menu, type Pc, type Place, type SortKey,
} from '@lumen/sim';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cellMenu } from './menus/cells.tsx';
import { textMenu } from './menus/text.tsx';
import { useNotPart, usePcStore, type PcStore } from './store.ts';
import ui from './ui.module.css';
import { MenuList, type MenuEntry } from './ui.tsx';

type NotPart = ReturnType<typeof useNotPart>;
interface Built {
  icons?: { name: string; icon: ReactNode; off?: boolean; on: () => void }[];
  entries: MenuEntry[];
}

const placeOf = (id: string | null): Place => (id ? { win: id } : 'desktop');

export const sortEntries = (store: PcStore, id: string | null): MenuEntry[] => {
  const w = id ? win(store.get(), id) : undefined;
  const sort = w?.app === 'explorer' ? w.data.sort : null;
  const set = (change: { key?: SortKey; down?: boolean }) => () =>
    store.update((pc) => {
      const it = id ? win(pc, id) : undefined;
      if (it?.app === 'explorer') Object.assign(it.data.sort, change);
    });
  const key = (label: string, k: SortKey): MenuEntry => ({ label, checked: sort?.key === k, on: set({ key: k }) });
  return [
    key('Name', 'name'), key('Date modified', 'modified'), key('Type', 'type'), key('Size', 'size'), 'line',
    { label: 'Ascending', checked: sort?.down === false, on: set({ down: false }) },
    { label: 'Descending', checked: sort?.down === true, on: set({ down: true }) },
  ];
};

export const viewEntries = (store: PcStore, id: string | null, notPart: NotPart): MenuEntry[] => {
  const pc = store.get();
  const w = id ? win(pc, id) : undefined;
  const view = w?.app === 'explorer' ? w.data.view : null;
  const set = (v: 'details' | 'large' | 'list') => () =>
    store.update((draft) => {
      const it = id ? win(draft, id) : undefined;
      if (it?.app === 'explorer') it.data.view = v;
    });
  return [
    { label: 'Extra large icons', on: notPart('Extra large icons') },
    { label: 'Large icons', checked: view === 'large', on: set('large') },
    { label: 'Medium icons', on: notPart('Medium icons') },
    { label: 'Small icons', on: notPart('Small icons') },
    { label: 'List', checked: view === 'list', on: set('list') },
    { label: 'Details', checked: view === 'details', on: set('details') },
    'line',
    { label: 'Compact view', on: notPart('Compact view') },
    {
      label: 'Show',
      sub: [
        { label: 'Navigation pane', checked: true, on: notPart('Navigation pane') },
        { label: 'Details pane', on: notPart('Details pane') },
        { label: 'Item check boxes', on: notPart('Item check boxes') },
        { label: 'File name extensions', checked: pc.system.extensions, on: () => store.update((d) => { d.system.extensions = !d.system.extensions; }) },
        { label: 'Hidden items', on: notPart('Hidden items') },
      ],
    },
  ];
};

function fileMenu(store: PcStore, menu: Extract<Menu, { kind: 'file' }>, notPart: NotPart): Built {
  const pc = store.get();
  const place = placeOf(menu.win);
  const nodes = menu.ids.flatMap((id) => pc.fs.nodes[id] ?? []);
  const first = nodes[0];
  if (!first) return { entries: [] };
  const run = (change: (d: Pc) => void) => () => store.update(change);
  const properties: MenuEntry = { label: 'Properties', icon: <Info16Regular />, keys: 'Alt+Enter', on: run((d) => { d.dialog = { kind: 'properties', id: first.id }; }) };
  if (first.id === 'bin') {
    const empty = !Object.values(pc.fs.nodes).some((n) => n.parent === 'bin');
    return {
      entries: [
        { label: 'Open', icon: <FolderOpen16Regular />, on: run((d) => openNode(d, first, store.screen)) },
        { label: 'Empty Recycle Bin', icon: <Delete16Regular />, off: empty, on: run((d) => { d.dialog = { kind: 'confirm-delete', ids: null }; }) },
        'line',
        properties,
      ],
    };
  }
  if (first.parent === 'bin') {
    return {
      entries: [
        { label: 'Restore', icon: <ArrowUndo16Regular />, on: run((d) => restoreItems(d, menu.ids)) },
        { label: 'Cut', icon: <Cut16Regular />, on: run((d) => toClipboard(d, menu.ids, true)) },
        { label: 'Delete', icon: <Delete16Regular />, on: run((d) => deleteItems(d, menu.ids, true)) },
        'line',
        properties,
      ],
    };
  }
  const zip = first.content?.type === 'zip';
  const ext = splitName(first.name).ext;
  const zipIt: MenuEntry = { label: 'Compressed (zipped) folder', icon: <FolderZip16Regular />, on: run((d) => zipItems(d, place)) };
  if (menu.more) {
    return {
      entries: [
        { label: 'Open', on: run((d) => openNode(d, first, store.screen)) },
        ...(zip ? [{ label: 'Extract All...', on: run((d) => { d.dialog = { kind: 'extract', id: first.id, name: splitName(first.name).base }; }) }] : []),
        ...(ext === 'docx' || ext === 'xlsx' || ext === 'pdf' ? [{ label: 'Print', on: run((d) => { openNode(d, first, store.screen); const w = d.windows.at(-1); if (w) d.dialog = { kind: 'print', win: w.id, printer: d.system.defaultPrinter, copies: 1 }; }) }] : []),
        { label: 'Send to', sub: [{ label: 'Desktop (create shortcut)', on: notPart('Shortcuts') }, zipIt, ...(pc.fs.nodes.usb ? [{ label: pc.fs.nodes.usb.name, on: run((d) => { transfer(d, menu.ids, 'usb', false); }) }] : [])] },
        'line',
        { label: 'Cut', on: run((d) => toClipboard(d, menu.ids, true)) },
        { label: 'Copy', on: run((d) => toClipboard(d, menu.ids, false)) },
        'line',
        { label: 'Create shortcut', on: notPart('Shortcuts') },
        { label: 'Delete', on: run((d) => deleteItems(d, menu.ids, false)) },
        { label: 'Rename', on: run((d) => startRename(d, place)) },
        'line',
        properties,
      ],
    };
  }
  const shareable = ext === 'docx' || ext === 'xlsx' || ext === 'pdf';
  return {
    icons: [
      { name: 'Cut', icon: <Cut16Regular />, on: run((d) => toClipboard(d, menu.ids, true)) },
      { name: 'Copy', icon: <Copy16Regular />, on: run((d) => toClipboard(d, menu.ids, false)) },
      { name: 'Rename', icon: <Rename16Regular />, on: run((d) => startRename(d, place)) },
      { name: 'Share', icon: <Share16Regular />, off: !shareable, on: run((d) => { d.dialog = { kind: 'share', file: first.id, access: 'edit', scope: 'anyone', who: '', step: 'main' }; }) },
      { name: 'Delete', icon: <Delete16Regular />, on: run((d) => deleteItems(d, menu.ids, false)) },
    ],
    entries: [
      { label: 'Open', icon: <FolderOpen16Regular />, keys: 'Enter', on: run((d) => openNode(d, first, store.screen)) },
      ...(zip ? [{ label: 'Extract All...', icon: <FolderZip16Regular />, on: run((d) => { d.dialog = { kind: 'extract', id: first.id, name: splitName(first.name).base }; }) }] : []),
      ...(first.kind === 'folder' ? [{ label: 'Pin to Quick access', icon: <Pin16Regular />, on: notPart('Pin to Quick access') }] : []),
      ...(first.kind === 'drive' && first.id === 'usb' ? [{ label: 'Eject', on: run(eject) }] : []),
      { label: 'Compress to...', icon: <FolderZip16Regular />, sub: [{ label: 'ZIP File', on: run((d) => zipItems(d, place)) }, { label: '7z File', on: notPart('7z File') }, { label: 'Additional options', on: notPart('Additional options') }] },
      { label: 'Copy as path', icon: <Link16Regular />, keys: 'Ctrl+Shift+C', on: run((d) => copyPath(d, first.id)) },
      properties,
      'line',
      { label: 'Show more options', icon: <MoreHorizontal16Regular />, on: run((d) => { d.shell.menu = { ...menu, more: true }; }) },
    ],
  };
}

function folderMenu(store: PcStore, menu: Extract<Menu, { kind: 'folder' }>, notPart: NotPart): Built {
  const pc = store.get();
  const place = placeOf(menu.win);
  const folder = folderOf(pc, place);
  const run = (change: (d: Pc) => void) => () => store.update(change);
  const canPaste = pc.clipboard?.kind === 'files' && folder !== 'bin';
  return {
    entries: [
      { label: 'View', icon: <Grid16Regular />, sub: menu.win ? viewEntries(store, menu.win, notPart) : [{ label: 'Large icons', on: notPart('Icon size') }, { label: 'Auto arrange icons', checked: true, on: notPart('Auto arrange icons') }] },
      { label: 'Sort by', icon: <ArrowSort16Regular />, sub: menu.win ? sortEntries(store, menu.win) : [{ label: 'Name', on: notPart('Sort by') }] },
      { label: 'Refresh', icon: <ArrowSync16Regular />, on: () => undefined },
      'line',
      { label: 'Paste', icon: <ClipboardPaste16Regular />, keys: 'Ctrl+V', off: !canPaste, on: run((d) => { paste(d, folder); }) },
      ...(pc.fs.undo.length ? [{ label: `Undo ${pc.fs.undo.at(-1)?.label}`, t: 'Undo', icon: <ArrowUndo16Regular />, keys: 'Ctrl+Z', on: run((d) => { undoFiles(d); }) }] : []),
      'line',
      {
        label: 'New', icon: <DocumentAdd16Regular />, off: folder === 'bin',
        sub: [
          { label: 'Folder', icon: <FolderAdd16Regular />, on: run((d) => newFolder(d, place)) },
          { label: 'Shortcut', on: notPart('Shortcuts') },
          'line',
          { label: 'Text Document', on: run((d) => newTextFile(d, place)) },
        ],
      },
      { label: 'Properties', icon: <Info16Regular />, on: run((d) => { d.dialog = { kind: 'properties', id: folder }; }) },
      ...(menu.win ? [] : ([
        'line',
        { label: 'Display settings', on: run((d) => { openApp(d, 'settings', { page: 'display', back: ['home', 'system'] }, store.screen); }) },
        { label: 'Personalize', icon: <PaintBrush16Regular />, on: run((d) => { openApp(d, 'settings', { page: 'personalization', back: ['home'] }, store.screen); }) },
      ] satisfies MenuEntry[])),
    ],
  };
}

function build(store: PcStore, menu: Menu, notPart: NotPart): Built {
  const run = (change: (d: Pc) => void) => () => store.update(change);
  switch (menu.kind) {
    case 'file':
      return fileMenu(store, menu, notPart);
    case 'folder':
      return folderMenu(store, menu, notPart);
    case 'cells':
      return cellMenu(store, menu.win, notPart);
    case 'text':
      return textMenu(store, menu, notPart);
    case 'quicklink': {
      const settings = (label: string, page: string, back: string[]): MenuEntry => ({ label, on: run((d) => { openApp(d, 'settings', { page, back }, store.screen); }) });
      const none = (label: string): MenuEntry => ({ label, on: notPart(label) });
      return {
        entries: [
          settings('Installed apps', 'installed', ['home', 'apps']), settings('Power Options', 'power', ['home', 'system']), none('Event Viewer'), none('System'), none('Device Manager'),
          settings('Network Connections', 'network', ['home']), none('Disk Management'), none('Computer Management'), none('Terminal'), 'line',
          { label: 'Task Manager', on: run((d) => { openApp(d, 'taskmgr', undefined, store.screen); }) },
          settings('Settings', 'home', []),
          { label: 'File Explorer', on: run((d) => { openApp(d, 'explorer', undefined, store.screen); }) },
          none('Run'), 'line',
          { label: 'Shut down or sign out', sub: [none('Sign out'), { label: 'Sleep', on: run((d) => { d.shell.locked = true; }) }, none('Shut down'), { label: 'Restart', on: run(askRestart) }] },
          { label: 'Desktop', on: run(showDesktop) },
        ],
      };
    }
    case 'usb':
      return {
        entries: [
          { label: 'Open Devices and Printers', on: run((d) => { openApp(d, 'settings', { page: 'printers', back: ['home', 'bluetooth'] }, store.screen); }) },
          'line',
          { label: 'Eject USB Mass Storage Device', t: 'Eject USB', on: run(eject) },
        ],
      };
    case 'taskbar': {
      const open = winOf(store.get(), menu.app);
      const pinned = store.get().pinned.includes(menu.app);
      const pin = run((d) => { d.pinned = pinned ? d.pinned.filter((a) => a !== menu.app) : [...d.pinned, menu.app]; });
      return {
        entries: [
          { label: APP_NAMES[menu.app], t: 'open-app', on: run((d) => { openApp(d, menu.app, undefined, store.screen); }) },
          { label: pinned ? 'Unpin from taskbar' : 'Pin to taskbar', icon: <Pin16Regular />, on: pin },
          ...(open ? [{ label: 'End task', on: notPart('End task here') }, { label: 'Close window', on: run((d) => requestClose(d, open.id)) }] : []),
        ],
      };
    }
    case 'start':
      return {
        entries: [
          { label: 'Open', on: run((d) => { openApp(d, menu.app, undefined, store.screen); }) },
          { label: 'Unpin from Start', on: notPart('Unpin from Start') },
          { label: 'Pin to taskbar', icon: <Pin16Regular />, on: run((d) => { if (!d.pinned.includes(menu.app)) d.pinned.push(menu.app); }) },
          { label: 'Run as administrator', on: notPart('Run as administrator') },
        ],
      };
  }
}

export function ContextMenu({ menu }: { menu: Menu }) {
  const store = usePcStore();
  const notPart = useNotPart();
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ left: menu.x, top: menu.y });
  const { icons, entries } = build(store, menu, notPart);
  const close = () => store.update((pc) => { pc.shell.menu = null; });

  useLayoutEffect(() => {
    const size = box.current?.firstElementChild;
    if (!(size instanceof HTMLElement)) return;
    const { offsetWidth: w, offsetHeight: h } = size;
    const up = ['taskbar', 'usb', 'quicklink'].includes(menu.kind);
    setAt({
      left: Math.max(4, Math.min(menu.x, store.screen.w - w - 6)),
      top: Math.max(4, up ? Math.min(menu.y, store.screen.h - 56) - h : Math.min(menu.y, store.screen.h - h - 52)),
    });
    size.querySelector('button')?.focus({ preventScroll: true });
  }, [menu, store]);

  return (
    <div ref={box} style={{ position: 'absolute', zIndex: 8000, ...at }} data-flyout>
      <div className={ui.menu} style={{ position: 'static', padding: 0 }}>
        {icons && (
          <div className={ui.iconRow}>
            {icons.map(({ name, icon, off, on }) => (
              <button key={name} type="button" disabled={off} data-t={`menu:${name}`} onClick={() => { close(); on(); }}>
                {icon}
                {name}
              </button>
            ))}
          </div>
        )}
        <MenuList key={menu.kind === 'file' && menu.more ? 'more' : 'short'} className={ui.flat} entries={entries} close={close} />
      </div>
    </div>
  );
}

