import { matchesRule, para, winOf, type MailRule, type Pc } from '@lumen/sim';
import { attach, letter, mail, put, sheetFile, sheetOf, wordDoc } from '../build.ts';
import { COMPANY, CUSTOMERS, PEOPLE, PRODUCTS, SUPPLIERS } from '../company.ts';
import { docOfFile, isSaved, NOT_SAVED, openLarge, save, textOf, wordOpen } from '../office.ts';
import { at, click, documentInFront, double, go, press, select, type, typeEnter, verdict, write } from '../steps.ts';
import type { Skill, Step, Task } from '../types.ts';
import { SHELF_SITE, SHOTS } from '../web/pictures.ts';
import { openBrowser, openMail, today } from './shared.ts';

/* 1. Pictures of other people */

type Shot = (typeof SHOTS)[keyof typeof SHOTS];
const letters = (s: Shot): string => s.licence.split('.')[0]?.replace(/ \d$/, '') ?? '';
const credit = (s: Shot): string => `Photo: ${s.alt} by ${s.by}, ${letters(s)} 4.0`;
const pictures = (pc: Pc, path: string): string[] => (docOfFile(pc, path)?.blocks ?? []).flatMap((b) => (b.kind === 'picture' ? [b.image] : []));
const WHY_NOT: Record<string, string> = {
  [SHOTS.basket.image]: 'The picture with the basket has "All rights reserved". The maker did not allow anything. You would have to ask first.',
  [SHOTS.breakfast.image]: 'The breakfast picture has the letters NC: not for business. We sell things, so we may not use it.',
  [SHOTS.sunset.image]: 'The picture with the sunset has the letters NC: not for business. We sell things, so we may not use it.',
};

/** The picture and the line under it. `good` are the pictures that fit this job. */
function pictureProblem(pc: Pc, path: string, good: Shot[], why = WHY_NOT): string | null {
  const used = pictures(pc, path);
  const text = textOf(docOfFile(pc, path));
  const bad = used.find((image) => !good.some((s) => s.image === image));
  if (bad) return `${why[bad] ?? 'This picture does not fit the task.'} Click the picture, press Delete, and choose another one.`;
  const shot = good.find((s) => used.includes(s.image));
  if (!shot) return 'There is no picture in the document yet. Download one, then use Insert, Pictures, This Device.';
  if (!text.toLowerCase().includes(shot.by.toLowerCase())) return `The maker of the picture is not named. This licence asks for it. Write a line under the picture: ${credit(shot)}`;
  if (!new RegExp(`${letters(shot)}\\b(?!-)`, 'i').test(text)) return `The name is there, the licence is missing. Write it behind the name: ${letters(shot)} 4.0`;
  return isSaved(pc, path) ? null : NOT_SAVED;
}

const inDownloads = (s: Shot) => (pc: Pc): boolean => Boolean(at(pc, `Downloads/${s.file}`));
const getPicture = (page: string, s: Shot, say: string): Step[] => [
  openBrowser,
  typeEnter('address-bar', SHELF_SITE, `Click the address bar, type ${SHELF_SITE} and press Enter.`, (pc) => pc.facts.includes(`opened:${SHELF_SITE}`)),
  click(`link:${page}`, `Click "${page}".`, (pc) => pc.facts.includes(`opened:${SHELF_SITE}/${page.toLowerCase()}`)),
  click(`download:${s.id}`, say, inDownloads(s)),
];
const backToWord = click('task:word', 'Go back to the document. Click the blue icon with the lines.', documentInFront('word'));
const insertPicture = (line: number, path: string, s: Shot): Step[] => [
  click(`line:${line}`, 'Click the empty line where the picture belongs.', (pc) => wordOpen(pc)?.sel?.from.block === line - 1),
  click('tab-Insert', 'Click the tab Insert.'),
  click('pictures', 'Click "Pictures".'),
  click('menu:This Device...', 'Click "This Device...".', (pc) => pc.dialog?.kind === 'open'),
  click('pick-nav:Downloads', 'On the left, click Downloads.', (pc) => pc.dialog?.kind === 'open' && pc.dialog.folder === 'downloads'),
  double(`pick:${s.file}`, 'Double-click your picture.', (pc) => pictures(pc, path).includes(s.image)),
  write('word-page', credit(s), `The cursor stands under the picture. Type: ${credit(s)}`, (pc) => textOf(wordOpen(pc)?.doc).includes(credit(s))),
  save(path),
];
const insertFast = (line: number, s: Shot): ReturnType<typeof go.click>[] => [
  go.click('task:word'), go.click(`line:${line}`), go.click('tab-Insert'), go.click('pictures'), go.click('menu:This Device...'), go.click('pick-nav:Downloads'), go.click(`pick:${s.file}`), go.click('open'),
];

