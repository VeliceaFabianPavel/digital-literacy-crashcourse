import { cellName, colName, parseRange, setFilter, sortBy, changeSheet, type Results, type Sheet } from '@lumen/sim';
import { useState } from 'react';
import { usePcStore } from '../../store.ts';
import { Button, useOutside } from '../../ui.tsx';
import css from './sheet.module.css';

interface Props { id: string; sheet: Sheet; col: number; results: Results; shown: (cell: string) => string; close: () => void }

/** The list under a filter button. */
export function FilterBox({ id, sheet, col, results, shown, close }: Props) {
  const { update } = usePcStore();
  const box = useOutside(true, close);
  const { from, to } = parseRange(sheet.filter?.range ?? 'A1');
  const cells = Array.from({ length: to.row - from.row }, (_, i) => cellName({ col, row: from.row + 1 + i }));
  const texts = [...new Set(cells.map(shown))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const numbers = cells.some((c) => typeof results.value(sheet.name, c) === 'number');
  const letter = colName(col);
  const [off, setOff] = useState<string[]>(sheet.filter?.off[letter] ?? []);
  const sort = (down: boolean) => () => { update((pc) => sortBy(pc, id, down, col)); close(); };
  const apply = (list: string[]) => { update((pc) => changeSheet(pc, id, (s) => setFilter(s, letter, list))); close(); };
  return (
    <div ref={box} className={css.filterBox} role="dialog" aria-label={`Filter column ${letter}`}>
      <button type="button" data-t="filter-sort-up" onClick={sort(false)}>{numbers ? 'Sort Smallest to Largest' : 'Sort A to Z'}</button>
      <button type="button" data-t="filter-sort-down" onClick={sort(true)}>{numbers ? 'Sort Largest to Smallest' : 'Sort Z to A'}</button>
      <button type="button" data-t="filter-clear" disabled={!sheet.filter?.off[letter]} onClick={() => apply([])}>{`Clear Filter From "${shown(cellName({ col, row: from.row })) || `Column ${letter}`}"`}</button>
      <div className={css.filterList}>
        <label data-t="filter-all"><input type="checkbox" checked={!off.length} onChange={(e) => setOff(e.target.checked ? [] : texts)} /> (Select All)</label>
        {texts.map((text) => (
          <label key={text} data-t={`filter-value:${text}`}><input type="checkbox" checked={!off.includes(text)} onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== text) : [...off, text])} /> {text || '(Blanks)'}</label>
        ))}
      </div>
      <footer><Button t="filter-ok" accent disabled={off.length === texts.length} onClick={() => apply(off)}>OK</Button><Button t="filter-cancel" onClick={close}>Cancel</Button></footer>
    </div>
  );
}
