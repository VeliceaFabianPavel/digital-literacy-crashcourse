export interface CellRef {
  col: number;
  row: number;
}
export interface Range {
  from: CellRef;
  to: CellRef;
}

export const MAX_COL = 16_383;
export const MAX_ROW = 1_048_575;

export function colName(col: number): string {
  let name = '';
  for (let n = col + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

export const colIndex = (name: string): number =>
  [...name.toUpperCase()].reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0) - 1;

export const cellName = ({ col, row }: CellRef): string => `${colName(col)}${row + 1}`;

export function parseCell(name: string): CellRef {
  const m = /^\$?([A-Z]{1,3})\$?(\d+)$/i.exec(name);
  if (!m) throw new Error(`"${name}" is not a cell`);
  return { col: colIndex(m[1] ?? 'A'), row: Number(m[2]) - 1 };
}

export function parseRange(text: string): Range {
  const [a = '', b = a] = text.split(':');
  return normal({ from: parseCell(a), to: parseCell(b) });
}

export const normal = ({ from, to }: Range): Range => ({
  from: { col: Math.min(from.col, to.col), row: Math.min(from.row, to.row) },
  to: { col: Math.max(from.col, to.col), row: Math.max(from.row, to.row) },
});

export const rangeName = (range: Range): string => {
  const { from, to } = normal(range);
  return from.col === to.col && from.row === to.row ? cellName(from) : `${cellName(from)}:${cellName(to)}`;
};

export const inRange = (range: Range, at: CellRef): boolean => {
  const { from, to } = normal(range);
  return at.col >= from.col && at.col <= to.col && at.row >= from.row && at.row <= to.row;
};

export function cellsOf(range: Range): CellRef[] {
  const { from, to } = normal(range);
  const cells: CellRef[] = [];
  for (let row = from.row; row <= to.row; row += 1) for (let col = from.col; col <= to.col; col += 1) cells.push({ col, row });
  return cells;
}
