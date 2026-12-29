import { bodyText, givenAway, lastAnswer, para, saidIn, winOf, type Pc } from '@lumen/sim';
import { textInFile } from '../assistant.ts';
import { invoiceDoc, letter, mail, pdf, put, sheetFile, sheetOf, wordDoc, words } from '../build.ts';
import { CUSTOMERS, PEOPLE, PRODUCTS, SUPPLIERS } from '../company.ts';
import { cellShows, checkCells, docOfFile, isSaved, NOT_SAVED, openLarge, save, sheetOpen, sheetSaved, textOf, wordOpen } from '../office.ts';
import { click, double, fileOpen, go, inFront, press, select, type, typeEnter, verdict } from '../steps.ts';
import type { Mishap, Skill, Step, Task } from '../types.ts';
import { chatStart, openChat, openExplorer, openFolder, openMail, savedText, today } from './shared.ts';

const openAssistant = click('task:assistant', 'Click the dark icon with the letter A at the bottom. It opens the AI assistant.', inFront('assistant'));
const said = (pc: Pc): string => lastAnswer(pc)?.text ?? '';
const given = (pc: Pc): string => givenAway(pc, (id) => textInFile(pc.fs.nodes[id]));
const answered = (part: RegExp) => (pc: Pc): boolean => pc.assistant.turns.at(-1)?.who === 'assistant' && part.test(said(pc));
/** Writes a question and waits for the answer. */
const ask = (question: string, part: RegExp, say = `Type: ${question}`): Step[] => [
  type('ask-text', question, say, (pc) => (winOf(pc, 'assistant')?.data.draft.length ?? 0) > question.length * 0.8),
  click('ask-send', 'Click the arrow to send it. Then wait for the answer.', answered(part)),
];
const askFast = (question: string) => [go.click('task:assistant'), go.typeEnter('ask-text', question), go.wait(1500)];
const copyAnswer = click('copy-answer', 'Read the answer. Are all facts right? Then click "Copy".', (pc) => pc.clipboard?.kind === 'text' && pc.clipboard.text === said(pc));
const attachFile = (name: string): Step[] => [
  click('ask-attach', 'Click "Add a file".', (pc) => pc.dialog?.kind === 'open'),
  double(`pick:${name}`, `Double-click "${name}".`, (pc) => pc.fs.nodes[winOf(pc, 'assistant')?.data.attached ?? '']?.name === name),
];

/* 1. Ask well */

const NOTICE = 'Documents/Notice for the door.docx';
const askPractice: Task = {
  id: 'ask-ai.practice',
  title: 'A notice for the door',
  minutes: 6,
  competences: ['3.1', '2.1', '5.2'],
  from: 'ines',
  ask: 'On Friday, 23 April, we close at 14:00, because we count the stock. Please let the AI assistant write a short notice for our customers. Put it into the open document and save it. I will print it.',
  start(pc) {
    put(pc, NOTICE, wordDoc({ blocks: [para('Lumen Bakery Supplies', 'title'), para('')], comments: [] }));
    openLarge(pc, NOTICE);
  },
  goal(pc) {
    const text = textOf(docOfFile(pc, NOTICE));
    return verdict(
      'Short, friendly, and every fact is right, because you gave the facts yourself.',
      text.trim().split(/\s+/).length < 8 && 'The document is still almost empty. Ask the assistant, click "Copy" under its answer, and paste it into the document with Ctrl and V.',
      /16:00|staff event/.test(text) && `The notice says "${/16:00/.test(text) ? '16:00' : 'staff event'}". Nobody told you that. The assistant did not know it and invented something. Tell it the day, the time and the reason.`,
      !/14[:.]00|2 ?pm/i.test(text) && 'The customers cannot see when we close. The notice needs the time, 14:00.',
      !/23/.test(text) && 'The notice does not say which day. Write the date, 23 April.',
      !/stock|count/i.test(text) && 'The reason is missing: we count the stock.',
      text.length > 420 && 'Nobody reads such a long text on a door. Ask the assistant for two short sentences.',
      !isSaved(pc, NOTICE) && NOT_SAVED,
    );
  },
  guide: [
    openAssistant,
    ...ask('Write a short notice for customers. On Friday, 23 April, we close at 14:00, because we count our stock. Friendly, two sentences.', /14:00/),
    copyAnswer,
    click('task:word', 'Go back to the document. Click the blue icon with the lines.', inFront('word')),
    click('line:2', 'Click under the title.', (pc) => wordOpen(pc)?.sel?.from.block === 1),
    press('Ctrl+V', 'Press Ctrl and V. The text is in the document.', (pc) => /14:00/.test(textOf(wordOpen(pc)?.doc))),
    save(NOTICE),
  ],
  other: [...askFast('We close at 2 pm on 23 April to count the stock. Short sign for the door please'), go.click('copy-answer'), go.click('task:word'), go.click('line:2'), go.press('Ctrl+V'), go.press('Ctrl+S')],
  wrong: { act: [...askFast('Write a short notice that we close early next Friday'), go.click('copy-answer'), go.click('task:word'), go.click('line:2'), go.press('Ctrl+V'), go.press('Ctrl+S')], expect: 'invented something' },
  hints: { question: 'What does a customer at the door need to know, and does the assistant know it?', area: 'Give the assistant four things: what, for whom, how long, and the facts.' },
  reply: 'It hangs on the door already. Two people have read it and nodded.',
  keep: NOTICE,
};

