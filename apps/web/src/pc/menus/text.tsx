import { ClipboardPaste16Regular, CommentAdd16Regular, Copy16Regular, Cut16Regular } from '@fluentui/react-icons';
import { caret, copyWords, cutWords, editWord, isCaret, pasteWords, replaceText, win, type Menu, type Pc } from '@lumen/sim';
import type { PcStore } from '../store.ts';
import type { MenuEntry } from '../ui.tsx';

/** The right mouse button in the word processor. A misspelled word brings its correction. */
export function textMenu(store: PcStore, menu: Extract<Menu, { kind: 'text' }>, notPart: (name: string) => () => void): { entries: MenuEntry[] } {
  const { typo, win: id } = menu;
  const run = (change: (pc: Pc) => void) => () => store.update(change);
  const w = win(store.get(), id);
  const none = w?.app !== 'word' || !w.data.sel || isCaret(w.data.sel);
  return {
    entries: [
      ...(typo ? ([
        { label: typo.fix, on: run((pc) => editWord(pc, id, (doc) => ({ doc: replaceText(doc, typo.block, typo.from, typo.to, typo.fix), sel: caret(typo.block, typo.from + typo.fix.length) }))) },
        { label: 'Ignore All', on: notPart('Ignore All') },
        'line',
      ] satisfies MenuEntry[]) : []),
      { label: 'Cut', keys: 'Ctrl+X', icon: <Cut16Regular />, off: none, on: run((pc) => cutWords(pc, id)) },
      { label: 'Copy', keys: 'Ctrl+C', icon: <Copy16Regular />, off: none, on: run((pc) => copyWords(pc, id)) },
      { label: 'Paste', keys: 'Ctrl+V', icon: <ClipboardPaste16Regular />, on: run((pc) => pasteWords(pc, id)) },
      'line',
      { label: 'New Comment', icon: <CommentAdd16Regular />, off: none, on: run((pc) => { const now = win(pc, id); if (now?.app === 'word') now.data.panel = 'comments'; }) },
      { label: 'Font…', on: notPart('Font') },
      { label: 'Paragraph…', on: notPart('Paragraph') },
    ],
  };
}
