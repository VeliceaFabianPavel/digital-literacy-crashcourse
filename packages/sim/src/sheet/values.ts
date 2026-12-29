export type ErrorCode = '#DIV/0!' | '#REF!' | '#NAME?' | '#VALUE!' | '#N/A' | '#NUM!' | '#NULL!' | '#CIRCULAR!';
export interface CellError {
  error: ErrorCode;
}
export type Value = number | string | boolean | null | CellError;

export const fail = (error: ErrorCode): CellError => ({ error });
export const isError = (v: unknown): v is CellError => typeof v === 'object' && v !== null && 'error' in v;

export type NumberFormat = 'general' | 'number' | 'currency' | 'percent' | 'date' | 'text';

const DAY = 86_400_000;
/** Excel counts days from 30 December 1899 for every date after February 1900. */
const EPOCH = Date.UTC(1899, 11, 30);

export const dateToSerial = (y: number, m: number, d: number): number => Math.round((Date.UTC(y, m - 1, d) - EPOCH) / DAY);

export function serialToDate(serial: number): { y: number; m: number; d: number } {
  const date = new Date(EPOCH + Math.floor(serial) * DAY);
  return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
}

const two = (n: number) => String(n).padStart(2, '0');

export function formatDate(serial: number): string {
  const { y, m, d } = serialToDate(serial);
  return `${two(d)}/${two(m)}/${y}`;
}

export function formatGeneral(n: number): string {
  if (Number.isInteger(n) && Math.abs(n) < 1e11) return String(n);
  if (Math.abs(n) >= 1e11 || (n !== 0 && Math.abs(n) < 1e-9)) {
    const [mantissa = '', power = '0'] = n.toExponential(5).split('e');
    const sign = power.startsWith('-') ? '-' : '+';
    return `${Number(mantissa)}E${sign}${two(Math.abs(Number(power)))}`;
  }
  const whole = Math.trunc(Math.abs(n)).toString().length;
  return String(Number(n.toFixed(Math.max(0, 10 - whole))));
}

const grouped = (n: number, digits: number) =>
  n.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function formatValue(v: Value, format: NumberFormat = 'general'): string {
  if (v === null) return '';
  if (isError(v)) return v.error === '#CIRCULAR!' ? '0' : v.error;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'string') return v;
  switch (format) {
    case 'number':
      return grouped(v, 2);
    case 'currency':
      return v < 0 ? `-€${grouped(-v, 2)}` : `€${grouped(v, 2)}`;
    case 'percent':
      return `${grouped(v * 100, 0)}%`;
    case 'date':
      return v < 0 ? '#######' : formatDate(v);
    case 'text':
    case 'general':
      return formatGeneral(v);
  }
}

export interface Entry {
  value: Value;
  format?: NumberFormat;
}

/** What a typed entry means, before any formula work: number, money, percent, date, TRUE or text. */
export function readEntry(raw: string): Entry {
  const text = raw.trim();
  if (text === '') return { value: null };
  if (raw.startsWith("'")) return { value: raw.slice(1), format: 'text' };
  if (/^(true|false)$/i.test(text)) return { value: text.toLowerCase() === 'true' };

  const date = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text) ?? /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (date) {
    const [a, b, c] = date.slice(1).map(Number) as [number, number, number];
    const [y, m, d] = a > 31 ? [a, b, c] : [c, b, a];
    const serial = dateToSerial(y, m, d);
    const back = serialToDate(serial);
    if (back.m === m && back.d === d) return { value: serial, format: 'date' };
  }

  const shape = /^([-+]?)\s*(€?)\s*([-+]?)([\d.,]+)\s*(€?)\s*(%?)$/.exec(text);
  if (!shape) return { value: text };
  const digits = readDigits(shape[4] ?? '');
  if (digits === null) return { value: text };
  const negative = shape[1] === '-' || shape[3] === '-';
  const n = negative ? -digits : digits;
  if (shape[6]) return { value: n / 100, format: 'percent' };
  if (shape[2] || shape[5]) return { value: n, format: 'currency' };
  return { value: n };
}

/** Reads 1,234.50 and 1.234,50 and 12,5. A lone comma or dot with three digits after it groups thousands only for commas. */
function readDigits(text: string): number | null {
  if (/^\d+(\.\d+)?$|^\.\d+$/.test(text)) return Number(text);
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) return Number(text.replaceAll(',', ''));
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(text)) return Number(text.replaceAll('.', '').replace(',', '.'));
  if (/^\d+,\d+$/.test(text)) return Number(text.replace(',', '.'));
  if (/^\d+\.$/.test(text)) return Number(text.slice(0, -1));
  return null;
}
