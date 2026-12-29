import type { HandedIn, Point } from '@lumen/content/types';
import { BUDGET, checkBudget, checkOffer, COSTS, INCOME, OFFER, OFFER_ROWS } from '@lumen/content/real/books';
import { ASK, BILLS, checkInvoices, RIGHT } from '@lumen/content/real/invoices';
import { CALL_MINUTES, HANDBOOK } from '@lumen/content/mentor';
import { PAPER } from '@lumen/content/real/paper';
import { LAST_DAY, REAL_TASKS } from '@lumen/content';
import ExcelJS from 'exceljs';
import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { billsZip } from '../src/bills.ts';
import { files } from '../src/build.ts';
import { budgetFile, offerFile } from '../src/excel.ts';

const hand = (bytes: Uint8Array): HandedIn => ({ name: 'x', bytes, parts: {} });
const bad = (points: Point[]): string[] => points.filter((p) => !p.ok).map((p) => p.text);
async function edited(file: Uint8Array, edit: (sheet: ExcelJS.Worksheet) => void): Promise<HandedIn> {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(file.slice().buffer);
  const sheet = book.worksheets[0];
  if (!sheet) throw new Error('No sheet.');
  edit(sheet);
  return hand(new Uint8Array(await book.xlsx.writeBuffer()));
}

describe('the offer with errors', () => {
  const { first, last, sum, boxes, each } = OFFER;
  const repair = (s: ExcelJS.Worksheet) => {
    s.getColumn('D').width = 12;
    s.getCell('B4').value = 8;
    for (let r = first; r <= last; r += 1) s.getCell(`E${r}`).value = { formula: `D${r}*(1-$H$1)` };
    s.getCell(`D${sum}`).value = { formula: `SUM(D${first}:D${last})` };
    s.getCell(`E${sum}`).value = { formula: `SUM(E${first}:E${last})` };
    s.getCell(`B${boxes}`).value = OFFER.inVan;
  };
  it('has something to repair in six places', async () => {
    expect(bad(checkOffer(hand(await offerFile())))).toHaveLength(6);
  });
  it('accepts the repaired offer, also with another formula for the discount', async () => {
    expect(bad(checkOffer(await edited(await offerFile(), repair)))).toEqual([]);
    expect(bad(checkOffer(await edited(await offerFile(), (s) => { repair(s); for (let r = first; r <= last; r += 1) s.getCell(`E${r}`).value = { formula: `D${r}-D${r}*H$1` }; s.getCell(`E${sum}`).value = { formula: `D${sum}*(1-H1)` }; })))).toEqual([]);
  });
  it('explains a discount that walks down, and a deleted line', async () => {
    const walk = await edited(await offerFile(), (s) => { repair(s); s.getCell('E5').value = { formula: 'D5*(1-H4)' }; });
    expect(bad(checkOffer(walk))[0]).toContain('needs $H$1');
    const other = await edited(await offerFile(), (s) => { repair(s); s.getCell('B2').value = 11; });
    expect(bad(checkOffer(other))).toEqual([expect.stringContaining(`"${OFFER_ROWS[0]?.name}" is different now`)]);
    expect(bad(checkOffer(await edited(await offerFile(), (s) => { repair(s); s.getCell(`B${each}`).value = 9; })))[0]).toContain('typed in');
  });
});