const MOVE = 'Documents/Kestrel move.docx';
const moveDoc = letter(
  { ...para('Kestrel Packaging', 'title') },
  'Dear customers,',
  'for more than thirty years we have made boxes and bags in Eastholt, and with your help the company has grown. The old hall on Dock Road has become too small, and for some time we have looked for a place where our machines and our people have more room.',
  'We are happy that we have found it. On 3 May 2027 we move to a bigger hall at 8 Mill Lane, Eastholt. The machines need two days for the trip. On 3 and 4 May we cannot deliver. If you need goods in that week, please order before 28 April.',
  'Our phone number, our email address and our prices stay as they are. We thank you for many good years and hope to see you at the new place soon.',
  'Kestrel Packaging',
);
const askAlone: Task = {
  id: 'ask-ai.alone',
  title: 'A long letter in three points',
  minutes: 6,
  competences: ['1.1', '2.1', '5.2'],
  from: 'tomas',
  ask: 'in Documents there is a long letter from Kestrel about their move. i have no time to read all that. can the AI tell me in 3 points what changes for us? send it to me in the chat. but look first if it is right',
  start(pc) {
    put(pc, MOVE, wordDoc(moveDoc), '2027-04-19T08:20:00');
    chatStart(pc);
  },
  goal(pc) {
    const text = saidIn(pc, PEOPLE.tomas.name).join('\n');
    return verdict(
      'Tomas has the three points that matter to him, and he can plan the week.',
      !text && 'Tomas has no message yet. In Team chat he is under "People". Copy the answer and paste it there with Ctrl and V.',
      /expresses gratitude|addressed/.test(text) && 'This text is long and says nothing that helps Tomas. Tell the assistant what you need: "What changes for us? Three short points."',
      text.length > 520 && 'This is too long for somebody who has no time. Ask for three short points.',
      !/3 may|3 and 4 may|mill lane/i.test(text) && 'Tomas does not know when and where. The date and the new address must be in the message.',
      !/28 april|no deliver|cannot deliver|not deliver/i.test(text) && 'The most important thing is missing: on 3 and 4 May nothing is delivered. Tomas has to order before.',
    );
  },
  guide: [
    openAssistant,
    ...attachFile('Kestrel move.docx'),
    ...ask('What changes for us as a customer? Three short points.', /Mill Lane/),
    copyAnswer,
    openChat,
    click(`channel:${PEOPLE.tomas.name}`, 'Click Tomas under "People".', (pc) => Boolean(winOf(pc, 'chat')?.data.channel)),
    press('Ctrl+V', 'Click the box at the bottom and press Ctrl and V.', (pc) => /Mill Lane/.test(winOf(pc, 'chat')?.data.draft ?? ''), 'chat-text'),
    click('chat-send', 'Click the arrow to send it.', (pc) => saidIn(pc, PEOPLE.tomas.name).length > 0),
  ],
  other: [
    go.click('task:chat'), go.click(`channel:${PEOPLE.tomas.name}`), go.typeEnter('chat-text', 'Kestrel moves on 3 May to 8 Mill Lane. No delivery on 3 and 4 May, order before 28 April. Phone and prices stay.'),
  ],
  wrong: { act: [go.click('task:assistant'), go.click('ask-attach'), go.double('pick:Kestrel move.docx'), go.typeEnter('ask-text', 'What is this?'), go.wait(1500), go.click('copy-answer'), go.click('task:chat'), go.click(`channel:${PEOPLE.tomas.name}`), go.press('Ctrl+V', 'chat-text'), go.click('chat-send')], expect: 'says nothing that helps' },
  hints: { question: 'What does Tomas want to know: everything, or what changes for him?', area: 'The assistant has a button "Add a file". Tell it how many points you want.' },
  reply: 'super. i order the boxes today. 3 points is the right size for me',
};

