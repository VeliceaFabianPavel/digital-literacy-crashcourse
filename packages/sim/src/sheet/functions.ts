import { dateToSerial, fail, formatGeneral, formatDate, isError, readEntry, serialToDate, type CellError, type Value } from './values.ts';

/** A function argument: one value, or a block of cells. */
export type Arg = Value | Value[][];
export type Lazy = () => Arg;

class Stop extends Error {
  readonly value: CellError;
  constructor(value: CellError) {
    super(value.error);
    this.value = value;
  }
}
const stop = (code: CellError['error']): never => {
  throw new Stop(fail(code));
};

export function single(arg: Arg): Value {
  if (!Array.isArray(arg)) return arg;
  if (arg.length === 1 && arg[0]?.length === 1) return arg[0][0] ?? null;
  return fail('#VALUE!');
}

export function toNumber(v: Value): number {
  if (isError(v)) throw new Stop(v);
  if (v === null) return 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number') return v;
  const read = readEntry(v).value;
  return typeof read === 'number' ? read : stop('#VALUE!');
}

export function toText(v: Value): string {
  if (isError(v)) throw new Stop(v);
  if (v === null) return '';
  if (typeof v === 'number') return formatGeneral(v);
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return v;
}

export function toBoolean(v: Value): boolean {
  if (isError(v)) throw new Stop(v);
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return /^true$/i.test(v) || (/^false$/i.test(v) ? false : stop('#VALUE!'));
  return v !== null && v !== 0;
}

/** Numbers as SUM sees them: text inside a range is skipped, text typed as an argument is converted. */
function numbers(args: Arg[]): number[] {
  return args.flatMap((arg) => {
    if (!Array.isArray(arg)) return [toNumber(arg)];
    return arg.flat().flatMap((v) => {
      if (isError(v)) throw new Stop(v);
      return typeof v === 'number' ? [v] : [];
    });
  });
}

const cells = (arg: Arg): Value[] => (Array.isArray(arg) ? arg.flat() : [arg]);

export function compare(a: Value, b: Value): number {
  const rank = (v: Value) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);
  const like = (v: Value, other: Value): Value => (v === null ? (typeof other === 'string' ? '' : typeof other === 'boolean' ? false : 0) : v);
  const x = like(a, b);
  const y = like(b, a);
  if (rank(x) !== rank(y)) return rank(x) - rank(y);
  if (typeof x === 'number' && typeof y === 'number') return Math.abs(x - y) < 1e-12 ? 0 : x - y;
  if (typeof x === 'string' && typeof y === 'string') return x.toLowerCase().localeCompare(y.toLowerCase());
  return Number(x) - Number(y);
}

function criterion(rule: Value): (v: Value) => boolean {
  if (typeof rule !== 'string') return (v) => v !== null && compare(v, rule) === 0;
  const m = /^(<>|<=|>=|=|<|>)?(.*)$/s.exec(rule);
  const op = m?.[1] ?? '=';
  const target = readEntry(m?.[2] ?? '').value;
  if (typeof target === 'number') {
    return (v) => {
      if (typeof v !== 'number') return op === '<>';
      const c = compare(v, target);
      return op === '=' ? c === 0 : op === '<>' ? c !== 0 : op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
    };
  }
  const text = typeof target === 'string' ? target : '';
  const pattern = new RegExp(`^${text.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replaceAll('?', '.')}$`, 'i');
  return (v) => {
    const same = v === null ? text === '' : typeof v === 'string' && pattern.test(v);
    return op === '<>' ? !same : same;
  };
}

function matching(pairs: Arg[]): (index: number) => boolean {
  const rules: { list: Value[]; test: (v: Value) => boolean }[] = [];
  for (let i = 0; i + 1 < pairs.length; i += 2) {
    rules.push({ list: cells(pairs[i] as Arg), test: criterion(single(pairs[i + 1] as Arg)) });
  }
  return (index) => rules.every((r) => r.test(r.list[index] ?? null));
}

const roundWith = (how: (n: number) => number) => (args: Arg[]) => {
  const n = toNumber(single(args[0] ?? null));
  const places = 10 ** toNumber(single(args[1] ?? 0));
  // The small correction keeps 1.005 from becoming 1.00 because of binary fractions.
  const scaled = Math.abs(n) * places;
  return (Math.sign(n) * how(scaled + (how === Math.round ? 1e-9 : 0))) / places;
};