describe('the budget', () => {
  const SUM = INCOME.length + 3;
  const COST = SUM + 3;
  const COSTS_SUM = COST + COSTS.length;
  const LEFT = COSTS_SUM + 2;
  const fill = (s: ExcelJS.Worksheet) => {
    s.getCell('B3').value = 1500;
    [600, 80, 30, 300].forEach((n, i) => { s.getCell(`B${COST + i}`).value = n; });
    for (const col of ['B', 'C']) {
      s.getCell(`${col}${SUM}`).value = { formula: `SUM(${col}3:${col}${SUM - 1})` };
      s.getCell(`${col}${COSTS_SUM}`).value = { formula: `SUM(${col}${COST}:${col}${COSTS_SUM - 1})` };
      s.getCell(`${col}${LEFT}`).value = { formula: `${col}${SUM}-${col}${COSTS_SUM}` };
    }
  };
  it('has its lines where the check looks for them', async () => {
    await edited(await budgetFile(), (s) => {
      expect([SUM, COSTS_SUM, LEFT].map((r) => s.getCell(`A${r}`).value)).toEqual([BUDGET.incomeSum, BUDGET.costsSum, BUDGET.left]);
    });
    expect(bad(checkBudget(hand(await budgetFile())))).toHaveLength(4);
  });
  it('accepts a finished budget, also with a line more', async () => {
    expect(bad(checkBudget(await edited(await budgetFile(), fill)))).toEqual([]);
    const longer = await edited(await budgetFile(), (s) => {
      s.insertRow(COSTS_SUM, ['Dog', 40]);
      s.getCell('B3').value = 1500;
      [600, 80, 30].forEach((n, i) => { s.getCell(`B${COST + i}`).value = n; });
      for (const col of ['B', 'C']) {
        s.getCell(`${col}${SUM}`).value = { formula: `${col}3+${col}4` };
        s.getCell(`${col}${COSTS_SUM + 1}`).value = { formula: `SUM(${col}${COST}:${col}${COSTS_SUM})` };
        s.getCell(`${col}${LEFT + 1}`).value = { formula: `${col}${SUM}-${col}${COSTS_SUM + 1}` };
      }
    });
    expect(bad(checkBudget(longer))).toEqual([]);
  });
  it('says what is wrong with a typed sum, a forgotten line and a word', async () => {
    expect(bad(checkBudget(await edited(await budgetFile(), (s) => { fill(s); s.getCell(`B${SUM}`).value = 1500; })))[0]).toContain('typed in');
    expect(bad(checkBudget(await edited(await budgetFile(), (s) => { fill(s); s.getCell(`B${COSTS_SUM}`).value = { formula: `SUM(B${COST}:B${COST + 2})` }; })))[0]).toContain(`B${COSTS_SUM} shows`);
    expect(bad(checkBudget(await edited(await budgetFile(), (s) => { fill(s); s.getCell(`B${COST}`).value = '600 euros'; })))[0]).toContain('has a word in it');
  });
});

describe('the invoices', () => {
  const sorted = async (folderOf: (file: string) => string): Promise<HandedIn> => {
    const parts = Object.fromEntries(Object.entries(unzipSync(await billsZip())).map(([path, bytes]) => {
      const file = path.split('/').at(-1) ?? '';
      return [`${folderOf(file)}/${file}`, bytes];
    }));
    return { name: 'x.zip', bytes: new Uint8Array(), parts };
  };
  const wrong = BILLS.find((b) => b.billed !== b.ordered)?.file ?? '';
  it('accepts the right two folders', async () => {
    expect(bad(checkInvoices(await sorted((f) => (f === wrong ? ASK : RIGHT))))).toEqual([]);
  });
  it('does not tell which one is wrong before he found it', async () => {
    expect(bad(checkInvoices(await sorted(() => 'Invoices to check')))).toHaveLength(BILLS.length);
    expect(bad(checkInvoices(await sorted(() => RIGHT)))).toEqual([expect.stringContaining('Compare its quantity')]);
    expect(bad(checkInvoices(await sorted(() => ASK)))).toHaveLength(BILLS.length - 1);
  });
});

describe('what is printed', () => {
  it('has every practice file that a task names', () => {
    for (const task of REAL_TASKS) if (task.file) expect(Object.keys(files)).toContain(task.file);
  });
  it('has a call of ten minutes for each day', () => {
    expect(HANDBOOK).toHaveLength(LAST_DAY);
    for (const day of HANDBOOK) expect(day.call.reduce((n, [minutes]) => n + minutes, 0)).toBe(CALL_MINUTES);
  });
  it('has two real messages among the examples of fraud', () => {
    expect(PAPER.filter((m) => m.real)).toHaveLength(2);
  });
});
