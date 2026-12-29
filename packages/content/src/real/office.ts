import { blockText, docOf, para, type Doc, type Sheet } from '@lumen/sim';
import { readDocx } from '@lumen/sim/office/docx';
import { readXlsx } from '@lumen/sim/office/xlsx';
import { COMPANY, CUSTOMERS, PRODUCTS } from '../company.ts';
import { line, lines, looksLikeHeading, styleOf, textOf } from '../office.ts';
import { problemIn, readerOf, type Read } from '../sheetcheck.ts';
import type { HandedIn, Point } from '../types.ts';

/* The Word and Excel files of day 4, and what the course says about them when he brings them back */

const point = (ok: boolean, good: string, bad: string): Point => ({ ok, text: ok ? good : bad });
const NOT_WORD = 'This is not a Word file that the course can read. In Word, click File, then "Save As", and choose the type "Word Document (*.docx)".';
const NOT_EXCEL = 'This is not an Excel file that the course can read. In Excel, click File, then "Save As", and choose the type "Excel Workbook (*.xlsx)".';

function withDoc({ bytes }: HandedIn, check: (doc: Doc) => Point[]): Point[] {
  const file = readDocx(bytes);
  return file.ok ? check(file.doc) : [{ ok: false, text: NOT_WORD }];
}

function headingPoint(doc: Doc, start: string): Point {
  const good = `"${start}" is a heading.`;
  const p = line(doc, start);
  if (!p) return { ok: false, text: `The line "${start}" is not in the file any more. Write it again and give it the style Heading 1.` };
  if (p.style === 'h1' || p.style === 'h2') return { ok: true, text: good };
  return { ok: false, text: looksLikeHeading(p) ? `"${start}" has large or bold letters, but it is still normal text for Word. Click into the line and choose the style Heading 1.` : `"${start}" is not a heading yet. Click into the line and choose the style Heading 1.` };
}

/* The letter with mistakes */

const LETTER_HEADINGS = ['How to order', 'Delivery', 'Invoices'];
const LETTER_LIST = ['By email', 'By phone', 'In our shop'];
const LETTER_MISTAKES: [wrong: string, right: string][] = [['custumers', 'customers'], ['recieve', 'receive'], ['adress', 'address'], ['tommorow', 'tomorrow'], ['begining', 'beginning']];
const WRONG_PHONE = '01632 960 441';

export const letterDoc = (): Doc =>
  docOf([
    para(`${COMPANY.name}, ${COMPANY.address}, ${COMPANY.phone}`),
    para('Information for new custumers'),
    para('Welcome. On this page you find everything that you need for your first order.'),
    para('How to order'),
    para('You can order in three ways:'),
    para(`By email to ${COMPANY.email}`),
    para(`By phone: ${WRONG_PHONE}`),
    para(`In our shop, ${COMPANY.address}`),
    para('Please give us your name, the adress and the quantity for each product.'),
    para('Delivery'),
    para('Our van leaves on Tuesday and Friday. Order before 15:00, and you recieve your goods on the next of these days. When you call today, we can also tell you if tommorow is possible.'),
    para('Invoices'),
    para('You get one invoice at the begining of each month. Please pay within 30 days.'),
  ]);

