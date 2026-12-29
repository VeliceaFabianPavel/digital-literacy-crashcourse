import { Add16Regular, Dismiss12Regular, Settings16Regular } from '@fluentui/react-icons';
import { active, askSaveAs, isDirty, openApp, requestClose, save, titleOf, win, type WinOf } from '@lumen/sim';
import { useEffect, useRef, useState } from 'react';
import { AppIcon } from '../icons.tsx';
import { useNotPart, usePc, usePcStore, useWinAct, useWinKeys } from '../store.ts';
import { Drop } from '../ui.tsx';
import { TitleBar } from '../Window.tsx';
import tabs from './explorer.module.css';
import css from './notepad.module.css';

export default function Notepad({ id }: { id: string }) {
  const { update, screen } = usePcStore();
  const data = usePc((pc) => (win(pc, id) as WinOf<'notepad'>).data);
  const title = usePc((pc) => titleOf(pc, win(pc, id) as WinOf<'notepad'>).replace(/ - Notepad$/, ''));
  const dirty = usePc((pc) => isDirty(win(pc, id) as WinOf<'notepad'>));
  const front = usePc((pc) => active(pc)?.id === id);
  const change = useWinAct(id, 'notepad');
  const notPart = useNotPart();
  const box = useRef<HTMLTextAreaElement>(null);
  const [caret, setCaret] = useState(0);
  const before = data.text.slice(0, caret).split('\n');

  useEffect(() => { if (front) box.current?.focus({ preventScroll: true }); }, [front]);
  useWinKeys(id, (e) => {
    const key = e.key.toLowerCase();
    if (e.ctrlKey && key === 's') {
      update((pc) => (e.shiftKey ? askSaveAs(pc, id) : save(pc, id)));
      return true;
    }
    if (e.ctrlKey && key === 'o') {
      update((pc) => { pc.dialog = { kind: 'open', win: id, folder: 'documents', filter: ['txt'], pick: null, purpose: 'open' }; });
      return true;
    }
    if (e.ctrlKey && key === 'p') {
      update((pc) => { pc.dialog = { kind: 'print', win: id, printer: pc.system.defaultPrinter, copies: 1 }; });
      return true;
    }
    return false;
  });

  return (
    <>
      <TitleBar id={id}>
        <div className={tabs.tab}>
          <AppIcon app="notepad" size={16} />
          <span>{title.replace(/^\*/, '')}</span>
          <button type="button" aria-label="Close tab" onClick={() => update((pc) => requestClose(pc, id))}>{dirty ? '●' : <Dismiss12Regular />}</button>
        </div>
        <button type="button" className={tabs.plus} aria-label="Add new tab" onClick={() => update((pc) => { openApp(pc, 'notepad', undefined, screen); })}><Add16Regular /></button>
      </TitleBar>
      <div className={css.menus}>
        <Drop
          t="menu-file"
          label="File"
          className={css.menu}
          entries={[
            { label: 'New window', keys: 'Ctrl+Shift+N', on: () => update((pc) => { openApp(pc, 'notepad', undefined, screen); }) },
            { label: 'Open', keys: 'Ctrl+O', on: () => update((pc) => { pc.dialog = { kind: 'open', win: id, folder: 'documents', filter: ['txt'], pick: null, purpose: 'open' }; }) },
            { label: 'Save', keys: 'Ctrl+S', on: () => update((pc) => save(pc, id)) },
            { label: 'Save as', keys: 'Ctrl+Shift+S', on: () => update((pc) => askSaveAs(pc, id)) },
            'line',
            { label: 'Print', keys: 'Ctrl+P', on: () => update((pc) => { pc.dialog = { kind: 'print', win: id, printer: pc.system.defaultPrinter, copies: 1 }; }) },
            'line',
            { label: 'Exit', on: () => update((pc) => requestClose(pc, id)) },
          ]}
        >
          File
        </Drop>
        <Drop
          t="menu-edit"
          label="Edit"
          className={css.menu}
          entries={[
            { label: 'Undo', keys: 'Ctrl+Z', on: () => { box.current?.focus(); document.execCommand('undo'); } },
            'line',
            { label: 'Select all', keys: 'Ctrl+A', on: () => { box.current?.focus(); box.current?.select(); } },
            { label: 'Time/Date', keys: 'F5', on: () => change((d, pc) => { d.text += `${pc.now.slice(11, 16)} ${pc.now.slice(0, 10).split('-').reverse().join('/')}`; }) },
            { label: 'Find', keys: 'Ctrl+F', on: notPart('Find') },
            { label: 'Font', on: notPart('Font') },
          ]}
        >
          Edit
        </Drop>
        <Drop t="menu-view" label="View" className={css.menu} entries={[{ label: 'Zoom', on: notPart('Zoom') }, { label: 'Status bar', checked: true, on: notPart('Status bar') }, { label: 'Word wrap', checked: true, on: notPart('Word wrap') }]}>View</Drop>
        <button type="button" className={css.menu} style={{ marginLeft: 'auto' }} aria-label="Settings" onClick={notPart('Notepad settings')}><Settings16Regular /></button>
      </div>
      <textarea
        ref={box}
        className={css.text}
        aria-label="Text"
        data-t="notepad-text"
        spellCheck={false}
        value={data.text}
        onChange={(e) => change((d) => { d.text = e.target.value; })}
        onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
      />
      <footer className={css.status}>
        <span>Ln {before.length}, Col {(before.at(-1)?.length ?? 0) + 1}</span>
        <span>{data.text.length} characters</span>
        <span style={{ marginLeft: 'auto' }}>100%</span>
        <span>Windows (CRLF)</span>
        <span>UTF-8</span>
      </footer>
    </>
  );
}