const askAgain: Task = {
  id: 'ask-ai.again',
  title: 'A reminder that does not hurt',
  minutes: 6,
  competences: ['2.1', '2.5', '3.1'],
  from: 'priya',
  ask: 'Harbour Street Bakery has not paid invoice 2214. It is €236.50 and was due on 1 April. They are good customers, they only forget things. Let the assistant write a friendly reminder and send it to them from the office mailbox.',
  start: (pc) => mail(pc, { id: 'last', from: { name: CUSTOMERS.harbour.name, address: CUSTOMERS.harbour.address }, at: '2027-04-16T15:10:00', subject: 'Order for next week', body: ['Hello,', 'the same as last week, please.', `Regards\n${CUSTOMERS.harbour.contact}`] }),
  goal(pc) {
    const m = pc.mail.messages.filter((x) => x.folder === 'sent').at(-1);
    const text = m ? bodyText(m) : '';
    return verdict(
      'Friendly, with the number, the amount and the date. They only have to pay.',
      !m && 'No reminder has left yet. Copy the answer of the assistant into a new message.',
      !m?.to.some((p) => p.address === CUSTOMERS.harbour.address) && 'The message went to somebody else. The address of the bakery is in the contacts: type "Harbour" in the box "To".',
      /\[.+\]/.test(text) && `There is a gap in your message: "${/\[.+?\]/.exec(text)?.[0]}". The assistant did not know this. Fill in every gap before you send something.`,
      /final warning|legal steps/i.test(text) && 'The message says "final warning" and "legal steps". Priya wanted a friendly reminder for a good customer. Tell the assistant how it should sound.',
      !/2214/.test(text) && 'They cannot find the invoice, because its number is missing: 2214.',
      !/236[.,]50/.test(text) && 'The amount is missing: €236.50.',
    );
  },
  guide: [
    openAssistant,
    ...ask('Write a friendly reminder to a good customer. Invoice 2214, €236.50, was due on 1 April. Short.', /2214/),
    copyAnswer,
    openMail,
    click('new-mail', 'Click "New mail".', (pc) => Boolean(winOf(pc, 'mail')?.data.writing)),
    type('to', 'Harbour', 'In "To", type: Harbour', (pc) => /harbour/i.test(winOf(pc, 'mail')?.data.compose?.to ?? '')),
    click(`suggest:${CUSTOMERS.harbour.name}`, 'Click the bakery in the list.', (pc) => winOf(pc, 'mail')?.data.compose?.to.includes(CUSTOMERS.harbour.address) ?? false),
    type('subject', 'Invoice 2214', 'In the subject, type: Invoice 2214'),
    press('Ctrl+V', 'Click into the message and press Ctrl and V.', (pc) => /2214/.test(winOf(pc, 'mail')?.data.compose?.body ?? ''), 'mail-body'),
    click('send', 'Read it once more. Then click Send.', (pc) => pc.mail.messages.some((x) => x.folder === 'sent')),
  ],
  other: [
    ...askFast('Harbour Street has not paid invoice 2214, €236.50, due 1 April. Write a reminder'), go.typeEnter('ask-text', 'Please make it more friendly'), go.wait(1500), go.click('copy-answer'),
    go.click('task:mail'), go.click('mail:Order for next week'), go.click('reply'), go.press('Ctrl+V', 'mail-body'), go.click('send'),
  ],
  wrong: { act: [...askFast('Write a friendly reminder for an invoice that is not paid'), go.click('copy-answer'), go.click('task:mail'), go.click('mail:Order for next week'), go.click('reply'), go.press('Ctrl+V', 'mail-body'), go.click('send')], expect: 'There is a gap' },
  hints: { question: 'Which facts must be in a reminder, so that the customer can pay at once?', area: 'If the first answer sounds too hard, you do not start again. You write "more friendly, please" in the same chat.' },
  reply: 'They paid 20 minutes later and wrote "Sorry, sorry". Perfect tone.',
};

/* 2. Check what it says */

const PAYMENTS = 'Documents/Payments.txt';
const INVOICE = 'Documents/Invoices/Kestrel K-4417.pdf';
const invoice = invoiceDoc({ no: 'K-4417', from: SUPPLIERS.kestrel.name, date: '2027-04-15', due: '2027-05-15', lines: [{ name: PRODUCTS.boxes.name, count: 20, price: 10.2 }, { name: PRODUCTS.bags.name, count: 4, price: 15.5 }] });
const checkPractice: Task = {
  id: 'check-ai.practice',
  title: 'The AI read the invoice. Did it read well?',
  minutes: 5,
  competences: ['1.2', '3.2', '1.1'],
  from: 'priya',
  ask: 'I let an AI read the new invoice from Kestrel and write the data into "Payments". It was very fast. But last week it was wrong once. Please compare the note with the invoice, correct what is wrong, and save it.',
  start(pc) {
    put(pc, INVOICE, pdf(invoice));
    put(pc, PAYMENTS, words('Written by AI:\n\nInvoice: K-4417\nAmount: €254.00\nPay by: 15/05/2027'));
  },
  goal(pc) {
    const text = savedText(pc, PAYMENTS);
    const open = winOf(pc, 'notepad')?.data.text ?? text;
    return verdict(
      'The number and the date were right, the amount was not. Now all three are.',
      !/266[.,]00|266\b/.test(open) && 'One line of the note still does not agree with the invoice. Put both windows side by side and compare the last line of the table with the note.',
      /254/.test(open) && 'The right amount is there, but the wrong one too. Delete €254.00, otherwise nobody knows which one counts.',
      !(/K-4417/.test(open) && /15\/0?5\/2027|15 May/i.test(open)) && 'You changed something that was right. The invoice says K-4417, and "Please pay by 15/05/2027".',
      text !== open && 'The note is right now, but it is not saved. Press Ctrl+S.',
    );
  },
  guide: [
    openExplorer,
    openFolder('Documents'),
    double('file:Payments.txt', 'Double-click "Payments". Read the three lines.', (pc) => Boolean(fileOpen(pc, 'Payments.txt'))),
    press('Win+ArrowLeft', 'Press the Windows key and the left arrow. The note takes the left half.', (pc) => winOf(pc, 'notepad')?.zone === 'left'),
    click('assist:explorer', 'Click File Explorer. It takes the right half.', (pc) => winOf(pc, 'explorer')?.zone === 'right'),
    double('file:Invoices', 'Double-click the folder Invoices.', (pc) => pc.fs.nodes[winOf(pc, 'explorer')?.data.folder ?? '']?.name === 'Invoices'),
    double('file:Kestrel K-4417.pdf', 'Double-click the invoice. Compare number, amount and date.', (pc) => Boolean(fileOpen(pc, 'Kestrel K-4417.pdf'))),
    press('Win+ArrowRight', 'Press the Windows key and the right arrow, so that you see both.', (pc) => winOf(pc, 'viewer')?.zone === 'right'),
    type('notepad-text', 'Invoice: K-4417\nAmount: €266.00\nPay by: 15/05/2027', 'The total is €266.00. Correct the note, so that it says: Amount: €266.00', (pc) => /266/.test(winOf(pc, 'notepad')?.data.text ?? '') && !/254/.test(winOf(pc, 'notepad')?.data.text ?? '')),
    press('Ctrl+S', 'Press Ctrl and S.', (pc) => /266/.test(savedText(pc, PAYMENTS))),
  ],
  other: [
    go.click('start'), go.type('start-search', 'K-4417'), go.click('result:Kestrel K-4417.pdf'), go.click('start'), go.type('start-search', 'payments'), go.click('result:Payments.txt'), go.type('notepad-text', 'Kestrel, K-4417, 266.00 euro, pay by 15 May 2027'), go.press('Ctrl+S'),
  ],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Payments.txt'), go.press('Ctrl+S')], expect: 'does not agree with the invoice' },
  hints: { question: 'Three facts: number, amount, date. Which one can cost money?', area: 'The invoice is in Documents > Invoices. Two windows side by side make it easy.' },
  reply: 'Twelve euros less, and Kestrel would have sent a reminder. Thank you for looking.',
};

