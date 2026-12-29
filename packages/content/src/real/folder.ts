import type { Doc } from '@lumen/sim';
import { invoiceDoc, letter } from '../build.ts';
import { COMPANY, CUSTOMERS, PRODUCTS, SUPPLIERS } from '../company.ts';
import type { HandedIn, Point } from '../types.ts';

export type Shelf = 'Invoices' | 'Orders' | 'Letters' | 'Photos';

/**
 * One file of the messy folder. Every file carries its number, such as LBS-007, inside.
 * The check finds a file by this number, so he can give it any name.
 */
export interface MessyFile {
  no: number;
  name: string;
  shelf: Shelf;
  /** What is inside, for the answer of the check. */
  what: string;
  content: { doc: Doc } | { text: string } | { picture: string };
  /** The new name has to say who sent it and when. */
  rename?: { who: string; month: string };
}

export const marker = (no: number): string => `LBS-${String(no).padStart(3, '0')}`;

const files: Omit<MessyFile, 'no'>[] = [];
type Supplier = keyof typeof SUPPLIERS;
const WHO: Record<Supplier, string> = { northmill: 'Northmill', kestrel: 'Kestrel', dalby: 'Dalby' };

const invoice = (name: string, from: Supplier, no: string, date: string, item: keyof typeof PRODUCTS, count: number, rename = false) =>
  files.push({
    name,
    shelf: 'Invoices',
    what: `an invoice from ${SUPPLIERS[from].name}`,
    content: { doc: invoiceDoc({ no, from: SUPPLIERS[from].name, date, lines: [{ name: PRODUCTS[item].name, count, price: Math.round(PRODUCTS[item].price * 72) / 100 }] }) },
    ...(rename && { rename: { who: WHO[from], month: date.slice(0, 7) } }),
  });
const order = (name: string, from: keyof typeof CUSTOMERS, text: string) =>
  files.push({ name, shelf: 'Orders', what: `an order from ${CUSTOMERS[from].name}`, content: name.endsWith('.txt') ? { text: `Order from ${CUSTOMERS[from].name}, ${CUSTOMERS[from].town}\n\n${text}` } : { doc: letter({ kind: 'p', style: 'h1', runs: [{ text: `Order from ${CUSTOMERS[from].name}` }] }, ...text.split('\n')) } });
const note = (name: string, what: string, ...lines: string[]) => files.push({ name, shelf: 'Letters', what, content: name.endsWith('.txt') ? { text: lines.join('\n') } : { doc: letter(...lines) } });
const photo = (name: string, picture: string, what: string) => files.push({ name, shelf: 'Photos', what, content: { picture } });

invoice('scan0051.pdf', 'northmill', 'N-2291', '2027-03-15', 'bread', 60, true);
invoice('scan0052.pdf', 'dalby', 'D-861', '2027-02-08', 'butter', 8, true);
invoice('scan0053.pdf', 'kestrel', 'KP-1166', '2027-03-02', 'boxes', 25, true);
invoice('Document1.pdf', 'northmill', 'N-2250', '2027-01-18', 'rye', 20, true);
invoice('download (4).pdf', 'dalby', 'D-880', '2027-04-06', 'butter', 6, true);
invoice('northmill inv april.pdf', 'northmill', 'N-2307', '2027-04-08', 'bread', 40);
invoice('kestrel_KP1190.pdf', 'kestrel', 'KP-1190', '2027-04-08', 'boxes', 20);
invoice('DALBY-D842.pdf', 'dalby', 'D-842', '2027-01-11', 'butter', 5);
invoice('KP-1131 bags.pdf', 'kestrel', 'KP-1131', '2027-02-01', 'bags', 12);
invoice('northmil 2262 (wrong spelling).pdf', 'northmill', 'N-2262', '2027-02-12', 'bread', 55);
invoice('yeast jan.pdf', 'dalby', 'D-835', '2027-01-04', 'yeast', 30);
invoice('kestrel bags copy.pdf', 'kestrel', 'KP-1148', '2027-02-15', 'bags', 10);

order('order.docx', 'brightwater', `4 x ${PRODUCTS.bread.name}\n2 x ${PRODUCTS.salt.name}\nPlease deliver before 8 on Thursday. Hana`);
order('order (1).docx', 'corner', `6 x ${PRODUCTS.bread.name}\n10 x ${PRODUCTS.yeast.name}`);
order('ORDER NEW.docx', 'fennel', `3 x ${PRODUCTS.rye.name}\n1 x ${PRODUCTS.trays.name}\nCallum`);
order('Untitled.docx', 'harbour', `8 x ${PRODUCTS.bread.name}\n4 x ${PRODUCTS.rye.name}\nBy the usual ferry, please. Jon Teale`);
order('phone.txt', 'station', `2 x ${PRODUCTS.boxes.name}\nCalled on Tuesday at 10:20, wants an answer by Friday.`);
order('New Text Document.txt', 'corner', `1 x ${PRODUCTS.bags.name}\nMarta called. She will pick it up herself.`);
order('asdf.txt', 'brightwater', `5 x ${PRODUCTS.trays.name}\nNot urgent.`);
order('Copy of order march.docx', 'fennel', `12 x ${PRODUCTS.yeast.name}\nEvery Friday in March.`);
order('harbour st..docx', 'harbour', `6 x ${PRODUCTS.salt.name}`);
order('x.txt', 'station', `3 x ${PRODUCTS.butter.name}\nCold delivery!`);

