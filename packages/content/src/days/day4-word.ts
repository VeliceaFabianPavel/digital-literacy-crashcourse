import { addComment, blockText, docOf, isCaret, para, typos, type Doc, type Pc } from '@lumen/sim';
import { letter, put, wordDoc } from '../build.ts';
import { APPLICANTS, COMPANY, CUSTOMERS, euro, PRODUCTS } from '../company.ts';
import { docOfFile, isSaved, line, lines, looksLikeHeading, NOT_SAVED, openLarge, pdfs, styleOf, tables, textOf, wordOpen } from '../office.ts';
import { at, click, double, fileOpen, go, press, select, type, write } from '../steps.ts';
import type { Skill, Step, Task, Verdict } from '../types.ts';
import { openExplorer, openFolder } from './shared.ts';

const text = (pc: Pc): string => textOf(wordOpen(pc)?.doc);
const saved = (path: string) => (pc: Pc): boolean => Boolean(at(pc, path)) && isSaved(pc, path);
const save = (path: string, say = 'Press Ctrl and S. The file is saved.'): Step => press('Ctrl+S', say, saved(path));
const cursorIn = (n: number) => (pc: Pc): boolean => wordOpen(pc)?.sel?.from.block === n - 1;
const picked = (pc: Pc): boolean => { const sel = wordOpen(pc)?.sel; return Boolean(sel && !isCaret(sel)); };
const hasStyle = (start: string, style: 'title' | 'h1') => (pc: Pc): boolean => styleOf(wordOpen(pc)?.doc, start) === style;
const heading = (n: number, words: string): Step[] => [
  click(`line:${n}`, `Click the line "${words}".`, cursorIn(n)),
  click('style:h1', 'Click the style Heading 1.', hasStyle(words, 'h1')),
];
const openFile = (name: string): Step => double(`file:${name}`, `Double-click "${name.replace(/\.\w+$/, '')}".`, (pc) => Boolean(fileOpen(pc, name)));
const inDocuments = (name: string): Step[] => [openExplorer, openFolder('Documents'), openFile(name)];
const openRoute = (name: string) => [go.click('task:explorer'), go.click('nav:Documents'), go.double(`file:${name}`)];

/** Says what is wrong with headings, first the ones that only look like headings. */
function headingProblem(doc: Doc | undefined, names: string[]): string | null {
  const fake = names.find((n) => looksLikeHeading(line(doc, n)));
  if (fake) return `"${fake}" has large or bold letters, but it is not a heading yet. The program treats it as normal text. Click into the line and choose the style Heading 1.`;
  const missing = names.find((n) => styleOf(doc, n) !== 'h1');
  return missing ? `"${missing}" is not a heading yet. Click into the line and choose the style Heading 1.` : null;
}
const typoProblem = (doc: Doc | undefined): string | null => {
  const first = doc && typos(doc)[0];
  return first ? `There is still a spelling mistake: "${first.word}". The red line under a word shows it.` : null;
};
/** Turns the first problem into the answer of the check. */
const verdict = (said: string, ...problems: (string | null | false | undefined)[]): Verdict => {
  const why = problems.find((p) => p);
  return why ? { ok: false, why } : { ok: true, said };
};
const exportPdf = (path: string): Step[] => [
  click('tab-File', 'Click File at the top left.'),
  click('office-export', 'Click Export.'),
  click('create-pdf', 'Click "Create PDF/XPS".', (pc) => pc.dialog?.kind === 'save-as'),
  click('save', 'Look at the name and the folder. Click Save.', (pc) => Boolean(at(pc, path))),
];
const pdfRoute = [go.press('F12'), go.click('save-type'), go.click('menu:PDF (*.pdf)'), go.click('save')];

/* 1. A letter that looks right */

const RULES = 'Documents/Delivery rules.docx';
const letterPractice: Task = {
  id: 'letter.practice',
  title: 'Give the delivery rules a clear shape',
  minutes: 5,
  competences: ['3.1', '3.2'],
  from: 'owen',
  ask: 'I wrote our delivery rules, but it is one grey block of text. Please give it a title and three headings, and look at the spelling. Customers will read it.',
  start(pc) {
    put(pc, RULES, wordDoc(letter('How we deliver', 'Days', 'The van leaves on Tuesday and Friday. You recieve your order before noon.', 'Orders', 'Please send your order untill 15:00 on the day before.', 'Questions', `Write to ${COMPANY.email} or call ${COMPANY.phone}.`)), '2027-04-14T15:20:00');
    openLarge(pc, RULES);
  },
  goal(pc) {
    const doc = docOfFile(pc, RULES);
    return verdict(
      'The rules have a title, three headings and no spelling mistakes.',
      styleOf(doc, 'How we deliver') !== 'title' && '"How we deliver" is not the title yet. Click into this line and choose the style Title.',
      headingProblem(doc, ['Days', 'Orders', 'Questions']),
      typoProblem(doc),
      !isSaved(pc, RULES) && NOT_SAVED,
    );
  },
  guide: [
    click('line:1', 'Click the first line. The cursor stands in it now.', cursorIn(1)),
    click('style:title', 'On the tab Home, click the style Title.', hasStyle('How we deliver', 'title')),
    ...heading(2, 'Days'),
    ...heading(4, 'Orders'),
    ...heading(6, 'Questions'),
    click('editor', 'Two words have a red line. Click Editor. It shows them one after the other.', (pc) => wordOpen(pc)?.panel === 'editor'),
    click('fix:receive', 'Click the right word.', (pc) => text(pc).includes('receive')),
    click('fix:until', 'And the next one.', (pc) => text(pc).includes('until 15')),
    save(RULES),
  ],
  other: [
    go.click('line:1'), go.click('style:title'), go.click('line:2'), go.press('Ctrl+Alt+1'), go.click('line:4'), go.press('Ctrl+Alt+1'), go.click('line:6'), go.press('Ctrl+Alt+1'),
    go.right('typo:recieve'), go.click('menu:receive'), go.right('typo:untill'), go.click('menu:until'), go.click('save-button'),
  ],
  wrong: { act: [go.click('line:1'), go.click('style:title'), go.select('line:2', 'Days'), go.click('bold'), go.press('Ctrl+S')], expect: 'not a heading yet' },
  hints: { question: 'How does the program know which line is a heading?', area: 'The styles are on the tab Home: Normal, Title, Heading 1, Heading 2.' },
  reply: 'Now I can find the day in two seconds. The customers too, I hope.',
  keep: RULES,
};