export const checkLetter = (file: HandedIn): Point[] =>
  withDoc(file, (doc) => {
    const text = textOf(doc);
    const low = text.toLowerCase();
    if (!low.includes('order') || !low.includes('invoice')) return [{ ok: false, text: 'This is another document. Bring the file "letter-with-mistakes" that you downloaded here.' }];
    const left = LETTER_MISTAKES.filter(([wrong]) => low.includes(wrong));
    const lost = LETTER_MISTAKES.filter(([wrong, right]) => !low.includes(wrong) && !low.includes(right));
    const plain = LETTER_LIST.filter((l) => !line(doc, l)?.list);
    return [
      point(styleOf(doc, 'Information for new') === 'title', 'The title has the style Title.', '"Information for new customers" is not the title yet. Click into the line and choose the style Title.'),
      ...LETTER_HEADINGS.map((h) => headingPoint(doc, h)),
      point(plain.length === 0, 'The three ways to order are a list with points.', `The three ways to order are not a list yet. Missing: ${plain.map((l) => `"${l}"`).join(', ')}. Select these lines and click Bullets.`),
      point(left.length === 0, 'The spelling is right.', `Words with a mistake: ${left.map(([wrong]) => `"${wrong}"`).join(', ')}. Look for the red lines.`),
      ...(lost.length ? [{ ok: false, text: `The word "${lost[0]?.[1]}" is not in the letter any more, but it belongs there. Look at the sentence again.` }] : []),
      point(!text.includes(WRONG_PHONE) && text.split(COMPANY.phone).length > 2, 'Both phone numbers are the same now.', `The first line says ${COMPANY.phone}. Under "How to order" the number is another one. Word cannot see such a mistake, but a customer calls a stranger.`),
    ];
  });

/* The order list without totals */

const day = (n: number) => `2027-04-${String(n).padStart(2, '0')}`;
export const ORDER_ROWS = ([
  [1, 'brightwater', 'bread', 4], [1, 'corner', 'yeast', 10], [2, 'harbour', 'bread', 8], [2, 'harbour', 'rye', 4], [6, 'fennel', 'trays', 3], [6, 'station', 'boxes', 2],
  [7, 'corner', 'butter', 3], [8, 'brightwater', 'salt', 2], [9, 'fennel', 'rye', 3], [9, 'station', 'butter', 5], [12, 'harbour', 'salt', 6], [13, 'corner', 'bread', 6],
] as const).map(([d, customer, product, quantity]) => ({ date: day(d), customer: CUSTOMERS[customer].name, product: PRODUCTS[product].name, quantity, price: PRODUCTS[product].price }));
/** Where things stand in the file: headings in row 1, orders below them, the sum under the last order. */
export const ORDERS = { first: 2, last: ORDER_ROWS.length + 1, sum: ORDER_ROWS.length + 2, customers: Object.values(CUSTOMERS).map((c) => c.name) };

const orderRows = Array.from({ length: ORDER_ROWS.length }, (_, i) => ORDERS.first + i);
/** The default titles say nothing about the month, so he has to write his own. */
const DEFAULT_TITLES = ['', 'sales', 'chart title', 'diagram title'];

function chartPoint(sheet: Sheet): Point {
  const chart = sheet.charts.at(-1);
  if (!chart) return { ok: false, text: 'There is no chart yet. Select the cells H1 to I6. Then open the tab Insert and choose a column chart.' };
  if (chart.kind === 'line') return { ok: false, text: 'A line shows a change over time. Here you compare five customers, so take columns. Right-click the chart and choose "Change Chart Type".' };
  const title = chart.title.trim();
  return point(!DEFAULT_TITLES.includes(title.toLowerCase()), `The chart has a title that helps: "${title}".`, 'The chart has no title that helps yet. Click the title and write what one sees, for example "Sales in April by customer".');
}

export function checkOrders({ bytes }: HandedIn): Point[] {
  const file = readXlsx(bytes);
  if (!file.ok) return [{ ok: false, text: NOT_EXCEL }];
  const index = file.book.sheets.findIndex((s) => Object.values(s.cells).some((c) => c.raw === 'Quantity'));
  if (index < 0) return [{ ok: false, text: 'This is another spreadsheet. Bring the file "orders-april" that you downloaded here.' }];
  const reader = readerOf(file.book, index, 0);
  const now = reader();
  const row = (r: number) => `${now.value(`B${r}`)}|${now.value(`C${r}`)}|${now.value(`D${r}`)}|${now.value(`E${r}`)}`;
  const here = orderRows.map(row);
  const lost = ORDER_ROWS.find((o) => !here.includes(`${o.customer}|${o.product}|${o.quantity}|${o.price}`));
  const total = (r: number) => (read: Read) => read(`D${r}`) * read(`E${r}`);
  const rows = problemIn(reader, orderRows.map((r) => ({ cell: `F${r}`, is: total(r), from: [`D${r}`, `E${r}`] })));
  const sum = problemIn(reader, [{ cell: `F${ORDERS.sum}`, is: (read) => orderRows.reduce((all, r) => all + total(r)(read), 0), from: orderRows.map((r) => `D${r}`) }]);
  return [
    lost
      ? { ok: false, text: `The order "${lost.quantity} x ${lost.product}" for ${lost.customer} is not complete any more. Look at this line, or begin with a new copy of the file.` }
      : { ok: true, text: `All ${ORDER_ROWS.length} orders are still right.` },
    point(!rows, 'Every order has a total, made by a formula.', rows ?? ''),
    point(!sum, `The sum in F${ORDERS.sum} is right and follows the list.`, sum ?? ''),
    chartPoint(now.sheet),
  ];
}

