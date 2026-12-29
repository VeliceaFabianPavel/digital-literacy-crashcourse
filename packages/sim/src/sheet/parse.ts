import { colIndex, colName, MAX_COL, MAX_ROW } from './refs.ts';
import type { ErrorCode } from './values.ts';

export interface RefToken {
  col: number;
  row: number;
  absCol: boolean;
  absRow: boolean;
}

export type Token =
  | { type: 'number'; value: number; at: number; end: number }
  | { type: 'string'; value: string; at: number; end: number }
  | { type: 'error'; value: ErrorCode; at: number; end: number }
  | { type: 'ref'; ref: RefToken; at: number; end: number }
  | { type: 'column'; col: number; abs: boolean; at: number; end: number }
  | { type: 'sheet'; value: string; at: number; end: number }
  | { type: 'table'; table: string; column: string; thisRow: boolean; at: number; end: number }
  | { type: 'name'; value: string; at: number; end: number }
  | { type: 'op'; value: string; at: number; end: number };

const ERRORS = /^#(DIV\/0!|REF!|NAME\?|VALUE!|N\/A|NUM!|NULL!)/i;
const REF = /^(\$?)([A-Z]{1,3})(\$?)(\d{1,7})(?![A-Z0-9_(])/i;
const COLUMNS = /^(\$?)([A-Z]{1,3})(?=:\$?[A-Z]{1,3}(?![A-Z0-9]))/i;

export class FormulaError extends Error {}

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  // In a formula that uses ";" between arguments, a comma between digits is a decimal comma.
  const decimalComma = source.replace(/"[^"]*"/g, '').includes(';');
  let depth = 0;
  let at = 0;
  const add = (token: Token) => {
    tokens.push(token);
    at = token.end;
  };
  while (at < source.length) {
    const rest = source.slice(at);
    const space = /^\s+/.exec(rest);
    if (space) {
      at += space[0].length;
      continue;
    }
    const end = (text: string) => at + text.length;

    if (rest[0] === '"') {
      const text = /^"((?:[^"]|"")*)"/.exec(rest);
      if (!text) throw new FormulaError('A text in quotes is not closed.');
      add({ type: 'string', value: (text[1] ?? '').replaceAll('""', '"'), at, end: end(text[0]) });
      continue;
    }
    const error = ERRORS.exec(rest);
    if (error) {
      add({ type: 'error', value: error[0].toUpperCase() as ErrorCode, at, end: end(error[0]) });
      continue;
    }
    const sheet = /^(?:'((?:[^']|'')+)'|([A-Z_][\w.]*))!/i.exec(rest);
    if (sheet) {
      add({ type: 'sheet', value: (sheet[1] ?? sheet[2] ?? '').replaceAll("''", "'"), at, end: end(sheet[0]) });
      continue;
    }
    const table = /^([A-Z_][\w.]*)?\[(?:\[#This Row\],\s*\[([^\]]+)\]|@\[?([^\]]+)\]?|([^[\]#@]+))\]/i.exec(rest);
    if (table) {
      const thisRow = table[4] === undefined;
      const column = table[2] ?? table[3] ?? table[4] ?? '';
      add({ type: 'table', table: table[1] ?? '', column, thisRow, at, end: end(table[0]) });
      continue;
    }
    const ref = REF.exec(rest);
    if (ref) {
      const [all, absCol, col = '', absRow, row] = ref;
      const at2 = { col: colIndex(col), row: Number(row) - 1, absCol: Boolean(absCol), absRow: Boolean(absRow) };
      if (at2.col <= MAX_COL && at2.row >= 0 && at2.row <= MAX_ROW) {
        add({ type: 'ref', ref: at2, at, end: end(all) });
        continue;
      }
    }
    const before = tokens.at(-1);
    const afterColumn = before?.type === 'op' && before.value === ':' && tokens.at(-2)?.type === 'column';
    const column = afterColumn ? /^(\$?)([A-Z]{1,3})/i.exec(rest) : COLUMNS.exec(rest);
    if (column) {
      add({ type: 'column', col: colIndex(column[2] ?? 'A'), abs: Boolean(column[1]), at, end: end(column[0]) });
      continue;
    }
    const number = (decimalComma || depth === 0 ? /^(\d+([.,]\d+)?|[.,]\d+)(E[+-]?\d+)?/i : /^(\d+(\.\d*)?|\.\d+)(E[+-]?\d+)?/i).exec(rest);
    if (number) {
      add({ type: 'number', value: Number(number[0].replace(',', '.')), at, end: end(number[0]) });
      continue;
    }
    const name = /^[A-Z_][\w.]*/i.exec(rest);
    if (name) {
      add({ type: 'name', value: name[0], at, end: end(name[0]) });
      continue;
    }
    const op = /^(<>|<=|>=|[-+*/^&=<>%():;,])/.exec(rest);
    if (!op) throw new FormulaError(`The character ${rest[0]} does not belong here.`);
    if (op[0] === '(') depth += 1;
    if (op[0] === ')') depth -= 1;
    add({ type: 'op', value: op[0], at, end: end(op[0]) });
  }
  return tokens;
}

export type Node =
  | { type: 'number'; value: number }
  | { type: 'string'; value: string }
  | { type: 'boolean'; value: boolean }
  | { type: 'error'; value: ErrorCode }
  | { type: 'ref'; ref: RefToken; sheet?: string }
  | { type: 'range'; from: RefToken; to: RefToken; sheet?: string }
  | { type: 'table'; table: string; column: string; thisRow: boolean }
  | { type: 'name'; value: string }
  | { type: 'unary'; op: '-' | '+' | '%'; of: Node }
  | { type: 'binary'; op: string; left: Node; right: Node }
  | { type: 'call'; name: string; args: Node[] };

const POWER: Record<string, number> = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };
const EMPTY: Node = { type: 'string', value: '' };