const WELCOME = 'Documents/Welcome Corner Loaf.docx';
const letterAlone: Task = {
  ...letterPractice,
  id: 'letter.alone',
  title: 'Correct the letter to a new customer',
  minutes: 6,
  ask: 'My welcome letter for Corner Loaf is in Documents. I wrote it in the van. The lines "How to order" and "How to pay" should be headings. Please correct the spelling too. Our contact there is Marta Vidal.',
  start(pc) {
    put(
      pc,
      WELCOME,
      wordDoc(docOf([
        para(`Welcome to ${COMPANY.name}`, 'title'), para('Dear Martha Vidal,'), para('Thank you for your first order. We are very greatful. You get your goods on Wensday.'),
        para('How to order'), para(`Write to ${COMPANY.email}, or call ${COMPANY.phone}.`), para('How to pay'), para('You get one invoice for every delivary. Please pay within 30 days.'), para('Kind regards'), para('Owen Blythe'),
      ])),
      '2027-04-14T17:05:00',
    );
  },
  goal(pc) {
    const doc = docOfFile(pc, WELCOME);
    const all = textOf(doc);
    return verdict(
      'The letter is correct, and the name of the customer is right too.',
      typoProblem(doc),
      all.includes('Martha') && 'The letter says "Martha", but Owen wrote that her name is Marta Vidal. The spelling check says nothing, because Martha is a real name.',
      !all.includes('Marta Vidal') && 'The name Marta Vidal is not in the letter any more. Greet her with her name.',
      headingProblem(doc, ['How to order', 'How to pay']),
      !isSaved(pc, WELCOME) && NOT_SAVED,
    );
  },
  guide: [
    ...inDocuments('Welcome Corner Loaf.docx'),
    click('editor', 'Click Editor.', (pc) => wordOpen(pc)?.panel === 'editor'),
    click('fix:grateful', 'Click the right word.', (pc) => text(pc).includes('grateful')),
    click('fix:Wednesday', 'And the next one.', (pc) => text(pc).includes('Wednesday')),
    click('fix:delivery', 'And the last one.', (pc) => text(pc).includes('every delivery')),
    select('line:2', 'Martha', 'The name is wrong, and the check does not see it. Double-click "Martha" to select it.', picked),
    write('word-page', 'Marta', 'Type Marta. It takes the place of the selected word.', (pc) => text(pc).includes('Marta Vidal')),
    ...heading(4, 'How to order'),
    ...heading(6, 'How to pay'),
    save(WELCOME),
  ],
  other: [
    ...openRoute('Welcome Corner Loaf.docx'), go.right('typo:greatful'), go.click('menu:grateful'), go.right('typo:Wensday'), go.click('menu:Wednesday'), go.right('typo:delivary'), go.click('menu:delivery'),
    go.select('line:2', 'Martha'), go.write('word-page', 'Marta'), go.click('line:4'), go.press('Ctrl+Alt+1'), go.click('line:6'), go.press('Ctrl+Alt+1'), go.press('Ctrl+S'),
  ],
  wrong: { act: [...openRoute('Welcome Corner Loaf.docx'), go.click('editor'), go.click('fix:grateful'), go.click('fix:Wednesday'), go.click('fix:delivery'), go.press('Ctrl+S')], expect: 'Martha is a real name' },
  hints: { question: 'Which mistake can a spelling check not see?', area: 'Compare the name in the letter with the name in the message from Owen.' },
  reply: 'Marta says thank you. She also says that most people write her name wrong. We did not.',
  keep: WELCOME,
};

