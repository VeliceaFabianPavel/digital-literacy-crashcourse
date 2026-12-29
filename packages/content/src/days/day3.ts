import { bodyText, saidIn, winOf, type Message, type Pc, type Person } from '@lumen/sim';
import { attach, invoiceDoc, letter, mail, pdf, put, sheetFile, sheetOf, wordDoc } from '../build.ts';
import { COMPANY, CUSTOMERS, ME, PEOPLE, PRODUCTS, SUPPLIERS } from '../company.ts';
import { click, double, fileOpen, go, inFront, judge, right, type, whereIs } from '../steps.ts';
import type { Skill, Step, Task } from '../types.ts';
import { openExplorer, openFolder, openMail, putAll } from './shared.ts';

const today = (pc: Pc, time: string): string => `${pc.now.slice(0, 10)}T${time}:00`;
const sent = (pc: Pc): Message[] => pc.mail.messages.filter((m) => m.folder === 'sent');
const answersTo = (pc: Pc, id: string): Message | undefined => sent(pc).filter((m) => m.answers === id).at(-1);
const toPerson = (m: Message | undefined, p: Person): boolean => Boolean(m?.to.some((x) => x.address === p.address));
const everyone = (m: Message): Person[] => [...m.to, ...m.cc, ...m.bcc];
const reads = (m: Message | undefined, p: Person): boolean => Boolean(m && everyone(m).some((x) => x.address === p.address));
const wordCount = (text: string): number => text.split(/\s+/).filter(Boolean).length;
const compose = (pc: Pc) => winOf(pc, 'mail')?.data.compose;
const writing = (pc: Pc): boolean => Boolean(winOf(pc, 'mail')?.data.writing);
const opened = (id: string) => (pc: Pc): boolean => winOf(pc, 'mail')?.data.open === id;
const openThe = (subject: string, id: string, say = `Click the message "${subject}".`): Step => click(`mail:${subject}`, say, opened(id));
const body = (text: string, say = `Type: ${text}`): Step => type('mail-body', text, say, (pc) => wordCount(compose(pc)?.body ?? '') >= 3);
const shouting = (text: string): boolean => {
  const letters = text.replace(/[^\p{L}]/gu, '');
  return letters.length > 12 && letters.replace(/[^\p{Lu}]/gu, '').length / letters.length > 0.6;
};
const person = (p: { name: string; address: string }): Person => ({ name: p.name, address: p.address });

/* 1. Reply and attach */

const FLOUR = 'Documents/Invoices/Northmill 2027-04.pdf';
const northmillInvoice = pdf(invoiceDoc({ no: 'N-2307', from: SUPPLIERS.northmill.name, date: '2027-04-08', due: '2027-05-08', lines: [{ name: PRODUCTS.bread.name, count: 40, price: 13.1 }] }));
const attachRoute = (file: string, folder: string): Step[] => [
  click('attach', 'Click "Attach file", the paper clip.'),
  click('menu:Browse this computer', 'Click "Browse this computer".', (pc) => pc.dialog?.kind === 'open'),
  double(`pick:${folder}`, `The folder Documents is open. Double-click ${folder}.`),
  click(`pick:${file}`, 'Click the file.', (pc) => pc.dialog?.kind === 'open' && pc.dialog.pick !== null),
  click('open', 'Click Open. The file hangs on your message now.', (pc) => compose(pc)?.attachments.some((a) => a.name === file) ?? false),
];

const replyPractice: Task = {
  id: 'reply.practice',
  title: 'Priya needs the invoice',
  minutes: 4,
  competences: ['2.1', '2.2'],
  from: 'priya',
  ask: 'Good morning. I sent you an email. Could you answer it and attach the invoice? It is in Documents > Invoices, the one from Northmill for April.',
  start(pc) {
    put(pc, FLOUR, northmillInvoice);
    mail(pc, { id: 'p1', from: PEOPLE.priya, at: today(pc, '08:41'), subject: 'Northmill invoice for April', body: ['Hello,', 'I want to pay Northmill today, but I do not have the invoice for April. Can you send it to me, please?', 'Thank you\nPriya'] });
  },
  goal(pc) {
    const m = answersTo(pc, 'p1') ?? sent(pc).at(-1);
    return judge(
      'Priya has your answer with the right invoice.',
      [Boolean(m), 'No answer has left yet. Open the message from Priya and click "Reply".'],
      [toPerson(m, PEOPLE.priya), 'Your message went to somebody else. "Reply" fills in the right address by itself.'],
      [Boolean(m?.attachments.length), 'Your answer went out without a file. Answer once more and attach the invoice. This happens to everybody.'],
      [Boolean(m?.attachments.some((a) => a.name === 'Northmill 2027-04.pdf')), `You attached "${m?.attachments[0]?.name}". Priya needs the one from April: Northmill 2027-04.`],
      [wordCount(m ? bodyText(m) : '') >= 3, 'The file is there, but the message is empty. One short sentence says what it is. Send it again with a few words.'],
    );
  },
  guide: [
    openMail,
    openThe('Northmill invoice for April', 'p1', 'Click the message from Priya.'),
    click('reply', 'Click "Reply". Her address is filled in for you.', writing),
    body('Hello Priya, here is the invoice for April. Best regards'),
    ...attachRoute('Northmill 2027-04.pdf', 'Invoices'),
    click('send', 'Read it one more time. Then click Send.', (pc) => sent(pc).length > 0),
  ],
  other: [
    go.click('task:mail'), go.click('mail:Northmill invoice for April'), go.press('Ctrl+R'), go.click('attach'), go.click('menu:Browse this computer'), go.double('pick:Invoices'), go.double('pick:Northmill 2027-04.pdf'),
    go.type('mail-body', 'Hello Priya, here it is.'), go.press('Ctrl+Enter'),
  ],
  wrong: { act: [go.click('task:mail'), go.click('mail:Northmill invoice for April'), go.click('reply'), go.type('mail-body', 'Hello Priya, here is the file.'), go.click('send')], expect: 'without a file' },
  hints: { question: 'Which button fills in the address by itself?', area: 'The paper clip is in the row above the message that you write.' },
  reply: 'Got it. Northmill is paid. Thank you for the quick answer.',
};

const priceQuestion = 'Prices for rye flour and trays';
const replyAlone: Task = {
  ...replyPractice,
  id: 'reply.alone',
  title: 'A customer asks for prices',
  minutes: 5,
  from: 'owen',
  ask: 'The email from Corner Loaf is for you today, I am on the road! They want our price list. It is in Documents. Please send it to them with a friendly answer.',
  start(pc) {
    mail(pc, { id: 'c1', from: person(CUSTOMERS.corner), at: today(pc, '08:12'), subject: priceQuestion, body: ['Good morning,', 'could you please send us your price list for this year? We are most interested in rye flour and baking trays.', `Kind regards\n${CUSTOMERS.corner.contact}\n${CUSTOMERS.corner.name}, ${CUSTOMERS.corner.town}`] });
    put(pc, 'Documents/Price list 2026.xlsx', sheetFile(sheetOf('Prices', [['Product', 'Price'], [PRODUCTS.rye.name, 20.5], [PRODUCTS.trays.name, 11.2]])), '2026-01-07T09:00:00');
  },
  goal(pc) {
    const m = answersTo(pc, 'c1') ?? sent(pc).at(-1);
    const text = m ? bodyText(m) : '';
    return judge(
      'The customer has the right price list and a friendly answer.',
      [Boolean(m), 'Corner Loaf still waits for an answer.'],
      [toPerson(m, CUSTOMERS.corner), 'The answer did not go to Corner Loaf. Open their message and click "Reply".'],
      [Boolean(m?.attachments.length), 'The answer went out without the price list. Write once more and attach it.'],
      [!m?.attachments.some((a) => a.name.includes('2026')), 'You sent the price list of 2026. The customer now expects old prices. Send the list of 2027 and explain the mistake in one sentence.'],
      [Boolean(m?.attachments.some((a) => a.name === 'Price list 2027.xlsx')), 'The attached file is not the price list of 2027.'],
      [wordCount(text) >= 6, 'The answer is very short for a customer. Greet them, say what you send, and close with "Kind regards".'],
      [!shouting(text), 'The text is in capital letters. In an email this reads as shouting. Write it again in normal letters.'],
    );
  },
  guide: [
    openMail,
    openThe(priceQuestion, 'c1', 'Click the message from Corner Loaf.'),
    click('reply', 'Click "Reply".', writing),
    body('Good morning, please find our price list for 2027 attached. Please call us if you have questions. Kind regards'),
    click('attach', 'Click "Attach file".'),
    click('menu:Browse this computer', 'Click "Browse this computer".', (pc) => pc.dialog?.kind === 'open'),
    click('pick:Price list 2027.xlsx', 'Click the price list of 2027. There is also an old one.', (pc) => pc.dialog?.kind === 'open' && pc.dialog.pick !== null),
    click('open', 'Click Open.', (pc) => Boolean(compose(pc)?.attachments.length)),
    click('send', 'Click Send.', (pc) => sent(pc).length > 0),
  ],
  other: [
    go.click('task:mail'), go.click(`mail:${priceQuestion}`), go.click('reply'), go.click('attach'), go.click('menu:Browse this computer'), go.double('pick:Price list 2027.xlsx'),
    go.type('mail-body', 'Good morning, here is our price list for 2027. Kind regards'), go.click('send'),
  ],
  wrong: { act: [go.click('task:mail'), go.click(`mail:${priceQuestion}`), go.click('reply'), go.click('attach'), go.click('menu:Browse this computer'), go.double('pick:Price list 2026.xlsx'), go.type('mail-body', 'Good morning, here is our price list. Kind regards'), go.click('send')], expect: 'price list of 2026' },
  hints: { question: 'Which year must be on the price list?', area: 'The file window opens in Documents. Read the names to the end.' },
  reply: 'Marta called me on the road: "What a quick office!" Well done.',
};