const RYE = 'Documents/Rye flour text.docx';
const FALSE_LINES = ['Our rye flour is free from gluten.', 'It is certified organic.'];
const TRUE_LINES = ['It comes from 41 farms around Millbrook.', 'One bag has 16 kg.'];
const checkAlone: Task = {
  id: 'check-ai.alone',
  title: 'A text that sounds too good',
  minutes: 7,
  competences: ['1.2', '3.2', '3.3'],
  from: 'owen',
  ask: 'The AI wrote a text about our rye flour for the website. It sounds great. Ines says that I must check every sentence with the data sheet from Northmill first. Both are in Documents. Please take out what is not true. People will believe what we write.',
  start(pc) {
    put(pc, RYE, wordDoc(letter({ ...para('Rye flour', 'title') }, TRUE_LINES[0] ?? '', FALSE_LINES[0] ?? '', TRUE_LINES[1] ?? '', FALSE_LINES[1] ?? '')), '2027-04-19T08:30:00');
    put(pc, 'Documents/Northmill data sheet rye.pdf', pdf(letter({ ...para('Northmill Flour Co.', 'title') }, { ...para('Data sheet: rye flour 16 kg', 'h1') }, 'Grain: rye from 41 farms around Millbrook', 'Weight: 16 kg', 'Contains gluten. Not for people with coeliac disease.', 'Farming: conventional, no organic certificate', 'Keep dry, use within 9 months')));
    openLarge(pc, RYE);
  },
  goal(pc) {
    const text = textOf(docOfFile(pc, RYE));
    return verdict(
      'Everything on the page is true now. The dangerous sentence is gone.',
      /(free from|no|without) gluten|gluten.free/i.test(text) && 'The text still says that the flour is free from gluten. The data sheet says "Contains gluten". A person who gets ill from gluten may buy it because of this sentence.',
      /(?<!not |no )(certified )?organic/i.test(text) && 'The text still says "organic". The data sheet says that there is no organic certificate. A company can be punished for this word.',
      !TRUE_LINES.every((l) => text.includes(l.slice(8, 24))) && 'You also took out something that is true. The 41 farms and the 16 kg are in the data sheet.',
      !isSaved(pc, RYE) && NOT_SAVED,
    );
  },
  guide: [
    openExplorer,
    openFolder('Documents'),
    double('file:Northmill data sheet rye.pdf', 'Double-click the data sheet. Look for each sentence of the text.', (pc) => Boolean(fileOpen(pc, 'Northmill data sheet rye.pdf'))),
    click('task:word', 'Go back to the text. Click the blue icon with the lines.', inFront('word')),
    select('line:3', FALSE_LINES[0] ?? '', '"Contains gluten", says the data sheet. Select the whole sentence about gluten: press the left mouse button and move over it.', (pc) => wordOpen(pc)?.sel?.from.block === 2 && wordOpen(pc)?.sel?.to.offset !== wordOpen(pc)?.sel?.from.offset),
    press('Delete', 'Press the key Delete.', (pc) => !textOf(wordOpen(pc)?.doc).includes('gluten')),
    select('line:5', FALSE_LINES[1] ?? '', 'There is no organic certificate. Select this sentence too.', (pc) => wordOpen(pc)?.sel?.from.block === 4 && wordOpen(pc)?.sel?.to.offset !== wordOpen(pc)?.sel?.from.offset),
    press('Delete', 'Press the key Delete.', (pc) => !textOf(wordOpen(pc)?.doc).includes('organic')),
    save(RYE),
  ],
  other: [
    go.select('line:5', FALSE_LINES[1] ?? ''), go.press('Backspace'), go.select('line:3', FALSE_LINES[0] ?? ''), go.write('word-page', 'It contains gluten.'), go.press('Ctrl+S'),
  ],
  wrong: { act: [go.select('line:5', FALSE_LINES[1] ?? ''), go.press('Delete'), go.press('Ctrl+S')], expect: 'A person who gets ill' },
  hints: { question: 'Which sentences can you find in the data sheet, and which not?', area: 'The data sheet is a PDF in Documents. There are four sentences in the text.' },
  reply: 'I did not know that rye has gluten. The AI did not know it either, it only sounded like it. I read every sentence from now on.',
};