const NOTICE = 'Documents/Notice shop window.docx';
const noticeDoc = (): Doc => {
  const plain = docOf([para('We are closed for one day', 'title'), para('Dear customers,'), para('On Monday we are closed. We repair the cold room.'), para('You can order for Tuesday until Friday at noon.'), para(`Questions? Call ${COMPANY.phone.replace(/\d{3}$/, '155')}.`)]);
  const span = (block: number, words: string) => {
    const from = blockText(plain.blocks[block] ?? para('')).indexOf(words);
    return { from: { block, offset: from }, to: { block, offset: from + words.length } };
  };
  return addComment(addComment(plain, span(2, 'Monday'), 'Ruth Lindqvist', 'Which Monday? Please write "Monday 3 May".'), span(4, '155'), 'Ruth Lindqvist', 'Our number ends with 144.');
};
const letterAgain: Task = {
  ...letterPractice,
  id: 'letter.again',
  title: 'Do what the comments say',
  competences: ['2.4', '3.2'],
  from: 'ruth',
  ask: 'I read the notice for the shop window and left two comments in it. It is in Documents. Please change the text, and mark each comment as resolved, so that I see it is done.',
  start(pc) {
    put(pc, NOTICE, wordDoc(noticeDoc()), '2027-04-15T18:10:00');
  },
  goal(pc) {
    const doc = docOfFile(pc, NOTICE);
    const all = textOf(doc);
    return verdict(
      'Both changes are in the text, and Ruth sees that her comments are done.',
      !/Monday,? 3 May/.test(all) && 'The date is still missing. The first comment asks for "Monday 3 May".',
      !all.includes(COMPANY.phone) && `The phone number is not right yet. Ours is ${COMPANY.phone}.`,
      doc?.comments.some((c) => !c.resolved) && 'The text is right, but a comment still looks open. Click "Resolve" under it. Then Ruth knows that it is done.',
      !isSaved(pc, NOTICE) && NOT_SAVED,
    );
  },
  guide: [
    ...inDocuments('Notice shop window.docx'),
    select('line:3', 'Monday', 'Double-click the word "Monday". It has the first comment.', picked),
    write('word-page', 'Monday 3 May', 'Type: Monday 3 May', (pc) => text(pc).includes('Monday 3 May')),
    click('resolve:c1', 'Click Resolve under the first comment.', (pc) => Boolean(wordOpen(pc)?.doc.comments[0]?.resolved)),
    select('line:5', '155', 'Select the last three numbers, 155.', picked),
    write('word-page', '144', 'Type 144.', (pc) => text(pc).includes(COMPANY.phone)),
    click('resolve:c2', 'Click Resolve under the second comment.', (pc) => Boolean(wordOpen(pc)?.doc.comments[1]?.resolved)),
    save(NOTICE),
  ],
  other: [
    ...openRoute('Notice shop window.docx'), go.select('line:3', 'Monday'), go.press('Delete'), go.write('word-page', 'Monday 3 May'), go.select('line:5', '155'), go.write('word-page', '144'), go.click('resolve:c1'), go.click('resolve:c2'), go.click('save-button'),
  ],
  wrong: { act: [...openRoute('Notice shop window.docx'), go.select('line:3', 'Monday'), go.write('word-page', 'Monday 3 May'), go.select('line:5', '155'), go.write('word-page', '144'), go.press('Ctrl+S')], expect: 'still looks open' },
  hints: { question: 'What does Ruth want in each comment?', area: 'The comments are on the right side of the page. Each one belongs to the yellow words.' },
  reply: 'Printed, and it hangs in the window. I like it when I do not have to ask twice.',
  keep: NOTICE,
};

/* 2. Tables, versions and PDF */

const VAN = 'Documents/Van list.docx';
const VAN_PDF = 'Documents/Van list.pdf';
const stops = [['Customer', 'Time'], [CUSTOMERS.brightwater.name, '07:30'], [CUSTOMERS.corner.name, '08:15']];
const same = (a: string | undefined, b: string | undefined) => a?.trim().toLowerCase() === b?.trim().toLowerCase();
const cellIs = (r: number, c: number) => (pc: Pc): boolean => same(tables(wordOpen(pc)?.doc)[0]?.rows[r]?.[c], stops[r]?.[c]);
const hasStops = (doc: Doc | undefined): boolean => tables(doc).some((t) => stops.slice(1).every(([who, time]) => t.rows.some((r) => r.some((x) => same(x, who)) && r.some((x) => same(x, time)))));
const td = (r: number, c: number) => `td:${'AB'[c]}${r + 1}`;

const pdfPractice: Task = {
  id: 'pdf.practice',
  title: 'A list for the van, as a PDF',
  minutes: 6,
  competences: ['3.1', '2.2'],
  from: 'tomas',
  ask: 'The driver needs a table with two columns, Customer and Time. Brightwater Café comes first at 07:30, then Corner Loaf at 08:15. Please save it as a PDF in Documents. The tablet in the van shows Word files in a mess.',
  start(pc) {
    put(pc, VAN, wordDoc(docOf([para('Van list', 'title'), para('Friday 16 April'), para('')])), '2027-04-15T08:02:00');
    openLarge(pc, VAN);
  },
  goal(pc) {
    const doc = docOfFile(pc, VAN);
    const file = pdfs(pc).find((p) => textOf(p.doc).includes('Van list'));
    return verdict(
      'The driver has the list as a PDF. It looks the same on every screen.',
      !tables(doc).length && !file && 'There is no table in the document yet. Click the empty line under the date. Then open the tab Insert and click Table.',
      !hasStops(doc) && !hasStops(file?.doc) && 'A name or a time in the table is not right yet. It needs Brightwater Café at 07:30 and Corner Loaf at 08:15.',
      !file && 'The table is ready, but there is no PDF yet. Click File, then Export.',
      !hasStops(file?.doc) && 'The PDF was made before the table was ready. A PDF does not change with the document. Save it as a PDF once more.',
    );
  },
  guide: [
    click('line:3', 'Click the empty line under the date.', cursorIn(3)),
    click('tab-Insert', 'Click the tab Insert.', (pc) => wordOpen(pc)?.tab === 'Insert' || tables(wordOpen(pc)?.doc).length > 0),
    click('table', 'Click Table.'),
    click('grid:2x3', 'Go to the square for two columns and three rows. Click it.', (pc) => tables(wordOpen(pc)?.doc).length > 0),
    ...stops.flatMap((row, r) => row.map((words, c) => type(td(r, c), words, r + c === 0 ? `Click the first cell and type ${words}.` : `${c === 1 ? 'Press Tab or click the cell beside it' : 'Go to the next row'}. Type ${words}.`, cellIs(r, c)))),
    ...exportPdf(VAN_PDF),
  ],
  other: [
    go.click('line:3'), go.click('tab-Insert'), go.click('table'), go.click('grid:2x2'), go.type('td:A1', 'Customer'), go.type('td:B1', 'Time'), go.type('td:A2', CUSTOMERS.brightwater.name), go.type('td:B2', '07:30'), go.press('Tab'),
    go.type('td:A3', CUSTOMERS.corner.name), go.type('td:B3', '08:15'), ...pdfRoute,
  ],
  wrong: { act: [go.click('line:3'), go.click('tab-Insert'), go.click('table'), go.click('grid:2x3'), ...stops.flatMap((row, r) => row.map((words, c) => go.type(td(r, c), words))), go.press('Ctrl+S')], expect: 'no PDF yet' },
  hints: { question: 'What kind of file looks the same everywhere?', area: 'The table is on the tab Insert. The PDF is under File, Export.' },
  reply: 'The driver says it is the first list that he can read while the engine runs.',
  keep: VAN_PDF,
};