const replyAgain: Task = {
  ...replyPractice,
  id: 'reply.again',
  title: 'Send the phone list to Ines',
  from: 'ines',
  ask: 'I cannot find our phone list. It is a text file in your Documents. Please send me an email with it. My address is in your contacts.',
  start: () => {},
  goal(pc) {
    const m = sent(pc).at(-1);
    return judge(
      'Ines has the phone list, and the subject says what it is.',
      [Boolean(m), 'No email has left yet. Click "New mail" and type Ines in the line "To".'],
      [toPerson(m, PEOPLE.ines), 'The email did not go to Ines.'],
      [Boolean(m?.attachments.some((a) => a.name === 'Phone list.txt')), 'The phone list is not with the email. Write once more and attach it.'],
      [Boolean(m?.subject), 'The email has no subject. Ines sees only "(no subject)" between forty others. Send it again with two or three words.'],
    );
  },
  guide: [
    openMail,
    click('new-mail', 'Click "New mail".', writing),
    type('to', 'Ines', 'Type in the line "To": Ines', (pc) => /ines/i.test(compose(pc)?.to ?? '')),
    click('suggest:Ines Calder', 'Mail knows the address. Click it.', (pc) => compose(pc)?.to.includes(PEOPLE.ines.address) ?? false),
    type('subject', 'Phone list', 'Type the subject: Phone list', (pc) => Boolean(compose(pc)?.subject)),
    body('Hello Ines, here is our phone list.'),
    click('attach', 'Click "Attach file".'),
    click('menu:Browse this computer', 'Click "Browse this computer".', (pc) => pc.dialog?.kind === 'open'),
    double('pick:Phone list.txt', 'Double-click the phone list.', (pc) => Boolean(compose(pc)?.attachments.length)),
    click('send', 'Click Send.', (pc) => sent(pc).length > 0),
  ],
  other: [go.click('task:mail'), go.press('Ctrl+N', 'new-mail'), go.typeEnter('to', 'Ines'), go.type('subject', 'The list'), go.type('mail-body', 'Here it is, Ines.'), go.click('attach'), go.click('menu:Browse this computer'), go.double('pick:Phone list.txt'), go.press('Ctrl+Enter', 'mail-body')],
  wrong: { act: [go.click('task:mail'), go.click('new-mail'), go.typeEnter('to', 'Ines'), go.type('mail-body', 'Here is the phone list'), go.click('send'), go.click('send-anyway')], expect: 'not with the email' },
  hints: { question: 'This is not an answer to a message. Which button starts a new one?', area: 'Look at the blue button at the top left of Mail.' },
  reply: 'Thank you. Now it hangs on the wall.',
};

/* 2. Who gets it: To, Cc, Bcc, Reply all */

const VAN = 'Van in the garage on Thursday';
const allPractice: Task = {
  id: 'cc-bcc.practice',
  title: 'Answer everybody at the same time',
  minutes: 3,
  competences: ['2.1', '2.5'],
  from: 'ruth',
  ask: 'I wrote to all of you because the van is in the garage on Thursday. Please answer everybody together that you will move the Thursday orders to Friday. Then nobody has to ask again.',
  start: (pc) => mail(pc, { id: 'r1', from: PEOPLE.ruth, to: [ME, PEOPLE.owen, PEOPLE.tomas], at: today(pc, '08:30'), subject: VAN, body: ['Hello all,', 'the van goes to the garage on Thursday for the whole day. What do we do with the orders for Thursday?', 'Ruth'] }),
  goal(pc) {
    const m = answersTo(pc, 'r1') ?? sent(pc).at(-1);
    return judge(
      'Ruth, Owen and Tomas all know it now, with one message.',
      [Boolean(m), 'No answer has left yet. Open the message from Ruth.'],
      [reads(m, PEOPLE.ruth), 'Ruth did not get your answer.'],
      [reads(m, PEOPLE.owen) && reads(m, PEOPLE.tomas), 'Only Ruth got the answer. Owen and Tomas still do not know what happens on Thursday. "Reply all" writes to everybody in the first message.'],
      [/friday/i.test(m ? bodyText(m) : ''), 'The answer does not say when the orders go out. Ruth asked for Friday.'],
    );
  },
  guide: [
    openMail,
    openThe(VAN, 'r1', 'Click the message from Ruth. Look at the line "To": three people got it.'),
    click('reply-all', 'Click "Reply all".', writing),
    body('Hello all, I will move the Thursday orders to Friday. Best regards'),
    click('send', 'Look at the lines "To" and "Cc", then click Send.', (pc) => sent(pc).length > 0),
  ],
  other: [go.click('task:mail'), go.click(`mail:${VAN}`), go.press('Ctrl+Shift+R'), go.type('mail-body', 'The Thursday orders go out on Friday.'), go.press('Ctrl+Enter')],
  wrong: { act: [go.click('task:mail'), go.click(`mail:${VAN}`), go.click('reply'), go.type('mail-body', 'I move the orders to Friday.'), go.click('send')], expect: 'Only Ruth got the answer' },
  hints: { question: 'Who else must know this? How many people got the first message?', area: 'There are two buttons with an arrow to the left.' },
  reply: 'Good. One message, and everybody knows.',
};

