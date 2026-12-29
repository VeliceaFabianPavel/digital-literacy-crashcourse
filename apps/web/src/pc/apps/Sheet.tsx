import { Add16Regular, Checkmark16Regular, Dismiss16Regular, MathFormula16Regular } from '@fluentui/react-icons';
import {
  active, activeSheet, addSheet, askTable, autoSum, cellName, cellsOf, changeSheet, clearSelection, commitEntry, copyRange, cycleAbsolute, fillTo, formatCells, formatValue, FUNCTION_NAMES, hiddenRows, LAST_COL, moveCell, parseCell, parseRange, pasteRange, rangeName, resultsOf, selectCell, selectList, shownIn, startEntry, summarize, switchFilter, todaySerial, tokenize, undoSheet, usedCells, win,
  type Cell, type Pc, type Range, type Way, type WinOf,
} from '@lumen/sim';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNotPart, usePc, usePcStore, useWinAct, useWinKeys } from '../store.ts';
import { Frame, officeKey } from './office/Frame.tsx';
import { Grid } from './sheet/Grid.tsx';
import { ribbonOf } from './sheet/ribbon.tsx';
import css from './sheet/sheet.module.css';

const TABS = ['Home', 'Insert', 'Page Layout', 'Formulas', 'Data', 'Review', 'View', 'Help'];
const ARGS: Record<string, string> = {
  SUM: 'number1, [number2], …', AVERAGE: 'number1, [number2], …', MIN: 'number1, [number2], …', MAX: 'number1, [number2], …', COUNT: 'value1, [value2], …', COUNTA: 'value1, [value2], …', ROUND: 'number, num_digits',
  IF: 'logical_test, [value_if_true], [value_if_false]', SUMIF: 'range, criteria, [sum_range]', COUNTIF: 'range, criteria', IFERROR: 'value, value_if_error', XLOOKUP: 'lookup_value, lookup_array, return_array, [if_not_found]', VLOOKUP: 'lookup_value, table_array, col_index_num, [range_lookup]',
};
const ARROWS: Record<string, Way> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const BEFORE_REF = /[=(,;:+\-*/^&<>]\s*$/;
const UNFINISHED_NAME = /(?:^=|[=(,;:+\-*/^&<> ])([A-Za-z]{1,12})$/;
const OPEN_CALL = /([A-Za-z]+)\([^()]*$/;

/** For a key that the window has answered. */
const did = (work: () => void): true => {
  work();
  return true;
};

/** The ranges in an open formula, for the coloured boxes. Half a formula often makes no sense yet. */
function refsIn(text: string): Range[] {
  if (!text.startsWith('=')) return [];
  try {
    const tokens = tokenize(text.slice(1));
    return tokens.flatMap((t, i) => {
      if (t.type !== 'ref' || (tokens[i - 1]?.type === 'op' && text[t.at] === ':')) return [];
      const [colon, end] = [tokens[i + 1], tokens[i + 2]];
      const last = colon?.type === 'op' && colon.value === ':' && end?.type === 'ref' ? end.ref : t.ref;
      return [parseRange(`${cellName(t.ref)}:${cellName(last)}`)];
    });
  } catch {
    return [];
  }
}

export default function Sheet({ id }: { id: string }) {
  const store = usePcStore();
  const { update } = store;
  const notPart = useNotPart();
  const change = useWinAct(id, 'sheet');
  const data = usePc((pc) => (win(pc, id) as WinOf<'sheet'>).data);
  const now = usePc((pc) => pc.now.slice(0, 10));
  const { book, editing } = data;
  const sheet = activeSheet(data);
  const results = useMemo(() => resultsOf({ now }, book), [now, book]);
  const shown = useMemo(() => shownIn(results, sheet), [results, sheet]);
  const cellBox = useRef<HTMLInputElement>(null);
  const barBox = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  /** The address in the open formula that the mouse or the arrow keys still move. */
  const pointing = useRef<{ at: number; end: number; from: string; to: string } | null>(null);
  /** With F2 the arrow keys move inside the text, otherwise they finish the entry. */
  const inside = useRef(false);
  const cursor = useRef<number | null>(null);
  /** Where the cursor stands in the open entry, for the list of function names. */
  const [caret, setCaret] = useState(0);
  /** Enter goes back to the column where he began to press Tab. */
  const tabStart = useRef<number | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const range = parseRange(data.range);
  const cell = sheet.cells[data.cell];
  const run = (make: (pc: Pc) => void) => () => update((pc) => { if (commitEntry(pc, id)) make(pc); });
  const style = (next: Partial<Omit<Cell, 'raw'>>) => run((pc) => changeSheet(pc, id, (s) => formatCells(s, range, next)));

  const ready = usePc((pc) => !pc.shell.menu && !pc.dialog && !pc.shell.start && active(pc)?.id === id);
  const place = editing?.from ?? 'cell';
  useEffect(() => { if (ready && data.tab !== 'File') (place === 'bar' ? barBox : cellBox).current?.focus({ preventScroll: true }); }, [ready, place, data.tab]);
  useLayoutEffect(() => {
    const at = cursor.current;
    cursor.current = null;
    if (at !== null) (place === 'bar' ? barBox : cellBox).current?.setSelectionRange(at, at);
  });
  const corner = parseCell(data.cell);
  const other = cellName({ col: corner.col === range.from.col ? range.to.col : range.from.col, row: corner.row === range.from.row ? range.to.row : range.from.row });
  useEffect(() => {
    if (!data.range.includes('Z') || data.range === data.cell) scroller.current?.querySelector(`[data-cell="${other}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [other, data.range, data.cell]);

  /* The open entry */

  const box = () => (place === 'bar' ? barBox : cellBox).current;
  const caretAt = () => box()?.selectionStart ?? editing?.text.length ?? 0;
  const setText = (text: string, at: number | null = null) => {
    cursor.current = at;
    if (at !== null) setCaret(at);
    change((d) => { if (d.editing) d.editing.text = text; });
  };
  const wantsRef = () => Boolean(editing?.text.startsWith('=') && (pointing.current || BEFORE_REF.test(editing.text.slice(0, caretAt()))));
  const pointAt = (from: string, to: string) => {
    if (!editing) return;
    const start = pointing.current?.at ?? caretAt();
    const end = pointing.current?.end ?? start;
    const name = from === to ? from : rangeName({ from: parseCell(from), to: parseCell(to) });
    pointing.current = { at: start, end: start + name.length, from, to };
    setText(editing.text.slice(0, start) + name + editing.text.slice(end), start + name.length);
  };
  const begin = (text?: string, from: 'cell' | 'bar' = 'cell') => {
    pointing.current = null;
    inside.current = text === undefined;
    update((pc) => startEntry(pc, id, text, from));
  };
  const commit = (way: Way | null = null): boolean => {
    pointing.current = null;
    let done = false;
    update((pc) => {
      done = commitEntry(pc, id, way);
      // Tab, Tab, Enter fills a row and goes to the beginning of the next one.
      if (done && way === 'down' && tabStart.current !== null) selectCell(pc, id, cellName({ col: tabStart.current, row: parseCell(data.cell).row + 1 }));
    });
    if (way === 'right') tabStart.current ??= corner.col;
    else tabStart.current = null;
    return done;
  };
  const cancel = () => {
    pointing.current = null;
    change((d) => { d.editing = null; });
  };
  const typed = (text: string, at: number) => {
    pointing.current = null;
    setCaret(at);
    if (editing) setText(text);
    else begin(text);
  };

  const before = editing?.text.startsWith('=') && !pointing.current ? editing.text.slice(0, caret) : '';
  const half = UNFINISHED_NAME.exec(before)?.[1]?.toUpperCase();
  const names = half ? FUNCTION_NAMES.filter((n) => n.startsWith(half) && n !== half).slice(0, 7) : [];
  const openCall = OPEN_CALL.exec(before)?.[1]?.toUpperCase();
  const complete = (name: string) => {
    if (!editing || !half) return;
    const start = before.length - half.length;
    setText(`${editing.text.slice(0, start)}${name}(${editing.text.slice(before.length)}`, start + name.length + 1);
  };

  /* Mouse on the cells */

  const press = (name: string, grow: boolean): boolean => {
    if (editing && wantsRef()) {
      pointAt(grow && pointing.current ? pointing.current.from : name, name);
      return true;
    }
    if (!commit()) return false;
    cellBox.current?.focus({ preventScroll: true });
    update((pc) => selectCell(pc, id, grow ? data.cell : name, name));
    return true;
  };
  const latest = useRef({ data, pointAt });
  latest.current = { data, pointAt };
  const pull = (name: string) => {
    if (pointing.current) latest.current.pointAt(pointing.current.from, name);
    else update((pc) => selectCell(pc, id, (win(pc, id) as WinOf<'sheet'>).data.cell, name));
  };

  /* Keys */

  const entryKey = (e: KeyboardEvent): boolean => {
    const way = ARROWS[e.key];
    if (way && !inside.current && place === 'cell') {
      if (!wantsRef()) return did(() => commit(way));
      const from = parseCell(pointing.current?.to ?? data.cell);
      const to = { col: from.col + (way === 'right' ? 1 : way === 'left' ? -1 : 0), row: from.row + (way === 'down' ? 1 : way === 'up' ? -1 : 0) };
      if (to.col >= 0 && to.row >= 0 && to.col <= LAST_COL) pointAt(e.shiftKey && pointing.current ? pointing.current.from : cellName(to), cellName(to));
      return true;
    }
    if (e.key === 'Enter') return did(() => commit(e.ctrlKey ? null : e.shiftKey ? 'up' : 'down'));
    if (e.key === 'Tab') {
      if (names[0]) complete(names[0]);
      else commit(e.shiftKey ? 'left' : 'right');
      return true;
    }
    if (e.key === 'Escape') return did(cancel);
    if (e.key === 'F2') {
      inside.current = !inside.current;
      return true;
    }
    if (e.key === 'F4' && editing) {
      const next = cycleAbsolute(editing.text, caretAt());
      setText(next.text, next.cursor);
      return true;
    }
    return false;
  };
  const clear = () => {
    if (chosen) update((pc) => changeSheet(pc, id, (s) => ({ ...s, charts: s.charts.filter((c) => c.id !== chosen) })));
    else update((pc) => clearSelection(pc, id));
    setChosen(null);
  };
  const withCtrl = (e: KeyboardEvent): boolean => {
    const jobs: Record<string, () => void> = {
      a: run((pc) => selectList(pc, id)), b: style({ bold: !cell?.bold }), c: run((pc) => copyRange(pc, id)), x: run((pc) => copyRange(pc, id, true)), v: run((pc) => pasteRange(pc, id)),
      z: run((pc) => undoSheet(pc, id, 'undo')), y: run((pc) => undoSheet(pc, id, 'redo')), t: run((pc) => askTable(pc, id)),
      d: run((pc) => { selectCell(pc, id, cellName(range.from), cellName({ col: range.to.col, row: range.from.row })); fillTo(pc, id, cellName(range.to)); }),
      ';': () => begin(formatValue(todaySerial(now), 'date')), 1: notPart('Format Cells'), i: notPart('Italic'), u: notPart('Underline'),
      home: run((pc) => selectCell(pc, id, 'A1')),
      end: run((pc) => {
        const used = usedCells(sheet);
        selectCell(pc, id, cellName({ col: Math.max(0, ...used.map((c) => c.col)), row: Math.max(0, ...used.map((c) => c.row)) }));
      }),
    };
    if (e.shiftKey && e.key.toLowerCase() === 'l') return did(run((pc) => switchFilter(pc, id)));
    const job = jobs[e.key.toLowerCase()];
    job?.();
    return Boolean(job);
  };
  useWinKeys(id, (e) => {
    if (officeKey(e, store, id, 'sheet')) return true;
    if (data.tab === 'File' || (e.target instanceof HTMLInputElement && e.target !== cellBox.current && e.target !== barBox.current)) return false;
    if (editing) return entryKey(e);
    const way = ARROWS[e.key];
    if (way) return did(() => update((pc) => moveCell(pc, id, way, { far: e.ctrlKey, grow: e.shiftKey })));
    if (e.altKey && e.key === '=') return did(run((pc) => autoSum(pc, id)));
    if (e.ctrlKey) return withCtrl(e);
    const jobs: Record<string, () => void> = {
      F2: () => begin(), Delete: clear, Backspace: () => begin(''), Escape: () => update((pc) => { if (pc.clipboard?.kind === 'cells') pc.clipboard = null; }),
      Enter: () => commit(e.shiftKey ? 'up' : 'down'), Tab: () => commit(e.shiftKey ? 'left' : 'right'),
      Home: run((pc) => selectCell(pc, id, cellName({ col: 0, row: corner.row }))),
      PageDown: run((pc) => { for (let i = 0; i < 15; i += 1) moveCell(pc, id, 'down'); }), PageUp: run((pc) => { for (let i = 0; i < 15; i += 1) moveCell(pc, id, 'up'); }),
    };
    jobs[e.key]?.();
    return e.key in jobs;
  });

  const hidden = hiddenRows(sheet, shown);
  const sum = summarize(data.range === data.cell ? [] : cellsOf(range).filter((c) => !hidden.has(c.row)).map((c) => results.value(sheet.name, cellName(c))));
  const listed = sheet.filter ? parseRange(sheet.filter.range) : null;
  const refs = editing ? refsIn(editing.text) : [];
  const help = !names.length && openCall && ARGS[openCall] ? `${openCall}(${ARGS[openCall]})` : null;

  return (
    <Frame
      id={id}
      app="sheet"
      tab={data.tab}
      setTab={(tab) => { if (commit()) change((d) => { d.tab = tab; }); }}
      tabs={TABS}
      ribbon={ribbonOf({ id, data, sheet, results, shown, run, style, change, notPart })}
      undo={{ can: data.undo.length > 0, run: run((pc) => undoSheet(pc, id, 'undo')) }}
      redo={{ can: data.redo.length > 0, run: run((pc) => undoSheet(pc, id, 'redo')) }}
      info={<p>{book.sheets.length === 1 ? '1 sheet' : `${book.sheets.length} sheets`}: {book.sheets.map((s) => s.name).join(', ')}</p>}
    >
      <div className={css.bar}>
        <NameBox key={data.range} name={data.cell} goTo={(from, to) => { if (commit()) { update((pc) => selectCell(pc, id, from, to)); cellBox.current?.focus({ preventScroll: true }); } }} />
        <button type="button" data-t="entry-cancel" aria-label="Cancel" title="Cancel (Esc)" disabled={!editing} onMouseDown={(e) => e.preventDefault()} onClick={cancel}><Dismiss16Regular /></button>
        <button type="button" data-t="entry-ok" aria-label="Enter" title="Enter" disabled={!editing} onMouseDown={(e) => e.preventDefault()} onClick={() => commit()}><Checkmark16Regular /></button>
        <button type="button" data-t="fx" aria-label="Insert Function" title="Insert Function" onClick={notPart('Insert Function')}><MathFormula16Regular /></button>
        <input ref={barBox} className={css.formula} data-t="formula-bar" aria-label="Formula bar" autoComplete="off" spellCheck={false} value={editing?.text ?? cell?.raw ?? ''} onFocus={() => { if (place !== 'bar') { begin(editing?.text ?? cell?.raw ?? '', 'bar'); inside.current = true; } }} onChange={(e) => typed(e.target.value, e.target.selectionStart ?? 0)} onSelect={() => { setCaret(caretAt()); if (pointing.current && caretAt() !== pointing.current.end) pointing.current = null; }} />
      </div>
      <Grid
        id={id}
        data={data}
        sheet={sheet}
        results={results}
        shown={shown}
        refs={refs}
        scroller={scroller}
        press={press}
        pull={pull}
        open={() => begin()}
        chosen={chosen}
        choose={setChosen}
        editor={
          <>
            <input
              ref={cellBox}
              className={css.cellBox}
              data-t="cell-editor"
              data-idle={editing ? undefined : ''}
              aria-label={`Cell ${data.cell}, ${shown(data.cell) || 'empty'}`}
              autoComplete="off"
              spellCheck={false}
              style={editing ? { width: `max(100%, ${editing.text.length + 3}ch)`, minWidth: '100%' } : undefined}
              value={editing?.text ?? ''}
              onFocus={() => { if (editing?.from === 'bar') change((d) => { if (d.editing) d.editing.from = 'cell'; }); }}
              onChange={(e) => typed(e.target.value, e.target.selectionStart ?? 0)}
              onSelect={() => setCaret(caretAt())}
            />
            {names.length > 0 && <ul className={css.names} aria-label="Functions">{names.map((n) => <li key={n}><button type="button" data-t={`function:${n}`} onMouseDown={(e) => e.preventDefault()} onClick={() => complete(n)}>{n}</button></li>)}</ul>}
            {help && <div className={css.names}><p>{help}</p></div>}
          </>
        }
      />
      <footer className={css.foot}>
        <div>
          {book.sheets.map((s, i) => <button key={s.name} type="button" data-t={`sheet:${s.name}`} aria-pressed={i === data.sheet} onDoubleClick={notPart('Renaming a sheet')} onClick={() => { if (commit()) change((d) => { d.sheet = i; d.cell = 'A1'; d.range = 'A1'; }); }}>{s.name}</button>)}
          <button type="button" data-t="add-sheet" aria-label="New sheet" title="New sheet" onClick={run((pc) => addSheet(pc, id))}><Add16Regular /></button>
        </div>
        <p data-t="status">
          <span>{hidden.size && listed ? `${listed.to.row - listed.from.row - hidden.size} of ${listed.to.row - listed.from.row} records found` : editing ? 'Enter' : 'Ready'}</span>
          {sum.numbers > 1 && <span>Average: {formatValue(sum.average, cell?.format)}</span>}
          {sum.count > 1 && <span>Count: {sum.count}</span>}
          {sum.numbers > 1 && <span>Sum: {formatValue(sum.sum, cell?.format)}</span>}
        </p>
      </footer>
    </Frame>
  );
}

/** Shows the address of the cell. An address typed here goes to that cell. */
function NameBox({ name, goTo }: { name: string; goTo: (from: string, to: string) => void }) {
  const [text, setText] = useState(name);
  const go = () => {
    const [, from, to] = /^\$?([A-Z]\$?\d{1,3})(?::\$?([A-Z]\$?\d{1,3}))?$/i.exec(text.trim()) ?? [];
    if (from) goTo(from.replace('$', '').toUpperCase(), (to ?? from).replace('$', '').toUpperCase());
    else setText(name);
  };
  return <input className={css.nameBox} data-t="name-box" aria-label="Name Box" value={text} onFocus={(e) => e.target.select()} onBlur={() => setText(name)} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') go(); }} />;
}
