import type { Book, Sheet } from './book.ts';
import { call, compare, guard, single, toNumber, toText, type Arg } from './functions.ts';
import { FormulaError, parseFormula, type Node, type RefToken } from './parse.ts';
import { cellName, normal, parseCell, parseRange } from './refs.ts';
import { fail, isError, readEntry, type Value } from './values.ts';

const parsed = new Map<string, Node | null>();

/** Returns null when Excel would refuse the formula. */
export function tryParse(formula: string): Node | null {
  const known = parsed.get(formula);
  if (known !== undefined) return known;
  let tree: Node | null = null;
  try {
    tree = parseFormula(formula);
  } catch (error) {
    if (!(error instanceof FormulaError)) throw error;
  }
  parsed.set(formula, tree);
  return tree;
}

export interface Results {
  value: (sheet: string, cell: string) => Value;
}

export function calculate(book: Book, today: number): Results {
  const done = new Map<string, Value>();
  const busy = new Set<string>();
  const byName = new Map(book.sheets.map((s) => [s.name.toLowerCase(), s]));
  const usedRows = new Map(book.sheets.map((s) => [s, Math.max(-1, ...Object.keys(s.cells).map((c) => parseCell(c).row))]));

  function value(sheet: Sheet, name: string): Value {
    const cell = sheet.cells[name];
    if (!cell) return null;
    const key = `${sheet.name}!${name}`;
    const known = done.get(key);
    if (known !== undefined) return known;
    if (!cell.raw.startsWith('=') || cell.format === 'text') {
      const entry = cell.format === 'text' ? cell.raw : readEntry(cell.raw).value;
      done.set(key, entry);
      return entry;
    }
    if (busy.has(key)) return fail('#CIRCULAR!');
    busy.add(key);
    const tree = tryParse(cell.raw);
    const raw = tree ? single(work(tree, sheet, parseCell(name).row)) : fail('#NAME?');
    // A formula that points at an empty cell shows 0, as in Excel.
    const result = raw === null ? 0 : raw;
    busy.delete(key);
    done.set(key, result);
    return result;
  }

  function block(sheet: Sheet, a: RefToken, b: RefToken): Value[][] {
    const { from, to } = normal({ from: a, to: b });
    const lastRow = Math.min(to.row, Math.max(from.row, usedRows.get(sheet) ?? 0));
    const rows: Value[][] = [];
    for (let row = from.row; row <= lastRow; row += 1) {
      const line: Value[] = [];
      for (let col = from.col; col <= to.col; col += 1) line.push(value(sheet, cellName({ col, row })));
      rows.push(line);
    }
    return rows;
  }

  function tableColumn(node: Extract<Node, { type: 'table' }>, sheet: Sheet, row: number): Arg {
    for (const home of book.sheets) {
      for (const table of home.tables) {
        const { from, to } = parseRange(table.range);
        const wanted = node.table ? table.name.toLowerCase() === node.table.toLowerCase() : home === sheet;
        if (!wanted) continue;
        for (let col = from.col; col <= to.col; col += 1) {
          const head = value(home, cellName({ col, row: from.row }));
          if (toText(head).toLowerCase() !== node.column.toLowerCase()) continue;
          if (node.thisRow) return value(home, cellName({ col, row }));
          const abs = { absCol: false, absRow: false };
          return block(home, { col, row: from.row + 1, ...abs }, { col, row: to.row, ...abs });
        }
      }
    }
    return fail('#REF!');
  }

  function work(node: Node, sheet: Sheet, row: number): Arg {
    switch (node.type) {
      case 'number':
      case 'string':
      case 'boolean':
        return node.value;
      case 'error':
        return fail(node.value);
      case 'name':
        return fail('#NAME?');
      case 'table':
        return guard(() => tableColumn(node, sheet, row));
      case 'ref':
      case 'range': {
        const home = node.sheet === undefined ? sheet : byName.get(node.sheet.toLowerCase());
        if (!home) return fail('#REF!');
        return node.type === 'ref' ? value(home, cellName(node.ref)) : block(home, node.from, node.to);
      }
      case 'unary':
        return guard(() => {
          const n = toNumber(single(work(node.of, sheet, row)));
          return node.op === '-' ? -n : node.op === '%' ? n / 100 : n;
        });
      case 'binary':
        return guard(() => binary(node.op, single(work(node.left, sheet, row)), single(work(node.right, sheet, row))));
      case 'call':
        if (node.name === 'TODAY') return today;
        return call(node.name, node.args.map((a) => () => work(a, sheet, row)));
    }
  }

  return {
    value: (sheet, cell) => {
      const home = byName.get(sheet.toLowerCase());
      return home ? value(home, cell) : fail('#REF!');
    },
  };
}

function binary(op: string, a: Value, b: Value): Value {
  if (isError(a)) return a;
  if (isError(b)) return b;
  if (op === '&') return toText(a) + toText(b);
  if (op in COMPARE) return (COMPARE[op] as (c: number) => boolean)(compare(a, b));
  const x = toNumber(a);
  const y = toNumber(b);
  switch (op) {
    case '+':
      return x + y;
    case '-':
      return x - y;
    case '*':
      return x * y;
    case '/':
      return y === 0 ? fail('#DIV/0!') : x / y;
    default: {
      const power = x ** y;
      return Number.isFinite(power) ? power : fail('#NUM!');
    }
  }
}

const COMPARE: Record<string, (c: number) => boolean> = {
  '=': (c) => c === 0,
  '<>': (c) => c !== 0,
  '<': (c) => c < 0,
  '>': (c) => c > 0,
  '<=': (c) => c <= 0,
  '>=': (c) => c >= 0,
};

/** Every cell that a formula reads, for checks such as "does the total use the list?". */
export function readsCells(formula: string): string[] {
  const tree = formula.startsWith('=') ? tryParse(formula) : null;
  const found: string[] = [];
  const walk = (node: Node): void => {
    if (node.type === 'ref') found.push(cellName(node.ref));
    if (node.type === 'range') found.push(`${cellName(node.from)}:${cellName(node.to)}`);
    if (node.type === 'table') found.push(`${node.table}[${node.column}]`);
    if (node.type === 'unary') walk(node.of);
    if (node.type === 'binary') {
      walk(node.left);
      walk(node.right);
    }
    if (node.type === 'call') node.args.forEach(walk);
  };
  if (tree) walk(tree);
  return found;
}