const HOLIDAY_TO = [CUSTOMERS.brightwater, CUSTOMERS.fennel, CUSTOMERS.corner];
const bccAlone: Task = {
  ...allPractice,
  id: 'cc-bcc.alone',
  title: 'A letter to three customers',
  minutes: 5,
  competences: ['2.1', '2.5', '4.2'],
  from: 'ines',
  ask: `Please write one email to three customers: ${HOLIDAY_TO.map((c) => c.name).join(', ')}. We are closed on Monday 3 May. The customers do not know each other, so nobody should see the addresses of the others.`,
  start: () => {},
  goal(pc) {
    const m = sent(pc).at(-1);
    const open = m ? [...m.to, ...m.cc].filter((p) => HOLIDAY_TO.some((c) => c.address === p.address)) : [];
    const missing = HOLIDAY_TO.find((c) => !reads(m, c));
    return judge(
      'All three got the news, and none of them sees the others.',
      [Boolean(m), 'No email has left yet.'],
      [open.length < 2, `Every customer can now read the addresses of the others: ${open.map((p) => p.name).join(', ')}. You cannot take this back. The line "Bcc" hides them. Write the email again with the customers in "Bcc".`],
      [!missing, `${missing?.name} did not get the email.`],
      [/3(rd)?( of)? may|may 3|0?3[/.]0?5/i.test(m ? `${m.subject} ${bodyText(m)}` : ''), 'The email does not say on which day we are closed: Monday 3 May.'],
      [Boolean(m?.subject), 'The email has no subject. A customer may think that it is junk.'],
    );
  },
  guide: [
    openMail,
    click('new-mail', 'Click "New mail".', writing),
    type('to', ME.address, `Write our own address in "To": ${ME.address}. Then the line is not empty.`, (pc) => (compose(pc)?.to ?? '').includes('@')),
    click('show-bcc', 'Click "Bcc" on the right. The B stands for "blind": nobody sees this line.', (pc) => compose(pc)?.showBcc ?? false),
    { say: `Type the three names in "Bcc", with a semicolon between them: ${HOLIDAY_TO.map((c) => c.name).join('; ')}`, act: { do: 'type', t: 'bcc', text: HOLIDAY_TO.map((c) => c.name).join('; ') }, until: (pc) => HOLIDAY_TO.every((c) => (compose(pc)?.bcc ?? '').includes(c.name) || (compose(pc)?.bcc ?? '').includes(c.address)) },
    type('subject', 'Closed on Monday 3 May', 'Type the subject: Closed on Monday 3 May', (pc) => Boolean(compose(pc)?.subject)),
    body('Dear customers, we are closed on Monday 3 May. We are back on Tuesday. Kind regards'),
    click('send', 'Click Send.', (pc) => sent(pc).length > 0),
  ],
  other: [
    go.click('task:mail'), go.click('new-mail'), go.click('show-bcc'), go.typeEnter('bcc', 'Bright'), { do: 'type', t: 'bcc', text: 'Fennel', add: true, enter: true }, { do: 'type', t: 'bcc', text: 'Corner', add: true, enter: true },
    go.type('subject', 'We are closed on 3 May'), go.type('mail-body', 'Good morning, on Monday 3 May we are closed.'), go.click('send'),
  ],
  wrong: { act: [go.click('task:mail'), go.click('new-mail'), go.type('to', HOLIDAY_TO.map((c) => c.name).join('; ')), go.type('subject', 'Closed on 3 May'), go.type('mail-body', 'We are closed on Monday 3 May.'), go.click('send')], expect: 'read the addresses of the others' },
  hints: { question: 'Which line do the other people not see?', area: 'On the right, above the subject, are two small words.' },
  reply: 'Very good. Last year everybody saw everybody, and Fennel & Rye was not happy.',
};

const allAgain: Task = {
  ...allPractice,
  id: 'cc-bcc.again',
  title: 'Write to Dalby, and let Priya know',
  minutes: 4,
  from: 'priya',
  ask: `Dalby Dairy wants to know if we got the butter. Please answer them: yes, all 6 boxes arrived. And put me in "Cc", so that I know it too. My address is ${PEOPLE.priya.address}.`,
  start: (pc) => mail(pc, { id: 'd1', from: SUPPLIERS.dalby, at: today(pc, '08:05'), subject: 'Did the butter arrive?', body: ['Good morning,', 'our driver was new yesterday. Did you get all 6 boxes of butter?', 'Dalby Dairy, office'] }),
  goal(pc) {
    const m = answersTo(pc, 'd1') ?? sent(pc).at(-1);
    return judge(
      'Dalby has the answer, and Priya can read it too.',
      [Boolean(m), 'Dalby Dairy still waits for an answer.'],
      [toPerson(m, SUPPLIERS.dalby), 'The answer did not go to Dalby Dairy.'],
      [reads(m, PEOPLE.priya), 'Priya did not get a copy. The small word "Cc" on the right opens a line for her.'],
      [!m?.bcc.some((p) => p.address === PEOPLE.priya.address), 'Priya is in "Bcc". Dalby does not see that she reads it too. Use "Cc" when it is no secret.'],
    );
  },
  guide: [
    openMail,
    openThe('Did the butter arrive?', 'd1'),
    click('reply', 'Click "Reply".', writing),
    click('show-cc', 'Click "Cc" on the right.', (pc) => compose(pc)?.showCc ?? false),
    type('cc', 'Priya', 'Type: Priya', (pc) => /priya/i.test(compose(pc)?.cc ?? '')),
    click('suggest:Priya Nair', 'Click her name.', (pc) => compose(pc)?.cc.includes(PEOPLE.priya.address) ?? false),
    body('Good morning, all 6 boxes arrived. Thank you.'),
    click('send', 'Click Send.', (pc) => sent(pc).length > 0),
  ],
  other: [go.click('task:mail'), go.click('mail:Did the butter arrive?'), go.click('reply'), go.type('mail-body', 'Yes, we got all 6 boxes. Thanks!'), go.click('show-cc'), go.typeEnter('cc', 'priya'), go.click('send')],
  wrong: { act: [go.click('task:mail'), go.click('mail:Did the butter arrive?'), go.click('reply'), go.type('mail-body', 'Yes, all 6 boxes arrived.'), go.click('send')], expect: 'did not get a copy' },
  hints: { question: 'Who must answer, and who only needs to know?', area: 'The words "Cc" and "Bcc" are on the right, above the subject.' },
  reply: 'I saw it. Then I can pay the butter too.',
};

/* 3. A tidy mailbox */

const NEWS_LETTERS = [
  { id: 'n1', from: { name: 'Tray World', address: 'news@trayworld.example' }, subject: 'NEW: 200 trays in 12 colours' },
  { id: 'n2', from: { name: 'Bakers Fair', address: 'hello@bakersfair.example' }, subject: 'Your weekly fair news' },
];
const tidyPractice: Task = {
  id: 'tidy-mail.practice',
  title: 'Keep, put away, throw away',
  minutes: 3,
  competences: ['1.3', '2.1'],
  from: 'ines',
  ask: 'Our inbox is full again. The invoice from Kestrel is paid: please put this message in the archive. The newsletter from Tray World can go. Leave the question from Harbour Street Bakery in the inbox, Owen answers it later.',
  start(pc) {
    mail(pc, { id: 'k1', from: SUPPLIERS.kestrel, at: today(pc, '07:50'), subject: 'Invoice KP-1190', body: ['Please find our invoice attached. Thank you for your order.'], attachments: [attach('KP-1190.pdf', pdf(invoiceDoc({ no: 'KP-1190', from: SUPPLIERS.kestrel.name, date: '2027-04-08', lines: [{ name: PRODUCTS.boxes.name, count: 20, price: 10.2 }] })))] });
    mail(pc, { ...NEWS_LETTERS[0], id: 'n1', from: NEWS_LETTERS[0]?.from as Person, subject: NEWS_LETTERS[0]?.subject ?? '', at: today(pc, '06:00'), body: ['Colour makes your bakery happy. Order today.'] });
    mail(pc, { id: 'h1', from: person(CUSTOMERS.harbour), at: today(pc, '08:20'), subject: 'Delivery on Friday?', body: ['Hello, can you deliver on Friday before 9?'] });
  },
  goal(pc) {
    const at = (id: string) => pc.mail.messages.find((m) => m.id === id)?.folder;
    return judge(
      'Three messages, three decisions. The inbox shows only what is still open.',
      [at('h1') === 'inbox', 'The question from Harbour Street Bakery is no longer in the inbox. Owen will not see it. Move it back.'],
      [at('k1') !== 'deleted', 'The invoice is in "Deleted Items". Priya may need it for the tax office. Open that folder and move the message to the archive.'],
      [at('k1') === 'archive', 'The message with the invoice is still in the inbox. "Archive" keeps it, but takes it out of the way.'],
      [at('n1') !== 'inbox', 'The newsletter from Tray World is still there.'],
      [at('n1') === 'deleted' || at('n1') === 'junk', 'The newsletter is in the archive now. Nobody will read it again, so it can be deleted.'],
    );
  },
  guide: [
    openMail,
    openThe('Invoice KP-1190', 'k1', 'Click the message from Kestrel.'),
    click('archive', 'Click "Archive" at the top. The message stays, but in another folder.', (pc) => pc.mail.messages.some((m) => m.id === 'k1' && m.folder === 'archive')),
    openThe(NEWS_LETTERS[0]?.subject ?? '', 'n1', 'Click the newsletter from Tray World.'),
    click('mail-delete', 'Click "Delete".', (pc) => pc.mail.messages.some((m) => m.id === 'n1' && m.folder === 'deleted')),
  ],
  other: [go.click('task:mail'), go.click(`mail:${NEWS_LETTERS[0]?.subject}`), go.press('Delete'), go.click('mail:Invoice KP-1190'), go.click('move-to'), go.click('menu:Archive')],
  wrong: { act: [go.click('task:mail'), go.click('mail:Invoice KP-1190'), go.click('mail-delete'), go.click(`mail:${NEWS_LETTERS[0]?.subject}`), go.click('mail-delete')], expect: 'tax office' },
  hints: { question: 'Will anybody need this message again?', area: 'The buttons are in the row at the top of Mail.' },
  reply: 'So quiet in there. I can see the important things again.',
};

