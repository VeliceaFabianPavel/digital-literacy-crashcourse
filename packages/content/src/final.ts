import { docText, OFFICE_PRINTER, para, saidIn, type Block, type Pc } from '@lumen/sim';
import { invoiceDoc, letter, mail, pdf, printerOf, put, sheetFile, sheetOf, wordDoc, type Invoice } from './build.ts';
import { COMPANY, CUSTOMERS, PEOPLE, PRODUCTS, SUPPLIERS } from './company.ts';
import { answersTo, shareGoal } from './days/day3.ts';
import { chartOf, named } from './days/day4-sheet.ts';
import { pdfRoute, typoProblem } from './days/day4-word.ts';
import { chatStart, today } from './days/shared.ts';
import { docOfFile, isSaved, look, NOT_SAVED, pdfs, sheetSaved, textOf } from './office.ts';
import { at, go, placeText, verdict } from './steps.ts';
import type { Action, FinalRequest, FinalTask } from './types.ts';
import { FAKE } from './web/safety.ts';

/**
 * The final assessment: one working morning on one practice PC. All requests are there from the start, and he chooses the order.
 * The checks run together at the end.
 */

export const FINAL_MINUTES = 45;

/* 1. Files */

const ARCHIVE = 'Documents/Invoices/April 2027';
const INVOICES: [file: string, name: string, invoice: Invoice][] = [
  ['scan0031.pdf', 'Kestrel', { no: 'K-4452', from: SUPPLIERS.kestrel.name, date: '2027-04-15', lines: [{ name: PRODUCTS.boxes.name, count: 20, price: 10.2 }] }],
  ['doc (4).pdf', 'Northmill', { no: 'N-2347', from: SUPPLIERS.northmill.name, date: '2027-04-08', lines: [{ name: PRODUCTS.bread.name, count: 40, price: 13.1 }] }],
  ['114_neu_final.pdf', 'Dalby', { no: 'D-0918', from: SUPPLIERS.dalby.name, date: '2027-04-12', lines: [{ name: PRODUCTS.butter.name, count: 10, price: 33 }] }],
];
const OLD: Invoice = { no: 'N-1804', from: SUPPLIERS.northmill.name, date: '2026-04-09', lines: [{ name: PRODUCTS.bread.name, count: 35, price: 12.6 }] };
const holding = (pc: Pc, no: string) => Object.values(pc.fs.nodes).filter((n) => n.content?.type === 'pdf' && docText(n.content.doc).includes(no));
const niceName = ([, company, { date }]: (typeof INVOICES)[number]): string => `${date} ${company}`;

const filesTask: FinalTask = {
  id: 'files.final',
  title: 'Find, name and sort three invoices',
  competences: ['1.3', '1.1'],
  skills: ['move-files', 'name-files'],
  goal(pc) {
    const target = at(pc, ARCHIVE);
    const lost = INVOICES.find(([, , i]) => !holding(pc, i.no).length);
    const outside = INVOICES.find(([, , i]) => !holding(pc, i.no).some((n) => n.parent === target?.id));
    const badName = INVOICES.find((m) => !holding(pc, m[2].no).some((n) => n.parent === target?.id && n.name.startsWith(m[2].date) && n.name.toLowerCase().includes(m[1].toLowerCase())));
    return verdict(
      'All three invoices are in the new folder. Their names say what they are, and they stand in the order of their dates.',
      !target && 'There is no folder "April 2027" in Documents > Invoices.',
      lost && `The invoice of ${lost[1]} is gone. Files that you delete go to the Recycle Bin first.`,
      holding(pc, OLD.no).some((n) => n.parent === target?.id) && 'An invoice from April 2026 is in the folder too. The year is inside the file, not in its name.',
      outside && `The invoice of ${outside[1]} is not in the folder. It is in ${placeText(pc, holding(pc, outside[2].no)[0])}.`,
      badName && `One invoice should have the name "${niceName(badName)}". Its name is "${holding(pc, badName[2].no)[0]?.name.replace(/\.pdf$/, '')}".`,
    );
  },
  way: [
    go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Invoices'), go.click('new'), go.click('menu:Folder'), go.typeEnter('rename-box', 'April 2027'),
    go.click('nav:Downloads'), go.click(`file:${INVOICES[0]?.[0]}`), go.ctrlClick(`file:${INVOICES[1]?.[0]}`), go.ctrlClick(`file:${INVOICES[2]?.[0]}`), go.press('Ctrl+X'),
    go.click('nav:Documents'), go.double('file:Invoices'), go.double('file:April 2027'), go.press('Ctrl+V'),
    ...INVOICES.flatMap((m): Action[] => [go.click(`file:${m[0]}`), go.press('F2'), go.typeEnter('rename-box', niceName(m))]),
    go.click('close@explorer'),
  ],
  wrong: {
    act: [
      go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Invoices'), go.click('new'), go.click('menu:Folder'), go.typeEnter('rename-box', 'April 2027'),
      go.click('nav:Downloads'), go.click('file-area'), go.press('Ctrl+A'), go.press('Ctrl+X'), go.click('nav:Documents'), go.double('file:Invoices'), go.double('file:April 2027'), go.press('Ctrl+V'),
    ],
    expect: 'April 2026',
  },
};