export function parseFormula(source: string): Node {
  const tokens = tokenize(source.replace(/^=/, ''));
  let i = 0;
  const peekOp = () => {
    const t = tokens[i];
    return t?.type === 'op' ? t.value : null;
  };
  const expect = (value: string) => {
    if (peekOp() !== value) throw new FormulaError(value === ')' ? 'A closing bracket ) is missing.' : `Expected ${value}.`);
    i += 1;
  };

  function expression(min: number): Node {
    let left = prefix();
    for (;;) {
      const op = peekOp();
      if (op === '%') {
        i += 1;
        left = { type: 'unary', op, of: left };
        continue;
      }
      const power = op ? POWER[op] : undefined;
      if (!op || !power || power < min) return left;
      i += 1;
      left = { type: 'binary', op, left, right: expression(power + 1) };
    }
  }

  function prefix(): Node {
    const op = peekOp();
    if (op === '-' || op === '+') {
      i += 1;
      // Excel gives the minus sign priority over ^, so -2^2 is 4.
      return { type: 'unary', op, of: prefix() };
    }
    return primary();
  }

  function args(): Node[] {
    const list: Node[] = [];
    if (peekOp() === ')') return list;
    for (;;) {
      const op = peekOp();
      list.push(op === ',' || op === ';' || op === ')' ? EMPTY : expression(1));
      const next = peekOp();
      if (next !== ',' && next !== ';') return list;
      i += 1;
    }
  }

  function reference(sheet?: string): Node {
    const t = tokens[i];
    const where = sheet === undefined ? {} : { sheet };
    if (t?.type === 'column') {
      i += 1;
      expect(':');
      const last = tokens[i];
      if (last?.type !== 'column') throw new FormulaError('The range is not complete.');
      i += 1;
      const from = { col: t.col, row: 0, absCol: t.abs, absRow: true };
      return { type: 'range', from, to: { col: last.col, row: MAX_ROW, absCol: last.abs, absRow: true }, ...where };
    }
    if (t?.type !== 'ref') throw new FormulaError('A cell is missing.');
    i += 1;
    if (peekOp() !== ':') return { type: 'ref', ref: t.ref, ...where };
    i += 1;
    const last = tokens[i];
    if (last?.type !== 'ref') throw new FormulaError('The range is not complete.');
    i += 1;
    return { type: 'range', from: t.ref, to: last.ref, ...where };
  }

  function primary(): Node {
    const t = tokens[i];
    if (!t) throw new FormulaError('The formula ends too early.');
    switch (t.type) {
      case 'number':
      case 'string':
      case 'error':
        i += 1;
        return { type: t.type, value: t.value } as Node;
      case 'table':
        i += 1;
        return { type: 'table', table: t.table, column: t.column, thisRow: t.thisRow };
      case 'sheet':
        i += 1;
        return reference(t.value);
      case 'ref':
      case 'column':
        return reference();
      case 'name': {
        i += 1;
        if (peekOp() === '(') {
          i += 1;
          const list = args();
          expect(')');
          return { type: 'call', name: t.value.toUpperCase().replace(/^_XLFN\./, ''), args: list };
        }
        if (/^(true|false)$/i.test(t.value)) return { type: 'boolean', value: t.value.toLowerCase() === 'true' };
        return { type: 'name', value: t.value };
      }
      case 'op': {
        if (t.value !== '(') throw new FormulaError(`${t.value} is in the wrong place.`);
        i += 1;
        const inner = expression(1);
        expect(')');
        return inner;
      }
    }
  }

  const tree = expression(1);
  if (i < tokens.length) throw new FormulaError('There is something extra after the end of the formula.');
  return tree;
}