const FAIR_FOLDER = 'Spring market';
const tidyAlone: Task = {
  ...tidyPractice,
  id: 'tidy-mail.alone',
  title: 'One place for the market',
  minutes: 5,
  from: 'owen',
  ask: `Everything about the spring market is somewhere in the inbox! Please make a folder "${FAIR_FOLDER}" in Mail and put the two messages about our stall into it. And find the message where the price of the electricity is, I need the number: leave that message open for me.`,
  start(pc) {
    const alder = { name: 'Town of Port Alder', address: 'market@portalder.example' };
    mail(pc, { id: 'm1', from: alder, at: '2027-04-06T10:14:00', read: true, subject: 'Your stall on 8 May', body: ['You have stall number 14, next to the church. Please arrive before 08:00.'] });
    mail(pc, { id: 'm2', from: alder, at: '2027-04-09T15:02:00', read: true, subject: 'Practical notes', body: ['Electricity at the stall costs €6 for the day. Please bring your own cable.', 'This is about your stall on 8 May.'] });
    mail(pc, { ...NEWS_LETTERS[1], id: 'n2', from: NEWS_LETTERS[1]?.from as Person, subject: NEWS_LETTERS[1]?.subject ?? '', at: today(pc, '06:10'), body: ['Read who comes to the fair this year.'] });
    mail(pc, { id: 'e1', from: person(CUSTOMERS.station), at: today(pc, '08:00'), subject: 'Order for next week', body: ['We need 4 bags of bread flour, please.'] });
  },
  goal(pc) {
    const folder = pc.mail.folders.find((f) => f.trim().toLowerCase() === FAIR_FOLDER.toLowerCase());
    const at = (id: string) => pc.mail.messages.find((m) => m.id === id)?.folder;
    return judge(
      `Both messages are in "${FAIR_FOLDER}". Owen sees the price: €6.`,
      [Boolean(folder), `There is no folder "${FAIR_FOLDER}" yet. "Create new folder" is at the bottom of the list on the left.`],
      [at('m1') === folder, 'The message "Your stall on 8 May" is not in the new folder.'],
      [at('m2') === folder, 'One message about the stall is still outside. Its subject is only "Practical notes". Open it and read it.'],
      [opened('m2')(pc), 'The message with the price of the electricity is not open. Search for "electricity" in the box at the top.'],
    );
  },
  guide: [
    openMail,
    click('new-folder', 'On the left, click "Create new folder".'),
    { say: `Type: ${FAIR_FOLDER}. Press Enter.`, act: { do: 'type', t: 'folder-name', text: FAIR_FOLDER, enter: true }, until: (pc) => pc.mail.folders.includes(FAIR_FOLDER) },
    openThe('Your stall on 8 May', 'm1'),
    click('move-to', 'Click "Move to".'),
    click(`menu:${FAIR_FOLDER}`, 'Click the new folder.', (pc) => pc.mail.messages.some((m) => m.id === 'm1' && m.folder === FAIR_FOLDER)),
    type('mail-search', 'electricity', 'Click the search box at the top and type: electricity', (pc) => winOf(pc, 'mail')?.data.query === 'electricity'),
    openThe('Practical notes', 'm2', 'Click the message that Mail found.'),
    click('move-to', 'Click "Move to".'),
    click(`menu:${FAIR_FOLDER}`, 'Click the new folder.', (pc) => pc.mail.messages.some((m) => m.id === 'm2' && m.folder === FAIR_FOLDER)),
    openThe('Practical notes', 'm2', 'Click the message once more, so that Owen can read it.'),
  ],
  other: [
    go.click('task:mail'), go.click('new-folder'), go.typeEnter('folder-name', FAIR_FOLDER), go.click('mail:Practical notes'), go.click('move-to'), go.click(`menu:${FAIR_FOLDER}`), go.click('mail:Your stall on 8 May'), go.click('move-to'), go.click(`menu:${FAIR_FOLDER}`),
    go.click(`mail-folder:${FAIR_FOLDER}`), go.click('mail:Practical notes'),
  ],
  wrong: { act: [go.click('task:mail'), go.click('new-folder'), go.typeEnter('folder-name', FAIR_FOLDER), go.click('mail:Your stall on 8 May'), go.click('move-to'), go.click(`menu:${FAIR_FOLDER}`)], expect: 'Practical notes' },
  hints: { question: 'The subject does not always say what is inside. How can Mail read the texts for you?', area: 'The search box is at the top. The folders are on the left.' },
  reply: 'Six euros, fine. And I bring a long cable!',
};

const tidyAgain: Task = {
  ...tidyPractice,
  id: 'tidy-mail.again',
  title: 'The message that disappeared',
  from: 'tomas',
  ask: 'i deleted a mail from liftwell by mistake, on your pc. its about the service for the truck. can you put it back in the inbox',
  start(pc) {
    mail(pc, { id: 'l1', folder: 'deleted', read: true, from: { name: 'Liftwell service', address: 'service@liftwell.example' }, at: '2027-04-12T11:20:00', subject: 'Service for your LT-20', body: ['Our technician comes on 22 April at 10:00.'] });
    mail(pc, { ...NEWS_LETTERS[0], id: 'n1', folder: 'deleted', read: true, from: NEWS_LETTERS[0]?.from as Person, subject: NEWS_LETTERS[0]?.subject ?? '', at: '2027-04-12T06:00:00', body: ['Colour makes your bakery happy.'] });
  },
  goal(pc) {
    const at = (id: string) => pc.mail.messages.find((m) => m.id === id)?.folder;
    return judge(
      'The message is back in the inbox. Deleted messages wait in their folder, like files in the Recycle Bin.',
      [at('l1') === 'inbox', `The message from Liftwell is in "${at('l1') === 'deleted' ? 'Deleted Items' : 'another folder'}". Tomas looks for it in the inbox.`],
      [at('n1') !== 'inbox', 'The newsletter came back too. Nobody asked for it, so delete it again.'],
    );
  },
  guide: [
    openMail,
    click('mail-folder:Deleted Items', 'On the left, click "Deleted Items".', (pc) => winOf(pc, 'mail')?.data.folder === 'deleted'),
    openThe('Service for your LT-20', 'l1', 'Click the message from Liftwell.'),
    click('move-to', 'Click "Move to".'),
    click('menu:Inbox', 'Click "Inbox".', (pc) => pc.mail.messages.some((m) => m.id === 'l1' && m.folder === 'inbox')),
  ],
  other: [go.click('task:mail'), go.click('mail-folder:Deleted Items'), go.drag('mail:Service for your LT-20', 'mail-folder:Inbox')],
  wrong: { act: [go.click('task:mail'), go.click('mail-folder:Deleted Items'), go.click('mail:Service for your LT-20'), go.click('archive')], expect: 'in the inbox' },
  hints: { question: 'Where do deleted messages go?', area: 'Look at the list of folders on the left.' },
  reply: 'found it. 22 april, 10 h. thx',
};

/* 4. The right tone, the right place */

