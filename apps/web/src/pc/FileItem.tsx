import { commitRename, openNode, pick, selection, sizeInKb, splitName, typeName, type FsNode, type Place } from '@lumen/sim';
import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { dragFiles } from './drag.ts';
import css from './files.module.css';
import { cx } from '../lib/cx.ts';
import { BinIcon, FileIcon } from './icons.tsx';
import { usePc, usePcStore } from './store.ts';

export const shownName = (node: FsNode, extensions: boolean): string =>
  node.kind === 'file' && !extensions ? splitName(node.name).base : node.name;

export const shownDate = (iso: string): string => {
  const [date = '', time = ''] = iso.split('T');
  return `${date.split('-').reverse().join('/')} ${time.slice(0, 5)}`;
};

function NameBox({ node, place, start }: { node: FsNode; place: Place; start: string }) {
  const store = usePcStore();
  const box = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    const input = box.current;
    if (!input) return;
    input.focus();
    // Windows selects the name without the extension.
    input.setSelectionRange(0, node.kind === 'file' && start === node.name ? splitName(start).base.length : start.length);
  }, [node, start]);
  const finish = (name: string) => {
    if (done.current) return;
    done.current = true;
    store.update((pc) => commitRename(pc, place, name));
  };
  return (
    <input
      ref={box}
      className={css.rename}
      defaultValue={start}
      aria-label="File name"
      data-t="rename-box"
      spellCheck={false}
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onBlur={(e) => finish(e.target.value)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') finish(e.currentTarget.value);
        if (e.key === 'Escape') finish('');
      }}
    />
  );
}

export function FileItem({ node, place, order, look, children }: { node: FsNode; place: Place; order: string[]; look: 'details' | 'list' | 'large' | 'desk'; children?: ReactNode }) {
  const store = usePcStore();
  const extensions = usePc((pc) => pc.system.extensions);
  const selected = usePc((pc) => selection(pc, place).selected.includes(node.id));
  const renaming = usePc((pc) => selection(pc, place).renaming === node.id);
  const cut = usePc((pc) => pc.clipboard?.kind === 'files' && pc.clipboard.cut && pc.clipboard.ids.includes(node.id));
  const full = usePc((pc) => node.id === 'bin' && Object.values(pc.fs.nodes).some((n) => n.parent === 'bin'));
  const name = shownName(node, extensions);
  const size = look === 'details' || look === 'list' ? 18 : 48;

  const down = (event: PointerEvent) => {
    if (event.button === 2) {
      if (!selected) store.update((pc) => pick(pc, place, node.id, 'one', order));
      return;
    }
    const how = event.ctrlKey ? 'toggle' : event.shiftKey ? 'range' : 'one';
    if (how !== 'one' || !selected) store.update((pc) => pick(pc, place, node.id, how, order));
    const ids = selection(store.get(), place).selected;
    if (ids.includes(node.id)) dragFiles(event, store, ids, name);
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the list that holds the files handles the arrow keys, Enter and typing
    <div
      role="option"
      aria-selected={selected}
      tabIndex={-1}
      className={cx(css.item, css[look])}
      data-t={`file:${node.name}`}
      data-cut={cut ? '' : undefined}
      data-drop={node.kind === 'file' ? undefined : node.id}
      title={look === 'details' ? undefined : name}
      onPointerDown={down}
      onClick={(event) => {
        if (!event.ctrlKey && !event.shiftKey && selection(store.get(), place).selected.length > 1) store.update((pc) => pick(pc, place, node.id, 'one', order));
      }}
      onDoubleClick={() => {
        store.update((pc) => {
          const w = place !== 'desktop' ? pc.windows.find((v) => v.id === place.win) : undefined;
          if (w?.app === 'explorer' && node.kind !== 'file' && node.parent !== 'bin') {
            w.data.back.push(w.data.folder);
            Object.assign(w.data, { folder: node.id, forward: [], selected: [], anchor: null, query: '' });
          } else if (node.parent === 'bin') pc.dialog = { kind: 'properties', id: node.id };
          else openNode(pc, node, store.screen);
        });
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const at = store.point(event);
        store.update((pc) => {
          const { selected: ids } = selection(pc, place);
          pc.shell.menu = { kind: 'file', win: place === 'desktop' ? null : place.win, ids: ids.includes(node.id) ? ids : [node.id], ...at, more: false };
        });
      }}
    >
      {look === 'details' ? (
        <>
          <span>
            <FileIcon node={node} size={size} />
            {renaming ? <NameBox node={node} place={place} start={name} /> : <span className={css.name}>{name}</span>}
          </span>
          <span>{node.origin ? node.origin.path.replaceAll('/', '\\') : shownDate(node.modified)}</span>
          <span>{node.origin ? shownDate(node.origin.deleted) : typeName(node)}</span>
          <span>{node.kind === 'file' ? sizeInKb(node.size) : ''}</span>
        </>
      ) : (
        <>
          {node.id === 'bin' ? <BinIcon size={size} full={full} /> : <FileIcon node={node} size={size} />}
          {renaming ? <NameBox node={node} place={place} start={name} /> : <span className={css.name}>{name}</span>}
        </>
      )}
      {children}
    </div>
  );
}