/* His own CV */

export const CV_HEADINGS = ['Work', 'Skills', 'School'];
export const cvDoc = (): Doc =>
  docOf([
    para('[Your name]', 'title'),
    para('[Your town], [your phone], [your email]'),
    para('Work', 'h1'),
    para('[Year] to today: [company], [what you do there]'),
    para('[Year] to [year]: [company], [what you did there]'),
    para('Skills', 'h1'),
    { ...para('[Something that you can do, with a number if possible]'), list: 'bullet' },
    { ...para('[Languages, and how well you speak them]'), list: 'bullet' },
    { ...para('[Driving licence, courses, programs that you know]'), list: 'bullet' },
    para('School', 'h1'),
    para('[Year] to [year]: [school or course]'),
  ]);

const PRIVATE: [RegExp, string][] = [
  [/passport|identity card|id number/i, 'The number of your passport or identity card'],
  [/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,}/, 'A bank account number'],
  [/\b(married|divorced|religion)\b/i, 'Your family or your religion'],
];

export const checkCv = (file: HandedIn): Point[] =>
  withDoc(file, (doc) => {
    const text = textOf(doc);
    const open = [...new Set(text.match(/\[[^\]]+\]/g) ?? [])];
    const all = lines(doc);
    const heads = all.filter((p) => (p.style === 'h1' || p.style === 'h2') && blockText(p).trim());
    const from = all.findIndex((p) => p.style === 'h1' && /work|job|experience/i.test(blockText(p)));
    const next = all.findIndex((p, i) => i > from && p.style === 'h1');
    const years = from < 0 ? [] : all.slice(from + 1, next < 0 ? undefined : next).flatMap((p) => Number(blockText(p).match(/\b(?:19|20)\d\d\b/)?.[0] ?? 0) || []);
    const older = years.findIndex((y, i) => i > 0 && y > (years[i - 1] ?? y));
    const secret = PRIVATE.find(([pattern]) => pattern.test(text));
    const words = text.split(/\s+/).filter(Boolean).length;
    return [
      point(open.length === 0, 'Every place in square brackets has your own words now.', `There is still text from the template: ${open.slice(0, 3).join(', ')}${open.length > 3 ? ` and ${open.length - 3} more` : ''}. Write your own words, or delete the line.`),
      point(heads.length >= 3, `The CV has ${heads.length} headings.`, `The CV has ${heads.length === 1 ? 'one heading' : `${heads.length} headings`} with a heading style. Work, Skills and School need the style Heading 1.`),
      point(/\S+@\S+\.\S+/.test(text) || /\+?\d[\d ()/-]{7,}/.test(text), 'An employer can write to you or call you.', 'There is no email address and no phone number. An employer who likes your CV cannot reach you.'),
      point(older < 0, 'The newest job comes first.', `Under Work, the job from ${years[older]} stands below the one from ${years[older - 1]}. Put the newest one at the top.`),
      point(!secret, 'Nothing in it is too private.', `${secret?.[1] ?? ''} does not belong in a CV. Take it out.`),
      point(words <= 700, 'It is short enough to read in a minute or two.', `It has ${words} words. Two pages are enough. Take out what does not fit the job.`),
    ];
  });
