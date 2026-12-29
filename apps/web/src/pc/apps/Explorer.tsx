import {
  Add16Regular, ArrowClockwise16Regular, ArrowLeft16Regular, ArrowRight16Regular, ArrowSort16Regular, ArrowUndo16Regular, ArrowUp16Regular, ChevronDown16Regular, ChevronRight12Regular, ChevronUp12Regular,
  ClipboardPaste16Regular, Copy16Regular, Cut16Regular, Delete16Regular, Desktop16Regular, Dismiss12Regular, Dismiss16Regular, Eye16Regular, FolderZip16Regular, Home16Regular, Image16Regular,
  MoreHorizontal16Regular, PanelRight16Regular, Rename16Regular, Search16Regular, Share16Regular,
} from '@fluentui/react-icons';
import {
  children, copyPath, deleteItems, eject, find, goBack, goTo, goUp, newFolder, newTextFile, paste, pick, requestClose, restoreItems, shownItems, sizeInKb, splitName, startRename, toClipboard,
  undoFiles, win, windowsPath, zipItems, type ExplorerData, type FsNode, type Pc, type SortKey, type WinOf, type ZipEntry,
} from '@lumen/sim';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FileItem, shownDate, shownName } from '../FileItem.tsx';
import { DriveIcon, FileIcon, FolderIcon } from '../icons.tsx';
import { fileKeys, isTyping } from '../keys.ts';
import { sortEntries, viewEntries } from '../Menus.tsx';
import { useNotPart, usePc, usePcStore, useWinAct, useWinKeys } from '../store.ts';
import { Drop } from '../ui.tsx';
import { TitleBar } from '../Window.tsx';
import css from './explorer.module.css';

const QUICK = ['desktop', 'downloads', 'documents', 'pictures', 'music', 'videos'];
const USED = 0.71;

function Address({ data, go }: { data: ExplorerData; go: (folder: string) => void }) {
  const fs = usePc((pc) => pc.fs);
  const act = usePcStore();
  const [typing, setTyping] = useState(false);
  const crumbs: { id: string; name: string }[] = [];
  for (let at: string | null = data.folder; at && at !== 'c'; at = fs.nodes[at]?.parent ?? null) {
    const node = fs.nodes[at];
    if (node) crumbs.unshift({ id: at, name: node.name });
  }
  if (data.folder === 'home') crumbs.push({ id: 'home', name: 'Home' });
  else if (data.folder === 'thispc' || crumbs[0]?.id === 'usb') crumbs.unshift({ id: 'thispc', name: 'This PC' });
  if (typing) {
    return (
      <div className={css.address}>
        <input
          autoFocus
          aria-label="Address"
          data-t="address"
          defaultValue={NAMES[data.folder] ?? windowsPath(fs, data.folder)}
          onFocus={(e) => e.target.select()}
          onBlur={() => setTyping(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setTyping(false);
            if (e.key !== 'Enter') return;
            const typed = e.currentTarget.value.trim();
            const node = find(fs, typed.replace(/^C:\\Users\\Office\\/i, '').replace(/^E:/i, 'usb').replaceAll('\\', '/'));
            setTyping(false);
            if (node && node.kind !== 'file') go(node.id);
            else act.update((pc) => { pc.dialog = { kind: 'note', icon: 'error', title: 'File Explorer', text: `Windows can't find '${typed}'. Check the spelling and try again.` }; });
          }}
        />
      </div>
    );
  }
  return (
    <div className={css.address}>
      {crumbs.map((c) => (
        <span key={c.id} style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <ChevronRight12Regular />
          <button type="button" className={css.crumb} data-t={`crumb:${c.name}`} onClick={() => go(c.id)}>{c.name}</button>
        </span>
      ))}
      <button type="button" className={css.blank} aria-label="Type an address" onClick={() => setTyping(true)} />
    </div>
  );
}
const NAMES: Record<string, string> = { home: 'Home', thispc: 'This PC' };