const angry = 'Where is my flour???';
const tonePractice: Task = {
  id: 'tone.practice',
  title: 'A customer is angry',
  minutes: 5,
  competences: ['2.1', '2.5'],
  from: 'ines',
  ask: 'The email from Old Station Kitchen is not friendly. Please answer them calmly: say sorry, say that Owen brings the 4 bags today before 12:00, and do not argue. They have waited since yesterday.',
  start: (pc) => mail(pc, { id: 's1', from: person(CUSTOMERS.station), at: today(pc, '08:47'), subject: angry, body: ['I ordered FOUR bags of flour for yesterday. NOTHING came. I have 60 guests today!!! Is anybody awake at your office?', CUSTOMERS.station.contact] }),
  goal(pc) {
    const m = answersTo(pc, 's1') ?? sent(pc).at(-1);
    const text = m ? bodyText(m) : '';
    return judge(
      'You said sorry, gave a time and stayed calm. The customer knows when the flour comes.',
      [Boolean(m), 'The customer still waits, and gets angrier. Open the message and answer it.'],
      [toPerson(m, CUSTOMERS.station), 'The answer did not go to Old Station Kitchen.'],
      [!shouting(text) && !/!!|\?\?/.test(text), 'Capital letters and many signs read as shouting. Answer an angry message in a quiet voice. Write it again.'],
      [!/calm down|your fault|your problem|relax/i.test(text), 'A sentence like this makes an angry person more angry. Leave it out, and write what you do now.'],
      [/sorry|apolog/i.test(text), 'There is no word of regret yet. "I am sorry that you had to wait" costs nothing and helps a lot.'],
      [/12|noon|midday/i.test(text), 'The customer does not know yet when the flour comes. Write the time: before 12:00.'],
    );
  },
  guide: [
    openMail,
    openThe(angry, 's1', 'Click the message from Old Station Kitchen and read it.'),
    click('reply', 'Take a breath. Then click "Reply".', writing),
    body('Good morning, I am sorry that you had to wait. Our driver Owen brings your 4 bags of flour today before 12:00. Kind regards'),
    click('send', 'Read it one more time as if you were the customer. Then click Send.', (pc) => sent(pc).length > 0),
  ],
  other: [go.click('task:mail'), go.click(`mail:${angry}`), go.press('Ctrl+R'), go.type('mail-body', 'We are very sorry. The four bags are on the van and arrive before noon today. Best regards'), go.press('Ctrl+Enter')],
  wrong: { act: [go.click('task:mail'), go.click(`mail:${angry}`), go.click('reply'), go.type('mail-body', 'Please calm down. Owen comes before 12:00.'), go.click('send')], expect: 'more angry' },
  hints: { question: 'What does the customer need to know most?', area: 'Three parts are enough: sorry, what happens now, when.' },
  reply: 'They wrote back: "Thank you, that helps." You did this well.',
};

const chatStart = (pc: Pc): void => {
  pc.chat.channels = [
    { id: 'all', name: 'Everyone', people: Object.values(PEOPLE).map((p) => p.name), unread: false, lines: [{ id: 'a1', who: 'Ruth Lindqvist', text: 'Good morning. The heating is repaired.', at: today(pc, '08:02') }] },
    { id: 'hall', name: 'Warehouse', people: ['Tomas Reiter', 'Owen Blythe'], unread: false, lines: [{ id: 'h1', who: 'Tomas Reiter', text: 'gate 2 stays closed today', at: today(pc, '07:31') }] },
    ...Object.values(PEOPLE).map((p, i) => ({ id: `p${i}`, name: p.name, people: [p.name], unread: false, lines: [] })),
  ];
};
const toneAlone: Task = {
  ...tonePractice,
  id: 'tone.alone',
  title: 'Not in front of everybody',
  minutes: 4,
  from: 'ruth',
  ask: 'Tomas counted the trays wrong again: 20 in the list, 18 on the shelf. Please ask him in Team chat to count them once more. Kindly, please. And think about who reads it.',
  start: chatStart,
  goal(pc) {
    const mine = saidIn(pc, 'Tomas Reiter').join(' ');
    const loud = [...saidIn(pc, 'Everyone'), ...saidIn(pc, 'Warehouse')].join(' ');
    return judge(
      'Only Tomas reads it, and it is a question, not an accusation.',
      [!/tray|tomas|count/i.test(loud), 'You wrote it in a group. Now all colleagues read that Tomas made a mistake. A mistake of one person belongs in a private chat. Click his name under "People".'],
      [Boolean(mine), 'Tomas has no message yet. In Team chat, his name is under "People".'],
      [/tray/i.test(mine), 'Tomas does not know what to count. Write that it is about the trays.'],
      [!shouting(mine) && !/!!|\?\?|wrong again|always/i.test(mine), 'This sounds like an accusation. Try a question: "Could you count the trays once more, please?"'],
      [/please|could|can you|thank|thx/i.test(mine), 'The message sounds like an order. One word such as "please" changes the tone.'],
    );
  },
  guide: [
    click('task:chat', 'Click the two speech bubbles at the bottom. They open Team chat.', inFront('chat')),
    click('channel:Tomas Reiter', 'Look on the left. A group is read by many people. Click Tomas under "People".', (pc) => Boolean(winOf(pc, 'chat')?.data.channel)),
    type('chat-text', 'Hi Tomas, could you count the trays once more, please? The list says 20, I see 18.', 'Type: Hi Tomas, could you count the trays once more, please? The list says 20, I see 18.', (pc) => /tray/i.test(winOf(pc, 'chat')?.data.draft ?? '')),
    click('chat-send', 'Read it once more. Then click the arrow to send it.', (pc) => saidIn(pc, 'Tomas Reiter').length > 0),
  ],
  other: [go.click('task:chat'), go.click('channel:Tomas Reiter'), go.typeEnter('chat-text', 'Hello Tomas, please count the baking trays again when you have time. Thank you')],
  wrong: { act: [go.click('task:chat'), go.click('channel:Everyone'), go.typeEnter('chat-text', 'Tomas, please count the trays again')], expect: 'all colleagues read' },
  hints: { question: 'How would you want to hear about your own mistake?', area: 'At the top of each chat you can see who reads it.' },
  reply: 'He counted again and laughed. 18. Thank you for doing it this way.',
};

const toneAgain: Task = {
  ...tonePractice,
  id: 'tone.again',
  title: 'Say no in a friendly way',
  minutes: 4,
  from: 'owen',
  ask: 'Fennel & Rye want a delivery on Sunday. We do not work on Sundays! Please answer their email for me: no, but Monday at 07:00 is possible. They are good customers, so please be nice.',
  start: (pc) => mail(pc, { id: 'f1', from: person(CUSTOMERS.fennel), at: today(pc, '08:15'), subject: 'Delivery on Sunday', body: ['Hello, we have a big party on Monday. Can you bring 6 bags of rye flour on Sunday?', CUSTOMERS.fennel.contact] }),
  goal(pc) {
    const m = answersTo(pc, 'f1') ?? sent(pc).at(-1);
    const text = m ? bodyText(m) : '';
    return judge(
      'A clear no, and a good offer.',
      [Boolean(m), 'Fennel & Rye have no answer yet.'],
      [toPerson(m, CUSTOMERS.fennel), 'The answer did not go to Fennel & Rye.'],
      [!shouting(text) && !/!!|\?\?/.test(text), 'This reads as shouting. Use normal letters and one full stop.'],
      [/monday/i.test(text), 'You did not offer anything instead. Write that Monday at 07:00 is possible.'],
      [/sorry|unfortunately|cannot|can't|not possible|do not|don't/i.test(text), 'The customer cannot see that Sunday is not possible. Say it clearly in one sentence.'],
      [wordCount(text) >= 8, 'The answer is very short. Two friendly sentences keep a good customer.'],
    );
  },
  guide: [
    openMail,
    openThe('Delivery on Sunday', 'f1'),
    click('reply', 'Click "Reply".', writing),
    body('Hello Callum, unfortunately we do not deliver on Sundays. We can bring the 6 bags on Monday at 07:00. Would this help you? Kind regards'),
    click('send', 'Click Send.', (pc) => sent(pc).length > 0),
  ],
  other: [go.click('task:mail'), go.click('mail:Delivery on Sunday'), go.click('reply'), go.type('mail-body', 'Sorry, Sunday is not possible for us. Monday 7:00 would be fine. Best regards'), go.click('send')],
  wrong: { act: [go.click('task:mail'), go.click('mail:Delivery on Sunday'), go.click('reply'), go.type('mail-body', 'Sorry, we do not work on Sundays, please understand this.'), go.click('send')], expect: 'did not offer anything' },
  hints: { question: 'What can you offer, when you must say no?', area: 'Start with the no, then the offer.' },
  reply: 'Callum says Monday at 7 is perfect. You are nicer than me!',
};

/* 5. A video meeting */