const FLYER = 'Documents/Market flyer.docx';
const licencePractice: Task = {
  id: 'licence.practice',
  title: 'A photo for the market flyer',
  minutes: 7,
  competences: ['3.3', '1.1', '3.1'],
  from: 'owen',
  ask: `The flyer for the market needs a photo of bread! Look at Picture Shelf (${SHELF_SITE}), page "Bread". But Ines says that we may not take just any picture, because we want to sell something with it. Put it under the text, and write below it whose photo it is.`,
  start(pc) {
    put(pc, FLYER, wordDoc(letter(para('Fresh flour at the spring market', 'title'), 'Find us on 8 May in Port Alder, stall 14, next to the church.', '')));
    openLarge(pc, FLYER);
  },
  goal: (pc) => verdict('The photo is beautiful, and M Okoro gets the name under it. Now we may print the flyer.', pictureProblem(pc, FLYER, [SHOTS.loaf])),
  guide: [
    ...getPicture('Bread', SHOTS.loaf, 'Read the three licences. Only the rye loaf may be used for business. Click "Download" under it.'),
    backToWord,
    ...insertPicture(3, FLYER, SHOTS.loaf),
  ],
  other: [
    go.click('task:browser'), go.typeEnter('address-bar', `${SHELF_SITE}/bread`), go.click('download:loaf'), ...insertFast(3, SHOTS.loaf), go.write('word-page', 'Foto: M Okoro (CC BY 4.0)'), go.press('Ctrl+S'),
  ],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', `${SHELF_SITE}/bread`), go.click('download:breakfast'), ...insertFast(3, SHOTS.breakfast), go.press('Ctrl+S')], expect: 'not for business' },
  hints: { question: 'We sell flour with this flyer. Which licence allows that?', area: 'The licence stands under every picture. NC means "not for business".' },
  reply: 'It looks like a real bakery! And if somebody asks about the photo, the answer is already there.',
  keep: FLYER,
};

const LABEL = 'Documents/Label rye flour.docx';
const licenceAlone: Task = {
  id: 'licence.alone',
  title: 'A picture for the new bag',
  minutes: 7,
  competences: ['3.3', '3.1', '1.3'],
  from: 'ruth',
  ask: `Our rye flour gets a new bag. Please put a wheat or rye picture from Picture Shelf (${SHELF_SITE}) into "Label rye flour". The print shop will cut the picture round, so we must be allowed to change it. And of course we sell the bag. Do not forget the name of the photographer.`,
  start(pc) {
    put(pc, LABEL, wordDoc(letter(para('Rye flour', 'title'), '', `16 kg. ${COMPANY.name}, ${COMPANY.address}`)));
    openLarge(pc, LABEL);
  },
  goal: (pc) => verdict(
    'D Lund allows both: to change the picture and to sell the bag. The name stands on the label.',
    pictureProblem(pc, LABEL, [SHOTS.field], { ...WHY_NOT, [SHOTS.sheaf.image]: 'The picture with the sheaf has the letters ND: you may use it, but not change it. The print shop wants to cut it round. That is a change.' }),
  ),
  guide: [
    ...getPicture('Wheat', SHOTS.field, 'We sell the bag, so NC is out. We cut the picture, so ND is out. Click "Download" under the wheat field.'),
    backToWord,
    ...insertPicture(2, LABEL, SHOTS.field),
  ],
  other: [
    go.click('task:browser'), go.typeEnter('address-bar', SHELF_SITE), go.click('link:Wheat'), go.click('download:field'), ...insertFast(2, SHOTS.field), go.write('word-page', 'Wheat field, photo by D Lund, CC BY 4.0'), go.press('Ctrl+S'),
  ],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', `${SHELF_SITE}/wheat`), go.click('download:sheaf'), ...insertFast(2, SHOTS.sheaf), go.press('Ctrl+S')], expect: 'letters ND' },
  hints: { question: 'We sell it and we cut it. Which letters in a licence forbid one of these?', area: `The page ${SHELF_SITE}/licences explains the letters.` },
  reply: 'The print shop has it. They asked: "Are you sure that you may cut it?" I could say yes.',
  keep: LABEL,
};