const text = (args: Arg[], i: number) => toText(single(args[i] ?? null));
const num = (args: Arg[], i: number, or = 0) => (args[i] === undefined ? or : toNumber(single(args[i])));

function lookup(value: Value, list: Value[], near: boolean): number {
  if (isError(value)) throw new Stop(value);
  if (!near) {
    const test = criterion(typeof value === 'string' ? `=${value}` : value);
    return list.findIndex(test);
  }
  let found = -1;
  list.forEach((v, i) => {
    if (v !== null && !isError(v) && compare(v, value) <= 0) found = i;
  });
  return found;
}

type Fn = (args: Arg[]) => Arg;

const FUNCTIONS: Record<string, Fn> = {
  SUM: (a) => numbers(a).reduce((x, y) => x + y, 0),
  PRODUCT: (a) => numbers(a).reduce((x, y) => x * y, 1),
  AVERAGE: (a) => {
    const n = numbers(a);
    return n.length ? n.reduce((x, y) => x + y, 0) / n.length : fail('#DIV/0!');
  },
  MIN: (a) => Math.min(...(numbers(a).length ? numbers(a) : [0])),
  MAX: (a) => Math.max(...(numbers(a).length ? numbers(a) : [0])),
  MEDIAN: (a) => {
    const n = numbers(a).sort((x, y) => x - y);
    if (!n.length) return fail('#NUM!');
    const mid = Math.floor(n.length / 2);
    return n.length % 2 ? (n[mid] ?? 0) : ((n[mid - 1] ?? 0) + (n[mid] ?? 0)) / 2;
  },
  LARGE: (a) => numbers(a.slice(0, 1)).sort((x, y) => y - x)[num(a, 1) - 1] ?? fail('#NUM!'),
  SMALL: (a) => numbers(a.slice(0, 1)).sort((x, y) => x - y)[num(a, 1) - 1] ?? fail('#NUM!'),
  COUNT: (a) => a.flatMap(cells).filter((v) => typeof v === 'number').length,
  COUNTA: (a) => a.flatMap(cells).filter((v) => v !== null).length,
  COUNTBLANK: (a) => a.flatMap(cells).filter((v) => v === null || v === '').length,
  ABS: (a) => Math.abs(num(a, 0)),
  INT: (a) => Math.floor(num(a, 0)),
  MOD: (a) => (num(a, 1) === 0 ? fail('#DIV/0!') : num(a, 0) - num(a, 1) * Math.floor(num(a, 0) / num(a, 1))),
  POWER: (a) => num(a, 0) ** num(a, 1),
  SQRT: (a) => (num(a, 0) < 0 ? fail('#NUM!') : Math.sqrt(num(a, 0))),
  ROUND: roundWith(Math.round),
  ROUNDUP: roundWith((n) => Math.ceil(n - 1e-9)),
  ROUNDDOWN: roundWith((n) => Math.floor(n + 1e-9)),
  AND: (a) => a.flatMap(cells).every((v) => toBoolean(v)),
  OR: (a) => a.flatMap(cells).some((v) => toBoolean(v)),
  NOT: (a) => !toBoolean(single(a[0] ?? null)),
  SUMIF: (a) => {
    const test = matching(a.slice(0, 2));
    return cells(a[2] ?? a[0] ?? null).reduce<number>((s, v, i) => s + (test(i) && typeof v === 'number' ? v : 0), 0);
  },
  SUMIFS: (a) => {
    const test = matching(a.slice(1));
    return cells(a[0] ?? null).reduce<number>((s, v, i) => s + (test(i) && typeof v === 'number' ? v : 0), 0);
  },
  COUNTIF: (a) => cells(a[0] ?? null).filter((_, i) => matching(a)(i)).length,
  COUNTIFS: (a) => cells(a[0] ?? null).filter((_, i) => matching(a)(i)).length,
  AVERAGEIF: (a) => {
    const test = matching(a.slice(0, 2));
    const hit = cells(a[2] ?? a[0] ?? null).filter((v, i): v is number => test(i) && typeof v === 'number');
    return hit.length ? hit.reduce((x, y) => x + y, 0) / hit.length : fail('#DIV/0!');
  },
  VLOOKUP: (a) => {
    const table = Array.isArray(a[1]) ? a[1] : [[single(a[1] ?? null)]];
    const col = num(a, 2, 1) - 1;
    if (col < 0) return fail('#VALUE!');
    if (col >= (table[0]?.length ?? 0)) return fail('#REF!');
    const near = a[3] === undefined ? true : toBoolean(single(a[3]));
    const row = lookup(single(a[0] ?? null), table.map((r) => r[0] ?? null), near);
    return row < 0 ? fail('#N/A') : (table[row]?.[col] ?? null);
  },
  XLOOKUP: (a) => {
    const row = lookup(single(a[0] ?? null), cells(a[1] ?? null), false);
    return row >= 0 ? (cells(a[2] ?? null)[row] ?? null) : a[3] === undefined ? fail('#N/A') : single(a[3]);
  },
  MATCH: (a) => {
    const row = lookup(single(a[0] ?? null), cells(a[1] ?? null), num(a, 2, 1) !== 0);
    return row < 0 ? fail('#N/A') : row + 1;
  },
  INDEX: (a) => {
    const table = Array.isArray(a[0]) ? a[0] : [[single(a[0] ?? null)]];
    const flat = table.length === 1 && a[2] === undefined;
    const row = flat ? 0 : num(a, 1, 1) - 1;
    const col = flat ? num(a, 1, 1) - 1 : num(a, 2, 1) - 1;
    const line = table[row];
    return !line || col < 0 || col >= line.length ? fail('#REF!') : (line[col] ?? null);
  },
  CONCAT: (a) => a.flatMap(cells).map(toText).join(''),
  CONCATENATE: (a) => a.map((x) => toText(single(x))).join(''),
  LEFT: (a) => text(a, 0).slice(0, num(a, 1, 1)),
  RIGHT: (a) => (num(a, 1, 1) === 0 ? '' : text(a, 0).slice(-num(a, 1, 1))),
  MID: (a) => text(a, 0).slice(num(a, 1) - 1, num(a, 1) - 1 + num(a, 2)),
  LEN: (a) => text(a, 0).length,
  TRIM: (a) => text(a, 0).trim().replace(/ +/g, ' '),
  UPPER: (a) => text(a, 0).toUpperCase(),
  LOWER: (a) => text(a, 0).toLowerCase(),
  PROPER: (a) => text(a, 0).toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m) => m.toUpperCase()),
  VALUE: (a) => num(a, 0),
  DATE: (a) => dateToSerial(num(a, 0), num(a, 1), num(a, 2)),
  YEAR: (a) => serialToDate(num(a, 0)).y,
  MONTH: (a) => serialToDate(num(a, 0)).m,
  DAY: (a) => serialToDate(num(a, 0)).d,
  TEXT: (a) => {
    const n = num(a, 0);
    const f = text(a, 1).toLowerCase();
    if (f.includes('yy')) return formatDate(n);
    const digits = f.split('.')[1]?.replace(/[^0#]/g, '').length ?? 0;
    const shown = f.includes('%') ? n * 100 : n;
    const out = shown.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: f.includes(',') });
    return f.includes('%') ? `${out}%` : out;
  },
  ISERROR: (a) => isError(single(a[0] ?? null)),
  ISBLANK: (a) => single(a[0] ?? null) === null,
  ISNUMBER: (a) => typeof single(a[0] ?? null) === 'number',
  NA: () => fail('#N/A'),
};

