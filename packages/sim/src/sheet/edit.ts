import type { Book, Cell, Chart, ChartKind, Sheet } from './book.ts';
import { DEFAULT_WIDTH } from './book.ts';
import { calculate } from './calc.ts';
import { compare } from './functions.ts';
import { mapRefs, shiftFormula } from './parse.ts';
import { cellName, cellsOf, colIndex, colName, normal, parseCell, parseRange, rangeName, type CellRef, type Range } from './refs.ts';
import { dateToSerial, formatDate, formatValue, isError, readEntry, type NumberFormat, type Value } from './values.ts';

const withCells = (sheet: Sheet, cells: Record<string, Cell>): Sheet => ({ ...sheet, cells });

export function setCell(sheet: Sheet, name: string, raw: string): Sheet {
  const cells = { ...sheet.cells };
  const old = cells[name];
  if (raw === '' && !old?.fill && !old?.bold) {
    delete cells[name];
    return withCells(sheet, cells);
  }
  const typed = raw.startsWith('=') ? undefined : readEntry(raw).format;
  const { saved: _saved, ...look } = old ?? { raw };
  const format = typed ?? (raw.startsWith('=') && !look.format ? inherited(sheet, raw) : look.format);
  cells[name] = { ...look, raw, ...(format && { format }) };
  return growTable(withCells(sheet, cells), name);
}

/** A new formula takes the money or percent format of the first cell that it reads, as Excel does. */
function inherited(sheet: Sheet, formula: string): NumberFormat | undefined {
  if (/COUNT|LEN|MATCH/i.test(formula)) return undefined;
  const first = /\$?([A-Z]{1,3})\$?(\d+)/i.exec(formula);
  const formats = [...formula.matchAll(/\$?([A-Z]{1,3})\$?(\d+)/gi)].map((m) => sheet.cells[`${m[1]?.toUpperCase()}${m[2]}`]?.format);
  if (!first) return undefined;
  return formats.find((f) => f === 'currency') ?? (formats[0] === 'number' ? 'number' : undefined);
}

/** Typing directly under or beside a table makes the table bigger. */
function growTable(sheet: Sheet, name: string): Sheet {
  const at = parseCell(name);
  const tables = sheet.tables.map((t) => {
    const { from, to } = parseRange(t.range);
    const below = at.row === to.row + 1 && at.col >= from.col && at.col <= to.col;
    const beside = at.col === to.col + 1 && at.row >= from.row && at.row <= to.row;
    if (!below && !beside) return t;
    return { ...t, range: rangeName({ from, to: { col: beside ? at.col : to.col, row: below ? at.row : to.row } }) };
  });
  return tables.some((t, i) => t !== sheet.tables[i]) ? { ...sheet, tables } : sheet;
}

export function formatCells(sheet: Sheet, range: Range, change: Partial<Omit<Cell, 'raw'>>): Sheet {
  const cells = { ...sheet.cells };
  for (const at of cellsOf(range)) {
    const name = cellName(at);
    cells[name] = { ...(cells[name] ?? { raw: '' }), ...change };
  }
  return withCells(sheet, cells);
}

export function clearCells(sheet: Sheet, range: Range): Sheet {
  return cellsOf(range).reduce((s, at) => (s.cells[cellName(at)] ? setCell(s, cellName(at), '') : s), sheet);
}

export type CopiedCells = { cells: (Cell | null)[][]; from: CellRef; cut: boolean };

export function copyCells(sheet: Sheet, range: Range, cut = false): CopiedCells {
  const { from, to } = normal(range);
  const cells: (Cell | null)[][] = [];
  for (let row = from.row; row <= to.row; row += 1) {
    const line: (Cell | null)[] = [];
    for (let col = from.col; col <= to.col; col += 1) line.push(sheet.cells[cellName({ col, row })] ?? null);
    cells.push(line);
  }
  return { cells, from, cut };
}