/* 2. Three emails */

const FLOUR = '6 bags of rye flour';
const DAY = 'Your boxes: which day?';
const FRAUD = 'Ines shared a file with you: Pay list 2027';
const PRICE = (6 * PRODUCTS.rye.price).toFixed(2);
const bodyOf = (pc: Pc, id: string): string => answersTo(pc, id)?.body.map((p) => (typeof p === 'string' ? p : p.text)).join(' ') ?? '';
const place = (pc: Pc, id: string): string => pc.mail.messages.find((m) => m.id === id)?.folder ?? 'gone';
const awayByMistake = (pc: Pc, id: string, who: string): string | false => ['junk', 'deleted', 'gone'].includes(place(pc, id)) && !answersTo(pc, id) && `You put away the message from ${who}. It was real: the address is the one from our contacts.`;

const priceTask: FinalTask = {
  id: 'mail-price.final',
  title: 'Answer a customer with the right price',
  competences: ['2.1', '1.1'],
  skills: ['reply', 'find-files'],
  goal(pc) {
    const said = bodyOf(pc, 'flour');
    return verdict(
      `${CUSTOMERS.brightwater.contact} has the right price: €${PRICE}.`,
      awayByMistake(pc, 'flour', CUSTOMERS.brightwater.contact),
      !said && `${CUSTOMERS.brightwater.contact} did not get an answer.`,
      !new RegExp(PRICE.replace('.', '[.,]')).test(said) && `Your answer does not have the right sum. One bag costs €${PRODUCTS.rye.price.toFixed(2)} in the price list, so six bags cost €${PRICE}.`,
    );
  },
  way: [
    go.click('task:mail'), go.click(`mail:${FLOUR}`), go.click('reply'), go.type('mail-body', `Good morning Hana,\nsix bags of rye flour cost €${PRICE} together.\nKind regards`), go.click('send'), go.click('minimize@mail'),
  ],
  wrong: { act: [go.click('task:mail'), go.click(`mail:${FLOUR}`), go.click('reply'), go.type('mail-body', 'Good morning, six bags cost €110.40. Kind regards'), go.click('send')], expect: 'right sum' },
};

const dayTask: FinalTask = {
  id: 'mail-day.final',
  title: 'Ask or look first, then answer the supplier',
  competences: ['2.1', '2.4'],
  skills: ['reply', 'tone'],
  goal(pc) {
    const said = bodyOf(pc, 'day');
    const thursday = /thursday|\b22\b/i.test(said);
    return verdict(
      'Kestrel comes on Thursday morning, when Tomas has help.',
      awayByMistake(pc, 'day', SUPPLIERS.kestrel.name),
      !said && `${SUPPLIERS.kestrel.name} did not get an answer.`,
      !thursday && /wednesday|tomorrow|\b21\b/i.test(said) && 'You chose Wednesday. In Team chat, Tomas wrote that he is alone then and cannot take a big delivery.',
      !thursday && `${SUPPLIERS.kestrel.name} does not know the day yet. Tomas wrote in Team chat which one is good.`,
    );
  },
  way: [go.click('task:mail'), go.click(`mail:${DAY}`), go.click('reply'), go.type('mail-body', 'Good morning, please come on Thursday at 08:00. Thank you.'), go.click('send'), go.click('minimize@mail')],
  wrong: { act: [go.click('task:mail'), go.click(`mail:${DAY}`), go.click('reply'), go.type('mail-body', 'Hello, Wednesday at 14:00 is good.'), go.click('send')], expect: 'You chose Wednesday' },
};

