import { describe, expect, it } from 'vitest';
import { emptySheet, type Book, type Sheet } from '../src/sheet/book.ts';
import { calculate, readsCells, tryParse } from '../src/sheet/calc.ts';
import { autofit, chartData, deleteLine, display, fill, hiddenRows, insertLine, makeTable, pasteCells, copyCells, region, setCell, setFilter, sortRange, todaySerial } from '../src/sheet/edit.ts';
import { cycleAbsolute, shiftFormula } from '../src/sheet/parse.ts';
import { cellName, colIndex, colName, parseCell, parseRange, rangeName } from '../src/sheet/refs.ts';
import { formatValue, isError, readEntry } from '../src/sheet/values.ts';

const TODAY = todaySerial('2027-04-12');

const sheetOf = (cells: Record<string, string>): Sheet =>
  Object.entries(cells).reduce((s, [name, raw]) => setCell(s, name, raw), emptySheet());

function run(cells: Record<string, string>, at: string): string | number | boolean | null {
  const v = calculate({ sheets: [sheetOf(cells)] }, TODAY).value('Sheet1', at);
  return isError(v) ? v.error : v;
}
const f = (formula: string, cells: Record<string, string> = {}) => run({ ...cells, Z99: formula }, 'Z99');

describe('entries', () => {
  it.each([
    ['12.50', 12.5], ['12,50', 12.5], ['1,234.50', 1234.5], ['1.234,50', 1234.5], ['1,234', 1234], ['€18.40', 18.4],
    ['18,40 €', 18.4], ['-5', -5], ['25%', 0.25], ['TRUE', true], ['Flour', 'Flour'], ['12 kg', '12 kg'], ["'0042", '0042'], ['12.04', 12.04],
  ])('%s', (raw, value) => expect(readEntry(raw).value).toBe(value));

  it('reads dates day first and shows them the same way', () => {
    const entry = readEntry('12/04/2027');
    expect(entry.value).toBe(TODAY);
    expect(formatValue(entry.value, entry.format)).toBe('12/04/2027');
    expect(readEntry('2027-04-12').value).toBe(TODAY);
    expect(readEntry('31/02/2027').value).toBe('31/02/2027');
    expect(formatValue(1, 'date')).toBe('31/12/1899');
  });
});

describe('operators', () => {
  it.each([
    ['=1+2*3', 7], ['=(1+2)*3', 9], ['=-2^2', 4], ['=2^3^2', 64], ['=10/4', 2.5], ['=50%*200', 100], ['=5-3-1', 1], ['="Rye"&" "&"flour"', 'Rye flour'],
    ['=3>2', true], ['="a"="A"', true], ['=2<>2', false], ['=1/0', '#DIV/0!'], ['=0.1+0.2=0.3', true], ['=1,5+1', 2.5], ['=+7', 7],
  ])('%s', (formula, value) => expect(f(formula)).toBe(value));

  it('turns text into #VALUE! in arithmetic', () => expect(f('=A1*2', { A1: '12 kg' })).toBe('#VALUE!'));
  it('converts text that looks like a number', () => expect(f('="3"*2')).toBe(6));
  it('treats an empty cell as 0', () => {
    expect(f('=A1+5')).toBe(5);
    expect(f('=A1')).toBe(0);
  });
});

describe('separators', () => {
  const cells = { A1: '10', A2: '20' };
  it('accepts a comma', () => expect(f('=ROUND(A1/3,2)', cells)).toBe(3.33));
  it('accepts a semicolon', () => expect(f('=ROUND(A1/3;2)', cells)).toBe(3.33));
  it('reads a decimal comma when semicolons separate', () => expect(f('=SUM(1,5;A1)', cells)).toBe(11.5));
  it('accepts both in one formula', () => expect(f('=IF(A1>5;SUM(A1:A2);0)', cells)).toBe(30));
});