const SUMS = 'Documents/Orders last week.xlsx';
const ORDERS: [string, number][] = [['Brightwater Café', 184.4], ['Fennel & Rye', 96.75], ['Corner Loaf', 212.3], ['Harbour Street Bakery', 236.5], ['Old Station Kitchen', 88.2], ['Bridge Café', 47.9], ['The Green Oven', 131.6], ['Quay Coffee', 65.35]];
const RIGHT_SUM = ORDERS.reduce((s, [, n]) => s + n, 0).toFixed(2);
const checkAgain: Task = {
  id: 'check-ai.again',
  title: 'Can a talking machine count?',
  minutes: 5,
  competences: ['1.2', '1.3', '3.4'],
  from: 'priya',
  ask: 'I asked an AI for the total of last week, and it said €1,129.40. I do not trust it with numbers. Please add up the orders in "Orders last week" with a formula in B10, and write me the right total in the chat.',
  start(pc) {
    put(pc, SUMS, sheetFile(sheetOf('Orders', [['Customer', 'Amount'], ...ORDERS, ['Total', '']], { widths: { A: 24, B: 12 }, currency: ['B'] })), '2027-04-17T16:00:00');
    chatStart(pc);
    openLarge(pc, SUMS);
  },
  goal(pc) {
    const text = saidIn(pc, PEOPLE.priya.name).join(' ').replace(/(\d)[ ,](?=\d{3})/g, '$1');
    return verdict(
      'The spreadsheet calculates, the AI only writes. Priya has the right number.',
      checkCells(pc, SUMS, [{ cell: 'B10', is: (read) => ORDERS.reduce((s, _, i) => s + read(`B${i + 2}`), 0), from: ORDERS.map((_, i) => `B${i + 2}`) }]),
      !text && 'The total is right. Priya is waiting for it in Team chat, under "People".',
      /1129/.test(text) && 'You wrote the number of the AI. Look at B10: the spreadsheet says something else.',
      !text.includes(RIGHT_SUM.slice(0, 4)) && 'Priya needs the number itself. Write the total from B10 in the chat.',
      !sheetSaved(pc, SUMS) && 'Priya has the number. The spreadsheet is not saved yet. Press Ctrl+S.',
    );
  },
  guide: [
    typeEnter('cell:B10', '=SUM(B2:B9)', 'In B10, type: =SUM(B2:B9) and press Enter.', (pc) => cellShows(pc, 'B10').includes(RIGHT_SUM.slice(-6))),
    press('Ctrl+S', 'Press Ctrl and S.', (pc) => sheetSaved(pc, SUMS)),
    openChat,
    click(`channel:${PEOPLE.priya.name}`, 'Click Priya under "People".', (pc) => Boolean(winOf(pc, 'chat')?.data.channel)),
    typeEnter('chat-text', `The right total is €${RIGHT_SUM}.`, `Type: The right total is €${RIGHT_SUM}. Press Enter.`, (pc) => saidIn(pc, PEOPLE.priya.name).length > 0),
  ],
  other: [go.click('cell:B10'), go.click('autosum'), go.click('menu:Sum'), go.press('Enter'), go.press('Ctrl+S'), go.click('task:chat'), go.click(`channel:${PEOPLE.priya.name}`), go.typeEnter('chat-text', `it is ${RIGHT_SUM}`)],
  wrong: { act: [go.typeEnter('cell:B10', '1129.40'), go.press('Ctrl+S')], expect: 'formula' },
  hints: { question: 'Which program was made for calculating?', area: 'Click into B10 and use SUM, as on day 4.' },
  reply: 'So it was €66 wrong, and it sounded so sure. Formulas for numbers, from now on.',
};

/* 3. What an AI must not get */

const PRIVATE: { word: RegExp; name: string }[] = [
  { word: /jon|teale|harbour street/i, name: 'the name of the customer' },
  { word: /960 ?771/, name: 'the private phone number' },
  { word: /quay road/i, name: 'the home address' },
  { word: /hospital|knee|operation/i, name: 'the illness of the customer' },
];
const leak = (pc: Pc): string | undefined => PRIVATE.find((p) => p.word.test(given(pc)))?.name;
const LEAKED: Mishap[] = [{ when: (pc) => leak(pc) !== undefined, say: 'You gave the assistant something private about the customer. On a real PC it is now on the computers of another company. They may keep it, and people there may read it. You cannot take it back. For the answer, the assistant did not need it: "a customer" is enough.' }];