const PRICES = 'Documents/Price list cover.docx';
const licenceAgain: Task = {
  id: 'licence.again',
  title: 'May we use this one?',
  minutes: 7,
  competences: ['3.3', '1.2', '3.1'],
  from: 'ines',
  ask: `Owen made the cover of our new price list. The photo is lovely, but I am not sure that we may use it. It comes from Picture Shelf (${SHELF_SITE}). Please look at its licence. If it is not allowed, change it for one that is, with the right line under it. The price list goes to all customers.`,
  start(pc) {
    const { sunset } = SHOTS;
    put(pc, PRICES, wordDoc(letter(para('Price list, summer 2027', 'title'), { kind: 'picture', image: sunset.image, alt: sunset.alt }, `Photo: ${sunset.alt} by ${sunset.by}`, 'Valid from 1 June 2027')));
    openLarge(pc, PRICES);
  },
  goal: (pc) => verdict(
    'A price list is business, and this licence allows it. The line under the picture names the right person.',
    pictureProblem(pc, PRICES, [SHOTS.field, SHOTS.sheaf, SHOTS.loaf]),
    textOf(docOfFile(pc, PRICES)).includes(SHOTS.sunset.by) && `The new picture is right, but the old line is still there. ${SHOTS.sunset.by} did not make this picture. Delete the line.`,
  ),
  guide: [
    ...getPicture('Wheat', SHOTS.field, 'Look at "Wheat at sunset": NC, not for business. A price list is business. Click "Download" under the wheat field.'),
    backToWord,
    click(`picture:${SHOTS.sunset.alt}`, 'Click the old picture. It gets a frame.'),
    press('Delete', 'Press the key Delete. The picture is gone.', (pc) => pictures(pc, PRICES).length === 0),
    select('line:2', `Photo: ${SHOTS.sunset.alt} by ${SHOTS.sunset.by}`, 'Select the old line about the photo.', (pc) => wordOpen(pc)?.sel?.from.block === 1 && wordOpen(pc)?.sel?.to.offset !== wordOpen(pc)?.sel?.from.offset),
    press('Delete', 'Press Delete once more. The line is empty now.', (pc) => !textOf(wordOpen(pc)?.doc).includes(SHOTS.sunset.by)),
    ...insertPicture(2, PRICES, SHOTS.field),
  ],
  other: [
    go.click('task:browser'), go.typeEnter('address-bar', `${SHELF_SITE}/wheat`), go.click('download:sheaf'), go.click('task:word'),
    go.select('line:3', `Photo: ${SHOTS.sunset.alt} by ${SHOTS.sunset.by}`), go.write('word-page', credit(SHOTS.sheaf)), go.click(`picture:${SHOTS.sunset.alt}`), go.press('Delete'),
    go.click('line:1'), go.press('End'), go.press('Enter'), go.click('tab-Insert'), go.click('pictures'), go.click('menu:This Device...'), go.click('pick-nav:Downloads'), go.double(`pick:${SHOTS.sheaf.file}`), go.press('Ctrl+S'),
  ],
  wrong: { act: [go.press('Ctrl+S')], expect: 'not for business' },
  hints: { question: 'Is a price list something private, or is it business?', area: 'Find the same photo on the page "Wheat" and read the line "Licence".' },
  reply: 'Owen says that he did not know there were letters behind the pictures. Now he does.',
};

