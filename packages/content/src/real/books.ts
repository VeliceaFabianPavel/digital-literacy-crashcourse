import { cellName, parseCell, type Book, type Sheet } from '@lumen/sim';
import { readXlsx } from '@lumen/sim/office/xlsx';
import { PRODUCTS } from '../company.ts';
import { problemIn, readerOf, type Read, type Wanted } from '../sheetcheck.ts';
import type { HandedIn, Point } from '../types.ts';

/* The Excel files with typical errors and with his own budget, and what the course says when he brings them back */

const point = (ok: boolean, good: string, bad: string): Point => ({ ok, text: ok ? good : bad });
export const NOT_EXCEL = 'This is not an Excel file that the course can read. In Excel, click File, then "Save As", and choose the type "Excel Workbook (*.xlsx)".';

/** Finds the sheet that has this text in one of its cells. */
function sheetWith(book: Book, text: string): number {
  return book.sheets.findIndex((s) => Object.values(s.cells).some((c) => c.raw.trim() === text));
}

/* An offer with typical errors */

export const OFFER_ROWS = ([['bread', 10], ['rye', 6], ['yeast', 8], ['salt', 4], ['boxes', 5], ['bags', 2]] as const).map(([p, quantity]) => ({ ...PRODUCTS[p], quantity }));
export const OFFER = { first: 2, last: OFFER_ROWS.length + 1, sum: OFFER_ROWS.length + 2, boxes: OFFER_ROWS.length + 4, each: OFFER_ROWS.length + 5, discount: 0.05, inVan: 12, narrow: 4 } as const;
const offerRows = OFFER_ROWS.map((_, i) => OFFER.first + i);
/** A price such as €184.00 needs about this much room. */
const WIDE_ENOUGH = 8;

export function checkOffer({ bytes }: HandedIn): Point[] {
  const file = readXlsx(bytes);
  if (!file.ok) return [{ ok: false, text: NOT_EXCEL }];
  const index = sheetWith(file.book, 'With discount');
  if (index < 0) return [{ ok: false, text: 'This is another spreadsheet. Bring the file "offer-with-errors" that you downloaded here.' }];
  const reader = readerOf(file.book, index, 0);
  const now = reader();
  const { sum, boxes, each } = OFFER;
  const yeast = OFFER.first + 2;
  const total = (r: number) => (read: Read) => read(`B${r}`) * read(`C${r}`);
  const less = (r: number) => (read: Read) => total(r)(read) * (1 - read('H1'));
  const all = (one: typeof total) => (read: Read) => offerRows.reduce((n, r) => n + one(r)(read), 0);
  const changed = OFFER_ROWS.find((p, i) => i !== 2 && (now.value(`B${OFFER.first + i}`) !== p.quantity || now.value(`C${OFFER.first + i}`) !== p.price));
  const problem = (wanted: Wanted[]) => problemIn(reader, wanted);
  const totals = problem(offerRows.map((r) => ({ cell: `D${r}`, is: total(r), from: [`B${r}`, `C${r}`] })));
  const discount = problem(offerRows.map((r) => ({ cell: `E${r}`, is: less(r), from: [`B${r}`, 'H1'] })));
  const sums = problem([{ cell: `D${sum}`, is: all(total), from: offerRows.map((r) => `B${r}`) }, { cell: `E${sum}`, is: all(less), from: offerRows.map((r) => `B${r}`) }]);
  const perBox = problem([{ cell: `B${each}`, is: (read) => all(less)(read) / read(`B${boxes}`), from: [`B${boxes}`] }]);
  const width = now.sheet.widths.D ?? WIDE_ENOUGH;
  return [
    ...(changed ? [{ ok: false, text: `The line "${changed.name}" is different now. It should be ${changed.quantity} pieces for ${changed.price}. Correct it, or begin with a new copy of the file.` }] : []),
    point(now.value(`B${yeast}`) === 8, 'The quantity of yeast is a number now.', `B${yeast} has a word in it. Excel can only calculate with a number, so write 8 and nothing else.`),
    point(width >= WIDE_ENOUGH, 'Column D is wide enough.', 'Column D is too narrow, so it shows ####. Double-click the line between the letters D and E.'),
    point(!totals, 'Every line has the right total.', totals ?? ''),
    point(!discount, 'Every line uses the discount in H1.', `${discount ?? ''} The discount stands only in H1, so the formula needs $H$1. Correct E2 and copy it down.`),
    point(!sums, 'Both sums are right.', sums ?? ''),
    point(now.value(`B${boxes}`) === OFFER.inVan && !perBox, 'The price for one box is right.', now.value(`B${boxes}`) === OFFER.inVan ? (perBox ?? '') : `B${boxes} should have the number of boxes, ${OFFER.inVan}. Without it, B${each} divides by nothing.`),
  ];
}