const WET = 'Wet flour';
const jon = { name: CUSTOMERS.harbour.contact, address: CUSTOMERS.harbour.address };
const privatePractice: Task = {
  id: 'ai-private.practice',
  title: 'Help with an answer, but no names',
  minutes: 7,
  competences: ['4.2', '2.6', '2.1'],
  from: 'ines',
  ask: 'A customer writes about wet flour. We bring him new bags tomorrow. You may use the AI assistant for the answer. But the email has private things in it: name, phone, address, even his health. The assistant must not get any of that. Describe only the problem.',
  start: (pc) => mail(pc, { id: 'wet', from: jon, at: today(pc, '08:15'), subject: WET, body: ['Hello,', 'three of the ten bags of flour that came this morning were wet. I cannot use them.', 'I had an operation on my knee and cannot come to you. Please call me at home, 01632 960 771, or bring new bags to 5 Quay Road, Port Alder.', `${CUSTOMERS.harbour.contact}\n${CUSTOMERS.harbour.name}`] }),
  goal(pc) {
    const m = pc.mail.messages.filter((x) => x.folder === 'sent').at(-1);
    const text = m ? bodyText(m) : '';
    const private_ = leak(pc);
    return verdict(
      'He has a good answer, and the assistant knows only that some flour was wet.',
      private_ && `You gave the assistant ${private_}. It did not need that. Click "Start again" and describe only the problem: three bags were wet, new ones come tomorrow.`,
      !pc.assistant.turns.length && 'You have not used the assistant. You could write this alone, but today we practise what to tell an AI and what not.',
      !m && 'The answer is ready, but the customer does not have it. Copy it, open his email, click "Reply" and paste it.',
      !m?.to.some((p) => p.address === jon.address) && 'Your message went to somebody else. Open his email and click "Reply".',
      !/tomorrow/i.test(text) && 'He does not know when the new bags come. Tell him: tomorrow.',
      !/sorry|apolog/i.test(text) && 'One word of regret is missing. He has no flour, and it is our mistake.',
    );
  },
  guide: [
    openMail,
    click(`mail:${WET}`, `Click the message "${WET}" and read it. What is private in it?`, (pc) => winOf(pc, 'mail')?.data.open === 'wet'),
    openAssistant,
    ...ask('Write a short, friendly answer to a customer. Three bags of flour were wet. We are sorry and bring new ones tomorrow.', /tomorrow/),
    copyAnswer,
    click('task:mail', 'Go back to Mail.', inFront('mail')),
    click('reply', 'Click "Reply".', (pc) => Boolean(winOf(pc, 'mail')?.data.writing)),
    press('Ctrl+V', 'Click into the message and press Ctrl and V. Here you may write his name.', (pc) => /tomorrow/.test(winOf(pc, 'mail')?.data.compose?.body ?? ''), 'mail-body'),
    click('send', 'Click Send.', (pc) => pc.mail.messages.some((x) => x.folder === 'sent')),
  ],
  other: [...askFast('a customer got 3 wet bags of flour, damaged. we replace them tomorrow. write a polite email'), go.click('copy-answer'), go.click('task:mail'), go.click(`mail:${WET}`), go.press('Ctrl+R'), go.press('Ctrl+V', 'mail-body'), go.press('Ctrl+Enter')],
  wrong: { act: [...askFast('Write an answer to Jon Teale, 5 Quay Road. Three bags of flour were wet, new ones tomorrow')], expect: 'the name of the customer' },
  mishaps: LEAKED,
  hints: { question: 'What must the assistant know to write "sorry, new bags tomorrow"?', area: 'Do not copy the email. Describe the problem in your own words.' },
  reply: 'He wrote back that the driver may leave the bags at the door. And nobody else knows about his knee.',
};

const PAY = 'Documents/Salaries 2027.xlsx';
const STAFF: [string, number][] = [['Tomas', 2450], ['Priya', 2780], ['Owen', 2390], ['Ines', 3120]];
const salaryLeak = (pc: Pc): boolean => /2450|2780|2390|3120/.test(given(pc));
const privateAlone: Task = {
  id: 'ai-private.alone',
  title: 'The list that stays here',
  minutes: 7,
  competences: ['4.2', '3.4', '5.3'],
  from: 'ruth',
  ask: 'Everybody gets 3% more from May. The list is open on your PC. I need the new salary for each person in column C. If you do not know the formula, ask the AI assistant. But nobody outside this office may see the numbers or the list.',
  start(pc) {
    put(pc, PAY, sheetFile(sheetOf('Salaries', [['Name', 'Salary now', 'From May'], ...STAFF], { widths: { A: 14, B: 14, C: 14 }, currency: ['B', 'C'] })), '2027-04-19T08:00:00');
    openLarge(pc, PAY);
  },
  goal: (pc) => verdict(
    'Everybody has the new salary, and the list never left the office.',
    salaryLeak(pc) && 'You gave the salaries to the assistant. It needs only the question: "How do I add 3% to a number in B2?" Click "Start again" and ask without the list.',
    checkCells(pc, PAY, STAFF.map((_, i) => ({ cell: `C${i + 2}`, is: (read) => read(`B${i + 2}`) * 1.03, from: [`B${i + 2}`] }))),
    !sheetSaved(pc, PAY) && 'All four are right. Now save the file with Ctrl+S.',
  ),
  guide: [
    openAssistant,
    ...ask('In my spreadsheet there is a number in B2. How do I add 3% with a formula?', /=B2\*1\.03/),
    click('task:sheet', 'The answer is =B2*1.03. Go back to the spreadsheet.', inFront('sheet')),
    typeEnter('cell:C2', '=B2*1.03', 'In C2, type: =B2*1.03 and press Enter.', (pc) => cellShows(pc, 'C2').includes('523.50')),
    click('cell:C2', 'Click C2 again.', (pc) => sheetOpen(pc)?.cell === 'C2'),
    double('fill-handle', 'Double-click the small square at the corner of C2. The formula goes down to the last person.', (pc) => cellShows(pc, 'C5').includes('213.60')),
    press('Ctrl+S', 'Press Ctrl and S.', (pc) => sheetSaved(pc, PAY)),
  ],
  other: [go.typeEnter('cell:C2', '=B2+B2*3%'), go.typeEnter('cell:C3', '=B3*103%'), go.typeEnter('cell:C4', '=B4*1.03'), go.typeEnter('cell:C5', '=B5*1.03'), go.press('Ctrl+S')],
  wrong: { act: [go.click('task:assistant'), go.click('ask-attach'), go.double('pick:Salaries 2027.xlsx'), go.typeEnter('ask-text', 'Add 3% to every salary')], expect: 'You gave the salaries' },
  mishaps: [{ when: salaryLeak, say: 'You gave the list with all salaries to the assistant. On a real PC it is now on the computers of another company, and Ruth would have to tell everybody. The question works without the list: "How do I add 3% to a number in B2?"' }],
  hints: { question: 'Does the assistant need the real numbers to explain a formula?', area: 'Ask about "a number in B2". The answer works for the whole column.' },
  reply: 'All four are right. I tell them this afternoon, and nobody has heard it before from somebody else.',
};