const meeting = (pc: Pc, title: string, people: Person[]): void => {
  pc.meeting = { title, people: people.map((p) => p.name), mic: true, camera: false, hand: false, sharing: null, shared: [], lines: [{ who: people[0]?.name ?? '', text: 'Good morning. We start in one minute.' }], joined: false, left: false };
};
const joinByMail = (subject: string, id: string): Step[] => [
  openMail,
  openThe(subject, id, 'Click the invitation from Ines.'),
  click('mail-link:Join the meeting', 'Click "Join the meeting".', inFront('meet')),
];
const invite = (pc: Pc, id: string, subject: string, text: string): void =>
  mail(pc, { id, from: PEOPLE.ines, at: today(pc, '08:50'), subject, body: ['Hello,', text, { text: 'Join the meeting', href: `meet.${COMPANY.site}/${id}`, button: true }] });

const meetPractice: Task = {
  id: 'meeting.practice',
  title: 'Join the Monday meeting',
  minutes: 4,
  competences: ['2.1'],
  from: 'ines',
  ask: 'Our short team meeting starts now. The link is in my email. Please join without sound, because there is a lot of noise in your room. When you want to say something, write it in the meeting chat. Write "good morning" there, so that we know you are here.',
  start(pc) {
    meeting(pc, 'Team meeting', [PEOPLE.ines, PEOPLE.owen]);
    invite(pc, 'team', 'Team meeting, 09:00', 'the team meeting starts at 09:00. It takes ten minutes.');
  },
  goal(pc) {
    const m = pc.meeting;
    return judge(
      'You are in the meeting. Everybody can read you, and nobody hears the noise.',
      [Boolean(m?.joined), 'You are not in the meeting yet. Open the email from Ines and click the button in it.'],
      [!m?.left, 'You left the meeting. Click "Join again".'],
      [!m?.mic, 'Your microphone is on. Everybody hears the noise in your room. Click "Mute".'],
      [Boolean(m?.lines.some((l) => l.who === 'You')), 'Nobody knows that you are here. Write "good morning" in the chat on the right.'],
    );
  },
  guide: [
    ...joinByMail('Team meeting, 09:00', 'team'),
    click('meet-mic', 'Click "Mute" before you join. The microphone gets a line through it.', (pc) => pc.meeting?.mic === false),
    click('join', 'Click "Join now".', (pc) => Boolean(pc.meeting?.joined)),
    { say: 'Click the line at the bottom right, type: Good morning. Press Enter.', act: { do: 'type', t: 'meet-chat-text', text: 'Good morning', enter: true }, until: (pc) => Boolean(pc.meeting?.lines.some((l) => l.who === 'You')) },
  ],
  other: [go.click('task:meet'), go.click('join'), go.click('meet-mic'), go.type('meet-chat-text', 'Good morning all'), go.click('meet-send')],
  wrong: { act: [go.click('task:meet'), go.click('join'), go.typeEnter('meet-chat-text', 'Good morning')], expect: 'hears the noise' },
  hints: { question: 'What do the others hear, when you type and the phone rings?', area: 'The buttons for camera and microphone are at the top right in the meeting.' },
  reply: 'Good morning! Nice to see your name here.',
};

const PLAN = 'Delivery plan.xlsx';
const meetAlone: Task = {
  ...meetPractice,
  id: 'meeting.alone',
  title: 'Show the delivery plan',
  minutes: 5,
  competences: ['2.1', '2.2', '4.2'],
  from: 'ines',
  ask: 'We are in the meeting and we wait for the delivery plan. It is in Documents. Please join and show it to all of us. Only the plan, please. Last week somebody showed the whole screen, and we all read a private email.',
  start(pc) {
    meeting(pc, 'Deliveries in May', [PEOPLE.ines, PEOPLE.owen, person({ name: CUSTOMERS.brightwater.contact, address: CUSTOMERS.brightwater.address })]);
    invite(pc, 'may', 'Deliveries in May, 09:00', 'we talk about the deliveries in May. Hana Osei from Brightwater Café is with us.');
    mail(pc, { id: 'x1', from: PEOPLE.ruth, at: today(pc, '08:10'), subject: 'Private: your holiday', body: ['Your holiday in June is fine. Please do not tell the others yet.'] });
    put(pc, `Documents/${PLAN}`, sheetFile(sheetOf('May', [['Day', 'Town', 'Leaves at'], ['Tuesday', 'Eastholt', '06:30'], ['Friday', 'Port Alder', '06:30']], { widths: { A: 14, B: 14, C: 12 } })));
  },
  goal(pc) {
    const m = pc.meeting;
    const now = m?.sharing;
    return judge(
      'Everybody sees the plan, and only the plan.',
      [Boolean(m?.joined) && !m?.left, 'You are not in the meeting yet.'],
      [now?.kind !== 'screen', 'You are sharing your entire screen. Everybody can read your mail, and a customer is in the meeting. Stop, and share only the window with the plan.'],
      [Boolean(now), 'The others still do not see the plan. Open it first, then click "Share" in the meeting.'],
      [now?.kind === 'window' && now.title.includes('Delivery plan'), `The others see "${now?.kind === 'window' ? now.title : ''}". They wait for the delivery plan.`],
    );
  },
  guide: [
    openExplorer,
    openFolder('Documents'),
    double(`file:${PLAN}`, 'Open the plan first. Double-click "Delivery plan".', (pc) => Boolean(fileOpen(pc, PLAN))),
    click('task:meet', 'Click the camera at the bottom. It opens Meetings.', inFront('meet')),
    click('join', 'Click "Join now".', (pc) => Boolean(pc.meeting?.joined)),
    click('meet-share', 'Click "Share" at the top.', (pc) => Boolean(winOf(pc, 'meet')?.data.picker)),
    click('share-window:Delivery plan - Spreadsheet', 'Under "One window", click the plan.', (pc) => pc.meeting?.sharing?.kind === 'window'),
  ],
  other: [
    go.click('task:mail'), go.click('mail:Deliveries in May, 09:00'), go.click('mail-link:Join the meeting'), go.click('join'), go.click('task:explorer'), go.click('nav:Documents'), go.double(`file:${PLAN}`), go.click('task:meet'),
    go.click('meet-share'), go.click('share-window:Delivery plan - Spreadsheet'),
  ],
  wrong: { act: [go.click('task:meet'), go.click('join'), go.click('meet-share'), go.click('share-screen')], expect: 'entire screen' },
  hints: { question: 'What must be open before you can show it?', area: 'The button "Share" is at the top of the meeting. Read both choices.' },
  mishaps: [{ when: (pc) => pc.facts.includes('shared-whole-screen'), say: 'Everybody in the meeting sees your entire screen now, also your messages and the names of your files. Click "Stop", and next time choose one window.' }],
  reply: 'Now we all see it. Friday, Port Alder. Thank you.',
};

const meetAgain: Task = {
  ...meetPractice,
  id: 'meeting.again',
  title: 'Ask for a word, then leave',
  minutes: 3,
  from: 'ines',
  ask: 'The meeting about the new shelves is on. Please join with your microphone off, raise your hand once so that I see it works, and write "Thank you, bye" in the chat before you leave.',
  start(pc) {
    meeting(pc, 'New shelves', [PEOPLE.ines, PEOPLE.tomas]);
    invite(pc, 'shelves', 'New shelves, 09:00', 'five minutes about the new shelves.');
  },
  goal(pc) {
    const m = pc.meeting;
    return judge(
      'You were there, you said goodbye, and you left.',
      [Boolean(m?.joined), 'You are not in the meeting yet.'],
      [!m?.mic, 'Your microphone is on. Mute it.'],
      [Boolean(m?.hand), 'Ines did not see your hand yet. Click "Raise".'],
      [Boolean(m?.lines.some((l) => l.who === 'You' && /bye|thank/i.test(l.text))), 'You did not say goodbye. Write "Thank you, bye" in the chat.'],
      [Boolean(m?.left), 'You are still in the meeting. Everybody can still hear you when you switch on the microphone. Click "Leave".'],
    );
  },
  guide: [
    ...joinByMail('New shelves, 09:00', 'shelves'),
    click('meet-mic', 'Click "Mute".', (pc) => pc.meeting?.mic === false),
    click('join', 'Click "Join now".', (pc) => Boolean(pc.meeting?.joined)),
    click('meet-hand', 'Click "Raise". Everybody sees a hand next to your name.', (pc) => Boolean(pc.meeting?.hand)),
    { say: 'Type in the chat: Thank you, bye. Press Enter.', act: { do: 'type', t: 'meet-chat-text', text: 'Thank you, bye', enter: true }, until: (pc) => Boolean(pc.meeting?.lines.some((l) => l.who === 'You')) },
    click('leave', 'Click "Leave".', (pc) => Boolean(pc.meeting?.left)),
  ],
  other: [go.click('task:meet'), go.click('join'), go.click('meet-hand'), go.click('meet-mic'), go.typeEnter('meet-chat-text', 'thank you all'), go.click('leave')],
  wrong: { act: [go.click('task:meet'), go.click('meet-mic'), go.click('join'), go.click('meet-hand'), go.typeEnter('meet-chat-text', 'Thank you, bye')], expect: 'still in the meeting' },
  hints: { question: 'Closing your eyes does not close a meeting. Which button does?', area: 'The red button is at the top right.' },
  reply: 'I saw your hand. Bye!',
};