/* 2. A rule in Mail */

const ORDERS = 'Orders';
const lastRule = (pc: Pc): MailRule | undefined => pc.mail.rules.at(-1);
const folderOf = (pc: Pc, id: string): string | undefined => pc.mail.messages.find((m) => m.id === id)?.folder;
const person = ({ name, address }: { name: string; address: string }) => ({ name, address });
const makeRule = (field: 'subject' | 'from', word: string, folder: string): Step[] => [
  click('rules', 'Click "Rules" at the top.', (pc) => winOf(pc, 'mail')?.data.rules ?? false),
  click('add-rule', 'Click "Add new rule".'),
  ...(field === 'from' ? [click('rule-field', 'Click the first box, "the subject contains".'), click('menu:the sender contains', 'Click "the sender contains".')] : []),
  type('rule-text', word, `In the empty box, type: ${word}`),
  click('rule-folder', 'Click "Choose a folder".'),
  click(`menu:${folder}`, `Click ${folder}.`),
  click('rule-save', 'Click "Save rule".', (pc) => pc.mail.rules.some((r) => r.contains === word && r.folder === folder)),
  click('rule-run', 'Click "Run rules on the inbox now". The messages that are here already move too.', (pc) => pc.mail.messages.some((m) => m.folder === folder)),
];

/** Tries the rules with messages that come later. The first rule that fits counts, as in Mail. */
const goesTo = (pc: Pc, name: string, address: string, subject: string): string => {
  const rule = pc.mail.rules.find((r) => matchesRule({ id: '', folder: 'inbox', from: { name, address }, to: [], cc: [], bcc: [], subject, at: pc.now, body: [], attachments: [], read: false, flagged: false }, r));
  if (!rule || rule.action === 'flag') return 'inbox';
  return rule.action === 'delete' ? 'deleted' : (rule.folder ?? 'inbox');
};

