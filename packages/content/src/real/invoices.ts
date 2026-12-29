import type { Block, Doc } from '@lumen/sim';
import { docOf, para } from '@lumen/sim';
import { invoiceDoc } from '../build.ts';
import { COMPANY, euro, PRODUCTS, SUPPLIERS } from '../company.ts';
import type { HandedIn, Point } from '../types.ts';
import { numberIn } from './folder.ts';

/* Four invoices to compare with our orders. One of them wants money for more than we ordered. */

interface Bill {
  /** The hidden number in the file, see folder.ts. */
  no: number;
  file: string;
  invoice: string;
  order: string;
  from: keyof typeof SUPPLIERS;
  item: keyof typeof PRODUCTS;
  date: string;
  ordered: number;
  billed: number;
}

export const BILLS: Bill[] = [
  { no: 101, file: 'invoice N-2340.pdf', invoice: 'N-2340', order: '2027-041', from: 'northmill', item: 'bread', date: '2027-04-12', ordered: 60, billed: 60 },
  { no: 102, file: 'dalby_0412.pdf', invoice: 'D-901', order: '2027-042', from: 'dalby', item: 'butter', date: '2027-04-12', ordered: 8, billed: 8 },
  { no: 103, file: 'KP-1207.pdf', invoice: 'KP-1207', order: '2027-043', from: 'kestrel', item: 'boxes', date: '2027-04-13', ordered: 20, billed: 30 },
  { no: 104, file: 'KP-1208.pdf', invoice: 'KP-1208', order: '2027-044', from: 'kestrel', item: 'bags', date: '2027-04-13', ordered: 10, billed: 10 },
];
export const ORDERS_PDF = 'Our orders April 2027.pdf';
export const RIGHT = 'Right';
export const ASK = 'Ask again';

/** We buy for less than we sell. */
const buying = (item: Bill['item']): number => Math.round(PRODUCTS[item].price * 72) / 100;

export function billDoc(b: Bill): Doc {
  const doc = invoiceDoc({ no: b.invoice, from: SUPPLIERS[b.from].name, date: b.date, lines: [{ name: PRODUCTS[b.item].name, count: b.billed, price: buying(b.item) }] });
  const at = doc.blocks.findIndex((x) => x.kind === 'table');
  const blocks: Block[] = [...doc.blocks.slice(0, at), para(`Your order: ${b.order}`), ...doc.blocks.slice(at)];
  return { ...doc, blocks };
}

export const ordersDoc = (): Doc =>
  docOf([
    para('What we ordered in April 2027', 'title'),
    para(`${COMPANY.name}, list of Priya Nair`),
    { kind: 'table', header: true, rows: [['Order', 'Supplier', 'Product', 'Quantity', 'Price'], ...BILLS.map((b) => [b.order, SUPPLIERS[b.from].name, PRODUCTS[b.item].name, String(b.ordered), euro(buying(b.item))])] },
    para('We pay an invoice only when product, quantity and price are the same as here.'),
  ]);

export function checkInvoices({ parts }: HandedIn): Point[] {
  const folders = new Map<number, string>();
  for (const [path, bytes] of Object.entries(parts)) {
    const no = numberIn(bytes);
    if (no !== null) folders.set(no, path.split('/').at(-2)?.trim() ?? '');
  }
  if (!BILLS.some((b) => folders.has(b.no))) return [{ ok: false, text: 'This zip has none of the four invoices. Pack the folder that you worked in, and try again.' }];
  const missing = BILLS.filter((b) => !folders.has(b.no));
  const inAsk = (b: Bill) => /ask/i.test(folders.get(b.no) ?? '');
  const inRight = (b: Bill) => /right|ok/i.test(folders.get(b.no) ?? '');
  return [
    missing.length ? { ok: false, text: `Not in the zip: ${missing.map((b) => b.invoice).join(', ')}.` } : { ok: true, text: 'All four invoices are in the zip.' },
    ...BILLS.filter((b) => folders.has(b.no)).map((b): Point => {
      const fits = b.billed === b.ordered;
      if (!inAsk(b) && !inRight(b)) return { ok: false, text: `${b.invoice} is in neither of the two folders yet. Put it into "${RIGHT}" or "${ASK}".` };
      if (fits) return inRight(b) ? { ok: true, text: `${b.invoice} is the same as order ${b.order}.` } : { ok: false, text: `${b.invoice} is in "${ASK}", but product, quantity and price are the same as in order ${b.order}. Look at the line again.` };
      return inAsk(b) ? { ok: true, text: `You found it: ${b.invoice} wants money for ${b.billed}, and we ordered ${b.ordered}.` } : { ok: false, text: `${b.invoice} is in "${RIGHT}". Compare its quantity with order ${b.order} once more.` };
    }),
  ];
}