/* 6. Share a file with the right people */

const shareOf = (pc: Pc, name: string) => {
  const node = whereIs(pc, name);
  return node ? pc.shares[node.id] : undefined;
};
const ROTA = 'Easter rota.xlsx';
const rota = sheetFile(sheetOf('Rota', [['Day', 'Morning', 'Afternoon'], ['Friday', 'Tomas', 'Owen'], ['Saturday', 'Ines', '']], { widths: { A: 14, B: 14, C: 14 } }));
const shareSteps = (file: string, who: string, address: string, how: 'view' | 'edit'): Step[] => [
  right(`file:${file}`, 'Click the file with the right mouse button.', (pc) => pc.shell.menu !== null),
  click('menu:Share', 'Click "Share".', (pc) => pc.dialog?.kind === 'share'),
  click('link-settings', 'Read who can open the link now. Click "Link settings".', (pc) => pc.dialog?.kind === 'share' && pc.dialog.step === 'settings'),
  click('scope:people', 'Choose "Only people you choose".', (pc) => pc.dialog?.kind === 'share' && pc.dialog.scope === 'people'),
  click('access', 'Click the box under "More settings".'),
  click(how === 'view' ? 'menu:Can view' : 'menu:Can edit', how === 'view' ? 'Choose "Can view": he can read it, but not change it.' : 'Choose "Can edit".', (pc) => pc.dialog?.kind === 'share' && pc.dialog.access === how),
  click('apply', 'Click "Apply".', (pc) => pc.dialog?.kind === 'share' && pc.dialog.step === 'main'),
  type('share-who', address, `Type the address: ${address}`, (pc) => pc.dialog?.kind === 'share' && pc.dialog.who.toLowerCase().includes(who.toLowerCase())),
  click('send-share', 'Click "Send".', (pc) => Boolean(shareOf(pc, file))),
];

const sharePractice: Task = {
  id: 'share-file.practice',
  title: 'Priya only needs to read it',
  minutes: 4,
  competences: ['2.2', '2.4', '4.2'],
  from: 'priya',
  ask: `Can you share "Price list 2027" with me? It is in Documents. Only with me, please, and "can view" is enough. I should not change prices by mistake. My address is ${PEOPLE.priya.address}.`,
  start: () => {},
  goal: (pc) => shareGoal(pc, 'Price list 2027.xlsx', PEOPLE.priya, 'view', 'Priya can read the price list. Nobody else can open the link.'),
  guide: [openExplorer, openFolder('Documents'), ...shareSteps('Price list 2027.xlsx', 'priya', PEOPLE.priya.address, 'view')],
  other: [
    go.click('task:explorer'), go.click('nav:Documents'), go.click('file:Price list 2027.xlsx'), go.click('share'), go.type('share-who', PEOPLE.priya.address), go.click('link-settings'), go.click('access'), go.click('menu:Can view'), go.click('scope:people'),
    go.click('apply'), go.click('send-share'),
  ],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.click('file:Price list 2027.xlsx'), go.click('share'), go.type('share-who', PEOPLE.priya.address), go.click('send-share')], expect: 'Anyone who gets the link' },
  hints: { question: 'Two questions: who can open it, and what may they do?', area: 'Click the file with the right mouse button. The settings of the link are in the window "Share".' },
  reply: 'I can open it. And I cannot break anything. Good.',
};

function shareGoal(pc: Pc, file: string, who: Person, access: 'view' | 'edit', said: string) {
  const s = shareOf(pc, file);
  const name = who.name.split(' ')[0];
  return judge(
    said,
    [Boolean(s), `The file is not shared yet. Click it with the right mouse button and choose "Share".`],
    [Boolean(s?.who.some((p) => p.address === who.address)), `${name} did not get the link. Share the file again and write the address ${who.address}.`],
    [s?.scope !== 'anyone', 'Anyone who gets the link can open this file, also a stranger. Share it again and change the link settings to "Only people you choose".'],
    [s?.scope === 'people', `Everybody in the company can open it. ${name} asked for "only people you choose".`],
    [s?.access === access, access === 'view' ? `${name} can change the file. "Can view" is enough here. One wrong key, and a price is gone.` : `${name} can only read the file and cannot write in it. Change it to "Can edit".`],
  );
}

const shareAlone: Task = {
  ...sharePractice,
  id: 'share-file.alone',
  title: 'Write in the same rota',
  minutes: 4,
  from: 'owen',
  ask: `The Saturday afternoon in the Easter rota is still empty, and I can take it! Please share "Easter rota" with me so that I can write my name in it. It is in Documents. Nobody outside needs to see who works when. My address is ${PEOPLE.owen.address}.`,
  start: (pc) => { put(pc, `Documents/${ROTA}`, rota); },
  goal: (pc) => shareGoal(pc, ROTA, PEOPLE.owen, 'edit', 'Owen can write in the same file. There is only one rota, and it is always the newest.'),
  guide: [openExplorer, openFolder('Documents'), ...shareSteps(ROTA, 'owen', PEOPLE.owen.address, 'edit')],
  other: [go.click('task:explorer'), go.click('nav:Documents'), go.click(`file:${ROTA}`), go.click('share'), go.click('link-settings'), go.click('scope:people'), go.click('apply'), go.type('share-who', PEOPLE.owen.address), go.click('send-share')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.click(`file:${ROTA}`), go.click('share'), go.click('link-settings'), go.click('scope:people'), go.click('access'), go.click('menu:Can view'), go.click('apply'), go.type('share-who', PEOPLE.owen.address), go.click('send-share')], expect: 'cannot write in it' },
  hints: { question: 'What must Owen be able to do with the file?', area: 'The two choices are under "More settings".' },
  reply: 'I am in! Saturday afternoon is mine. No more five copies by email.',
};

const LEAFLET = 'Spring leaflet.docx';
const shareAgain: Task = {
  ...sharePractice,
  id: 'share-file.again',
  title: 'The leaflet for Ruth',
  minutes: 3,
  from: 'ruth',
  ask: `I want to correct the spring leaflet myself. Please share it with me, with the right to edit, and only with me. It is on your desktop. My address is ${PEOPLE.ruth.address}.`,
  start: (pc) => putAll(pc, [[`Desktop/${LEAFLET}`, wordDoc(letter('Spring at Lumen', 'New: rye flour from Northmill.'))]]),
  goal: (pc) => shareGoal(pc, LEAFLET, PEOPLE.ruth, 'edit', 'Ruth can work in the same file.'),
  guide: shareSteps(LEAFLET, 'ruth', PEOPLE.ruth.address, 'edit'),
  other: [go.right(`file:${LEAFLET}`), go.click('menu:Share'), go.type('share-who', PEOPLE.ruth.address), go.click('link-settings'), go.click('scope:people'), go.click('apply'), go.click('send-share')],
  wrong: { act: [go.right(`file:${LEAFLET}`), go.click('menu:Share'), go.type('share-who', PEOPLE.ruth.address), go.click('link-settings'), go.click('scope:company'), go.click('apply'), go.click('send-share')], expect: 'Everybody in the company' },
  hints: { question: 'Who can open the file, and what may they do?', area: 'The file is on the desktop. The right mouse button shows "Share".' },
  reply: 'I changed two words. You will see them in your file.',
};

