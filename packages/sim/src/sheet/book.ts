import type { NumberFormat, Value } from './values.ts';
import type { CellRef } from './refs.ts';

export interface Cell {
  /** What he typed: 12.50, =SUM(B2:B9), Flour. */
  raw: string;
  format?: NumberFormat;
  bold?: boolean;
  fill?: string;
  align?: 'left' | 'center' | 'right';
  /** The result that Excel saved in the file. Only on cells read from a real .xlsx. */
  saved?: Value;
}

export type ChartKind = 'column' | 'line' | 'pie';
export interface Chart {
  id: string;
  kind: ChartKind;
  range: string;
  title: string;
  at: CellRef;
}

export interface SheetTable {
  name: string;
  range: string;
}

export interface Sheet {
  name: string;
  cells: Record<string, Cell>;
  /** Column widths in characters. Excel starts at 8.43. */
  widths: Record<string, number>;
  tables: SheetTable[];
  charts: Chart[];
  /** Filter buttons on a range, with the texts that are switched off per column. */
  filter: { range: string; off: Record<string, string[]> } | null;
  /** The first row stays on the screen when he scrolls down. */
  topRow?: boolean;
}

export interface Book {
  sheets: Sheet[];
}

export const DEFAULT_WIDTH = 8.43;

export const emptySheet = (name = 'Sheet1'): Sheet => ({ name, cells: {}, widths: {}, tables: [], charts: [], filter: null });
export const emptyBook = (): Book => ({ sheets: [emptySheet()] });