function ZipView({ entries, open }: { entries: ZipEntry[]; open: () => void }) {
  const extensions = usePc((pc) => pc.system.extensions);
  return (
    <>
      <div className={css.head}><button type="button">Name</button><button type="button">Date modified</button><button type="button">Type</button><button type="button">Size</button></div>
      {entries.map((e) => (
        // biome-ignore lint/a11y/noStaticElementInteractions: "Extract all" above does the same work with one button
        <div key={e.name} className={css.head} style={{ position: 'static', border: 0, minHeight: 28, alignItems: 'center', color: 'var(--w-text)' }} onDoubleClick={open}>
          <span style={{ display: 'flex', gap: 8, alignItems: 'center', overflow: 'hidden', whiteSpace: 'nowrap' }}><FileIcon node={e} size={18} />{e.kind === 'file' && !extensions ? splitName(e.name).base : e.name}</span>
          <span>{shownDate(e.modified)}</span>
          <span>{e.kind === 'folder' ? 'File folder' : splitName(e.name).ext.toUpperCase()}</span>
          <span style={{ textAlign: 'right' }}>{e.kind === 'file' ? sizeInKb(e.size) : ''}</span>
        </div>
      ))}
    </>
  );
}

export default function Explorer({ id }: { id: string }) {
  const store = usePcStore();
  const { update } = store;
  const data = usePc((pc) => (win(pc, id) as WinOf<'explorer'>).data);
  const fs = usePc((pc) => pc.fs);
  const extensions = usePc((pc) => pc.system.extensions);
  const canPaste = usePc((pc) => pc.clipboard?.kind === 'files');
  const change = useWinAct(id, 'explorer');
  const notPart = useNotPart();
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const place = { win: id };

  const items = useMemo(() => shownItems({ fs } as Pc, data), [fs, data]);
  const order = items.map((n) => n.id);
  const node = fs.nodes[data.folder];
  const zip = node?.content?.type === 'zip' ? node.content : null;
  const inBin = data.folder === 'bin' && !data.query;
  const title = data.query ? `Search results in ${NAMES[data.folder] ?? node?.name}` : (NAMES[data.folder] ?? (node ? shownName(node, extensions) : 'File Explorer'));
  const chosen = data.selected.flatMap((s) => fs.nodes[s] ?? []);
  const one = chosen.length > 0;
  const bytes = chosen.reduce((sum, n) => sum + n.size, 0);
  const readOnly = data.folder === 'home' || data.folder === 'thispc' || inBin || Boolean(zip);

  const run = (work: (pc: Pc) => void) => () => update(work);
  const go = (folder: string) => change((d) => goTo(d, folder));
  const last = data.selected.at(-1);
  // biome-ignore lint/correctness/useExhaustiveDependencies: scrolls when the selection or the folder changes
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [last, data.folder]);

  useWinKeys(id, (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.ctrlKey && (key === 'f' || key === 'e')) {
      search.current?.focus();
      return true;
    }
    if (isTyping(e)) return false;
    if (e.altKey && key === 'ArrowLeft') return Boolean(change((d) => goBack(d, 'back'))) || true;
    if (e.altKey && key === 'ArrowRight') return Boolean(change((d) => goBack(d, 'forward'))) || true;
    if (e.altKey && key === 'ArrowUp') return Boolean(change((d, pc) => goUp(pc, d))) || true;
    if (key === 'Backspace') return Boolean(change((d) => goBack(d, 'back'))) || true;
    if (key === 'F5') return true;
    const width = list.current?.clientWidth ?? 0;
    const columns = data.view === 'large' ? Math.max(1, Math.floor((width - 12) / 110)) : data.view === 'list' ? Math.max(1, Math.floor((width - 12) / 210)) : 1;
    return fileKeys(e, store, place, order, columns, data.folder);
  });

  const heads: { key: SortKey; label: string }[] = [
    { key: 'name', label: 'Name' },
    { key: 'modified', label: inBin ? 'Original location' : 'Date modified' },
    { key: 'type', label: inBin ? 'Date deleted' : 'Type' },
    { key: 'size', label: 'Size' },
  ];
  const listing = (
    <>
      {data.view === 'details' && (
        <div className={css.head}>
          {heads.map((h) => (
            <button key={h.key} type="button" data-t={`column:${h.label}`} onClick={() => change((d) => { d.sort = { key: h.key, down: d.sort.key === h.key ? !d.sort.down : false }; })}>
              {h.label}
              {data.sort.key === h.key && <ChevronUp12Regular style={data.sort.down ? { rotate: '180deg' } : undefined} />}
            </button>
          ))}
        </div>
      )}
      <div role="listbox" aria-label={title} aria-multiselectable="true" className={data.view === 'large' ? css.grid : data.view === 'list' ? css.columns : undefined}>
        {items.map((n) => <FileItem key={n.id} node={n} place={place} order={order} look={data.view} />)}
      </div>
      {items.length === 0 && <p className={css.empty}>{data.query ? 'No items match your search.' : inBin ? 'The Recycle Bin is empty.' : 'This folder is empty.'}</p>}
    </>
  );

  const folderButton = (folder: FsNode) => (
    <button key={folder.id} type="button" data-t={`quick:${folder.name}`} data-drop={folder.id} onDoubleClick={() => go(folder.id)} onKeyDown={(e) => { if (e.key === 'Enter') go(folder.id); }}>
      <FolderIcon size={40} /> {folder.name}
    </button>
  );

  const count = zip ? zip.entries.length : items.length;
  return (
    <>
      <TitleBar id={id}>
        <div className={css.tab}>
          <FileIcon node={node ?? { kind: 'folder', name: title }} size={16} />
          <span>{title}</span>
          <button type="button" aria-label="Close tab" onClick={run((pc) => requestClose(pc, id))}><Dismiss12Regular /></button>
        </div>
        <button type="button" className={css.plus} aria-label="Add new tab" onClick={notPart('A new tab')}><Add16Regular /></button>
      </TitleBar>
      <div className={css.nav}>
        <button type="button" className={css.round} aria-label="Back" title="Back (Alt + Left Arrow)" data-t="back" disabled={!data.back.length && !data.query} onClick={() => change((d) => goBack(d, 'back'))}><ArrowLeft16Regular /></button>
        <button type="button" className={css.round} aria-label="Forward" title="Forward (Alt + Right Arrow)" data-t="forward" disabled={!data.forward.length} onClick={() => change((d) => goBack(d, 'forward'))}><ArrowRight16Regular /></button>
        <button type="button" className={css.round} aria-label="Up" title="Up (Alt + Up Arrow)" data-t="up" disabled={data.folder === 'home'} onClick={() => change((d, pc) => goUp(pc, d))}><ArrowUp16Regular /></button>
        <button type="button" className={css.round} aria-label="Refresh" title="Refresh (F5)" onClick={() => change((d) => { d.selected = []; })}><ArrowClockwise16Regular /></button>
        <Address data={data} go={go} />
        <div className={css.search}>
          <input ref={search} value={data.query} placeholder={`Search ${title.startsWith('Search') ? '' : title}`} aria-label="Search this folder" data-t="explorer-search" spellCheck={false} onChange={(e) => change((d) => { d.query = e.target.value; d.selected = []; })} />
          <button type="button" aria-label={data.query ? 'Clear the search' : 'Search'} data-t="clear-search" onClick={() => change((d) => { d.query = ''; })}>{data.query ? <Dismiss16Regular /> : <Search16Regular />}</button>
        </div>
      </div>
      <div className={css.commands} data-bin={inBin || undefined} role="toolbar" aria-label="Commands">
        <Drop
          t="new"
          label="New"
          className={css.command}
          entries={[
            { label: 'Folder', icon: <FolderIcon size={16} />, keys: 'Ctrl+Shift+N', off: readOnly, on: run((pc) => newFolder(pc, place)) },
            { label: 'Shortcut', off: readOnly, on: notPart('Shortcuts') },
            'line',
            { label: 'Text Document', off: readOnly, on: run((pc) => newTextFile(pc, place)) },
          ]}
        >
          <Add16Regular /> New <ChevronDown16Regular />
        </Drop>
        <span className={css.split} />
        <button type="button" className={css.command} aria-label="Cut" title="Cut (Ctrl + X)" data-t="cut" disabled={!one} onClick={run((pc) => toClipboard(pc, data.selected, true))}><Cut16Regular /></button>
        <button type="button" className={css.command} aria-label="Copy" title="Copy (Ctrl + C)" data-t="copy" disabled={!one} onClick={run((pc) => toClipboard(pc, data.selected, false))}><Copy16Regular /></button>
        <button type="button" className={`${css.command} ${css.never}`} aria-label="Paste" title="Paste (Ctrl + V)" data-t="paste" disabled={!canPaste || readOnly} onClick={run((pc) => { paste(pc, data.folder); })}><ClipboardPaste16Regular /></button>
        <button type="button" className={`${css.command} ${css.never}`} aria-label="Rename" title="Rename (F2)" data-t="rename" disabled={!one || inBin} onClick={run((pc) => startRename(pc, place))}><Rename16Regular /></button>
        <button type="button" className={`${css.command} ${css.never}`} aria-label="Share" title="Share" data-t="share" disabled={chosen[0]?.kind !== 'file' || inBin} onClick={run((pc) => { pc.dialog = { kind: 'share', file: data.selected[0] ?? '', access: 'edit', scope: 'anyone', who: '', step: 'main' }; })}><Share16Regular /></button>
        <button type="button" className={css.command} aria-label="Delete" title="Delete (Delete)" data-t="delete" disabled={!one} onClick={run((pc) => deleteItems(pc, data.selected, false))}><Delete16Regular /></button>
        <span className={css.split} />
        <Drop t="sort" label="Sort" className={css.command} entries={sortEntries(store, id)}><ArrowSort16Regular /> <span className={css.word}>Sort</span> <ChevronDown16Regular /></Drop>
        <Drop t="view" label="View" className={css.command} entries={viewEntries(store, id, notPart)}><Eye16Regular /> <span className={css.word}>View</span> <ChevronDown16Regular /></Drop>
        {inBin && (
          <>
            <button type="button" className={css.command} data-t="empty-bin" disabled={!items.length} onClick={run((pc) => { pc.dialog = { kind: 'confirm-delete', ids: null }; })}><Delete16Regular /> Empty Recycle Bin</button>
            <button type="button" className={css.command} data-t="restore" disabled={!items.length} onClick={run((pc) => restoreItems(pc, one ? data.selected : order))}><ArrowUndo16Regular /> {one ? 'Restore the selected items' : 'Restore all items'}</button>
          </>
        )}
        {(zip || chosen[0]?.content?.type === 'zip') && (
          <button type="button" className={css.command} data-t="extract-all" onClick={run((pc) => { const z = zip && node ? node : chosen[0]; if (z) pc.dialog = { kind: 'extract', id: z.id, name: splitName(z.name).base }; })}><FolderZip16Regular /> Extract all</button>
        )}
        {data.selected[0] === 'usb' && <button type="button" className={css.command} data-t="eject" onClick={run(eject)}>Eject</button>}
        <Drop
          t="more"
          label="See more"
          className={css.command}
          entries={[
            { label: 'Undo', icon: <ArrowUndo16Regular />, off: !fs.undo.length, on: run((pc) => { undoFiles(pc); }) },
            { label: 'Compress to ZIP file', icon: <FolderZip16Regular />, off: !one, on: run((pc) => zipItems(pc, place)) },
            { label: 'Copy path', off: !one, on: run((pc) => copyPath(pc, data.selected[0] ?? '')) },
            { label: 'Properties', off: !one, on: run((pc) => { pc.dialog = { kind: 'properties', id: data.selected[0] ?? '' }; }) },
            'line',
            { label: 'Select all', on: () => change((d) => { d.selected = order; }) },
            { label: 'Options', on: notPart('Options') },
          ]}
        >
          <MoreHorizontal16Regular />
        </Drop>
        <button type="button" className={css.command} aria-label="Details" style={{ marginLeft: 'auto' }} onClick={notPart('Details pane')}><PanelRight16Regular /> <span className={css.word}>Details</span></button>
      </div>
      <div className={css.middle}>
        <nav className={css.side} aria-label="Navigation pane">
          <button type="button" aria-current={data.folder === 'home'} data-t="nav:Home" onClick={() => go('home')}><Home16Regular /> Home</button>
          <button type="button" onClick={notPart('Gallery')}><Image16Regular /> Gallery</button>
          <hr />
          {QUICK.flatMap((q) => fs.nodes[q] ?? []).map((n) => (
            <button key={n.id} type="button" aria-current={data.folder === n.id} data-t={`nav:${n.name}`} data-drop={n.id} onClick={() => go(n.id)}><FileIcon node={n} size={16} /> {n.name}</button>
          ))}
          <hr />
          <button type="button" aria-current={data.folder === 'thispc'} data-t="nav:This PC" onClick={() => go('thispc')}><Desktop16Regular /> This PC</button>
          {fs.nodes.usb && <button type="button" aria-current={data.folder === 'usb'} data-t="nav:USB" data-drop="usb" onClick={() => go('usb')}><DriveIcon size={16} usb /> {fs.nodes.usb.name}</button>}
        </nav>
        <div
          ref={list}
          className={css.files}
          role="group"
          aria-label={title}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: an empty folder must take the focus, or Ctrl+V does nothing in it
          tabIndex={0}
          data-t="file-area"
          data-drop={readOnly ? undefined : data.folder}
          onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('[role="option"], button')) update((pc) => pick(pc, place, null, 'one', order)); }}
          onContextMenu={(e) => {
            e.preventDefault();
            if (data.folder === 'home' || data.folder === 'thispc' || zip) return;
            const at = store.point(e);
            update((pc) => { pc.shell.menu = { kind: 'folder', win: id, folder: data.folder, ...at, more: false }; });
          }}
        >
          {zip ? (
            <ZipView entries={zip.entries} open={notPart('Opening files inside a zip. Extract them first')} />
          ) : data.folder === 'home' && !data.query ? (
            <>
              <p className={css.section}>Quick access</p>
              <div className={css.quickFolders}>{QUICK.flatMap((q) => fs.nodes[q] ?? []).map(folderButton)}</div>
              <p className={css.section}>Recent</p>
              <div role="listbox" aria-label="Recent" aria-multiselectable="true">{items.map((n) => <FileItem key={n.id} node={n} place={place} order={order} look="details" />)}</div>
            </>
          ) : data.folder === 'thispc' && !data.query ? (
            <>
              <p className={css.section}>Devices and drives</p>
              <div className={css.drives}>
                {items.map((n) => (
                  <button key={n.id} type="button" data-t={`drive:${n.id}`} data-drop={n.id === 'usb' ? 'usb' : undefined} onClick={() => change((d) => { d.selected = [n.id]; })} onDoubleClick={() => (n.id === 'c' ? notPart('The C: drive')() : go(n.id))} onKeyDown={(e) => { if (e.key === 'Enter' && n.id !== 'c') go(n.id); }}>
                    <DriveIcon size={40} usb={n.id === 'usb'} />
                    <span>{n.name}<span className={css.gauge}><i style={{ width: `${n.id === 'c' ? USED * 100 : 4 + children(fs, n.id).length}%` }} /></span>{n.id === 'c' ? '69 GB free of 237 GB' : '28.7 GB free of 28.8 GB'}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            listing
          )}
        </div>
      </div>
      <footer className={css.status}>
        <span>{count} {count === 1 ? 'item' : 'items'}</span>
        {one && <span>{chosen.length} {chosen.length === 1 ? 'item' : 'items'} selected {bytes > 0 && sizeInKb(bytes)}</span>}
      </footer>
    </>
  );
}