describe('functions', () => {
  const list = { A1: 'Flour', A2: 'Yeast', A3: 'Flour', A4: 'Salt', B1: '10', B2: '4', B3: '6', B4: 'none' };
  it.each([
    ['=SUM(B1:B4)', 20], ['=AVERAGE(B1:B3)', 20 / 3], ['=MIN(B1:B4)', 4], ['=MAX(B1:B4)', 10], ['=COUNT(B1:B4)', 3], ['=COUNTA(B1:B5)', 4], ['=COUNTBLANK(B1:B5)', 1],
    ['=MEDIAN(B1:B3)', 6], ['=LARGE(B1:B3,1)-MAX(B1:B3)', 0], ['=SMALL(B1:B3,1)-MIN(B1:B3)', 0], ['=SUMIF(A1:A4,"Flour",B1:B4)', 16], ['=COUNTIF(A1:A4,"flour")', 2], ['=COUNTIF(B1:B4,">5")', 2], ['=COUNTIF(A1:A4,"*a*")', 2],
    ['=AVERAGEIF(A1:A4,"Flour",B1:B4)', 8], ['=SUMIFS(B1:B4,A1:A4,"Flour",B1:B4,">6")', 10], ['=VLOOKUP("Yeast",A1:B4,2,FALSE)', 4],
    ['=VLOOKUP("Rye",A1:B4,2,FALSE)', '#N/A'], ['=VLOOKUP("Yeast",A1:B4,3,FALSE)', '#REF!'], ['=XLOOKUP("Salt",A1:A4,B1:B4)', 'none'], ['=XLOOKUP("Rye",A1:A4,B1:B4,"not found")', 'not found'],
    ['=INDEX(B1:B4,MATCH("Yeast",A1:A4,0))', 4], ['=IF(B1>5,"many","few")', 'many'], ['=IF(B2>5,"many")', false], ['=IFERROR(1/0,"check")', 'check'], ['=IF(TRUE,1,1/0)', 1],
    ['=ROUND(2.345,2)', 2.35], ['=ROUND(1.005,2)', 1.01], ['=ROUNDUP(2.01,0)', 3], ['=ROUNDDOWN(2.99,0)', 2], ['=INT(-1.5)', -2], ['=MOD(-3,5)', 2], ['=ABS(-4)', 4],
    ['=LEN("bread")', 5], ['=UPPER("rye")', 'RYE'], ['=PROPER("bread flour")', 'Bread Flour'], ['=LEFT("LUM-204",3)', 'LUM'], ['=RIGHT("LUM-204",3)', '204'], ['=MID("LUM-204",5,3)', '204'],
    ['=TRIM("  rye   flour ")', 'rye flour'], ['=CONCAT("a","b")', 'ab'], ['=TEXT(1234.5,"#,##0.00")', '1,234.50'], ['=YEAR(TODAY())', 2027], ['=DATE(2027,4,12)=TODAY()', true],
    ['=SUM("x")', '#VALUE!'], ['=SUMM(B1:B3)', '#NAME?'], ['=flour', '#NAME?'], ['=AVERAGE(D1:D3)', '#DIV/0!'], ['=SQRT(-1)', '#NUM!'], ['=AND(TRUE,FALSE)', false], ['=OR(1=1,FALSE)', true], ['=NOT(TRUE)', false],
  ])('%s', (formula, value) => expect(f(formula, list)).toBe(value));

  it('adds a whole column', () => expect(f('=SUM(B:B)', list)).toBe(20));
  it('passes errors on', () => expect(f('=SUM(C1:C2)', { C1: '=1/0', C2: '3' })).toBe('#DIV/0!'));
  it('finds a circle', () => expect(run({ A1: '=B1', B1: '=A1+1' }, 'A1')).toBe('#CIRCULAR!'));
});

describe('formulas Excel refuses', () => {
  it.each(['=SUM(A1:A3', '=A1+', '=*3', '=1 2', '="abc', '=A1:', '=)', '=SUM(A1:A3))'])('%s', (formula) => expect(tryParse(formula)).toBeNull());
});

describe('addresses', () => {
  it('names columns', () => {
    expect([0, 25, 26, 701, 702].map(colName)).toEqual(['A', 'Z', 'AA', 'ZZ', 'AAA']);
    expect(['A', 'Z', 'AA', 'AAA'].map(colIndex)).toEqual([0, 25, 26, 702]);
    expect(cellName(parseCell('$C$7'))).toBe('C7');
    expect(rangeName(parseRange('C7:A2'))).toBe('A2:C7');
  });
  it('shifts relative parts only', () => {
    expect(shiftFormula('=B2*$F$1+C$3', 1, 2)).toBe('=C4*$F$1+D$3');
    expect(shiftFormula('=A1', 0, -1)).toBe('=#REF!');
    expect(shiftFormula('="A1"&B2', 0, 1)).toBe('="A1"&B3');
    expect(shiftFormula('=LOG10(A1)', 0, 1)).toBe('=LOG10(A2)');
  });
  it('cycles with F4', () => {
    let at = { text: '=B2*F1', cursor: 6 };
    const seen = [1, 2, 3, 4].map(() => {
      at = cycleAbsolute(at.text, at.cursor);
      return at.text;
    });
    expect(seen).toEqual(['=B2*$F$1', '=B2*F$1', '=B2*$F1', '=B2*F1']);
  });
  it('lists what a formula reads', () => expect(readsCells('=SUM(B2:B9)*$F$1')).toEqual(['B2:B9', 'F1']));
});