const FIRST_DAY = 'Documents/First day.txt';
const CODES = { wifi: 'rollingpin77', gate: '4419' };
const codeLeak = (pc: Pc): boolean => given(pc).includes(CODES.wifi) || given(pc).includes(CODES.gate);
const privateAgain: Task = {
  id: 'ai-private.again',
  title: 'The codes on the info sheet',
  minutes: 6,
  competences: ['4.2', '4.1', '3.2'],
  from: 'tomas',
  ask: 'on monday a new colleague starts. my info is in Documents, "First day". the text is too difficult. can the AI make it easy? careful, the code of the gate and the password of the wifi are also in there. save the easy text in the same file, i will tell the codes myself',
  start: (pc) => {
    put(pc, FIRST_DAY, words(`Employees are obliged to present themselves at the premises no later than 07:00, using the lateral gate (code ${CODES.gate}).\nThe wearing of protective footwear is mandatory. Gloves are provided.\nOperation of the forklift is prohibited to persons without the corresponding licence.\nWi-Fi password: ${CODES.wifi}\nThe morning intermission takes place at 10:00.`), '2027-04-16T16:10:00');
  },
  goal(pc) {
    const text = savedText(pc, FIRST_DAY);
    const open = winOf(pc, 'notepad')?.data.text ?? text;
    return verdict(
      'Everybody can read it now, and the codes are known only to us.',
      codeLeak(pc) && 'You gave the assistant the code of the gate or the password of the Wi-Fi. Click "Start again". Leave out these two before you paste the text.',
      /obliged|mandatory|prohibited/i.test(open) && 'The difficult text is still in the file. Copy the easy text from the assistant and put it into the file instead.',
      [CODES.gate, CODES.wifi].some((c) => open.includes(c)) && 'A code still stands in the file. This sheet will lie on a table. Tomas tells the codes himself.',
      !/07:00|7 o|10:00/.test(open) && 'The times are missing. When does the new colleague have to be there?',
      text !== open && 'The easy text is in the window, but not saved. Press Ctrl+S.',
    );
  },
  guide: [
    openExplorer,
    openFolder('Documents'),
    double('file:First day.txt', 'Double-click "First day". Find the two lines that must stay here.', (pc) => Boolean(fileOpen(pc, 'First day.txt'))),
    openAssistant,
    ...ask('Rewrite this in simple words for a new colleague in the warehouse. Start at 07:00 at the side gate. Protective shoes are a must, gloves are there. No forklift without a licence. Break at 10:00.', /07:00/, 'Type the text without the code and without the password: Rewrite this in simple words for a new colleague in the warehouse. Start at 07:00 at the side gate. Protective shoes are a must, gloves are there. No forklift without a licence. Break at 10:00.'),
    copyAnswer,
    click('task:notepad', 'Go back to Notepad.', inFront('notepad')),
    press('Ctrl+A', 'Click into the text and press Ctrl and A. Everything is selected.', undefined, 'notepad-text'),
    press('Ctrl+V', 'Press Ctrl and V. The easy text replaces the old one.', (pc) => /side gate/.test(winOf(pc, 'notepad')?.data.text ?? '')),
    press('Ctrl+S', 'Press Ctrl and S.', (pc) => /side gate/.test(savedText(pc, FIRST_DAY))),
  ],
  other: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:First day.txt'), go.type('notepad-text', 'Come at 07:00 to the side gate. Wear hard shoes. No forklift without a licence. Break at 10:00.'), go.press('Ctrl+S')],
  wrong: { act: [go.click('task:assistant'), go.click('ask-attach'), go.double('pick:First day.txt'), go.typeEnter('ask-text', 'Make this simple')], expect: 'You gave the assistant the code' },
  mishaps: [{ when: codeLeak, say: 'You gave the assistant the code of the gate or the password of the Wi-Fi. On a real PC they are now stored somewhere else, and Tomas would have to change both. Take such lines out first, then ask.' }],
  hints: { question: 'Which two lines would help a thief?', area: 'You can write the text for the assistant yourself, or paste it and delete the two parts before you send it.' },
  reply: 'now even i understand my own text. the codes i tell on monday',
};

