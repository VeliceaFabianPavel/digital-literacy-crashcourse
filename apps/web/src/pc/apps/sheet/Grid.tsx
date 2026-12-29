import { ChevronDown16Regular, Filter16Filled, Warning16Filled } from '@fluentui/react-icons';
import {
  autofit, cellName, changeSheet, chartData, colName, display, ERROR_HELP, fillDown, fillTo, inRange, isError, LAST_ROW, parseCell, parseRange, rangeName, setWidth, stretch, widthOf, type CellRef, type Chart, type Range, type Results, type Sheet, type SheetData,
} from '@lumen/sim';
import { memo, useMemo, useState, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { cx } from '../../../lib/cx.ts';
import { follow } from '../../drag.ts';
import { usePc, usePcStore } from '../../store.ts';
import { Button, useOutside } from '../../ui.tsx';
import { CHART, ChartView } from './ChartView.tsx';
import { FilterBox } from './FilterBox.tsx';
import { boxOf, chars, COLS, HEAD_W, pixels, planOf, ROW_H, type Plan } from './plan.ts';
import css from './sheet.module.css';

const FIRST_ROWS = 40;
const columns = Array.from({ length: COLS }, (_, c) => colName(c));

interface CellsProps { sheet: Sheet; results: Results; plan: Plan; rows: number; formulas: boolean }

const Cells = memo(function Cells({ sheet, results, plan, rows, formulas }: CellsProps) {
  const tables = sheet.tables.map((t) => parseRange(t.range));
  const cellOf = (at: CellRef): ReactNode => {
    const name = cellName(at);
    const cell = sheet.cells[name];
    const value = results.value(sheet.name, name);
    const table = tables.find((t) => inRange(t, at));
    const head = table?.from.row === at.row;
    const text = formulas && cell?.raw.startsWith('=') ? cell.raw : display(value, cell?.format, widthOf(sheet, colName(at.col)));
    const side = cell?.align ?? (typeof value === 'number' && !formulas ? 'right' : typeof value === 'boolean' || isError(value) ? 'center' : 'left');
    const free = !sheet.cells[cellName({ col: at.col + 1, row: at.row })]?.raw;
    return (
      <div
        key={name}
        role="cell"
        data-t={`cell:${name}`}
        data-cell={name}
        className={cx(css.cell, cell?.bold && css.bold, head && css.head, table && !head && (at.row - table.from.row) % 2 === 1 && css.band)}
        style={{ width: pixels(widthOf(sheet, colName(at.col))), justifyContent: side, ...(cell?.fill && { background: cell.fill }) }}
      >
        {text && <span data-over={(typeof value === 'string' && free) || undefined}>{text}</span>}
        {isError(value) && <i className={css.corner} />}
      </div>
    );
  };
  return Array.from({ length: rows }, (_, row) => row).filter((row) => !plan.hidden.has(row)).map((row) => (
    // biome-ignore lint/a11y/useFocusableInteractive: the box in the active cell holds the focus
    <div key={row} role="row" className={css.row} data-stays={(sheet.topRow && row === 0) || undefined} style={{ top: plan.top[row] }}>{columns.map((_, col) => cellOf({ col, row }))}</div>
  ));
});

function ChartBox({ id, chart, sheet, results, shown, plan, chosen, choose }: { id: string; chart: Chart; sheet: Sheet; results: Results; shown: (cell: string) => string; plan: Plan; chosen: boolean; choose: (id: string | null) => void }) {
  const store = usePcStore();
  const [shift, setShift] = useState({ x: 0, y: 0 });
  const [title, setTitle] = useState<string | null>(null);
  const change = (next: Partial<Chart>) => store.update((pc) => changeSheet(pc, id, (s) => ({ ...s, charts: s.charts.map((c) => (c.id === chart.id ? { ...c, ...next } : c)) })));
  const left = plan.left[chart.at.col] ?? 0;
  const top = plan.top[chart.at.row] ?? 0;
  const drag = (e: PointerEvent) => {
    choose(chart.id);
    follow(e, store, {
      move: (x, y) => setShift({ x, y }),
      end: (moved) => {
        setShift({ x: 0, y: 0 });
        if (!moved) return;
        setShift((now) => {
          // The chart comes to rest at the nearest corner of a cell.
          change({ at: { col: Math.max(0, plan.left.findLastIndex((x) => x <= left + now.x + 20)), row: Math.max(0, plan.top.findLastIndex((y) => y <= top + now.y + 10)) } });
          return now;
        });
      },
    });
  };
  const save = () => {
    if (title?.trim()) change({ title: title.trim() });
    setTitle(null);
  };
  return (
    <div className={css.chart} data-t={`chart:${chart.kind}`} data-chosen={chosen || undefined} style={{ left: left + shift.x, top: top + shift.y, width: CHART.w, height: CHART.h }} onPointerDown={drag}>
      {title === null ? <button type="button" className={css.chartTitle} data-t="chart-title" title="Chart Title" onClick={() => setTitle(chart.title)}>{chart.title}</button> : (
        <input className={css.chartTitle} data-t="chart-title-box" aria-label="Chart title" autoFocus value={title} onFocus={(e) => e.target.select()} onChange={(e) => setTitle(e.target.value)} onBlur={save} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setTitle(null); }} />
      )}
      <ChartView chart={chart} data={chartData(sheet, chart.range, (c) => results.value(sheet.name, c), shown)} />
    </div>
  );
}

