import type { Book, ChartKind, Sheet } from './sheet/book.ts';
import { calculate, tryParse, type Results } from './sheet/calc.ts';
import { addChart, clearCells, copyCells, fill, hiddenRows, makeTable, pasteCells, region, setCell, sortRange, todaySerial, toggleFilter } from './sheet/edit.ts';
import { cellName, cellsOf, colName, parseCell, parseRange, rangeName, type CellRef, type Range } from './sheet/refs.ts';
import { formatValue, isError, type ErrorCode } from './sheet/values.ts';
import type { Pc, SheetData } from './pc.ts';
import { win } from './windows.ts';

/* The spreadsheet window: every change goes through here, so that Undo always works. */

const UNDO_STEPS = 60;
export const LAST_ROW = 199;
export const LAST_COL = 25;

const dataOf = (pc: Pc, id: string): SheetData | undefined => {
  const w = win(pc, id);
  return w?.app === 'sheet' ? w.data : undefined;
};
export const activeSheet = (d: Pick<SheetData, 'book' | 'sheet'>): Sheet => (d.book.sheets[d.sheet] ?? d.book.sheets[0]) as Sheet;
export const resultsOf = (pc: Pick<Pc, 'now'>, book: Book): Results => calculate(book, todaySerial(pc.now));

/** The text that a cell shows, whatever its width. */
export const shownIn = (results: Results, sheet: Sheet) => (cell: string): string => formatValue(results.value(sheet.name, cell), sheet.cells[cell]?.format);

function changeBook(d: SheetData, book: Book): void {
  d.undo = [...d.undo.slice(1 - UNDO_STEPS), d.book];
  d.redo = [];
  d.book = book;
}

export function changeSheet(pc: Pc, id: string, make: (sheet: Sheet, d: SheetData) => Sheet): void {
  const d = dataOf(pc, id);
  if (!d) return;
  const sheet = activeSheet(d);
  const next = make(sheet, d);
  if (next !== sheet) changeBook(d, { sheets: d.book.sheets.map((s, i) => (i === d.sheet ? next : s)) });
}

export function undoSheet(pc: Pc, id: string, way: 'undo' | 'redo'): void {
  const d = dataOf(pc, id);
  const back = d?.[way].pop();
  if (!d || !back) return;
  d[way === 'undo' ? 'redo' : 'undo'].push(d.book);
  d.book = back;
  d.editing = null;
  d.sheet = Math.min(d.sheet, back.sheets.length - 1);
}

export function addSheet(pc: Pc, id: string): void {
  const d = dataOf(pc, id);
  if (!d) return;
  let n = d.book.sheets.length + 1;
  while (d.book.sheets.some((s) => s.name === `Sheet${n}`)) n += 1;
  changeBook(d, { sheets: [...d.book.sheets, { name: `Sheet${n}`, cells: {}, widths: {}, tables: [], charts: [], filter: null }] });
  Object.assign(d, { sheet: d.book.sheets.length - 1, cell: 'A1', range: 'A1' });
}

/* Moving around */

export function selectCell(pc: Pc, id: string, cell: string, corner = cell): void {
  const d = dataOf(pc, id);
  if (d) Object.assign(d, { cell, range: rangeName({ from: parseCell(cell), to: parseCell(corner) }) });
}

function selectRange(d: SheetData, range: Range): void {
  Object.assign(d, { cell: cellName(range.from), range: rangeName(range) });
}
export function selectList(pc: Pc, id: string): void {
  const d = dataOf(pc, id);
  if (d) selectRange(d, region(activeSheet(d), parseCell(d.cell)));
}

/** The corner of the selection that lies opposite the active cell. */
function cornerOf(d: SheetData): CellRef {
  const { from, to } = parseRange(d.range);
  const at = parseCell(d.cell);
  return { col: at.col === from.col ? to.col : from.col, row: at.row === from.row ? to.row : from.row };
}

export type Way = 'up' | 'down' | 'left' | 'right';
const STEP: Record<Way, CellRef> = { up: { col: 0, row: -1 }, down: { col: 0, row: 1 }, left: { col: -1, row: 0 }, right: { col: 1, row: 0 } };
const onSheet = ({ col, row }: CellRef): boolean => col >= 0 && row >= 0 && col <= LAST_COL && row <= LAST_ROW;