export function pasteCells(sheet: Sheet, copied: CopiedCells, at: CellRef): Sheet {
  const cells = { ...sheet.cells };
  if (copied.cut) {
    copied.cells.forEach((line, r) => {
      line.forEach((_, c) => {
        delete cells[cellName({ col: copied.from.col + c, row: copied.from.row + r })];
      });
    });
  }
  copied.cells.forEach((line, r) => {
    line.forEach((cell, c) => {
      const target = cellName({ col: at.col + c, row: at.row + r });
      if (!cell) delete cells[target];
      else {
        const raw = copied.cut ? cell.raw : shiftFormula(cell.raw, at.col - copied.from.col, at.row - copied.from.row);
        cells[target] = { ...cell, raw };
      }
    });
  });
  return withCells(sheet, cells);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function nextInList(raw: string, step: number): string | null {
  for (const list of [MONTHS, DAYS, MONTHS.map((m) => m.slice(0, 3)), DAYS.map((d) => d.slice(0, 3))]) {
    const at = list.findIndex((x) => x.toLowerCase() === raw.toLowerCase());
    if (at >= 0) return list[(((at + step) % list.length) + list.length) % list.length] ?? null;
  }
  return null;
}

function series(source: Cell[], step: number): string {
  const count = source.length;
  const cell = source[step % count] as Cell;
  if (cell.raw.startsWith('=')) return cell.raw;
  const values = source.map((c) => readEntry(c.raw).value);
  const isDate = source.every((c) => readEntry(c.raw).format === 'date');
  if (values.every((v): v is number => typeof v === 'number') && (count > 1 || isDate)) {
    const jump = count > 1 ? (values[1] ?? 0) - (values[0] ?? 0) : 1;
    const n = (values[0] ?? 0) + jump * step;
    return isDate ? formatDate(n) : String(Number(n.toFixed(10)));
  }
  const listed = nextInList(cell.raw, count > 1 ? Math.floor(step / count) * count : step);
  if (listed) return listed;
  const tail = /^(.*?)(\d+)$/.exec(cell.raw);
  if (tail && typeof readEntry(cell.raw).value === 'string') return `${tail[1]}${Number(tail[2]) + (count > 1 ? Math.floor(step / count) * count : step)}`;
  return cell.raw;
}

/** Drags the fill handle from `source` to the last row or column of `target`. */
export function fill(sheet: Sheet, source: Range, target: Range): Sheet {
  const from = normal(source);
  const to = normal(target);
  const down = to.to.row > from.to.row || to.from.row < from.from.row;
  const cells = { ...sheet.cells };
  for (const at of cellsOf(to)) {
    if (at.row >= from.from.row && at.row <= from.to.row && at.col >= from.from.col && at.col <= from.to.col) continue;
    const line = down
      ? cellsOf({ from: { col: at.col, row: from.from.row }, to: { col: at.col, row: from.to.row } })
      : cellsOf({ from: { col: from.from.col, row: at.row }, to: { col: from.to.col, row: at.row } });
    const pattern = line.map((c) => sheet.cells[cellName(c)] ?? { raw: '' });
    const first = line[0] as CellRef;
    const step = down ? at.row - first.row : at.col - first.col;
    const size = line.length;
    const index = ((step % size) + size) % size;
    const origin = line[index] as CellRef;
    const cell = pattern[index] as Cell;
    const raw = cell.raw.startsWith('=') ? shiftFormula(cell.raw, at.col - origin.col, at.row - origin.row) : series(pattern, step);
    if (raw === '' && !cell.fill) delete cells[cellName(at)];
    else cells[cellName(at)] = { ...cell, raw };
  }
  return withCells(sheet, cells);
}

/** The block of filled cells around a cell, as Ctrl+A and Sort find it. */
export function region(sheet: Sheet, at: CellRef): Range {
  const has = (col: number, row: number) => Boolean(sheet.cells[cellName({ col, row })]?.raw);
  const range = { from: { ...at }, to: { ...at } };
  for (let grown = true; grown; ) {
    grown = false;
    const { from, to } = range;
    const rows = Array.from({ length: to.row - from.row + 3 }, (_, i) => from.row - 1 + i).filter((r) => r >= 0);
    const cols = Array.from({ length: to.col - from.col + 3 }, (_, i) => from.col - 1 + i).filter((c) => c >= 0);
    if (from.col > 0 && rows.some((r) => has(from.col - 1, r))) { from.col -= 1; grown = true; }
    if (rows.some((r) => has(to.col + 1, r))) { to.col += 1; grown = true; }
    if (from.row > 0 && cols.some((c) => has(c, from.row - 1))) { from.row -= 1; grown = true; }
    if (cols.some((c) => has(c, to.row + 1))) { to.row += 1; grown = true; }
  }
  return range;
}

const isText = (sheet: Sheet, at: CellRef) => {
  const cell = sheet.cells[cellName(at)];
  return Boolean(cell?.raw) && typeof readEntry(cell?.raw ?? '').value === 'string';
};

/** The first row counts as headings when it is all text and something below it is not, or when it is bold. */
export function hasHeader(sheet: Sheet, range: Range): boolean {
  const { from, to } = normal(range);
  if (to.row === from.row) return false;
  const top = cellsOf({ from, to: { col: to.col, row: from.row } });
  if (!top.every((c) => isText(sheet, c))) return false;
  return top.some((c) => sheet.cells[cellName(c)]?.bold) || top.some((c) => !isText(sheet, { col: c.col, row: from.row + 1 }));
}

export function sortRange(book: Book, index: number, range: Range, col: number, down: boolean, today: number): Sheet {
  const sheet = book.sheets[index] as Sheet;
  const { from, to } = normal(range);
  const first = from.row + (hasHeader(sheet, range) || sheet.tables.some((t) => t.range === rangeName(range)) ? 1 : 0);
  const results = calculate(book, today);
  const rows = Array.from({ length: to.row - first + 1 }, (_, i) => first + i);
  const key = (row: number): Value => results.value(sheet.name, cellName({ col, row }));
  const order = [...rows].sort((a, b) => {
    const x = key(a);
    const y = key(b);
    if (x === null || y === null) return x === y ? a - b : x === null ? 1 : -1;
    if (isError(x) || isError(y)) return isError(x) === isError(y) ? a - b : isError(x) ? 1 : -1;
    return (down ? -compare(x, y) : compare(x, y)) || a - b;
  });
  const cells = { ...sheet.cells };
  order.forEach((source, i) => {
    const target = first + i;
    for (let c = from.col; c <= to.col; c += 1) {
      const cell = sheet.cells[cellName({ col: c, row: source })];
      const name = cellName({ col: c, row: target });
      if (cell) cells[name] = { ...cell, raw: shiftFormula(cell.raw, 0, target - source) };
      else delete cells[name];
    }
  });
  return withCells(sheet, cells);
}

export function makeTable(sheet: Sheet, range: Range): Sheet {
  const name = `Table${sheet.tables.length + 1}`;
  // Every column of a table needs a name, so an empty heading gets one.
  const heads = cellsOf({ from: range.from, to: { col: range.to.col, row: range.from.row } });
  const cells = { ...sheet.cells };
  heads.forEach((at, i) => {
    const cell = cells[cellName(at)];
    if (!cell?.raw) cells[cellName(at)] = { ...cell, raw: `Column${i + 1}` };
  });
  return { ...sheet, cells, tables: [...sheet.tables, { name, range: rangeName(range) }], filter: { range: rangeName(range), off: {} } };
}

export const toggleFilter = (sheet: Sheet, range: Range): Sheet => ({
  ...sheet,
  filter: sheet.filter ? null : { range: rangeName(range), off: {} },
});

export function setFilter(sheet: Sheet, col: string, off: string[]): Sheet {
  if (!sheet.filter) return sheet;
  const rest = { ...sheet.filter.off };
  if (off.length) rest[col] = off;
  else delete rest[col];
  return { ...sheet, filter: { ...sheet.filter, off: rest } };
}

/** The cells that hold something. A cell can also have only a colour or a number format. */
export const usedCells = (sheet: Sheet): CellRef[] => Object.entries(sheet.cells).filter(([, c]) => c.raw).map(([name]) => parseCell(name));

/** Row numbers (from 0) that the filter hides. */
export function hiddenRows(sheet: Sheet, shown: (cell: string) => string): Set<number> {
  const hidden = new Set<number>();
  if (!sheet.filter) return hidden;
  const { from, to } = parseRange(sheet.filter.range);
  for (let row = from.row + 1; row <= to.row; row += 1) {
    const off = Object.entries(sheet.filter.off).some(([col, texts]) => texts.includes(shown(`${col}${row + 1}`)));
    if (off) hidden.add(row);
  }
  return hidden;
}

export function addChart(sheet: Sheet, kind: ChartKind, range: Range, title: string): Sheet {
  const box = normal(range);
  const chart: Chart = { id: `chart${sheet.charts.length + 1}`, kind, range: rangeName(range), title, at: { col: box.to.col + 2, row: box.from.row + 1 } };
  return { ...sheet, charts: [...sheet.charts, chart] };
}

export interface ChartData {
  labels: string[];
  series: { name: string; values: number[] }[];
}

/** Reads a chart range: a text first column gives the labels, a text first row gives the names. */
export function chartData(sheet: Sheet, range: string, value: (cell: string) => Value, shown: (cell: string) => string): ChartData {
  const { from, to } = parseRange(range);
  const header = hasHeader(sheet, { from, to });
  const firstRow = from.row + (header ? 1 : 0);
  // Rows that a filter hides are not in the chart, as in Excel.
  const hidden = hiddenRows(sheet, shown);
  const rows = Array.from({ length: to.row - firstRow + 1 }, (_, i) => firstRow + i).filter((row) => !hidden.has(row));
  const labelled = to.col > from.col && rows.some((row) => typeof value(cellName({ col: from.col, row })) === 'string');
  const firstCol = from.col + (labelled ? 1 : 0);
  const labels = rows.map((row, i) => (labelled ? shown(cellName({ col: from.col, row })) : String(i + 1)));
  const cols = Array.from({ length: to.col - firstCol + 1 }, (_, i) => firstCol + i);
  return {
    labels,
    series: cols.map((col, i) => ({
      name: header ? shown(cellName({ col, row: from.row })) : `Series${i + 1}`,
      values: rows.map((row) => {
        const v = value(cellName({ col, row }));
        return typeof v === 'number' ? v : 0;
      }),
    })),
  };
}

export type Line = 'row' | 'col';

function shiftLines(sheet: Sheet, line: Line, at: number, by: 1 | -1): Sheet {
  const cells: Record<string, Cell> = {};
  const moveIndex = (n: number): number | null => {
    if (by === -1 && n === at) return null;
    return n > at || (by === 1 && n === at) ? n + by : n;
  };
  const moved = (ref: CellRef): CellRef | null => {
    const n = moveIndex(line === 'row' ? ref.row : ref.col);
    if (n === null) return null;
    return line === 'row' ? { col: ref.col, row: n } : { col: n, row: ref.row };
  };
  for (const [name, cell] of Object.entries(sheet.cells)) {
    const to = moved(parseCell(name));
    if (!to) continue;
    const raw = mapRefs(cell.raw, (r) => {
      const next = moved(r);
      return next && { ...r, ...next };
    });
    cells[cellName(to)] = { ...cell, raw };
  }
  const widths = line === 'row' ? sheet.widths : Object.fromEntries(
    Object.entries(sheet.widths).flatMap(([col, w]) => {
      const n = moveIndex(colIndex(col));
      return n === null ? [] : [[colName(n), w]];
    }),
  );
  /** Tables, charts and filters keep pointing at the same cells. */
  const movedRange = (range: string): string | null => {
    const { from, to } = parseRange(range);
    if (by === -1 && (line === 'row' ? from.row === to.row && from.row === at : from.col === to.col && from.col === at)) return null;
    // When the first or the last line of a range goes, the range becomes one line shorter.
    const first = moved(from) ?? from;
    const last = moved(to) ?? (line === 'row' ? { ...to, row: to.row - 1 } : { ...to, col: to.col - 1 });
    return rangeName({ from: first, to: last });
  };
  const keep = <T extends { range: string }>(list: T[]): T[] => list.flatMap((x) => {
    const range = movedRange(x.range);
    return range ? [{ ...x, range }] : [];
  });
  return { ...sheet, cells, widths, tables: keep(sheet.tables), charts: keep(sheet.charts), filter: (sheet.filter && keep([sheet.filter])[0]) ?? null };
}
export const insertLine = (sheet: Sheet, line: Line, at: number): Sheet => shiftLines(sheet, line, at, 1);
export const deleteLine = (sheet: Sheet, line: Line, at: number): Sheet => shiftLines(sheet, line, at, -1);

export const widthOf = (sheet: Sheet, col: string): number => sheet.widths[col] ?? DEFAULT_WIDTH;

export function setWidth(sheet: Sheet, col: string, width: number): Sheet {
  return { ...sheet, widths: { ...sheet.widths, [col]: Math.max(1, Math.round(width * 100) / 100) } };
}

/** Double-clicking the line between two column letters makes the column as wide as its longest entry. */
export function autofit(sheet: Sheet, col: string, shown: (cell: string) => string): Sheet {
  const lengths = Object.keys(sheet.cells).filter((c) => /^[A-Z]+/.exec(c)?.[0] === col).map((c) => shown(c).length * (sheet.cells[c]?.bold ? 1.08 : 1));
  return setWidth(sheet, col, Math.max(DEFAULT_WIDTH - 6, ...lengths) + 1.5);
}

/** What the cell shows. Numbers that do not fit become #####, text is cut or runs over by the screen. */
export function display(value: Value, format: NumberFormat | undefined, width: number): string {
  const text = formatValue(value, format);
  if (typeof value !== 'number' || text.length <= width + 0.4) return text;
  if ((format ?? 'general') === 'general' && !Number.isInteger(value)) {
    const whole = Math.trunc(value).toString().length;
    if (whole + 1 < width) return String(Number(value.toFixed(Math.max(0, Math.floor(width) - whole - 1))));
  }
  return '#'.repeat(Math.max(1, Math.floor(width)));
}

export const todaySerial = (iso: string): number => {
  const [y = 0, m = 1, d = 1] = iso.slice(0, 10).split('-').map(Number);
  return dateToSerial(y, m, d);
};

export interface Summary {
  average: number;
  count: number;
  sum: number;
  numbers: number;
}

export function summarize(values: Value[]): Summary {
  const nums = values.filter((v): v is number => typeof v === 'number');
  const sum = nums.reduce((a, b) => a + b, 0);
  return { sum, count: values.filter((v) => v !== null).length, numbers: nums.length, average: nums.length ? sum / nums.length : 0 };
}

export { parseRange, rangeName };