/** The yellow sign beside a cell with an error. */
function ErrorSign({ text, style }: { text: string; style: { left: number; top: number } }) {
  const [open, setOpen] = useState(false);
  const box = useOutside(open, () => setOpen(false));
  return (
    <div ref={box} className={css.sign} style={style}>
      <button type="button" data-t="error-help" aria-label="What does this error mean?" onClick={() => setOpen(!open)}><Warning16Filled /></button>
      {open && <div className={css.signBox}><p>{text}</p><Button t="error-close" onClick={() => setOpen(false)}>Close</Button></div>}
    </div>
  );
}

export interface GridProps {
  id: string;
  data: SheetData;
  sheet: Sheet;
  results: Results;
  shown: (cell: string) => string;
  /** The coloured boxes around the cells that the open formula uses. */
  refs: Range[];
  editor: ReactNode;
  scroller: RefObject<HTMLDivElement | null>;
  /** A press on a cell, and the drag to other cells after it. */
  press: (cell: string, grow: boolean) => boolean;
  pull: (cell: string) => void;
  open: () => void;
  chosen: string | null;
  choose: (id: string | null) => void;
}

export function Grid({ id, data, sheet, results, shown, refs, editor, scroller, press, pull, open, chosen, choose }: GridProps) {
  const store = usePcStore();
  const [more, setMore] = useState(FIRST_ROWS);
  const [target, setTarget] = useState<Range | null>(null);
  const [width, setLiveWidth] = useState<{ col: string; width: number } | null>(null);
  const [filter, setFilter] = useState<number | null>(null);
  const copied = usePc((pc) => (pc.clipboard?.kind === 'cells' && pc.clipboard.win === id && pc.clipboard.sheet === data.sheet ? pc.clipboard.copied : null));
  const range = parseRange(data.range);
  const active = parseCell(data.cell);
  const rows = Math.min(LAST_ROW + 1, Math.max(more, range.to.row < LAST_ROW ? range.to.row + 5 : 0));
  const drawn = useMemo(() => (width ? setWidth(sheet, width.col, width.width) : sheet), [sheet, width]);
  const plan = useMemo(() => planOf(drawn, rows, shown), [drawn, rows, shown]);
  const value = results.value(sheet.name, data.cell);
  const error = isError(value) && !data.editing ? value.error : null;

  const cellAt = (e: { clientX: number; clientY: number }) => document.elementsFromPoint(e.clientX, e.clientY).find((el): el is HTMLElement => el instanceof HTMLElement && 'cell' in el.dataset)?.dataset.cell;
  const down = (e: PointerEvent<HTMLDivElement>) => {
    const name = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-cell]')?.dataset.cell : undefined;
    if (!name) return;
    choose(null);
    // The right button keeps a selection that it lies in.
    if (e.button === 2) {
      if (!inRange(range, parseCell(name))) press(name, false);
      return;
    }
    if (e.button !== 0 || !press(name, e.shiftKey)) return;
    let last = name;
    follow(e, store, { move: (_x, _y, event) => {
      const next = cellAt(event);
      if (next && next !== last) pull(next);
      last = next ?? last;
    } });
  };
  const dragHandle = (e: PointerEvent) => {
    e.stopPropagation();
    let end: string | null = null;
    follow(e, store, {
      move: (_x, _y, event) => {
        end = cellAt(event) ?? end;
        if (end) setTarget(stretch(range, parseCell(end)));
      },
      end: (moved) => {
        setTarget(null);
        const to = end;
        if (moved && to) store.update((pc) => fillTo(pc, id, to));
      },
    });
  };
  const dragEdge = (e: PointerEvent, col: string) => {
    e.stopPropagation();
    const start = pixels(widthOf(sheet, col));
    let last = widthOf(sheet, col);
    follow(e, store, {
      move: (dx) => {
        last = Math.max(1, chars(start + dx));
        setLiveWidth({ col, width: last });
      },
      end: (moved) => {
        setLiveWidth(null);
        if (moved) store.update((pc) => changeSheet(pc, id, (s) => setWidth(s, col, last)));
      },
    });
  };
  const line = (from: CellRef, to: CellRef) => { if (press(cellName(from), false)) pull(cellName(to)); };
  const wholeCol = range.from.row === 0 && range.to.row === LAST_ROW;
  const wholeRow = range.from.col === 0 && range.to.col === COLS - 1;
  const heads = sheet.filter ? parseRange(sheet.filter.range) : null;
  const box = (r: Range) => boxOf(plan, r);
  const menu = (e: React.MouseEvent) => {
    const at = store.point(e);
    store.update((pc) => { pc.shell.menu = { kind: 'cells', win: id, x: at.x, y: at.y }; });
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the cells inside take the click, the keys are handled by the window
    <div ref={scroller} className={css.scroll} data-t="grid" onContextMenu={menu} onScroll={(e) => { const el = e.currentTarget; el.style.setProperty('--down', `${el.scrollTop}px`); if (el.scrollTop + el.clientHeight > el.scrollHeight - 100) setMore((n) => Math.min(LAST_ROW + 1, n + 40)); }}>
      <div className={css.canvas} style={{ width: HEAD_W + (plan.left.at(-1) ?? 0), height: ROW_H + (plan.top.at(-1) ?? 0) }}>
        <div className={css.colHeads}>
          <button type="button" className={css.all} aria-label="Select all" data-t="select-all" onClick={() => line({ col: 0, row: 0 }, { col: COLS - 1, row: LAST_ROW })} />
          {columns.map((c, i) => (
            <div key={c} className={css.colHead} data-on={i >= range.from.col && i <= range.to.col} data-whole={wholeCol && i >= range.from.col && i <= range.to.col} style={{ width: (plan.left[i + 1] ?? 0) - (plan.left[i] ?? 0) }}>
              <button type="button" data-t={`col:${c}`} onContextMenu={() => { if (!wholeCol || !inRange(range, { col: i, row: 0 })) line({ col: i, row: 0 }, { col: i, row: LAST_ROW }); }} onClick={() => line({ col: i, row: 0 }, { col: i, row: LAST_ROW })}>{c}</button>
              {/* biome-ignore lint/a11y/noStaticElementInteractions: the same is in the ribbon under Format, AutoFit Column Width */}
              <i data-t={`edge:${c}`} onPointerDown={(e) => dragEdge(e, c)} onDoubleClick={() => store.update((pc) => changeSheet(pc, id, (s) => autofit(s, c, shown)))} />
            </div>
          ))}
        </div>
        <div className={css.rowHeads}>
          {plan.top.slice(0, -1).map((top, row) => !plan.hidden.has(row) && <button key={row} type="button" data-t={`row:${row + 1}`} data-stays={(sheet.topRow && row === 0) || undefined} data-on={row >= range.from.row && row <= range.to.row} data-whole={wholeRow && row >= range.from.row && row <= range.to.row} data-filtered={Boolean(heads && row > heads.from.row && row <= heads.to.row && plan.hidden.size) || undefined} style={{ top }} onContextMenu={() => { if (!wholeRow || !inRange(range, { col: 0, row })) line({ col: 0, row }, { col: COLS - 1, row }); }} onClick={() => line({ col: 0, row }, { col: COLS - 1, row })}>{row + 1}</button>)}
        </div>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: a press on a cell selects it, the keys are handled by the window */}
        <div className={css.cells} onPointerDown={down} onMouseDown={(e) => { if (e.target instanceof Element && !e.target.closest('input, [role="dialog"]')) e.preventDefault(); }} onDoubleClick={(e) => { if (e.target instanceof HTMLElement && e.target.closest('[data-cell]')) open(); }}>
          <div role="table" aria-label={sheet.name}><Cells sheet={drawn} results={results} plan={plan} rows={rows} formulas={data.panel === 'formulas'} /></div>
          <div className={css.range} data-one={data.cell === data.range || undefined} style={box(range)} />
          <div className={css.active} style={box({ from: active, to: active })} />
          {copied && <div className={css.ants} style={box({ from: copied.from, to: { col: copied.from.col + (copied.cells[0]?.length ?? 1) - 1, row: copied.from.row + copied.cells.length - 1 } })} />}
          {target && <div className={css.target} style={box(target)} />}
          {refs.map((r, i) => <div key={rangeName(r) + String(i)} className={css.ref} data-n={i % 4} style={box(r)} />)}
          {!data.editing && !wholeCol && !wholeRow && <button type="button" tabIndex={-1} className={css.handle} data-t="fill-handle" aria-label="Fill handle" style={{ left: box(range).left + box(range).width - 5, top: box(range).top + box(range).height - 5 }} onPointerDown={dragHandle} onDoubleClick={(e) => { e.stopPropagation(); store.update((pc) => fillDown(pc, id)); }} />}
          {heads && columns.slice(heads.from.col, heads.to.col + 1).map((c, i) => {
            const at = box({ from: { col: heads.from.col + i, row: heads.from.row }, to: { col: heads.from.col + i, row: heads.from.row } });
            return <button key={c} type="button" className={css.filter} data-t={`filter:${c}`} aria-label={`Filter column ${c}`} style={{ left: at.left + at.width - 20, top: at.top + 2 }} onClick={() => setFilter(filter === heads.from.col + i ? null : heads.from.col + i)}>{sheet.filter?.off[c] ? <Filter16Filled /> : <ChevronDown16Regular />}</button>;
          })}
          {sheet.charts.map((c) => <ChartBox key={c.id} id={id} chart={c} sheet={sheet} results={results} shown={shown} plan={plan} chosen={chosen === c.id} choose={choose} />)}
          {error && <ErrorSign key={data.cell} text={`${error}: ${ERROR_HELP[error]}`} style={{ left: Math.max(0, box({ from: active, to: active }).left - 26), top: box({ from: active, to: active }).top - 1 }} />}
          <div className={css.editor} data-for={`cell:${data.cell}`} style={{ left: box({ from: active, to: active }).left, top: box({ from: active, to: active }).top, minWidth: box({ from: active, to: active }).width }}>{editor}</div>
          {filter !== null && heads && <div className={css.filterPlace} style={{ left: Math.max(0, (plan.left[filter + 1] ?? 0) - 230), top: (plan.top[heads.from.row + 1] ?? 0) + 2 }}><FilterBox key={filter} id={id} sheet={sheet} col={filter} results={results} shown={shown} close={() => setFilter(null)} /></div>}
        </div>
      </div>
    </div>
  );
}