const HOLIDAY = 'Documents/Holiday rules.docx';
const holidayPart = (weeks: string) => [para('Holiday rules', 'title'), para('How to ask', 'h1'), para(`Tell Ines ${weeks} before. Write your name in the list in the office.`)];
const holidayFull = (): Doc => docOf([...holidayPart('two weeks'), para('Busy weeks', 'h1'), para('In December only one person from each team can be away.'), para('When you are ill', 'h1'), para('Call before 07:30. From the third day we need a note from the doctor.')]);
const pdfAlone: Task = {
  ...pdfPractice,
  id: 'pdf.alone',
  title: 'Bring back the missing half',
  competences: ['1.3', '2.4', '3.2'],
  from: 'ines',
  ask: 'Somebody deleted half of our holiday rules yesterday. The file is in Documents. The program keeps older versions. Please bring back the complete one. Then save it as a PDF in Documents, for the wall.',
  start(pc) {
    const now = docOf(holidayPart('two weeks'));
    const node = put(pc, HOLIDAY, wordDoc(now), '2027-04-14T16:40:00');
    pc.versions[node.id] = [
      { at: '2027-02-03T09:10:00', by: 'Ines Calder', doc: docOf([...holidayPart('one week'), para('Busy weeks', 'h1'), para('We still have to decide this.')]) },
      { at: '2027-03-12T10:15:00', by: 'Ines Calder', doc: holidayFull() },
      { at: '2027-04-14T16:40:00', by: 'Tomas Reiter', doc: now },
    ];
  },
  goal(pc) {
    const all = textOf(docOfFile(pc, HOLIDAY));
    const file = pdfs(pc).find((p) => textOf(p.doc).includes('Holiday rules'));
    const inPdf = textOf(file?.doc);
    return verdict(
      'All three parts are back, and the PDF is complete.',
      all.includes('one week') && 'You brought back the first draft from February. It says "one week" and "We still have to decide this". The complete rules are one version later.',
      !all.includes('note from the doctor') && 'The rules still end after the first part. Click File, then "Version History", and look at the older versions.',
      !file && 'The rules are complete again. Now make the PDF: File, Export.',
      !inPdf.includes('note from the doctor') && 'The PDF was made before you brought the missing half back. Save it as a PDF once more.',
    );
  },
  guide: [
    ...inDocuments('Holiday rules.docx'),
    click('tab-File', 'Click File at the top left.', (pc) => wordOpen(pc)?.tab === 'File' || wordOpen(pc)?.panel === 'versions'),
    click('version-history', 'Click "Version History".', (pc) => wordOpen(pc)?.panel === 'versions'),
    click('version:2', 'The list is on the right. Click the version from 12 March and read it.'),
    click('restore-version', 'This one is complete. Click Restore.', (pc) => text(pc).includes('note from the doctor')),
    ...exportPdf('Documents/Holiday rules.pdf'),
  ],
  other: [...openRoute('Holiday rules.docx'), go.click('tab-File'), go.click('version-history'), go.click('version:1'), go.click('leave-version'), go.click('version:2'), go.click('restore-version'), ...pdfRoute],
  wrong: { act: [...openRoute('Holiday rules.docx'), go.click('tab-File'), go.click('version-history'), go.click('version:1'), go.click('restore-version')], expect: 'first draft' },
  hints: { question: 'On which day was the document still complete?', area: 'File, then "Version History". Click a version to read it before you restore it.' },
  reply: 'You saved me an afternoon of typing. The PDF hangs in the kitchen.',
  keep: 'Documents/Holiday rules.pdf',
};