/** Functions that must not look at every argument: IF works out only the branch it needs. */
const LAZY: Record<string, (args: Lazy[]) => Arg> = {
  IF: ([test, yes, no]) => (toBoolean(single(test?.() ?? null)) ? (yes ? yes() : true) : no ? no() : false),
  IFERROR: ([value, other]) => {
    const v = single(value?.() ?? null);
    return isError(v) ? (other?.() ?? null) : v;
  },
  IFNA: ([value, other]) => {
    const v = single(value?.() ?? null);
    return isError(v) && v.error === '#N/A' ? (other?.() ?? null) : v;
  },
};

export const FUNCTION_NAMES = [...Object.keys(FUNCTIONS), ...Object.keys(LAZY), 'TODAY'].sort();

export function guard(work: () => Arg): Arg {
  try {
    return work();
  } catch (error) {
    if (error instanceof Stop) return error.value;
    throw error;
  }
}

export function call(name: string, args: Lazy[]): Arg {
  const lazy = LAZY[name];
  if (lazy) return guard(() => lazy(args));
  const fn = FUNCTIONS[name];
  if (!fn) return fail('#NAME?');
  return guard(() => {
    const result = fn(args.map((a) => a()));
    return typeof result === 'number' && !Number.isFinite(result) ? fail('#NUM!') : result;
  });
}