export function moveCell(pc: Pc, id: string, way: Way, { far = false, grow = false } = {}): void {
  const d = dataOf(pc, id);
  if (!d) return;
  const sheet = activeSheet(d);
  const hidden = sheet.filter ? hiddenRows(sheet, shownIn(resultsOf(pc, d.book), sheet)) : new Set<number>();
  const by = STEP[way];
  const start = grow ? cornerOf(d) : parseCell(d.cell);
  const next = (from: CellRef): CellRef => {
    let to = { col: from.col + by.col, row: from.row + by.row };
    while (hidden.has(to.row)) to = { col: to.col, row: to.row + by.row };
    return onSheet(to) ? to : from;
  };
  const filled = (c: CellRef) => Boolean(sheet.cells[cellName(c)]?.raw);
  let at = next(start);
  if (far) {
    // Ctrl and an arrow: to the end of the filled block, or to the next filled cell.
    const run = filled(start) && filled(at);
    for (let to = next(at); to !== at && (run ? filled(to) : !filled(at)); to = next(at)) at = to;
  }
  if (grow) selectCell(pc, id, d.cell, cellName(at));
  else selectCell(pc, id, cellName(at));
}

/* Typing into a cell */

const outsideQuotes = (formula: string, change: (part: string) => string): string => formula.split(/("[^"]*"|'[^']*')/).map((part, i) => (i % 2 ? part : change(part))).join('');

/** What the program makes of a typed formula: capital letters, and a bracket at the end that was forgotten. Null when it makes no sense. */
export function tidyFormula(text: string): string | null {
  const capital = outsideQuotes(text.trim(), (part) => part.replace(/[A-Za-z][\w.]*(?!\w*\s*!)/g, (w) => w.toUpperCase()));
  for (const end of ['', ')', '))', ')))']) if (tryParse(capital + end)) return capital + end;
  return null;
}

const PROBLEM = 'There\'s a problem with this formula.\n\nNot trying to type a formula? When the first character is an equal sign (=), the program thinks that it is one. To show the sign itself, type an apostrophe first: \'=1+1';
const CIRCLE = 'There are one or more circular references where a formula refers to its own cell either directly or indirectly. This might cause them to calculate incorrectly.';

export function startEntry(pc: Pc, id: string, text?: string, from: 'cell' | 'bar' = 'cell'): void {
  const d = dataOf(pc, id);
  if (d) d.editing = { text: text ?? activeSheet(d).cells[d.cell]?.raw ?? '', from };
}

/** Enter, Tab or a click elsewhere. Gives back false when the formula has a mistake and stays open. */
export function commitEntry(pc: Pc, id: string, way: Way | null = null): boolean {
  const d = dataOf(pc, id);
  if (!d) return false;
  if (d.editing) {
    const { text } = d.editing;
    const entry = text.startsWith('=') && text.length > 1 ? tidyFormula(text) : text;
    if (entry === null) {
      pc.dialog = { kind: 'note', icon: 'warning', title: 'Spreadsheet', text: PROBLEM };
      return false;
    }
    const { cell } = d;
    if (entry !== (activeSheet(d).cells[cell]?.raw ?? '')) changeSheet(pc, id, (sheet) => setCell(sheet, cell, entry));
    d.editing = null;
    const value = resultsOf(pc, d.book).value(activeSheet(d).name, cell);
    if (entry.startsWith('=') && isError(value) && value.error === '#CIRCULAR!') pc.dialog = { kind: 'note', icon: 'warning', title: 'Spreadsheet', text: CIRCLE };
  }
  if (way) moveCell(pc, id, way);
  return true;
}

export function clearSelection(pc: Pc, id: string): void {
  changeSheet(pc, id, (sheet, d) => clearCells(sheet, parseRange(d.range)));
}

/** The names of the errors in plain words, for the warning sign beside a cell. */
export const ERROR_HELP: Record<ErrorCode, string> = {
  '#DIV/0!': 'The formula divides by zero or by an empty cell.',
  '#REF!': 'The formula points to a cell that does not exist any more. Often a row or column was deleted.',
  '#NAME?': 'The formula contains a word that the program does not know. Often the name of a function has a typing mistake.',
  '#VALUE!': 'The formula calculates with text. One of its cells contains words instead of a number.',
  '#N/A': 'The value that the formula looks for is not in the list.',
  '#NUM!': 'The result is too large or not possible.',
  '#NULL!': 'Two ranges in the formula do not meet.',
  '#CIRCULAR!': 'The formula uses its own cell.',
};

/* Copying and filling */

export function copyRange(pc: Pc, id: string, cut = false): void {
  const d = dataOf(pc, id);
  if (!d) return;
  const range = parseRange(d.range);
  const sheet = activeSheet(d);
  const shown = shownIn(resultsOf(pc, d.book), sheet);
  const rows = Array.from({ length: range.to.row - range.from.row + 1 }, (_, i) => range.from.row + i);
  const cols = Array.from({ length: range.to.col - range.from.col + 1 }, (_, i) => range.from.col + i);
  pc.clipboard = { kind: 'cells', win: id, sheet: d.sheet, copied: copyCells(sheet, range, cut), text: rows.map((row) => cols.map((col) => shown(cellName({ col, row }))).join('\t')).join('\n') };
}

export function pasteRange(pc: Pc, id: string): void {
  const d = dataOf(pc, id);
  const { clipboard } = pc;
  if (!d || !clipboard) return;
  const at = parseRange(d.range).from;
  if (clipboard.kind === 'cells') {
    const { copied } = clipboard;
    const size = { col: Math.max(...copied.cells.map((l) => l.length)) - 1, row: copied.cells.length - 1 };
    const target = parseRange(d.range);
    // One copied cell fills the whole selection.
    const places = size.col === 0 && size.row === 0 && !copied.cut ? cellsOf(target) : [at];
    changeSheet(pc, id, (sheet) => places.reduce((s, p) => pasteCells(s, copied, p), sheet));
    if (places.length === 1) selectCell(pc, id, cellName(at), cellName({ col: at.col + size.col, row: at.row + size.row }));
    if (copied.cut) pc.clipboard = null;
  }
  if (clipboard.kind === 'text') {
    const lines = clipboard.text.split('\n').map((l) => l.split('\t'));
    changeSheet(pc, id, (sheet) => lines.reduce((s, line, r) => line.reduce((t, text, c) => setCell(t, cellName({ col: at.col + c, row: at.row + r }), text), s), sheet));
  }
}

/** Drags the small square at the corner of the selection to another cell. */
export function fillTo(pc: Pc, id: string, end: string): void {
  const d = dataOf(pc, id);
  if (!d) return;
  const source = parseRange(d.range);
  const target = stretch(source, parseCell(end));
  changeSheet(pc, id, (sheet) => fill(sheet, source, target));
  selectRange(d, target);
}

/** The fill handle goes down or to the side, never both: the longer way wins. */
export function stretch(source: Range, to: CellRef): Range {
  const down = to.row > source.to.row ? to.row - source.to.row : Math.min(0, to.row - source.from.row);
  const side = to.col > source.to.col ? to.col - source.to.col : Math.min(0, to.col - source.from.col);
  if (!down && !side) return source;
  if (Math.abs(down) >= Math.abs(side)) return { from: { ...source.from, row: Math.min(source.from.row, to.row) }, to: { ...source.to, row: Math.max(source.to.row, to.row) } };
  return { from: { ...source.from, col: Math.min(source.from.col, to.col) }, to: { ...source.to, col: Math.max(source.to.col, to.col) } };
}

/** Double-clicking the fill handle goes down as far as the column beside it is filled. */
export function fillDown(pc: Pc, id: string): void {
  const d = dataOf(pc, id);
  if (!d) return;
  const { from, to } = parseRange(d.range);
  const sheet = activeSheet(d);
  const filled = (col: number, row: number) => col >= 0 && Boolean(sheet.cells[cellName({ col, row })]?.raw);
  const beside = filled(from.col - 1, to.row + 1) ? from.col - 1 : to.col + 1;
  let row = to.row;
  while (filled(beside, row + 1)) row += 1;
  if (row > to.row) fillTo(pc, id, cellName({ col: to.col, row }));
}

/* Buttons */

export type Quick = 'SUM' | 'AVERAGE' | 'COUNT' | 'MAX' | 'MIN';

/** AutoSum. With one empty cell it proposes the numbers above or to the left. With several cells it writes the results below them. */
export function autoSum(pc: Pc, id: string, name: Quick = 'SUM'): void {
  const d = dataOf(pc, id);
  if (!d) return;
  const sheet = activeSheet(d);
  const results = resultsOf(pc, d.book);
  const number = (col: number, row: number) => row >= 0 && col >= 0 && typeof results.value(sheet.name, cellName({ col, row })) === 'number';
  const { from, to } = parseRange(d.range);
  if (d.range === d.cell) {
    let up = from.row;
    while (number(from.col, up - 1)) up -= 1;
    let left = from.col;
    while (number(left - 1, from.row)) left -= 1;
    const range = up < from.row ? `${colName(from.col)}${up + 1}:${colName(from.col)}${from.row}` : left < from.col ? `${colName(left)}${from.row + 1}:${colName(from.col - 1)}${from.row + 1}` : '';
    startEntry(pc, id, `=${name}(${range})`);
    return;
  }
  const free = cellsOf({ from: { col: from.col, row: to.row }, to }).every((c) => !sheet.cells[cellName(c)]?.raw);
  const last = free ? to.row - 1 : to.row;
  const target = last + 1;
  changeSheet(pc, id, (s) => {
    let next = s;
    for (let col = from.col; col <= to.col; col += 1) {
      const letter = colName(col);
      if (Array.from({ length: last - from.row + 1 }, (_, i) => number(col, from.row + i)).some(Boolean)) next = setCell(next, `${letter}${target + 1}`, `=${name}(${letter}${from.row + 1}:${letter}${last + 1})`);
    }
    return next;
  });
}

/** Sort and Filter work on the whole list around the active cell, not only on the selected column. */
const listAround = (d: SheetData): Range => {
  const range = parseRange(d.range);
  return range.from.row === range.to.row || range.from.col === range.to.col ? region(activeSheet(d), parseCell(d.cell)) : range;
};

export function sortBy(pc: Pc, id: string, down: boolean, col?: number): void {
  const d = dataOf(pc, id);
  if (!d) return;
  const sheet = activeSheet(d);
  const range = sheet.filter ? parseRange(sheet.filter.range) : listAround(d);
  const next = sortRange(d.book, d.sheet, range, col ?? parseCell(d.cell).col, down, todaySerial(pc.now));
  changeSheet(pc, id, () => next);
}

export function askSort(pc: Pc, id: string): void {
  const d = dataOf(pc, id);
  if (!d) return;
  selectRange(d, listAround(d));
  pc.dialog = { kind: 'sort', win: id, col: parseRange(d.range).from.col, down: false };
}

export const switchFilter = (pc: Pc, id: string): void => changeSheet(pc, id, (sheet, d) => toggleFilter(sheet, listAround(d)));

export function askTable(pc: Pc, id: string): void {
  const d = dataOf(pc, id);
  if (d) pc.dialog = { kind: 'table', win: id, range: rangeName(listAround(d)) };
}
export const createTable = (pc: Pc, id: string, range: string): void => changeSheet(pc, id, (sheet) => makeTable(sheet, parseRange(range)));

export function insertChart(pc: Pc, id: string, kind: ChartKind): void {
  changeSheet(pc, id, (sheet, d) => {
    const chosen = parseRange(d.range);
    const range = d.range === d.cell ? region(sheet, chosen.from) : chosen;
    const wide = range.to.col - range.from.col;
    // With one row of numbers the chart takes its title from the heading, as the real program does.
    const title = wide === 1 ? (sheet.cells[cellName({ col: range.to.col, row: range.from.row })]?.raw ?? '') : '';
    return addChart(sheet, kind, range, title && Number.isNaN(Number(title)) ? title : 'Chart Title');
  });
}
