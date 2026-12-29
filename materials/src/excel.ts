import { BUDGET, COSTS, INCOME, OFFER, OFFER_ROWS } from '@lumen/content/real/books';
import { ORDER_ROWS, ORDERS } from '@lumen/content/real/office';
import ExcelJS from 'exceljs';
import { DATE, steady } from './word.ts';

const EURO = '"€"#,##0.00';
const DAY = 'dd/mm/yyyy';
const INK = 'FF1D2745';
const FONT = { name: 'Calibri', size: 11 };
const HEAD: Partial<ExcelJS.Style> = { font: { ...FONT, bold: true, color: { argb: INK } }, border: { bottom: { style: 'medium', color: { argb: INK } } } };

type Column = [heading: string, width: number, format?: string];

/** An empty workbook with one sheet and its headings, printed on one page in width. */
export function newSheet(name: string, columns: Column[]): { book: ExcelJS.Workbook; sheet: ExcelJS.Worksheet } {
  const book = new ExcelJS.Workbook();
  book.creator = 'Lumen Bakery Supplies';
  book.created = DATE;
  book.modified = DATE;
  book.calcProperties.fullCalcOnLoad = true;
  const sheet = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }], pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  sheet.columns = columns.map(([header, width, format]) => ({ header, width, style: { font: FONT, ...(format && { numFmt: format }), alignment: { horizontal: format === DAY || !format ? 'left' : 'right' } } }));
  sheet.getRow(1).eachCell((cell) => { cell.style = { ...HEAD, alignment: cell.alignment }; });
  return { book, sheet };
}
export const bytesOfBook = async (book: ExcelJS.Workbook): Promise<Uint8Array> => steady(new Uint8Array(await book.xlsx.writeBuffer()));

/** The orders of April. The totals are missing, and the small list beside them waits for these totals. */
export function ordersFile(): Promise<Uint8Array> {
  const { book, sheet } = newSheet('April', [['Date', 13, DAY], ['Customer', 24], ['Product', 22], ['Quantity', 10, '0'], ['Price', 11, EURO], ['Total', 13, EURO], ['', 4], ['Customer', 24], ['Sales', 13, EURO]]);
  sheet.getCell('G1').style = {};
  for (const o of ORDER_ROWS) sheet.addRow([new Date(`${o.date}T00:00:00Z`), o.customer, o.product, o.quantity, o.price]);
  const { first, last, sum, customers } = ORDERS;
  sheet.getCell(`E${sum}`).value = 'Sum';
  sheet.getRow(sum).font = { ...FONT, bold: true };
  customers.forEach((name, i) => {
    const row = first + i;
    sheet.getCell(`H${row}`).value = name;
    sheet.getCell(`I${row}`).value = { formula: `SUMIF(B${first}:B${last},H${row},F${first}:F${last})`, result: 0 };
  });
  return bytesOfBook(book);
}

/** An offer that somebody wrote in a hurry, with the mistakes that one meets most often. */
export function offerFile(): Promise<Uint8Array> {
  const { book, sheet } = newSheet('Offer', [['Product', 24], ['Quantity', 11, '0'], ['Price', 11, EURO], ['Total', OFFER.narrow, EURO], ['With discount', 15, EURO], ['', 4], ['Discount', 11], ['', 9, '0%']]);
  sheet.getCell('H1').value = OFFER.discount;
  sheet.getCell('H1').style = { font: FONT, numFmt: '0%' };
  sheet.getCell('F1').style = {};
  const { first, last, sum, boxes, each } = OFFER;
  OFFER_ROWS.forEach((p, i) => {
    const r = first + i;
    const quantity = i === 2 ? '8 pieces' : p.quantity;
    const total = i === 2 ? { error: '#VALUE!' as ExcelJS.CellErrorValue['error'] } : p.price * p.quantity;
    // The discount is in H1, but the copied formula walks down to H2, H3 and further.
    const less = i === 0 && typeof total === 'number' ? total * (1 - OFFER.discount) : total;
    sheet.addRow([p.name, quantity, p.price, { formula: `B${r}*C${r}`, result: total }, { formula: `D${r}*(1-H${r - 1})`, result: less }]);
  });
  const bold = { ...FONT, bold: true };
  sheet.getRow(sum).font = bold;
  sheet.getCell(`A${sum}`).value = 'Sum';
  sheet.getCell(`D${sum}`).value = { formula: `SUMM(D${first}:D${last})`, result: { error: '#NAME?' } };
  sheet.getCell(`E${sum}`).value = { formula: `SUM(E${first}:E${last - 1})`, result: { error: '#VALUE!' } };
  sheet.getCell(`A${boxes}`).value = 'Boxes in the van';
  sheet.getCell(`A${each}`).value = 'Price for one box';
  sheet.getCell(`B${each}`).value = { formula: `E${sum}/B${boxes}`, result: { error: '#VALUE!' } };
  sheet.getCell(`B${each}`).numFmt = EURO;
  return bytesOfBook(book);
}

/** One month: what he plans, and what it really was. The sums are missing. */
export function budgetFile(): Promise<Uint8Array> {
  const { book, sheet } = newSheet('Budget', [['', 34], ['Plan', 14, '#,##0.00'], ['This month', 14, '#,##0.00']]);
  sheet.pageSetup.orientation = 'portrait';
  const part = (words: string, style: Partial<ExcelJS.Style>) => { sheet.addRow([words]).eachCell({ includeEmpty: true }, (cell) => { cell.style = { ...cell.style, ...style }; }); };
  const line = { style: 'thin', color: { argb: INK } } as const;
  const HEADING: Partial<ExcelJS.Style> = { font: { ...FONT, size: 13, bold: true, color: { argb: INK } } };
  const together = (words: string) => {
    const row = sheet.addRow([words]);
    for (const col of ['A', 'B', 'C']) Object.assign(row.getCell(col), { font: { ...FONT, bold: true }, border: { top: line } });
  };
  part(BUDGET.income, HEADING);
  for (const words of INCOME) sheet.addRow([words]);
  together(BUDGET.incomeSum);
  sheet.addRow([]);
  part(BUDGET.costs, HEADING);
  for (const words of COSTS) sheet.addRow([words]);
  together(BUDGET.costsSum);
  sheet.addRow([]);
  together(BUDGET.left);
  return bytesOfBook(book);
}