const OFFER = 'Documents/Offer Fennel and Rye.docx';
const pdfAgain: Task = {
  ...pdfPractice,
  id: 'pdf.again',
  title: 'Put the prices on their own page',
  competences: ['3.1', '3.2'],
  from: 'owen',
  ask: `The offer for Fennel & Rye is in Documents. The part "Prices" should begin on a new page. In the table, ${PRODUCTS.butter.name} is missing. It costs ${euro(PRODUCTS.butter.price)}.`,
  start(pc) {
    put(
      pc,
      OFFER,
      wordDoc(docOf([
        para('Offer for Fennel & Rye', 'title'), para('Dear Callum,'), para('thank you for your call. The prices are on the next page. They are valid for 30 days.'), para('Kind regards'), para('Owen Blythe'), para('Prices', 'h1'),
        { kind: 'table', header: true, rows: [['Product', 'Price'], [PRODUCTS.rye.name, euro(PRODUCTS.rye.price)], [PRODUCTS.trays.name, euro(PRODUCTS.trays.price)]] },
      ])),
      '2027-04-15T11:30:00',
    );
  },
  goal(pc) {
    const doc = docOfFile(pc, OFFER);
    const blocks = doc?.blocks ?? [];
    const prices = blocks.findIndex((b) => b.kind === 'p' && blockText(b).trim() === 'Prices');
    const cut = blocks.findIndex((b) => b.kind === 'break');
    const between = blocks.slice(Math.min(cut, prices) + 1, Math.max(cut, prices)).some((b) => blockText(b).trim());
    const empty = lines(doc).filter((p) => !blockText(p).trim()).length;
    const butter = tables(doc).flatMap((t) => t.rows).find((r) => /butter/i.test(r[0] ?? ''));
    return verdict(
      'The prices have their own page, and butter is on the list.',
      cut < 0 && empty > 3 && 'You pressed Enter many times to push the text down. When somebody adds one line above, everything moves. Take the empty lines out and press Ctrl+Enter once.',
      cut < 0 && '"Prices" still stands on page one. Put the cursor before the word and press Ctrl+Enter.',
      (cut > prices || between) && 'The new page begins at the wrong place. It should begin with the word "Prices". Press Ctrl+Z and put the cursor directly before it.',
      !butter && `${PRODUCTS.butter.name} is not in the table yet. Click the last cell and press Tab. That makes a new row.`,
      !butter?.[1]?.replace(',', '.').includes(PRODUCTS.butter.price.toFixed(2)) && `The price of the butter is not right. It is ${euro(PRODUCTS.butter.price)}.`,
      !isSaved(pc, OFFER) && NOT_SAVED,
    );
  },
  guide: [
    ...inDocuments('Offer Fennel and Rye.docx'),
    click('line:6', 'Click the word "Prices".', cursorIn(6)),
    press('Home', 'Press Home. The cursor goes to the beginning of the line.', (pc) => wordOpen(pc)?.sel?.from.offset === 0 && cursorIn(6)(pc)),
    press('Ctrl+Enter', 'Press Ctrl and Enter. Here begins a new page.', (pc) => Boolean(wordOpen(pc)?.doc.blocks.some((b) => b.kind === 'break'))),
    click('td:B3', 'Click the last cell of the table.'),
    press('Tab', 'Press Tab. The table gets a new row.', (pc) => (tables(wordOpen(pc)?.doc)[0]?.rows.length ?? 0) > 3),
    type('td:A4', PRODUCTS.butter.name, `Type ${PRODUCTS.butter.name}.`, (pc) => /butter 5 kg/i.test(tables(wordOpen(pc)?.doc)[0]?.rows[3]?.[0] ?? '')),
    type('td:B4', euro(PRODUCTS.butter.price), `Type the price, ${euro(PRODUCTS.butter.price)}.`, (pc) => (tables(wordOpen(pc)?.doc)[0]?.rows[3]?.[1] ?? '').includes('41.25')),
    save(OFFER),
  ],
  other: [
    ...openRoute('Offer Fennel and Rye.docx'), go.click('td:A3'), go.click('tab-Layout'), go.click('row-below'), go.type('td:A4', PRODUCTS.butter.name), go.type('td:B4', '41.25'), go.click('line:6'), go.press('Home'), go.click('tab-Insert'), go.click('page-break'), go.click('save-button'),
  ],
  wrong: { act: [...openRoute('Offer Fennel and Rye.docx'), go.click('line:6'), go.press('Home'), ...Array.from({ length: 8 }, () => go.press('Enter')), go.press('Ctrl+S')], expect: 'pressed Enter many times' },
  hints: { question: 'Which keys begin a new page?', area: 'The cursor has to stand directly before the word "Prices".' },
  reply: 'Callum has it already. He orders butter from us now.',
  keep: OFFER,
};

/* 6. A CV */

const LENA = `Documents/CV ${APPLICANTS.lena.name}`;
const cvPractice: Task = {
  id: 'cv.practice',
  title: 'Help Lena with her CV',
  minutes: 6,
  competences: ['3.1', '3.2', '2.6'],
  from: 'ines',
  ask: 'Lena Marsh wants to work with us in the summer. She asked for help with her CV. Three lines should be headings: Work, School and Skills. A passport number does not belong in a CV, so take it out. Then save it as a PDF.',
  start(pc) {
    put(
      pc,
      `${LENA}.docx`,
      wordDoc(docOf([
        para(APPLICANTS.lena.name, 'title'), para(`Eastholt, ${APPLICANTS.lena.address}`), para('Passport number 558 210 94'), para('Work'), para('2025 to 2026: Harbour Street Bakery, shop assistant'), para('2023 to 2025: Eastholt school kitchen, helper on Saturdays'),
        para('School'), para('2019 to 2026: Eastholt School'), para('Skills'), para('Card payments, lists in a spreadsheet, driving licence'),
      ])),
      '2027-04-13T19:12:00',
    );
    openLarge(pc, `${LENA}.docx`);
  },
  goal: (pc) => cvVerdict(pc, `${LENA}.docx`, APPLICANTS.lena.name, 'Lena can send her CV now. It has clear headings and no private numbers.', ['Work', 'School', 'Skills'], (doc) => (/passport|558 210/i.test(textOf(doc)) ? 'The passport number is still there. Somebody could use it to pretend to be Lena. Select the line and press Delete.' : null)),
  guide: [
    select('line:3', 'Passport number 558 210 94', 'Select the whole line with the passport number. Pull the mouse from the beginning to the end of it.', picked),
    press('Delete', 'Press Delete.', (pc) => !text(pc).includes('Passport')),
    ...heading(4, 'Work'),
    ...heading(7, 'School'),
    ...heading(9, 'Skills'),
    ...exportPdf(`${LENA}.pdf`),
  ],
  other: [go.click('line:4'), go.press('Ctrl+Alt+1'), go.click('line:7'), go.press('Ctrl+Alt+1'), go.click('line:9'), go.press('Ctrl+Alt+1'), go.select('line:3', 'Passport number 558 210 94'), go.press('Backspace'), ...pdfRoute],
  wrong: { act: [go.click('line:4'), go.press('Ctrl+Alt+1'), go.click('line:7'), go.press('Ctrl+Alt+1'), go.click('line:9'), go.press('Ctrl+Alt+1'), ...pdfRoute], expect: 'passport number is still there' },
  hints: { question: 'What does an employer need, and what is private?', area: 'The passport number is in the third line. The PDF is under File, Export.' },
  reply: 'Lena is very happy. She starts in July.',
  keep: `${LENA}.pdf`,
};

