import { BILLS, billDoc, ORDERS_PDF, ordersDoc } from '@lumen/content/real/invoices';
import { marker } from '@lumen/content/real/folder';
import { zipSync, type Zippable } from 'fflate';
import { drawDoc, makePdf } from './pdf.ts';
import { DATE } from './word.ts';

/** The invoices of April and the list of our orders, in one zip. */
export async function billsZip(): Promise<Uint8Array> {
  const files: Zippable = {};
  const add = (name: string, bytes: Uint8Array) => { files[`Invoices to check/${name}`] = [bytes, { mtime: DATE }]; };
  add(ORDERS_PDF, await makePdf('Our orders', (pdf) => drawDoc(pdf, ordersDoc())));
  for (const b of BILLS) add(b.file, await makePdf(b.invoice, (pdf) => drawDoc(pdf, billDoc(b)), marker(b.no)));
  return zipSync(files);
}
