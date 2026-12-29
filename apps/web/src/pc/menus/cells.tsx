import { ClipboardPaste16Regular, Copy16Regular, Cut16Regular } from '@fluentui/react-icons';
import { changeSheet, clearSelection, copyRange, deleteLine, insertLine, LAST_COL, LAST_ROW, parseRange, pasteRange, sortBy, win, type Pc } from '@lumen/sim';
import type { PcStore } from '../store.ts';
import type { MenuEntry } from '../ui.tsx';

/** The right mouse button in the spreadsheet: on cells, on a row number or on a column letter. */
export function cellMenu(store: PcStore, id: string, notPart: (name: string) => () => void): { entries: MenuEntry[] } {
  const run = (change: (pc: Pc) => void) => () => store.update(change);
  const w = win(store.get(), id);
  const { from, to } = parseRange(w?.app === 'sheet' ? w.data.range : 'A1');
  const line = from.col === 0 && to.col === LAST_COL ? 'row' : from.row === 0 && to.row === LAST_ROW ? 'col' : null;
  const [first, count] = line === 'row' ? [from.row, to.row - from.row + 1] : [from.col, to.col - from.col + 1];
  const times = (change: typeof insertLine) => run((pc) => changeSheet(pc, id, (s) => Array.from({ length: count }).reduce<typeof s>((x) => change(x, line ?? 'row', first), s)));
  return {
    entries: [
      { label: 'Cut', keys: 'Ctrl+X', icon: <Cut16Regular />, on: run((pc) => copyRange(pc, id, true)) },
      { label: 'Copy', keys: 'Ctrl+C', icon: <Copy16Regular />, on: run((pc) => copyRange(pc, id)) },
      { label: 'Paste', keys: 'Ctrl+V', icon: <ClipboardPaste16Regular />, off: !store.get().clipboard, on: run((pc) => pasteRange(pc, id)) },
      'line',
      line ? { label: 'Insert', on: times(insertLine) } : { label: 'Insert…', on: notPart('Insert Cells') },
      line ? { label: 'Delete', on: times(deleteLine) } : { label: 'Delete…', on: notPart('Delete Cells') },
      { label: 'Clear Contents', on: run((pc) => clearSelection(pc, id)) },
      ...(line ? [] : ([
        'line',
        { label: 'Sort A to Z', on: run((pc) => sortBy(pc, id, false)) },
        { label: 'Sort Z to A', on: run((pc) => sortBy(pc, id, true)) },
      ] satisfies MenuEntry[])),
      'line',
      { label: 'Format Cells…', on: notPart('Format Cells') },
    ],
  };
}