const refText = (r: RefToken) => `${r.absCol ? '$' : ''}${colName(r.col)}${r.absRow ? '$' : ''}${r.row + 1}`;

/** Rewrites every cell address in a formula. Return null for an address that no longer exists. */
export function mapRefs(formula: string, change: (ref: RefToken) => RefToken | null): string {
  if (!formula.startsWith('=')) return formula;
  const body = formula.slice(1);
  let tokens: Token[];
  try {
    tokens = tokenize(body);
  } catch (error) {
    if (error instanceof FormulaError) return formula;
    throw error;
  }
  let out = '=';
  let last = 0;
  for (const t of tokens) {
    if (t.type !== 'ref') continue;
    const next = change(t.ref);
    out += body.slice(last, t.at) + (next ? refText(next) : '#REF!');
    last = t.end;
  }
  return out + body.slice(last);
}

/** Moves relative addresses, as copying or filling a formula does. */
export const shiftFormula = (formula: string, cols: number, rows: number): string =>
  mapRefs(formula, (r) => {
    const col = r.absCol ? r.col : r.col + cols;
    const row = r.absRow ? r.row : r.row + rows;
    return col < 0 || row < 0 || col > MAX_COL || row > MAX_ROW ? null : { ...r, col, row };
  });

/** F4: A1, $A$1, A$1, $A1, A1. Changes the address next to the cursor. */
export function cycleAbsolute(formula: string, cursor: number): { text: string; cursor: number } {
  if (!formula.startsWith('=')) return { text: formula, cursor };
  const token = tokenize(formula.slice(1)).find((t) => t.type === 'ref' && cursor - 1 >= t.at && cursor - 1 <= t.end);
  if (token?.type !== 'ref') return { text: formula, cursor };
  const { absCol, absRow } = token.ref;
  const order: [boolean, boolean][] = [[false, false], [true, true], [false, true], [true, false]];
  const now = order.findIndex(([c, r]) => c === absCol && r === absRow);
  const [c, r] = order[(now + 1) % 4] as [boolean, boolean];
  const text = refText({ ...token.ref, absCol: c, absRow: r });
  return { text: formula.slice(0, token.at + 1) + text + formula.slice(token.end + 1), cursor: token.at + 1 + text.length };
}
