import { activeSheet, calculate, formatValue, parseCell, setCell, shownIn, type Book, type Sheet, type Value } from '@lumen/sim';

/* Checks of spreadsheets, for the practice PC and for the files that he brings from his own PC */

export interface Look {
  sheet: Sheet;
  raw: (cell: string) => string;
  value: (cell: string) => Value;
  shown: (cell: string) => string;
}
/** Shows the sheet as it would be after these entries. */
export type Reader = (changes?: Record<string, string>) => Look;
export type Read = (cell: string) => number;
export interface Wanted {
  cell: string;
  is: (read: Read) => number;
  /** The cells that are changed to see if the formula follows. */
  from: string[];
}

export const readerOf = (book: Book, index: number, today: number): Reader => (changes = {}) => {
  const sheet = Object.entries(changes).reduce((s, [cell, raw]) => setCell(s, cell, raw), activeSheet({ book, sheet: index }));
  const results = calculate({ sheets: book.sheets.map((s, i) => (i === index ? sheet : s)) }, today);
  return { sheet, raw: (cell) => sheet.cells[cell]?.raw ?? '', value: (cell) => results.value(sheet.name, cell), shown: shownIn(results, sheet) };
};

export const near = (a: Value | undefined, b: number): boolean => typeof a === 'number' && Math.abs(a - b) < 0.006;
const numbers = (look: Look): Read => (cell) => Number(look.value(cell) ?? 0);

/**
 * Is the result in this cell right, and does it stay right when the numbers change?
 * Every formula that gives the right answer counts. A typed number does not.
 */
function checkCell(reader: Reader, { cell, is, from }: Wanted): string | null {
  const now = reader();
  const want = is(numbers(now));
  const raw = now.raw(cell);
  if (!raw) return `The cell ${cell} is still empty.`;
  if (!raw.startsWith('=')) {
    const typed = `${cell} has the number ${now.shown(cell)} typed in. Use a formula, so that it changes with the list.`;
    return near(now.value(cell), want) ? typed : `${typed} The number is not right either.`;
  }
  // Names of table columns, such as [@Price], are read by Excel only. Then the result that Excel saved has to be enough.
  const saved = now.sheet.cells[cell]?.saved;
  if (raw.includes('[') && near(saved, want)) return null;
  if (!near(now.value(cell), want)) return `${cell} shows ${now.shown(cell) || 'nothing'}. It should be ${formatValue(want, 'number')}. Its formula is ${raw}. Look which cells it uses in row ${parseCell(cell).row + 1}.`;
  const later = reader(Object.fromEntries(from.map((c, i) => [c, String(numbers(now)(c) + 3 + i)])));
  return near(later.value(cell), is(numbers(later))) ? null : `${cell} is right today, but it stays the same when somebody changes the list. Its formula ${raw} does not use all the cells that it needs.`;
}

/** The first problem in a list of results. */
export const problemIn = (reader: Reader, wanted: Wanted[]): string | null => wanted.reduce<string | null>((found, w) => found ?? checkCell(reader, w), null);