note('letter.docx', 'a letter from the town', 'Town of Millbrook', `To ${COMPANY.name}, ${COMPANY.address}`, 'Canal Yard is closed for road works from 1 to 5 July. Your van can use the gate in Mill Lane.');
note('final.docx', 'a letter to the landlord', 'Dear Mr Harrow,', 'The roller door of the warehouse does not close completely. Could you please send someone this week?', 'Ines Calder');
note('final FINAL.docx', 'a job advert', 'Driver wanted', `${COMPANY.name} is looking for a driver for two mornings a week. Please call Owen on ${COMPANY.phone}.`);
note('Doc3.docx', 'a letter to a customer', 'Dear Sofia,', 'We are sorry that two trays arrived bent. New ones are on the van on Monday, and you do not pay for them.', 'Owen Blythe');
note('kitchen.txt', 'the kitchen rota', 'Kitchen\nMon Tomas\nTue Priya\nWed Owen (if he is here)\nThu Ines\nFri everybody');
note('Tomas.txt', 'a note from Tomas', 'forklift service is on the 22nd. do not park in front of door 2. tomas');
note('info.docx', 'the alarm instructions', 'Alarm', 'Close door 2 first. You have 40 seconds. If it goes off by mistake, call Ines.');
note('SCAN.docx', 'a letter from the insurance', 'Millbrook Insurance', 'The insurance for your delivery van ends on 30 November 2027. We will write to you again in October.');
note('hh.txt', 'opening hours for holidays', 'Holidays 2027\nClosed: 26 March, 29 March, 3 May, 27 December');
note('Ruth letter old.docx', 'a letter from Ruth', 'Dear all,', 'We start one hour earlier in the week before Easter. Thank you for your patience in March.', 'Ruth Lindqvist');

photo('IMG_2231.png', 'van', 'a photo of the van');
photo('IMG_2232.png', 'shop', 'a photo of a shop window');
photo('IMG_2240 (1).png', 'bread', 'a photo of bread');
photo('DSC00017.png', 'flour', 'a photo of flour bags');
photo('image.png', 'wheat', 'a photo of a wheat field');
photo('picture new.png', 'desk', 'a photo of the office desk');
photo('WhatsApp 14-03.png', 'chair', 'a photo of a chair');
photo('photo(3).png', 'trays', 'a photo of baking trays');

export const MESSY: MessyFile[] = files.map((f, i) => ({ no: i + 1, ...f }));
export const SHELVES: Shelf[] = ['Invoices', 'Orders', 'Letters', 'Photos'];

const text = new TextDecoder('latin1');
export const numberIn = (bytes: Uint8Array): number | null => {
  const found = text.decode(bytes).match(/LBS-(\d{3})/);
  return found?.[1] ? Number(found[1]) : null;
};
const singular = (folder: string) => folder.toLowerCase().trim().replace(/s$/, '');
const list = (names: string[]) => (names.length > 4 ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more` : names.join(', '));

/** "2027-03", "03-2027", "03.2027" and "March 2027" all say the same month. */
function saysMonth(name: string, month: string): boolean {
  const [year = '', mm = ''] = month.split('-');
  const word = new Date(`${month}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }).toLowerCase();
  const low = name.toLowerCase();
  const digits = low.replace(/\D+/g, ' ');
  return low.includes(year) && (low.includes(word) || new RegExp(`${year} ?${mm}|${mm} ?${year}`).test(digits));
}

export function checkFolder({ parts }: HandedIn): Point[] {
  const found = new Map<number, { folder: string; name: string }>();
  for (const [path, bytes] of Object.entries(parts)) {
    const no = numberIn(bytes);
    if (no === null) continue;
    const bits = path.split('/');
    found.set(no, { name: bits.at(-1) ?? '', folder: bits.at(-2) ?? '' });
  }
  if (found.size === 0) return [{ ok: false, text: 'This zip has none of the files from the messy folder. Pack the folder that you sorted, and try again.' }];
  const points: Point[] = [];
  const missing = MESSY.filter((f) => !found.has(f.no));
  points.push(missing.length ? { ok: false, text: `The zip has ${found.size} of the ${MESSY.length} files. Missing: ${list(missing.map((f) => f.name))}.` } : { ok: true, text: `All ${MESSY.length} files are in the zip.` });
  for (const shelf of SHELVES) {
    const here = MESSY.filter((f) => f.shelf === shelf && found.has(f.no));
    const wrong = here.filter((f) => singular(found.get(f.no)?.folder ?? '') !== singular(shelf));
    const first = wrong[0];
    const at = first && found.get(first.no);
    if (!first || !at) points.push({ ok: true, text: `${shelf}: everything is in the right folder.` });
    else points.push({ ok: false, text: `${shelf}: ${wrong.length} of ${here.length} files are in another place. For example, "${at.name}" is ${at.folder ? `in "${at.folder}"` : 'in no folder'}, and it is ${first.what}.` });
  }
  const scans = MESSY.filter((f) => f.rename && found.has(f.no));
  for (const f of scans) {
    const name = found.get(f.no)?.name ?? '';
    const { who, month } = f.rename ?? { who: '', month: '' };
    if (name.toLowerCase().includes(who.toLowerCase()) && saysMonth(name, month)) points.push({ ok: true, text: `"${name}" says who sent it and when.` });
    else if (name === f.name) points.push({ ok: false, text: `"${name}" still has its old name. Open it, look who sent it and when, and give it a name such as "${who} invoice ${month}".` });
    else points.push({ ok: false, text: `"${name}" should say who sent it and the month. It is ${f.what}, from ${month}.` });
  }
  return points;
}