const rulePractice: Task = {
  id: 'mail-rule.practice',
  title: 'Mail sorts the orders for you',
  minutes: 5,
  competences: ['3.4', '1.3', '2.1'],
  from: 'owen',
  ask: 'Every day about ten orders arrive, between all the other messages. I always search for them! The customers write "Order" in the subject. Can Mail put these messages into the folder "Orders" by itself?',
  start(pc) {
    pc.mail.folders.push(ORDERS);
    mail(pc, { id: 'o1', from: person(CUSTOMERS.brightwater), at: today(pc, '07:30'), subject: 'Order for Tuesday', body: [`10 bags of ${PRODUCTS.bread.name}, please.`] });
    mail(pc, { id: 'x1', from: person(PEOPLE.ruth), at: today(pc, '07:45'), subject: 'Lunch on Friday', body: ['We all eat together at 12:30. Who comes?'] });
    mail(pc, { id: 'o2', from: person(CUSTOMERS.station), at: today(pc, '08:05'), subject: 'Our order, week 17', body: ['The same as last week, thank you.'] });
    mail(pc, { id: 'x2', from: person(CUSTOMERS.fennel), at: today(pc, '08:10'), subject: 'Question about the bill', body: ['Hello Priya, is the discount for March in it?'] });
    mail(pc, { id: 'o3', from: person(CUSTOMERS.corner), at: today(pc, '08:22'), subject: 'Order: 4 bags of rye', body: ['Please bring them on Thursday.'] });
  },
  goal(pc) {
    const rule = lastRule(pc);
    const caught = ['Lunch on Monday', 'The new price list', 'Question about Friday'].find((s) => goesTo(pc, PEOPLE.ruth.name, PEOPLE.ruth.address, s) !== 'inbox');
    return verdict(
      'Three orders are in their folder. The next one goes there by itself, also at night.',
      !rule && (folderOf(pc, 'o1') === ORDERS ? 'You moved the orders with your own hand. Tomorrow you would do it again. Click "Rules" and let Mail do it.' : 'There is no rule yet. Click "Rules" at the top of Mail, then "Add new rule".'),
      rule?.action === 'delete' && 'Your rule deletes the orders. Nobody would see them. Delete the rule and make one that moves them.',
      goesTo(pc, CUSTOMERS.corner.name, CUSTOMERS.corner.address, 'Order for May') !== ORDERS && 'A new message with the subject "Order for May" would not go to the folder "Orders". Look at the word and the folder in your rule.',
      caught && `Your rule catches too much. A message from Ruth with the subject "${caught}" would also disappear from the inbox.`,
      goesTo(pc, CUSTOMERS.harbour.name, CUSTOMERS.harbour.address, 'Order') !== ORDERS && 'Your rule works for one customer only. All customers write "Order" in the subject.',
      ['o1', 'o2', 'o3'].some((id) => folderOf(pc, id) === 'inbox') && 'The rule is right for new messages. The orders of this morning are still in the inbox. Open "Rules" again and click "Run rules on the inbox now".',
    );
  },
  guide: [openMail, ...makeRule('subject', 'order', ORDERS)],
  other: [
    go.click('task:mail'),
    ...['Order for Tuesday', 'Our order, week 17', 'Order: 4 bags of rye'].flatMap((s) => [go.click(`mail:${s}`), go.click('move-to'), go.click(`menu:${ORDERS}`)]),
    go.click('rules'), go.click('add-rule'), go.type('rule-text', 'Order'), go.click('rule-folder'), go.click(`menu:${ORDERS}`), go.click('rule-save'), go.click('rules-close'),
  ],
  wrong: { act: [go.click('task:mail'), go.click('rules'), go.click('add-rule'), go.type('rule-text', 'e'), go.click('rule-folder'), go.click(`menu:${ORDERS}`), go.click('rule-save'), go.click('rule-run'), go.click('rules-close')], expect: 'catches too much' },
  hints: { question: 'Which word do all orders have, and the other messages not?', area: 'The button "Rules" is at the top of Mail, next to the flag.' },
  reply: 'Three new orders since then, and all of them are in the folder. I feel like I have an assistant!',
};