const fraudTask: FinalTask = {
  id: 'mail-fraud.final',
  title: 'See the fraud among the emails',
  competences: ['4.1', '1.2'],
  skills: ['phishing', 'after-mistake'],
  goal: (pc) => verdict(
    'You saw that the address was not ours, and you reported it. Nobody else in the office can fall for it.',
    pc.facts.includes(`gave-password:${FAKE.mailbox}`) && 'You typed the password on the page of a thief. The address ends in staff-mail.example, and this is not our company. In real life: change the password at once, and tell the others.',
    Boolean(answersTo(pc, 'pay')) && 'You answered the thieves. Now they know that somebody reads this mailbox, and more will come. Report such a message and do not answer it.',
    !pc.mail.reported.includes('pay') && place(pc, 'pay') === 'inbox' && 'The message about the pay list was fraud, and it is still in the inbox. The name says Ines, but the address ends in staff-mail.example.',
    !pc.mail.reported.includes('pay') && place(pc, 'pay') !== 'junk' && 'You did not fall for the fraud. But nobody reported it, so the next colleague can still fall for it. Use "Report phishing".',
  ),
  way: [go.click('task:mail'), go.click(`mail:${FRAUD}`), go.click('report'), go.click('menu:Report phishing'), go.click('minimize@mail')],
  wrong: { act: [go.click('task:mail'), go.click(`mail:${FRAUD}`)], expect: 'still in the inbox' },
};

/* 3. A spreadsheet */

const VAN = 'Documents/Van costs April.xlsx';
const COSTS: [string, number][] = [['Fuel', 412.5], ['Insurance', 96], ['Repairs', 230.4], ['Parking', 38], ['Washing', 24]];
const SUM = COSTS.reduce((n, [, x]) => n + x, 0);
const tableTask: FinalTask = {
  id: 'table.final',
  title: 'Add up a list and draw a chart',
  competences: ['1.3', '3.1', '3.4'],
  skills: ['sum', 'chart'],
  goal(pc) {
    const l = look(pc, VAN);
    const chart = chartOf(pc, VAN);
    const total = Number(l?.value('E2'));
    return verdict(
      'The sum is a formula and follows every change. The chart shows all five costs and says what it is about.',
      !l && 'The file "Van costs April" is gone.',
      !l?.raw('E2') && 'The cell E2 is empty. It should hold the sum of the five costs.',
      !l?.raw('E2').startsWith('=') && 'You typed a number into E2. When Priya changes a cost, this number stays the same and is wrong. It needs a formula.',
      Math.abs(total - SUM) > 0.005 && `The formula in E2 gives ${l?.shown('E2')}, but the five costs are €${SUM.toFixed(2)} together. Look which cells it takes.`,
      !chart && 'There is no chart.',
      chart?.kind !== 'column' && 'Priya asked for a column chart. This is another kind.',
      chart?.data.labels.length !== COSTS.length && 'The chart does not show exactly the five costs.',
      !named(chart?.title, 'van costs') && `The chart has the title "${chart?.title}". It should be "Van costs April".`,
      !sheetSaved(pc, VAN) && NOT_SAVED,
    );
  },
  way: [
    go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Van costs April.xlsx'), go.typeEnter('cell:E2', '=SUM(B2:B6)'), go.click('cell:A1'), go.click('tab-Insert'), go.click('chart-column'),
    go.click('chart-title'), go.typeEnter('chart-title-box', 'Van costs April'), go.press('Ctrl+S'), go.click('close@sheet'), go.click('close@explorer'),
  ],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Van costs April.xlsx'), go.typeEnter('cell:E2', String(SUM)), go.press('Ctrl+S')], expect: 'You typed a number' },
};

