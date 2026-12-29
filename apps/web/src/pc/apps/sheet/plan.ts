import { hiddenRows, LAST_COL, widthOf, colName, type Range, type Sheet } from '@lumen/sim';

export const ROW_H = 22;
export const HEAD_W = 42;
export const COLS = LAST_COL + 1;

/** A column width of 8.43 characters is 64 pixels, as in Excel. */
export const pixels = (chars: number): number => Math.round(chars * 7 + 5);
export const chars = (px: number): number => (px - 5) / 7;

export interface Plan {
  /** Left edge of each column, and the right edge of the last one. */
  left: number[];
  top: number[];
  hidden: Set<number>;
}

export function planOf(sheet: Sheet, rows: number, shown: (cell: string) => string): Plan {
  const hidden = hiddenRows(sheet, shown);
  const left = [0];
  for (let c = 0; c < COLS; c += 1) left.push((left[c] ?? 0) + pixels(widthOf(sheet, colName(c))));
  const top = [0];
  for (let r = 0; r < rows; r += 1) top.push((top[r] ?? 0) + (hidden.has(r) ? 0 : ROW_H));
  return { left, top, hidden };
}

export function boxOf({ left, top }: Plan, { from, to }: Range): { left: number; top: number; width: number; height: number } {
  const end = Math.min(to.row + 1, top.length - 1);
  const x = left[from.col] ?? 0;
  const y = top[Math.min(from.row, top.length - 1)] ?? 0;
  return { left: x, top: y, width: (left[to.col + 1] ?? x) - x, height: (top[end] ?? y) - y };
}