const FLOUR = 'Northmill';
const ruleAlone: Task = {
  id: 'mail-rule.alone',
  title: 'A rule that does not catch too much',
  minutes: 6,
  competences: ['3.4', '1.3', '5.3'],
  from: 'priya',
  ask: 'Can Mail collect everything from our supplier Northmill in the folder "Northmill"? Careful: customers write about Northmill flour too. Their questions must stay in the inbox. The two messages from Northmill that are here already should go into the folder as well.',
  start(pc) {
    pc.mail.folders.push(FLOUR);
    const mill = { name: 'Accounts', address: SUPPLIERS.northmill.address };
    mail(pc, { id: 'n1', from: mill, at: today(pc, '06:30'), subject: 'Invoice 2027-0418', body: ['Please find our invoice attached.'], attachments: [attach('2027-0418.xlsx', sheetFile(sheetOf('Invoice', [['Item', 'Total'], [PRODUCTS.rye.name, 438]])))] });
    mail(pc, { id: 'c1', from: person(CUSTOMERS.fennel), at: today(pc, '07:15'), subject: 'Is the Northmill flour organic?', body: ['A guest asked us. Do you know it?'] });
    mail(pc, { id: 'n2', from: { name: 'Delivery', address: 'delivery@northmill.example' }, at: today(pc, '07:40'), subject: 'We come one hour later', body: ['The driver arrives at 11:00 today, not at 10:00.'] });
    mail(pc, { id: 'c2', from: person(CUSTOMERS.brightwater), at: today(pc, '08:12'), subject: 'Northmill or Dalby?', body: ['Which flour is better for croissants?'] });
  },
  goal(pc) {
    return verdict(
      'Every message from Northmill goes into the folder, and no question from a customer gets lost.',
      !lastRule(pc) && 'There is no rule yet. Click "Rules" at the top of Mail, then "Add new rule".',
      goesTo(pc, CUSTOMERS.corner.name, CUSTOMERS.corner.address, 'Price of Northmill flour?') !== 'inbox' && 'A customer who writes "Price of Northmill flour?" would disappear from the inbox. Your rule looks at the subject. Let it look at the sender.',
      goesTo(pc, 'Accounts', SUPPLIERS.northmill.address, 'Invoice 2027-0502') !== FLOUR && 'The next invoice from Northmill would not go into the folder. Look at the address of the sender: what do all addresses of this company have in common?',
      goesTo(pc, 'Delivery', 'delivery@northmill.example', 'Tomorrow') !== FLOUR && 'Your rule catches the invoices only. The driver writes from another address of the same company. Use the part after the @.',
      ['n1', 'n2'].some((id) => folderOf(pc, id) !== FLOUR) && 'The rule is right. The two old messages are still outside. Open "Rules" and click "Run rules on the inbox now".',
      ['c1', 'c2'].some((id) => folderOf(pc, id) !== 'inbox') && 'The rule is right now, but a question from a customer is still in the wrong folder. Move it back to the inbox.',
    );
  },
  guide: [
    openMail,
    click('mail:Invoice 2027-0418', 'Click the invoice from Northmill and look at the address: it ends with northmill.example. All addresses of this company do.', (pc) => winOf(pc, 'mail')?.data.open === 'n1'),
    ...makeRule('from', 'northmill.example', FLOUR),
  ],
  other: [
    go.click('task:mail'), go.click('mail:Invoice 2027-0418'), go.click('move-to'), go.click(`menu:${FLOUR}`), go.click('mail:We come one hour later'), go.click('move-to'), go.click(`menu:${FLOUR}`),
    go.click('rules'), go.click('add-rule'), go.click('rule-field'), go.click('menu:the sender contains'), go.type('rule-text', '@northmill'), go.click('rule-folder'), go.click(`menu:${FLOUR}`), go.click('rule-save'), go.click('rules-close'),
  ],
  wrong: { act: [go.click('task:mail'), go.click('rules'), go.click('add-rule'), go.type('rule-text', 'Northmill'), go.click('rule-folder'), go.click(`menu:${FLOUR}`), go.click('rule-save'), go.click('rule-run'), go.click('rules-close')], expect: 'Let it look at the sender' },
  hints: { question: 'What is the same in every message from Northmill, and never in a message from a customer?', area: 'A rule can look at the subject or at the sender. Open a message from Northmill and read the address.' },
  reply: 'All invoices are in one place, and I still saw the croissant question. Exactly right.',
};