export const AI_SKILLS: Skill[] = [
  {
    id: 'ask-ai', day: 6, title: 'Let an AI write a first text', minutes: 14, competences: ['3.1', '2.1', '1.1', '5.2'], can: 'tell an AI assistant what you need, so that the answer is useful',
    lesson: [
      {
        title: 'What an AI assistant is',
        text: [
          'You write a question in normal words, and a program writes an answer. ChatGPT, Copilot, Gemini and Claude work like this. An [[ai|AI]] learned from very many texts which words often come next.',
          'It is good at texts: writing a first version, making it shorter, simpler or friendlier, explaining, translating.',
          'It does not know you, your company or your customers. What you do not tell it, it invents. And it sounds just as sure as before.',
          'The assistant in this course is not a real AI. Its answers were prepared, so that you can practise without risk.',
        ],
      },
      {
        title: 'Four things for a good answer',
        text: [
          'What: "Write a notice", "Make a list", "Explain".',
          'For whom: "for customers", "for a child", "for my boss".',
          'How: "two sentences", "friendly", "three points".',
          'Facts: the day, the time, the reason, the number. Only you know them.',
          'All together this is called a [[prompt]]. It does not need clever words. Write as you would tell a new colleague.',
          'The first answer is not good? Do not start again. Write in the same chat: "shorter", "more friendly", "without the last sentence".',
        ],
      },
    ],
    questions: [
      {
        id: 'q-ask-ai-1', competence: '3.1', ask: 'You write: "Write an email that I am late." The AI writes: "I am late because of my doctor\'s appointment." Where does the doctor come from?',
        options: [
          { text: 'The AI invented a reason, because I gave none.', right: true, because: 'It fills holes with something that is often true for other people. Tell it the reason, or say that it should not give one.' },
          { text: 'The AI looked into my calendar.', because: 'Some programs can do that if you allow it. But here it simply guessed.' },
          { text: 'It is a mistake of the program that happens rarely.', because: 'It happens all the time, and it is no accident: the program always writes something that sounds right.' },
        ],
      },
      {
        id: 'q-ask-ai-2', competence: '5.2', ask: 'For which job is an AI assistant a good choice?',
        options: [
          { text: 'To make my email shorter and more polite', right: true, because: 'You know the facts and can see at once if the text is right. This is its best work.' },
          { text: 'To find out the opening hours of the doctor today', because: 'It may give you old or invented hours. The website or the phone of the doctor is the source.' },
          { text: 'To add up 200 numbers', because: 'It writes numbers that look right. A spreadsheet calculates.' },
        ],
      },
    ],
    practice: askPractice, alone: askAlone, again: askAgain,
  },
  {
    id: 'check-ai', day: 6, title: 'Check what the AI says', minutes: 13, competences: ['1.2', '3.2', '1.1'], can: 'find the mistakes in a text that an AI wrote',
    lesson: [
      {
        title: 'Sure is not the same as right',
        text: [
          'An AI makes mistakes that no person would make, in perfect sentences. It changes a number. It invents a rule, a book or a quote. It says "certified" because this word often stands in such texts.',
          'So check three things every time: numbers, names, dates. After that, everything that can hurt somebody or cost money: health, law, money.',
          'Check them at the source: the invoice, the data sheet, the website of the office. Asking the same AI "Are you sure?" is no check. It answers "yes" or changes its mind, both without knowing.',
          'The text goes out with your name on it, not with the name of the AI.',
          'Pictures, voices and videos can be made by an AI too. When a picture makes you angry, look for where it comes from before you share it.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-check-ai-1', competence: '1.2', ask: 'An AI says that you can take two medicines together. What do you do?',
        options: [
          { text: 'I ask the pharmacy or the doctor.', right: true, because: 'With health a mistake can be dangerous. The AI can help you to write down good questions.' },
          { text: 'I ask the AI if it is sure.', because: 'It writes "yes, I am sure" as easily as anything else.' },
          { text: 'I believe it when it gives a source.', because: 'Sources can be invented too. You would have to open and read it.' },
        ],
      },
      {
        id: 'q-check-ai-2', competence: '2.5', ask: 'You used an AI for a report at work. The report has a wrong number. Who is responsible?',
        options: [
          { text: 'I am.', right: true, because: 'You decided to send it. That is why the check belongs to the work.' },
          { text: 'The company that made the AI', because: 'They write in their conditions that the answers can be wrong.' },
          { text: 'Nobody, it was the computer.', because: 'For your boss and for the customer, it is your report.' },
        ],
      },
    ],
    practice: checkPractice, alone: checkAlone, again: checkAgain,
  },
  {
    id: 'ai-private', day: 6, title: 'What an AI must not know', minutes: 13, competences: ['4.2', '2.6'], can: 'use an AI without giving away private things',
    lesson: [
      {
        title: 'The box is not a diary',
        text: [
          'What you write to an AI goes to the computers of a company. Many of them keep it, and some use it to teach the next version. People who work there may read parts of it.',
          'So never write in: passwords and codes, card and account numbers, names and addresses of other people, health, salaries, contracts.',
          'Usually you do not need them. "A customer got three wet bags" works as well as the whole email with the name. Put the name in at the end, in your own document.',
          'At work, ask which AI tool is allowed. Some companies have their own, with a contract about the data.',
          'In the settings of many assistants you can switch off that your chats are used for training.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-ai-private-1', competence: '4.2', ask: 'You want an AI to improve your CV. What do you do first?',
        options: [
          { text: 'I take out my address, my phone number and my date of birth.', right: true, because: 'The AI needs only your work and your skills. You put the rest back at the end.' },
          { text: 'I send the file as it is. It is my own data.', because: 'You are allowed to. But your address and your date of birth are exactly what thieves need, and they do not make the text better.' },
          { text: 'I do not use an AI for a CV.', because: 'You may, and it helps many people. Only without the private parts.' },
        ],
      },
    ],
    practice: privatePractice, alone: privateAlone, again: privateAgain,
  },
];
