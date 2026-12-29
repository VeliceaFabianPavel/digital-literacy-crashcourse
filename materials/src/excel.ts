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