const marta = person(CUSTOMERS.corner);
const RUN_BACK = ['l1', 'l2'];
const ruleAgain: Task = {
  id: 'mail-rule.again',
  title: 'Where do the messages from Marta go?',
  minutes: 6,
  competences: ['5.1', '3.4', '1.3'],
  from: 'ines',
  ask: 'Marta from Corner Loaf called. She wrote to us twice, and nobody answered. I do not see anything in the inbox. Can you find out where her messages are, bring them back to the inbox, and make sure that this does not happen again?',
  start(pc) {
    pc.mail.rules.push({ id: 'r0', field: 'subject', contains: 'free', action: 'delete' });
    mail(pc, { id: 'ad', from: { name: 'Tray World', address: 'news@trayworld.example' }, at: '2027-04-20T06:00:00', subject: 'FREE spoon with every tray', body: ['Only this week.'], folder: 'deleted' });
    mail(pc, { id: 'l1', from: marta, at: '2027-04-20T10:20:00', subject: 'Are you free on Thursday?', body: ['Hello, I would like to look at the new flour with you. Thursday at 10?', 'Marta'], folder: 'deleted' });
    mail(pc, { id: 'l2', from: marta, at: '2027-04-21T09:05:00', subject: 'Order, delivery free as always?', body: ['6 bags of bread flour, please. And did you see my question about Thursday?', 'Marta'], folder: 'deleted' });
    mail(pc, { id: 'w1', from: person(PEOPLE.ruth), at: today(pc, '08:00'), subject: 'Coffee machine', body: ['The new one arrives today.'] });
  },
  goal(pc) {
    const lost = RUN_BACK.filter((id) => folderOf(pc, id) !== 'inbox').length;
    const again = goesTo(pc, marta.name, marta.address, 'Is there a free place on Friday?') !== 'inbox';
    return verdict(
      'The rule was the reason: it deleted every message with the word "free". Marta gets her answer now.',
      lost === 2 && !again && 'The rule is gone, so new messages arrive again. But the two messages from Marta are still in "Deleted Items". Move them to the inbox.',
      lost > 0 && `${lost === 2 ? 'The messages from Marta are' : 'One message from Marta is'} not in the inbox yet. Look in "Deleted Items" and use "Move to".`,
      again && 'The messages are back. But why did they go there? The next message with the word "free" in the subject disappears again. Look at "Rules".',
    );
  },
  guide: [
    openMail,
    click('mail-folder:Deleted Items', 'On the left, click "Deleted Items".', (pc) => winOf(pc, 'mail')?.data.folder === 'deleted'),
    click('mail:Are you free on Thursday?', 'Two messages from Marta are here. Click the first one.', (pc) => winOf(pc, 'mail')?.data.open === 'l1'),
    click('move-to', 'Click "Move to".'),
    click('menu:Inbox', 'Click Inbox.', (pc) => folderOf(pc, 'l1') === 'inbox'),
    click('mail:Order, delivery free as always?', 'Click the second message.', (pc) => winOf(pc, 'mail')?.data.open === 'l2'),
    click('move-to', 'Click "Move to".'),
    click('menu:Inbox', 'Click Inbox.', (pc) => folderOf(pc, 'l2') === 'inbox'),
    click('rules', 'Nobody deleted them by hand. Click "Rules".', (pc) => winOf(pc, 'mail')?.data.rules ?? false),
    click('delete-rule:free', 'Somebody wanted to stop adverts: every message with "free" is deleted. Click the bin next to this rule.', (pc) => pc.mail.rules.length === 0),
    click('rules-close', 'Click Close.', (pc) => !winOf(pc, 'mail')?.data.rules),
  ],
  other: [
    go.click('task:mail'), go.click('rules'), go.click('delete-rule:free'), go.click('rules-close'), go.click('mail-folder:Deleted Items'),
    go.click('mail:Order, delivery free as always?'), go.click('move-to'), go.click('menu:Inbox'), go.click('mail:Are you free on Thursday?'), go.click('move-to'), go.click('menu:Inbox'),
  ],
  wrong: { act: [go.click('task:mail'), go.click('mail-folder:Deleted Items'), ...['Are you free on Thursday?', 'Order, delivery free as always?'].flatMap((s) => [go.click(`mail:${s}`), go.click('move-to'), go.click('menu:Inbox')])], expect: 'Look at "Rules"' },
  hints: { question: 'Nobody deleted these messages by hand. Who or what did it?', area: 'Look in "Deleted Items" first, then at "Rules". What do the subjects have in common?' },
  reply: 'So a rule of ours was eating her messages. I called Marta and said sorry. She laughed.',
};

