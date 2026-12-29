import { newPc, type AppId, type Pc } from '@lumen/sim';
import { CUSTOMERS, dayDate, IT_HELP, ME, PEOPLE, PRODUCTS, SUPPLIERS } from './company.ts';
import { folder, invoiceDoc, letter, pdf, photo, put, sheetFile, sheetOf, wordDoc, words } from './build.ts';

/** The apps that join the taskbar on each day, after he has learned the ones before. */
export const TASKBAR_BY_DAY: AppId[][] = [
  ['explorer', 'notepad', 'settings'],
  ['browser'],
  ['mail', 'chat', 'meet'],
  ['word', 'sheet'],
  ['passwords', 'security'],
  ['assistant'],
  ['taskmgr', 'snip'],
];

export const taskbarOn = (day: number): AppId[] => TASKBAR_BY_DAY.slice(0, day).flat();

/** The practice PC as it stands at nine o'clock on a working day, before a task adds its own files. */
export function basePc(day: number): Pc {
  const pc = newPc(`${dayDate(day)}T09:00:00`, ME, taskbarOn(day));
  pc.mail.contacts = [...Object.values(PEOPLE), ...Object.values(CUSTOMERS).map(({ name, address }) => ({ name, address })), ...Object.values(SUPPLIERS), IT_HELP];
  pc.mail.signature = 'Lumen Bakery Supplies, office';
  put(pc, 'Documents/Opening hours.docx', wordDoc(letter('Opening hours', 'Monday to Friday 07:00 to 16:00', 'Saturday 07:00 to 11:00', 'Closed on Sunday and on public holidays')), '2027-03-02T11:20:00');
  put(pc, 'Documents/Phone list.txt', words('Ines 144-1\nTomas 144-2\nPriya 144-3\nOwen 144-4 (van)\nRuth 144-5'), '2027-02-15T09:12:00');
  put(
    pc,
    'Documents/Price list 2027.xlsx',
    sheetFile(sheetOf('Prices', [['Product', 'Price'], ...Object.values(PRODUCTS).map((p) => [p.name, p.price])], { widths: { A: 22, B: 10 }, currency: ['B'] })),
    '2027-01-05T08:40:00',
  );
  put(
    pc,
    'Documents/Invoices/Northmill 2027-03.pdf',
    pdf(invoiceDoc({ no: 'N-2291', from: SUPPLIERS.northmill.name, date: '2027-03-15', lines: [{ name: PRODUCTS.bread.name, count: 60, price: 13.1 }] })),
    '2027-03-16T10:05:00',
  );
  put(pc, 'Pictures/Van.jpg', photo('van', 'The white Lumen delivery van'), '2027-02-20T15:31:00');
  folder(pc, 'Documents/Orders');
  return pc;
}