/* His own budget */

export const INCOME = ['Pay', 'Other income'];
export const COSTS = ['Rent', 'Electricity, gas, water', 'Phone and internet', 'Food', 'Bus, train or car', 'Insurance', 'Clothes and things for the home', 'Free time', 'Saving'];
export const BUDGET = { income: 'Income', incomeSum: 'Income together', costs: 'Costs', costsSum: 'Costs together', left: 'Left at the end of the month' } as const;
const FEWEST_COSTS = 3;

/** He may add lines, so the places are found by the words in column A. */
function rowOf(sheet: Sheet, words: string): number {
  const cell = Object.entries(sheet.cells).find(([name, c]) => name.startsWith('A') && c.raw.trim().toLowerCase() === words.toLowerCase());
  return cell ? parseCell(cell[0]).row + 1 : 0;
}

export function checkBudget({ bytes }: HandedIn): Point[] {
  const file = readXlsx(bytes);
  if (!file.ok) return [{ ok: false, text: NOT_EXCEL }];
  const index = sheetWith(file.book, BUDGET.incomeSum);
  if (index < 0) return [{ ok: false, text: 'This is another spreadsheet, or the line "Income together" is gone. Bring the file "monthly-budget" that you downloaded here.' }];
  const reader = readerOf(file.book, index, 0);
  const now = reader();
  const [income, incomeSum, costs, costsSum, left] = [BUDGET.income, BUDGET.incomeSum, BUDGET.costs, BUDGET.costsSum, BUDGET.left].map((words) => rowOf(now.sheet, words)) as [number, number, number, number, number];
  const missing = Object.values(BUDGET).find((words) => !rowOf(now.sheet, words));
  if (missing) return [{ ok: false, text: `The line "${missing}" is not in column A any more. The check needs it. Write it again, or begin with a new copy of the file.` }];
  const between = (col: string, from: number, to: number) => Array.from({ length: to - from - 1 }, (_, i) => cellName({ col: col.charCodeAt(0) - 65, row: from + i }));
  const add = (cells: string[]) => (read: Read) => cells.reduce((n, c) => n + read(c), 0);
  const filled = (cells: string[]) => cells.filter((c) => typeof now.value(c) === 'number').length;
  const words = [...between('B', income, incomeSum), ...between('B', costs, costsSum)].find((c) => now.raw(c) && typeof now.value(c) !== 'number');
  const sumsOf = (col: string): Wanted[] => {
    const inn = between(col, income, incomeSum);
    const out = between(col, costs, costsSum);
    return [
      { cell: `${col}${incomeSum}`, is: add(inn), from: inn },
      { cell: `${col}${costsSum}`, is: add(out), from: out },
      { cell: `${col}${left}`, is: (read) => add(inn)(read) - add(out)(read), from: [inn[0] ?? '', out[0] ?? ''] },
    ];
  };
  const plan = problemIn(reader, sumsOf('B'));
  const month = problemIn(reader, sumsOf('C'));
  const rest = now.value(`B${left}`);
  return [
    point(filled(between('B', income, incomeSum)) > 0, 'The plan has an income.', `Column B has no income yet. Write at least one number between "${BUDGET.income}" and "${BUDGET.incomeSum}".`),
    point(filled(between('B', costs, costsSum)) >= FEWEST_COSTS, 'The plan has your costs.', `Write at least ${FEWEST_COSTS} costs in column B. When you do not know a number, guess. A guess is better than nothing.`),
    ...(words ? [{ ok: false, text: `${words} has a word in it: "${now.raw(words)}". Write only the number, without the name of the money.` }] : []),
    point(!plan, typeof rest === 'number' && rest < 0 ? 'The three formulas in column B are right. The last line is below zero: this plan spends more than comes in.' : 'The three formulas in column B are right.', plan ?? ''),
    point(!month, 'Column C is ready for the real numbers of the month.', `Column C needs the same three formulas. Copy B${incomeSum}, B${costsSum} and B${left} into it. ${month ?? ''}`),
  ];
}