/** The checks that all three CV tasks have in common. */
function cvVerdict(pc: Pc, path: string, name: string, said: string, heads: string[], own: (doc: Doc | undefined) => string | null): Verdict {
  const doc = docOfFile(pc, path);
  const file = pdfs(pc).find((p) => textOf(p.doc).includes(name));
  const problem = own(doc) ?? headingProblem(doc, heads) ?? typoProblem(doc);
  return verdict(
    said,
    problem,
    !file && 'The CV looks good. Now save it as a PDF: File, Export. An employer can open that on every PC.',
    file && (own(file.doc) || headingProblem(file.doc, heads) || typoProblem(file.doc)) && 'The document is right, but the PDF is older than your last change. Save it as a PDF once more.',
    file && !file.name.toLowerCase().includes(name.split(' ')[0]?.toLowerCase() ?? '') && `The PDF is called "${file.name}". An employer gets forty of them. Put the name of the person into the file name.`,
  );
}

const KARIM = `Documents/CV ${APPLICANTS.karim.name}`;
const [OLD_JOB, NEW_JOB] = ['2019 to 2022: Dalby Dairy, driver', '2022 to 2026: Old Station Kitchen, store and delivary'];
const jobIn = (doc: Doc | undefined, start: string) => lines(doc).findIndex((p) => blockText(p).includes(start));
const cvAlone: Task = {
  ...cvPractice,
  id: 'cv.alone',
  title: 'The newest job comes first',
  minutes: 7,
  competences: ['3.1', '3.2'],
  ask: 'Karim Doyle asks for a job in our warehouse. His CV is in Documents, and he asked us to look at it. The newest job should be the first one. Work, Skills and School should be headings. Please correct the spelling too, and save a PDF.',
  start(pc) {
    put(
      pc,
      `${KARIM}.docx`,
      wordDoc(docOf([para(APPLICANTS.karim.name, 'title'), para(`Millbrook, ${APPLICANTS.karim.address}`), para('Work'), para(OLD_JOB), para(NEW_JOB), para('Skills'), para('Forklift licence, stock lists on the PC, English and German'), para('School'), para('2015 to 2018: Port Alder College')])),
      '2027-04-14T20:44:00',
    );
  },
  goal: (pc) =>
    cvVerdict(pc, `${KARIM}.docx`, APPLICANTS.karim.name, 'The newest job is at the top, and the CV is ready to send.', ['Work', 'Skills', 'School'], (doc) => {
      const [old, fresh] = [jobIn(doc, '2019 to 2022'), jobIn(doc, '2022 to 2026')];
      if (old < 0 || fresh < 0) return 'One of the two jobs is not in the CV any more. Press Ctrl+Z until it is back.';
      if (old === fresh) return 'Both jobs stand in one line now. Put the cursor between them and press Enter.';
      return fresh > old ? 'The job from 2019 still comes first. An employer wants to see what he does now. Cut the newer line with Ctrl+X and paste it above the older one.' : null;
    }),
  guide: [
    ...inDocuments(`CV ${APPLICANTS.karim.name}.docx`),
    select('line:5', NEW_JOB, 'Select the whole line of the newer job, from 2022 to the end.', picked),
    press('Ctrl+X', 'Press Ctrl and X. The line is cut out.', (pc) => pc.clipboard?.kind === 'text' && !text(pc).includes('2022 to 2026')),
    click('line:4', 'Click the line with the older job.', cursorIn(4)),
    press('Home', 'Press Home. The cursor goes to the beginning of the line.', (pc) => wordOpen(pc)?.sel?.from.offset === 0),
    press('Ctrl+V', 'Press Ctrl and V. The newer job is here now.', (pc) => text(pc).includes('2022 to 2026')),
    press('Enter', 'Press Enter. Each job gets its own line.', (pc) => { const doc = wordOpen(pc)?.doc; return jobIn(doc, '2022 to 2026') >= 0 && jobIn(doc, '2022 to 2026') < jobIn(doc, '2019 to 2022'); }),
    click('editor', 'Click Editor.', (pc) => wordOpen(pc)?.panel === 'editor'),
    click('fix:delivery', 'Click the right word.', (pc) => text(pc).includes('delivery')),
    ...heading(3, 'Work'),
    ...heading(7, 'Skills'),
    ...heading(9, 'School'),
    ...exportPdf(`${KARIM}.pdf`),
  ],
  other: [
    ...openRoute(`CV ${APPLICANTS.karim.name}.docx`), go.right('typo:delivary'), go.click('menu:delivery'), go.select('line:4', OLD_JOB), go.click('cut'), go.click('line:5'), go.press('End'), go.press('Enter'), go.click('paste'),
    go.click('line:3'), go.press('Ctrl+Alt+1'), go.click('line:7'), go.press('Ctrl+Alt+1'), go.click('line:9'), go.press('Ctrl+Alt+1'), ...pdfRoute,
  ],
  wrong: { act: [...openRoute(`CV ${APPLICANTS.karim.name}.docx`), go.right('typo:delivary'), go.click('menu:delivery'), go.click('line:3'), go.press('Ctrl+Alt+1'), go.click('line:6'), go.press('Ctrl+Alt+1'), go.click('line:8'), go.press('Ctrl+Alt+1'), ...pdfRoute], expect: 'job from 2019 still comes first' },
  hints: { question: 'What does an employer want to read first?', area: 'Cut the line of the newer job and paste it one line higher.' },
  reply: 'Tomas read it in one minute and called him. He comes on Monday.',
  keep: `${KARIM}.pdf`,
};