export const OFFICE_SKILLS: Skill[] = [
  {
    id: 'licence', day: 6, title: 'Use a picture of somebody else', minutes: 14, competences: ['3.3'], can: 'find a picture that you may use, and name the maker',
    lesson: [
      {
        title: 'On the web is not the same as free',
        text: [
          'Whoever makes a photo, a text or a song decides what others may do with it. This right is called [[copyright]]. It begins by itself, also without the sign ©.',
          'So a picture from an image search is not yours to print. Companies get expensive letters for that.',
          'But many people allow it. They put a [[licence]] on the picture, a short text with the conditions. Websites such as Wikimedia Commons and Openverse collect these pictures.',
          'With no licence next to it, the answer is no, until you have asked the maker.',
        ],
      },
      {
        title: 'Four pairs of letters',
        text: [
          'The most common licences are called Creative Commons, or CC. The letters tell you the conditions.',
          'BY: name the maker.',
          'NC: not for business.',
          'ND: use it as it is. A changed version, also a cut one, stays with you.',
          'SA: if you change it, share your version with the same licence.',
          'CC0: no conditions at all.',
          'A good line under a picture names the picture, the maker and the licence: "Photo: Rye loaf by M Okoro, CC BY 4.0".',
        ],
      },
    ],
    questions: [
      {
        id: 'q-licence-1', competence: '3.3', ask: 'You find a photo with the licence CC BY-NC. Where may you use it, with the name of the maker?',
        options: [
          { text: 'On the invitation to my birthday', right: true, because: 'A birthday is private. NC forbids business only.' },
          { text: 'On the menu of a café', because: 'A café earns money, and the menu is part of that. NC means: not for business.' },
          { text: 'Nowhere, NC means "no copying"', because: 'NC stands for "non-commercial". Private use is allowed.' },
        ],
      },
      {
        id: 'q-licence-2', competence: '3.3', ask: 'A photo in a web shop has no licence and no name. You want it for a flyer.',
        options: [
          { text: 'I ask the shop, or I look for another photo.', right: true, because: 'Without a licence the maker keeps all rights. A short email is often enough to get a yes.' },
          { text: 'I use it, because there is no © on it.', because: 'The right exists without any sign.' },
          { text: 'I use it and write "from the internet" under it.', because: 'The internet is not a person. The maker has not agreed.' },
        ],
      },
    ],
    practice: licencePractice, alone: licenceAlone, again: licenceAgain,
  },
  {
    id: 'mail-rule', day: 6, title: 'Let Mail sort for you', minutes: 11, extra: true, competences: ['3.4', '1.3'], can: 'write a rule that sorts your email, and find a rule that goes wrong',
    lesson: [
      {
        title: 'When this, then that',
        text: [
          'A [[rule]] is a small program that you write yourself. It has two parts. When: "the subject contains Order". Then: "move it to the folder Orders".',
          'The computer does exactly what the rule says, nothing more. It does not understand what you meant. A rule with the word "order" also catches "in order to help you".',
          'So before you save, try it in your head with three messages: one that it should catch, one that it should not, and one that is difficult.',
          'After some days, look into the folder. Is something in it that does not belong there?',
        ],
      },
    ],
    questions: [
      {
        id: 'q-mail-rule-1', competence: '3.4', ask: 'Your rule says: when the subject contains "bank", delete it. Which message do you lose by mistake?',
        options: [
          { text: '"Party on the river bank, Saturday"', right: true, because: 'The rule sees only the letters b-a-n-k. It does not know that this is an invitation.' },
          { text: '"Your invoice for April"', because: 'The word "bank" is not in this subject. The rule does nothing.' },
          { text: 'None, the computer knows the difference', because: 'It does not. It compares letters.' },
        ],
      },
      {
        id: 'q-mail-rule-2', competence: '3.4', ask: 'What is a good first action for a new rule?',
        options: [
          { text: 'Move it to a folder', right: true, because: 'If the rule catches the wrong message, you still find it. Delete only when the rule worked well for some weeks.' },
          { text: 'Delete it', because: 'If the word in your rule is too wide, important messages are gone and you do not see it.' },
        ],
      },
    ],
    practice: rulePractice, alone: ruleAlone, again: ruleAgain,
  },
];
