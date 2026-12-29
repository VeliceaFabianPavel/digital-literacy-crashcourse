import type { HandedIn, Point } from '@lumen/content/types';
import { checkCv, checkLetter, checkOrders, cvDoc, letterDoc, ORDERS } from '@lumen/content/real/office';
import { blockText, type Block, type Doc } from '@lumen/sim';
import { writeDocx } from '@lumen/sim/office/docx';
import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import { ordersFile } from '../src/excel.ts';
import { wordOf } from '../src/word.ts';

const hand = (bytes: Uint8Array): HandedIn => ({ name: 'x', bytes, parts: {} });
const bad = (points: Point[]): string[] => points.filter((p) => !p.ok).map((p) => p.text);
const change = (doc: Doc, make: (text: string, b: Extract<Block, { kind: 'p' }>) => Block): Doc => ({ ...doc, blocks: doc.blocks.map((b) => (b.kind === 'p' ? make(blockText(b), b) : b)) });

describe('the letter with mistakes', () => {
  const words = (s: string) => s.replace('custumers', 'customers').replace('recieve', 'receive').replace('adress and', 'address and').replace('tommorow', 'tomorrow').replace('begining', 'beginning').replace('960 441', '960 144');
  const solved = change(letterDoc(), (text, b) => ({
    ...b,
    runs: [{ text: words(text) }],
    style: text.startsWith('Information') ? 'title' : /^(How to|Delivery|Invoices)/.test(text) ? 'h1' : b.style,
    ...(/^(By email|By phone|In our shop)/.test(text) && { list: 'bullet' as const }),
  }));

  it('finds every open point in the file as he gets it', async () => {
    const points = bad(checkLetter(hand(await wordOf('', letterDoc()))));
    expect(points).toHaveLength(7);
    expect(points.join(' ')).toContain('"custumers", "recieve", "adress", "tommorow", "begining"');
  });
  it('accepts the finished letter', async () => {
    expect(bad(checkLetter(hand(await wordOf('', solved))))).toEqual([]);
    expect(bad(checkLetter(hand(writeDocx(solved))))).toEqual([]);
  });
  it('knows a line that only looks like a heading', () => {
    const fake = change(solved, (text, b) => (text === 'Delivery' ? { ...b, style: 'normal', runs: [{ text, b: true, size: 16 }] } : b));
    expect(bad(checkLetter(hand(writeDocx(fake))))).toEqual([expect.stringContaining('still normal text')]);
  });
  it('says when it is another file', () => {
    expect(bad(checkLetter(hand(writeDocx(cvDoc()))))[0]).toContain('another document');
    expect(bad(checkLetter(hand(new Uint8Array([1, 2, 3]))))[0]).toContain('not a Word file');
  });
});

describe('the order list', () => {
  async function filled(edit: (sheet: ExcelJS.Worksheet) => void): Promise<Uint8Array> {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load((await ordersFile()).slice().buffer);
    edit(book.getWorksheet('April') as ExcelJS.Worksheet);
    return new Uint8Array(await book.xlsx.writeBuffer());
  }
  const total = (sheet: ExcelJS.Worksheet, make: (r: number) => ExcelJS.CellValue) => {
    for (let r = ORDERS.first; r <= ORDERS.last; r += 1) sheet.getCell(`F${r}`).value = make(r);
  };
  const problems = async (edit: (sheet: ExcelJS.Worksheet) => void) => bad(checkOrders(hand(await filled(edit))));

  it('asks for totals, sum and chart in the file as he gets it', async () => {
    expect(bad(checkOrders(hand(await ordersFile())))).toEqual(['The cell F2 is still empty.', `The cell F${ORDERS.sum} is still empty.`, expect.stringContaining('no chart yet')]);
  });
  it('accepts different correct formulas', async () => {
    for (const make of [(r: number) => `D${r}*E${r}`, (r: number) => `PRODUCT(D${r}:E${r})`, (r: number) => `ROUND(E${r}*D${r},2)`]) {
      expect(await problems((s) => { total(s, (r) => ({ formula: make(r) })); s.getCell(`F${ORDERS.sum}`).value = { formula: `SUM(F${ORDERS.first}:F${ORDERS.last})` }; })).toEqual([expect.stringContaining('no chart yet')]);
    }
  });
  it('accepts names of table columns, which only Excel can calculate', async () => {
    expect((await problems((s) => total(s, (r) => ({ formula: 'Table1[[#This Row],[Quantity]]*Table1[[#This Row],[Price]]', result: Number(s.getCell(`D${r}`).value) * Number(s.getCell(`E${r}`).value) }))))[0]).not.toContain('F2');
  });
  it('knows a typed number, a short sum and a changed order', async () => {
    const typed = await problems((s) => total(s, (r) => Number(s.getCell(`D${r}`).value) * Number(s.getCell(`E${r}`).value)));
    expect(typed[0]).toBe('F2 has the number €73.60 typed in. Use a formula, so that it changes with the list.');
    const short = await problems((s) => { total(s, (r) => ({ formula: `D${r}*E${r}` })); s.getCell(`F${ORDERS.sum}`).value = { formula: 'SUM(F2:F9)' }; });
    expect(short[0]).toContain(`F${ORDERS.sum} shows`);
    expect((await problems((s) => { s.getCell('D4').value = 99; }))[0]).toContain('is not complete any more');
  });
});

describe('the CV', () => {
  const own: Record<string, string> = {
    '[Your name]': 'Lena Marsh', '[Your town], [your phone], [your email]': 'Eastholt, 01632 960 201, lena.marsh@post.example', '[Year] to today: [company], [what you do there]': '2025 to today: Harbour Street Bakery, shop assistant',
    '[Year] to [year]: [company], [what you did there]': '2023 to 2025: school kitchen, helper', '[Something that you can do, with a number if possible]': 'Served 200 customers a day', '[Languages, and how well you speak them]': 'English and Spanish',
    '[Driving licence, courses, programs that you know]': 'Driving licence', '[Year] to [year]: [school or course]': '2019 to 2025: Eastholt School',
  };
  const mine = (also: Record<string, string> = {}) => change(cvDoc(), (text, b) => ({ ...b, runs: [{ text: { ...own, ...also }[text] ?? text }] }));
  it('accepts a finished CV and shows what is left of the template', () => {
    expect(bad(checkCv(hand(writeDocx(mine()))))).toEqual([]);
    expect(bad(checkCv(hand(writeDocx(cvDoc())))).join(' ')).toContain('[Your name], [Your town], [your phone] and');
  });
  it('knows the wrong order of jobs and private facts', () => {
    expect(bad(checkCv(hand(writeDocx(mine({ '[Year] to [year]: [company], [what you did there]': '2026 to 2027: Corner Loaf, baker' })))))).toEqual([expect.stringContaining('the job from 2026 stands below the one from 2025')]);
    expect(bad(checkCv(hand(writeDocx(mine({ '[Languages, and how well you speak them]': 'Passport number 558 210' })))))).toEqual([expect.stringContaining('does not belong in a CV')]);
  });
});