const TOMAS = 'Documents/CV Tomas Reiter';
const SKILLS_OF_TOMAS = ['Forklift licence', 'Stock lists in a spreadsheet', 'Ten years in the warehouse'];
const cvAgain: Task = {
  ...cvPractice,
  id: 'cv.again',
  title: 'A CV for the evening course',
  competences: ['3.1', '3.2'],
  from: 'tomas',
  ask: 'I want to do an evening course, and the school asks for a CV. Mine is in Documents. Please make a list with points out of my three skills. Take out the line about my family. Correct what is wrong, and give me a PDF.',
  start(pc) {
    put(
      pc,
      `${TOMAS}.docx`,
      wordDoc(docOf([para('Tomas Reiter', 'title'), para('Millbrook, tomas@lumenbakery.example'), para('Married, two children, born on 1 March'), para('Work', 'h1'), para(`Since 2016: ${COMPANY.name}, warehosue`), para('Skills', 'h1'), ...SKILLS_OF_TOMAS.map((s) => para(s))])),
      '2027-04-12T21:30:00',
    );
  },
  goal: (pc) =>
    cvVerdict(pc, `${TOMAS}.docx`, 'Tomas Reiter', 'The CV is short, correct and easy to read.', ['Work', 'Skills'], (doc) => {
      if (/married|children/i.test(textOf(doc))) return 'The line about the family is still there. A school does not need it to decide.';
      const missing = SKILLS_OF_TOMAS.find((s) => !line(doc, s));
      if (missing) return `The skill "${missing}" is missing. Press Ctrl+Z until it is back.`;
      const plain = SKILLS_OF_TOMAS.find((s) => !line(doc, s)?.list);
      return plain ? `"${plain}" has no point in front of it. Select all three skills and click Bullets.` : null;
    }),
  guide: [
    ...inDocuments('CV Tomas Reiter.docx'),
    select('line:3', 'Married, two children, born on 1 March', 'Select the line about the family.', picked),
    press('Delete', 'Press Delete.', (pc) => !text(pc).includes('Married')),
    click('editor', 'Click Editor.', (pc) => wordOpen(pc)?.panel === 'editor'),
    click('fix:warehouse', 'Click the right word.', (pc) => text(pc).includes('warehouse')),
    ...SKILLS_OF_TOMAS.flatMap((s, i) => [click(`line:${7 + i}`, `Click "${s}".`, cursorIn(7 + i)), click('bullets', 'Click Bullets.', (pc) => Boolean(line(wordOpen(pc)?.doc, s)?.list))]),
    ...exportPdf(`${TOMAS}.pdf`),
  ],
  other: [
    ...openRoute('CV Tomas Reiter.docx'), go.right('typo:warehosue'), go.click('menu:warehouse'), go.select('word-page', SKILLS_OF_TOMAS.join('')), go.click('bullets'), go.select('line:3', 'Married, two children, born on 1 March'), go.press('Backspace'), ...pdfRoute,
  ],
  wrong: { act: [...openRoute('CV Tomas Reiter.docx'), go.right('typo:warehosue'), go.click('menu:warehouse'), go.select('line:3', 'Married, two children, born on 1 March'), go.press('Delete'), ...pdfRoute], expect: 'no point in front' },
  hints: { question: 'What does the school need to know, and what not?', area: 'The button Bullets is on the tab Home, in the group Paragraph.' },
  reply: 'They took me. Every Tuesday from May. Thank you.',
  keep: `${TOMAS}.pdf`,
};