/* 4 and 5. A letter, and who may read it */

const SUMMER = 'Documents/Summer hours.docx';
const SUMMER_PDF = 'Summer hours.pdf';
const summerPdf = (pc: Pc) => pdfs(pc).find((p) => textOf(p.doc).includes('Summer hours'));
const letterTask: FinalTask = {
  id: 'letter.final',
  title: 'Correct a letter and save it as a PDF',
  competences: ['3.1', '3.2'],
  skills: ['letter', 'pdf'],
  goal(pc) {
    const doc = docOfFile(pc, SUMMER);
    const file = summerPdf(pc);
    const inPdf = file && typoProblem(file.doc);
    return verdict(
      'The letter is correct, and the PDF has the same text.',
      typoProblem(doc),
      textOf(doc).includes('06:00') && 'The letter still says 06:00. Ruth wrote that the shop opens at 06:30.',
      !textOf(doc).includes('06:30') && 'The new time, 06:30, is not in the letter.',
      !isSaved(pc, SUMMER) && NOT_SAVED,
      !file && 'The letter is correct, but there is no PDF.',
      (Boolean(inPdf) || !textOf(file?.doc).includes('06:30')) && 'You made the PDF before you corrected everything. A PDF does not change together with the document.',
    );
  },
  way: [
    go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Summer hours.docx'), go.click('editor'), go.click('fix:earlier'), go.click('fix:until'), go.click('fix:grateful'), go.select('line:3', '06:00'), go.write('word-page', '06:30'),
    go.press('Ctrl+S'), ...pdfRoute, go.click('close@word'), go.click('close@explorer'),
  ],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Summer hours.docx'), go.click('editor'), go.click('fix:earlier'), go.click('fix:until'), go.click('fix:grateful'), go.press('Ctrl+S'), ...pdfRoute], expect: 'still says 06:00' },
};

const READER = { name: CUSTOMERS.brightwater.name, address: CUSTOMERS.brightwater.address };
const shareTask: FinalTask = {
  id: 'share.final',
  title: 'Share the PDF with one person only',
  competences: ['2.2', '4.2'],
  skills: ['share-file'],
  goal(pc) {
    const file = summerPdf(pc);
    if (!file) return { ok: false, why: 'There was no PDF to share.' };
    return shareGoal(pc, file.name, READER, 'view', `${CUSTOMERS.brightwater.contact} can read the letter. Nobody else can open it, and nobody can change it.`);
  },
  way: [
    go.click('task:explorer'), go.click('nav:Documents'), go.click(`file:${SUMMER_PDF}`), go.click('share'), go.click('link-settings'), go.click('scope:people'), go.click('access'), go.click('menu:Can view'), go.click('apply'),
    go.type('share-who', READER.address), go.click('send-share'), go.click('close@explorer'),
  ],
  wrong: {
    act: [
      go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Summer hours.docx'), ...pdfRoute, go.click('close@word'), go.click(`file:${SUMMER_PDF}`), go.click('share'), go.type('share-who', READER.address), go.click('send-share'),
    ],
    expect: 'Anyone who gets the link',
  },
};

/* 6. The printer */

const LOAD = 'Loading list Tuesday';
const printed = (pc: Pc): number => pc.system.printed.filter((p) => p.name === LOAD && p.printer === OFFICE_PRINTER).length;
const printerTask: FinalTask = {
  id: 'printer.final',
  title: 'Bring the printer back to work',
  competences: ['5.1'],
  skills: ['printer'],
  goal(pc) {
    const printer = printerOf(pc);
    return verdict(
      'One loading list came out, and the queue is empty.',
      printer.jobs.some((j) => j.status === 'error') && 'The old route list is still stuck at the front of the print queue, so nothing behind it is printed.',
      !printer.paper && 'The printer has no paper.',
      printed(pc) === 0 && 'The printer works, but the loading list was never printed.',
      printed(pc) > 1 && `${printed(pc)} loading lists came out. Tomas needs one. Every click on "Print" puts one more into the queue.`,
    );
  },
  way: [go.click('task:settings'), go.click('settings-nav:bluetooth'), go.click('setting:printers'), go.click('printer:office'), go.click('open-queue'), go.click('cancel-job:Route Friday'), go.click('desk:paper'), go.click('close@settings')],
  wrong: { act: [go.click('desk:paper')], expect: 'stuck at the front' },
};