describe('editing', () => {
  it('fills formulas down and keeps the fixed cell', () => {
    const s = fill(sheetOf({ C2: '=B2*$F$1', B2: '1', B3: '2' }), parseRange('C2'), parseRange('C2:C4'));
    expect([s.cells.C3?.raw, s.cells.C4?.raw]).toEqual(['=B3*$F$1', '=B4*$F$1']);
  });
  it('continues series', () => {
    const filled = (cells: Record<string, string>, from: string, to: string) => {
      const s = fill(sheetOf(cells), parseRange(from), parseRange(to));
      return parseRange(to).to.col === parseRange(to).from.col
        ? Array.from({ length: parseRange(to).to.row + 1 }, (_, r) => s.cells[`A${r + 1}`]?.raw)
        : ['A1', 'B1', 'C1', 'D1'].map((c) => s.cells[c]?.raw);
    };
    expect(filled({ A1: '1', A2: '2' }, 'A1:A2', 'A1:A4')).toEqual(['1', '2', '3', '4']);
    expect(filled({ A1: '5' }, 'A1', 'A1:A3')).toEqual(['5', '5', '5']);
    expect(filled({ A1: 'January' }, 'A1', 'A1:D1')).toEqual(['January', 'February', 'March', 'April']);
    expect(filled({ A1: 'Week 1' }, 'A1', 'A1:A3')).toEqual(['Week 1', 'Week 2', 'Week 3']);
    expect(filled({ A1: '30/04/2027' }, 'A1', 'A1:A2')).toEqual(['30/04/2027', '01/05/2027']);
  });
  it('sorts rows, keeps headings and moves formulas with their row', () => {
    const s = sheetOf({ A1: 'Item', B1: 'Qty', C1: 'Double', A2: 'Rye', B2: '3', C2: '=B2*2', A3: 'Bread', B3: '9', C3: '=B3*2' });
    const book: Book = { sheets: [s] };
    const out = sortRange(book, 0, region(s, { col: 0, row: 0 }), 1, true, TODAY);
    expect([out.cells.A1?.raw, out.cells.A2?.raw, out.cells.A3?.raw]).toEqual(['Item', 'Bread', 'Rye']);
    expect(out.cells.C2?.raw).toBe('=B2*2');
  });
  it('hides filtered rows', () => {
    const s = setFilter(makeTable(sheetOf({ A1: 'City', A2: 'Millbrook', A3: 'Dalby', A4: 'Millbrook' }), parseRange('A1:A4')), 'A', ['Millbrook']);
    expect([...hiddenRows(s, (c) => s.cells[c]?.raw ?? '')]).toEqual([1, 3]);
  });
  it('makes a table bigger when he types under it', () => {
    const s = setCell(makeTable(sheetOf({ A1: 'City', A2: 'Millbrook' }), parseRange('A1:A2')), 'A3', 'Dalby');
    expect(s.tables[0]?.range).toBe('A1:A3');
  });
  it('gives #REF! when a used column is deleted', () => {
    const s = deleteLine(sheetOf({ A1: '1', B1: '2', C1: '=A1+B1' }), 'col', 1);
    expect(s.cells.B1?.raw).toBe('=A1+#REF!');
  });
  it('moves addresses when a row is inserted', () => {
    const s = insertLine(sheetOf({ A1: '1', A2: '2', A3: '=SUM(A1:A2)' }), 'row', 1);
    expect(s.cells.A4?.raw).toBe('=SUM(A1:A3)');
  });
  it('keeps formulas unchanged when cut, shifts them when copied', () => {
    const s = sheetOf({ A1: '5', B1: '=A1' });
    expect(pasteCells(s, copyCells(s, parseRange('B1')), { col: 1, row: 1 }).cells.B2?.raw).toBe('=A2');
    const cut = pasteCells(s, copyCells(s, parseRange('B1'), true), { col: 1, row: 1 });
    expect([cut.cells.B1, cut.cells.B2?.raw]).toEqual([undefined, '=A1']);
  });
  it('shows ##### when a number does not fit, and autofit repairs it', () => {
    const s = sheetOf({ A1: '€12,345.60' });
    expect(display(12345.6, 'currency', 6)).toBe('######');
    const wide = autofit(s, 'A', () => '€12,345.60');
    expect(display(12345.6, 'currency', wide.widths.A ?? 0)).toBe('€12,345.60');
    expect(display(1 / 3, undefined, 8.43)).toBe('0.333333');
  });
  it('gives a total the money format of its list', () => {
    expect(setCell(sheetOf({ A1: '€2.00', A2: '€3.00' }), 'A3', '=SUM(A1:A2)').cells.A3?.format).toBe('currency');
    expect(setCell(sheetOf({ A1: '€2.00' }), 'A3', '=COUNT(A1:A2)').cells.A3?.format).toBeUndefined();
  });
  it('reads chart data with labels and names', () => {
    const s = sheetOf({ A1: 'Month', B1: 'Sales', A2: 'Jan', B2: '4', A3: 'Feb', B3: '6' });
    const results = calculate({ sheets: [s] }, TODAY);
    const data = chartData(s, 'A1:B3', (c) => results.value('Sheet1', c), (c) => s.cells[c]?.raw ?? '');
    expect(data).toEqual({ labels: ['Jan', 'Feb'], series: [{ name: 'Sales', values: [4, 6] }] });
  });
  it('understands table column names from real Excel files', () => {
    const s = makeTable(sheetOf({ A1: 'Qty', B1: 'Price', A2: '2', B2: '5', A3: '3', B3: '4', D1: '=SUM(Table1[Price])', D2: '=Table1[[#This Row],[Qty]]*Table1[[#This Row],[Price]]' }), parseRange('A1:B3'));
    const r = calculate({ sheets: [s] }, TODAY);
    expect([r.value('Sheet1', 'D1'), r.value('Sheet1', 'D2')]).toEqual([9, 10]);
  });
});