export const WORD_SKILLS: Skill[] = [
  {
    id: 'letter',
    day: 4,
    title: 'Make a letter easy to read',
    minutes: 15,
    competences: ['3.1', '3.2', '2.4'],
    can: 'give a document a title and headings, and correct its spelling',
    lesson: [
      {
        title: 'Styles, not big letters',
        text: [
          'People do not read a page from the top to the bottom. They look for the part that they need. Headings show them the way.',
          'You could make a line large and bold. It is better to use a [[style]]: Title, Heading 1, Normal.',
          'Click into the line and choose a style. You do not have to select the text. All headings then look the same, and the program can make a table of contents from them.',
        ],
        keys: [{ keys: 'Ctrl + Alt + 1', does: 'Heading 1' }],
      },
      {
        title: 'The red line',
        text: [
          'A red line under a word means: the program does not know this word. Click the word with the right mouse button and choose the right one, or open the Editor on the tab Home.',
          'The check knows words. It does not know facts. A wrong name, a wrong date and a wrong price get no red line. So read the text once yourself.',
          'Did somebody write a comment on your text? Change what they ask for. Then click Resolve.',
        ],
        keys: [{ keys: 'F7', does: 'open the spelling check' }, { keys: 'Ctrl + S', does: 'save' }],
      },
    ],
    questions: [
      {
        id: 'q-letter-1',
        competence: '3.1',
        ask: 'A line is bold and large, but it has the style Normal. What is missing?',
        options: [
          { text: 'Nothing. A heading is a line with large letters.', because: 'It looks like a heading, but the program does not know that it is one. A table of contents leaves it out.' },
          { text: 'The style Heading 1. Then the program knows that it is a heading.', right: true, because: 'Headings with a style look the same everywhere, and the program can list them.' },
          { text: 'Red letters.', because: 'Colour does not make a heading. Many people do not see the difference between red and black.' },
        ],
      },
      {
        id: 'q-letter-2',
        competence: '3.2',
        ask: 'The spelling check finds no mistakes in your letter. What do you do next?',
        options: [
          { text: 'Send it. The check has read everything.', because: 'The check does not see a wrong name, date or price.' },
          { text: 'Read it once yourself, above all the names and numbers.', right: true, because: 'These mistakes cost the most, and only you can see them.' },
          { text: 'Run the check three more times.', because: 'It finds the same every time.' },
        ],
      },
    ],
    practice: letterPractice,
    alone: letterAlone,
    again: letterAgain,
  },
  {
    id: 'pdf',
    day: 4,
    title: 'Table, older version, PDF',
    minutes: 17,
    competences: ['3.1', '3.2', '1.3', '2.2', '2.4'],
    can: 'make a table, bring back an older version and save a PDF',
    lesson: [
      {
        title: 'Word file or PDF?',
        text: [
          'Send the Word file when the other person should change the text. Send a [[PDF]] when they should only read or print it. A PDF looks the same on every phone and PC.',
          'You make it from the finished document: File, Export, "Create PDF/XPS".',
          'The PDF is a copy. When you change the document later, make a new PDF.',
        ],
      },
      {
        title: 'Tables, pages and versions',
        text: [
          'Two or three things about many people or products? Make a table: tab Insert, Table. Tab takes you to the next box. In the last box, Tab makes a new row.',
          'A new page begins with Ctrl and Enter. Do not press Enter twenty times. One new line above, and everything moves.',
          'Did somebody delete a part? Click File and look at the older [[version|versions]]. In the real program they are there when the file is in OneDrive or SharePoint.',
        ],
        keys: [{ keys: 'Ctrl + Enter', does: 'new page' }, { keys: 'Tab', does: 'next box of the table' }],
      },
    ],
    questions: [
      {
        id: 'q-pdf-1',
        competence: '2.2',
        ask: 'You send your CV to an employer. Which file do you send?',
        options: [
          { text: 'The Word file, because it is easy to change.', because: 'The employer should not change it. On another PC the lines may also move.' },
          { text: 'A PDF with your name in the file name.', right: true, because: 'It looks the same everywhere, and the employer finds it again among many others.' },
          { text: 'A photo of the screen.', because: 'Nobody can search in it or print it well.' },
        ],
      },
      {
        id: 'q-pdf-2',
        competence: '2.4',
        ask: 'A colleague deleted half of a shared document by mistake. What is the fastest way back?',
        options: [
          { text: 'Type the missing part again from memory.', because: 'This takes long, and you will forget something.' },
          { text: 'Open the version history and restore the last complete version.', right: true, because: 'Look at the version first. Then restore it.' },
          { text: 'Look in the Recycle Bin.', because: 'Only whole files go there. The file is not deleted, only a part of its text.' },
        ],
      },
    ],
    practice: pdfPractice,
    alone: pdfAlone,
    again: pdfAgain,
  },
];

export const CV_SKILL: Skill = {
  id: 'cv',
  day: 4,
  title: 'A CV that helps you',
  minutes: 18,
  competences: ['3.1', '3.2', '2.6'],
  can: 'make a CV that is clear, correct and not too private',
  lesson: [
    {
      title: 'One page, newest first',
      text: [
        'An employer looks at a [[CV]] for less than a minute. Help them to find three things: what you do now, what you can do, and how to reach you.',
        'Begin with your name, your town, your phone and your email. Then come the headings: Work, Skills, School.',
        'Under Work, the newest job is at the top. Write the years, the company and what you did there. "Packed 60 orders a day" says more than "hard-working".',
      ],
    },
    {
      title: 'What stays out',
      text: [
        'A CV goes to people whom you do not know. Leave out your passport number, your bank, your religion and your family. Your full street address is not needed either.',
        'In some countries a photo or a date of birth is usual, in others it is not. Look at the website of the public job service of the country where you want to work.',
        'Send a PDF. Put your name in the file name.',
      ],
    },
  ],
  questions: [
    {
      id: 'q-cv-1',
      competence: '3.1',
      ask: 'Which sentence helps you more in a CV?',
      options: [
        { text: 'I am motivated and a team player.', because: 'Everybody writes this. The employer learns nothing about you.' },
        { text: 'Packed and checked 60 orders a day in a team of four.', right: true, because: 'It says what you did and how much. That is easy to believe and easy to ask about.' },
        { text: 'I did many different things.', because: 'The employer cannot guess which ones.' },
      ],
    },
    {
      id: 'q-cv-2',
      competence: '2.6',
      ask: 'A job advert online asks you to send your CV with a copy of your passport and your bank details "to speed things up". What do you do?',
      options: [
        { text: 'Send everything, because the job sounds good.', because: 'With these papers somebody can open accounts in your name.' },
        { text: 'Send only the CV, and find out first if the company is real.', right: true, because: 'A real employer needs such papers only after you have the job. Asking for them at the start is a typical trick.' },
        { text: 'Send the passport, but not the bank details.', because: 'A copy of your passport alone is already enough for a lot of harm.' },
      ],
    },
  ],
  practice: cvPractice,
  alone: cvAlone,
  again: cvAgain,
};