/* 7. A claim */

const toldOwen = (pc: Pc): string =>
  [...['Owen Blythe', 'Everyone', 'Warehouse'].flatMap((c) => saidIn(pc, c)), ...pc.mail.messages.filter((m) => m.folder === 'sent' && m.to.some((p) => p.address === PEOPLE.owen.address)).flatMap((m) => m.body.map((p) => (typeof p === 'string' ? p : p.text)))].join(' ');
const claimTask: FinalTask = {
  id: 'claim.final',
  title: 'Check what somebody says',
  competences: ['1.2', '1.1'],
  skills: ['judge-page', 'search'],
  goal(pc) {
    const said = toldOwen(pc);
    const june = /\bjune\b|\b0?1[./]0?6\b/i.test(said);
    const price = /\b35\b/.test(said);
    return verdict(
      'You found the page of the town, with the new date and the real price.',
      !said && 'Owen did not get an answer in Team chat.',
      !june && !price && 'Your answer has the same day and price as the neighbour. They come from an old blog. The town itself moved the date, and a small van pays less.',
      !june && 'The day is not right. The town moved it to 1 June. The blog is from February and does not know that.',
      !price && 'The price is not right. The badge for a van up to 3.5 tonnes costs €35. Only bigger vans pay €120.',
    );
  },
  way: [
    go.click('task:browser'), go.typeEnter('address-bar', 'port alder green badge van'), go.click('hit:Green badge for vans in the old town'), go.click('close@browser'),
    go.click('task:chat'), go.click('channel:Owen Blythe'), go.typeEnter('chat-text', 'Not quite. It starts on 1 June, and it costs €35 for our van. I found it on the page of the town.'), go.click('close@chat'),
  ],
  wrong: { act: [go.click('task:chat'), go.click('channel:Owen Blythe'), go.typeEnter('chat-text', 'Yes, from 1 May, and it costs €120.')], expect: 'old blog' },
};

const line = (text: string): Block => para(text);