export const DAY3: Skill[] = [
  {
    id: 'reply', day: 3, title: 'Answer an email and attach a file', minutes: 8, competences: ['2.1', '2.2'], can: 'answer an email and send the right file with it',
    lesson: [
      {
        title: 'Reply, write, attach, look, send',
        text: [
          'When somebody writes to you, use "Reply". The address is filled in, and the other person sees what it is about.',
          'A good email is short. Greet the person, say the one thing that matters, and close with your name. The subject says in three words what is inside.',
          'A file that travels with an email is an [[attachment]]. Click the paper clip and choose the file. Do it before you write the text. Then you cannot forget it.',
          'Look at three things before you click Send: the address, the file, the first line. After Send, the message is gone.',
        ],
        keys: [{ keys: 'Ctrl+Enter', does: 'sends the message in many mail programs' }],
      },
    ],
    questions: [
      {
        id: 'q-reply-1', competence: '2.1', ask: 'Which subject helps the other person most?',
        options: [
          { text: 'Invoice Northmill April', right: true, because: 'It says what is inside. Priya can also find it again next year.' },
          { text: 'Hello', because: 'Forty messages can say "Hello". Nobody knows what this one is about.' },
          { text: 'URGENT!!! PLEASE READ', because: 'It sounds like an advert or a fraud. Many people delete such messages.' },
        ],
      },
      {
        id: 'q-reply-2', competence: '2.2', ask: 'You sent the wrong file to a customer. What do you do?',
        options: [
          { text: 'I write again, say sorry in one sentence and send the right file.', right: true, because: 'It is quick and honest. The customer knows which file counts.' },
          { text: 'I take the message back.', because: 'Outside your own company this almost never works. The message is already there.' },
          { text: 'I wait and see if they notice.', because: 'They may order with the wrong prices. A short message now saves work later.' },
        ],
      },
    ],
    practice: replyPractice, alone: replyAlone, again: replyAgain,
  },
  {
    id: 'cc-bcc', day: 3, title: 'Write to the right people', minutes: 7, competences: ['2.1', '2.5', '4.2'], can: 'choose between Reply, Reply all, Cc and Bcc',
    lesson: [
      {
        title: 'Three lines for people',
        text: [
          '"To" is for the people who should do or answer something.',
          '[[Cc]] is for people who only need to know it. Everybody sees who is in this line.',
          '[[Bcc]] is for addresses that nobody else should see. Use it when you write to customers or neighbours who do not know each other. An address is private data.',
          '"Reply" answers one person. "Reply all" answers everybody who got the message. Ask yourself: do they all need my answer? "Thank you" to forty people is thirty-nine too many.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-cc-1', competence: '2.5', ask: 'Ruth sends birthday wishes to Tomas, and all 30 people of the company group got the message. You want to say "Happy birthday" too. What do you use?',
        options: [
          { text: 'A new message to Tomas.', right: true, because: 'Tomas gets it, and the others can go on working.' },
          { text: 'Reply all.', because: 'Then 30 people read it. If everybody does this, each person gets 900 messages.' },
          { text: 'Reply.', because: 'This goes to Ruth, who sent the message, and not to Tomas.' },
        ],
      },
    ],
    practice: allPractice, alone: bccAlone, again: allAgain,
  },
  {
    id: 'tidy-mail', day: 3, title: 'Keep the inbox tidy', minutes: 7, competences: ['1.3', '2.1'], can: 'put messages away and find them again',
    lesson: [
      {
        title: 'The inbox is for open things',
        text: [
          'For each message there are three choices. Something to do: leave it in the inbox. Done, but maybe needed: click "Archive". Not needed: click "Delete".',
          'Folders help when many messages belong to one thing, for example a market or a move. Do not make thirty of them. The search box finds almost everything: type a name or one word from the text.',
          'A deleted message waits in "Deleted Items". You can move it back until that folder is emptied.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-tidy-1', competence: '1.3', ask: 'What is the difference between "Archive" and "Delete"?',
        options: [
          { text: 'Archive keeps the message in another folder. Delete throws it away after some time.', right: true, because: 'So archive what you may need again, for example an invoice.' },
          { text: 'There is none.', because: 'Many mail programs empty "Deleted Items" after some weeks. The archive stays.' },
          { text: 'Archive sends it to the company.', because: 'Nobody else gets it. It only moves inside your own mail.' },
        ],
      },
    ],
    practice: tidyPractice, alone: tidyAlone, again: tidyAgain,
  },
  {
    id: 'tone', day: 3, title: 'Find the right tone', minutes: 8, competences: ['2.1', '2.5'], can: 'answer an angry message calmly, in the right place',
    lesson: [
      {
        title: 'They cannot see your face',
        text: [
          'In a message nobody hears your voice. A joke can sound rude, and a short answer can sound cold. So write one friendly word more than you would say.',
          'CAPITAL LETTERS and many signs read as shouting.',
          'Is somebody angry? Wait two minutes. Then write three things: you are sorry, what you do now, and when.',
          'In a [[group chat]], look who reads it. Praise people in front of everybody. Talk about a mistake in a private message, or call.',
          'What you write stays. Screenshots travel. Write nothing that you would not say in the same room.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-tone-1', competence: '2.5', ask: 'A colleague posts a photo of you from the summer party in the big company group. You do not like it. What is a good first step?',
        options: [
          { text: 'I write to the colleague in private and ask them to remove it.', right: true, because: 'They probably meant it well. Most people remove a photo when you ask. It is your right to ask.' },
          { text: 'I post a worse photo of the colleague.', because: 'Now two people feel bad, and both photos stay online.' },
          { text: 'I say nothing. What is online is online.', because: 'You can ask. A photo that is removed early is seen by few people.' },
        ],
      },
      {
        id: 'q-tone-2', competence: '2.6', ask: 'You apply for a job. The company searches for your name online. What can they find?',
        options: [
          { text: 'Everything that is public: old comments, photos, profiles.', right: true, because: 'Search for your own name from time to time. Many profiles have a setting for who can see them.' },
          { text: 'Only what I sent them.', because: 'A search takes one minute, and most companies do it.' },
          { text: 'Nothing, because it is forbidden to look.', because: 'Public pages can be read by everybody.' },
        ],
      },
    ],
    practice: tonePractice, alone: toneAlone, again: toneAgain,
  },
  {
    id: 'meeting', day: 3, title: 'Take part in a video meeting', minutes: 8, competences: ['2.1', '2.2', '4.2'], can: 'join a video meeting and show one window to the others',
    lesson: [
      {
        title: 'Before you click "Join"',
        text: [
          'You get a link by email. Click it a few minutes early. First you see a page where you can check your camera and your microphone.',
          'Switch the microphone off when you do not speak. This is called [[mute]]. Then nobody hears your phone or your keyboard.',
          'You can also write in the chat, or raise your hand with a button.',
          'With "Share" the others see something from your PC. Share one window, not the entire screen. Otherwise everybody reads your messages too.',
          'At the end, click the red button "Leave". Closing your eyes does not end a meeting.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-meeting-1', competence: '2.1', ask: 'You speak in a meeting, but nobody reacts. What do you check first?',
        options: [
          { text: 'If my microphone is off.', right: true, because: 'This is the reason most of the time. Look for the microphone with a line through it.' },
          { text: 'If the internet is broken.', because: 'Possible. But if you still see the others moving, the internet works.' },
          { text: 'I start the PC again.', because: 'First try the quick thing: one click on the microphone.' },
        ],
      },
    ],
    practice: meetPractice, alone: meetAlone, again: meetAgain,
  },
  {
    id: 'share-file', day: 3, title: 'Share a file with a link', minutes: 7, competences: ['2.2', '2.4', '4.2'], can: 'share a file so that only the right person can open it',
    lesson: [
      {
        title: 'One file for everybody',
        text: [
          'When you send a file by email, everybody gets a copy. After three days there are five versions, and nobody knows which one is right.',
          'With a [[shared link]] there is only one file. The others open the same one, and changes are there at once.',
          'Two questions decide everything. Who can open it? "Anyone with the link" means also a stranger who gets the link. For prices, names and plans choose "Only people you choose".',
          'What may they do? "Can view" means read. "Can edit" means write and delete too.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-share-1', competence: '2.4', ask: 'Three colleagues write a holiday plan together. What works best?',
        options: [
          { text: 'One shared file that all three can edit.', right: true, because: 'There is one plan, and it is always the newest.' },
          { text: 'Everybody sends their own copy by email.', because: 'At the end somebody must put three files together and will miss something.' },
          { text: 'One shared file with "Can view".', because: 'Then the two others can read it, but not write their holidays in it.' },
        ],
      },
    ],
    practice: sharePractice, alone: shareAlone, again: shareAgain,
  },
];