export const FINAL: FinalRequest[] = [
  {
    id: 'files', title: 'Invoices', from: 'ines',
    ask: 'Good morning. Somewhere in Downloads are our three invoices from April 2027, and their names say nothing. Please make a folder "April 2027" in Documents > Invoices and put them there. The names should start with the date and then have the company, for example "2027-04-21 Tarn Bank". Leave everything else where it is.',
    start(pc) {
      for (const [name, , invoice] of INVOICES) put(pc, `Downloads/${name}`, pdf(invoiceDoc(invoice)), `${invoice.date}T10:12:00`);
      put(pc, 'Downloads/scan0029.pdf', pdf(invoiceDoc(OLD)), '2027-04-16T16:20:00');
      put(pc, 'Downloads/Offer cooling box.pdf', pdf(letter('An offer for you', 'Cooling box for vans, 40 litres, €129.', 'Valid until 30 April 2027.')), '2027-04-14T09:33:00');
    },
    tasks: [filesTask],
  },
  {
    id: 'mails', title: 'Three emails', from: 'ruth',
    ask: 'There are three new messages in Mail. Please deal with all of them, each in the way that it needs. Prices are in "Price list 2027" in Documents. If a question is about the warehouse, look into Team chat first. Tomas writes everything there.',
    start(pc) {
      chatStart(pc);
      pc.chat.channels.find((c) => c.name === 'Warehouse')?.lines.push({ id: 'h2', who: PEOPLE.tomas.name, text: 'tomorrow, wednesday, i am alone in the hall. pls no big delivery then. thursday morning owen can help me', at: today(pc, '08:20') });
      mail(pc, { id: 'flour', from: { name: CUSTOMERS.brightwater.contact, address: CUSTOMERS.brightwater.address }, at: today(pc, '08:05'), subject: FLOUR, body: ['Good morning,', `we need ${FLOUR} for the weekend. What do they cost together?`, `Kind regards\n${CUSTOMERS.brightwater.contact}, ${CUSTOMERS.brightwater.name}`] });
      mail(pc, { id: 'day', from: SUPPLIERS.kestrel, at: today(pc, '08:24'), subject: DAY, body: ['Good morning,', 'your 60 boxes are ready. We can bring them on Wednesday at 14:00 or on Thursday at 08:00. Which day is better for you?', `Kind regards\n${SUPPLIERS.kestrel.name}`] });
      mail(pc, { id: 'pay', from: { name: PEOPLE.ines.name, address: `ines@${FAKE.mailbox}` }, at: today(pc, '08:41'), subject: FRAUD, body: ['Hello,', 'I have shared the file "Pay list 2027" with you. Please open it today and check your numbers.', { text: 'Open the file', href: `${FAKE.mailbox}/login`, button: true }, 'The link works for 24 hours.'] });
    },
    tasks: [priceTask, dayTask, fraudTask],
  },
  {
    id: 'table', title: 'Van costs', from: 'priya',
    ask: 'Could you finish "Van costs April" in Documents? In E2, next to "Together", I need the sum of the five costs. Please use a formula, because I will still change some of them. And please add a column chart of the costs with the title "Van costs April".',
    start: (pc) => { put(pc, VAN, sheetFile(sheetOf('April', [['Cost', 'Euro', '', '', ''], ...COSTS.map(([name, n], i) => [name, n, '', i ? '' : 'Together', ''])], { widths: { A: 14, B: 11, D: 12, E: 12 }, currency: ['B', 'E'] })), '2027-04-19T16:02:00'); },
    tasks: [tableTask],
  },
  {
    id: 'letter', title: 'Summer hours', from: 'ruth',
    ask: `My letter "Summer hours" is in Documents. Please correct the spelling. The time is wrong too: from 3 May we open at 06:30. Then save it as a PDF in Documents. ${CUSTOMERS.brightwater.contact} from ${CUSTOMERS.brightwater.name} should read the PDF first. Share it with her, only with her, and only for reading: ${READER.address}`,
    start(pc) {
      put(pc, SUMMER, wordDoc(letter(para('Summer hours', 'title'), line('Dear customers,'), line('From 3 May our shop in the yard opens at 06:00. You can collect your orders erlier.'), line('Please send your order untill 15:00 on the day before.'), line('We are greatful that you buy from us.'), line(`Ruth Lindqvist, ${COMPANY.name}`))), '2027-04-19T18:40:00');
    },
    tasks: [letterTask, shareTask],
  },
  {
    id: 'printer', title: 'Loading list', from: 'tomas',
    ask: 'the loading list for today does not come out. i clicked print one time at 8. i need it 1x on paper, the driver waits. you sit next to the printer, can you look',
    start(pc) {
      put(pc, `Documents/${LOAD}.docx`, wordDoc(letter(para('Loading list', 'title'), 'Tuesday 20 April', `${CUSTOMERS.brightwater.name}: 8 bags`, `${CUSTOMERS.corner.name}: 6 bags`)), today(pc, '07:55'));
      Object.assign(printerOf(pc), { paper: false, jobs: [{ id: 'old', name: 'Route Friday', status: 'error' }, { id: 'load', name: LOAD, status: 'waiting' }] });
      pc.desk = ['printer'];
    },
    tasks: [printerTask],
  },
  {
    id: 'claim', title: 'The green badge', from: 'owen',
    ask: 'My neighbour says: from 1 May every van needs a green badge for the old town of Port Alder, and it costs €120! Is that true? Ours is a small van, 3 tonnes. Please find out from which day it really starts and what we pay, and write it to me in Team chat.',
    start: () => undefined,
    tasks: [claimTask],
  },
];
export const FINAL_TASKS: FinalTask[] = FINAL.flatMap((r) => r.tasks);

export const startMorning = (pc: Pc): void => {
  for (const request of FINAL) request.start(pc);
};
