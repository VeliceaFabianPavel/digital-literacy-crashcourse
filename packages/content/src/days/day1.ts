import { find, openNode, plugIn, recycle, splitName, winOf, type FileContent, type Pc } from '@lumen/sim';
import { invoiceDoc, letter, pdf, photo, put, sheetFile, sheetOf, wordDoc, words } from '../build.ts';
import { CUSTOMERS, PRODUCTS, SUPPLIERS } from '../company.ts';
import { at, click, double, drag, explorerAt, fileOpen, go, has, hover, inFolder, judge, openOn, placeText, press, right, selected, type, typeEnter, whereIs } from '../steps.ts';
import type { Mishap, Skill, Task } from '../types.ts';

type Files = [path: string, content: FileContent, modified?: string][];
const putAll = (pc: Pc, files: Files): void => {
  for (const [path, content, modified] of files) put(pc, path, content, modified);
};
const nameOf = (path: string): string => path.split('/').at(-1) ?? '';
const openExplorer = click('task:explorer', 'Click the yellow folder at the bottom. It opens File Explorer.', (pc) => openOn(pc, 'explorer'));
const openFolder = (name: string) => click(`nav:${name}`, `On the left, click ${name}.`, explorerAt(name));

const DELETED: Mishap = {
  when: (pc) => pc.facts.includes('deleted-forever'),
  say: 'The files are gone for good. "Delete" sends a file to the Recycle Bin first. When you empty the bin, or delete a file inside it, Windows cannot bring it back.',
};
const EXTENSION: Mishap = {
  when: (pc) => pc.facts.includes('extension-changed'),
  say: 'You changed the letters after the dot. Windows uses them to choose the app that opens the file, so it may not open now.',
};
const REPLACED: Mishap = {
  when: (pc) => pc.facts.includes('replaced-file'),
  say: 'A file with the same name was already there. You chose "Replace", so the old file is gone.',
};

/* 1. Two windows side by side */

const sideBySide = (pc: Pc, a: string, b: string) => {
  const [x, y] = [fileOpen(pc, a), fileOpen(pc, b)];
  if (!x || !y) return 'missing' as const;
  if (x.state === 'min' || y.state === 'min') return 'hidden' as const;
  if (x.state === 'max' || y.state === 'max') return 'covered' as const;
  if (x.zone && y.zone) return x.zone === y.zone ? ('covered' as const) : ('ok' as const);
  if (x.zone || y.zone) return 'one' as const;
  const apart = x.rect.x + x.rect.w <= y.rect.x + 12 || y.rect.x + y.rect.w <= x.rect.x + 12;
  return apart ? ('ok' as const) : ('covered' as const);
};
const SIDE_WHY = {
  missing: 'One of the two files is not open. Open both first.',
  hidden: 'One window is hidden. Click its icon at the bottom of the screen to bring it back.',
  covered: 'One window covers the other, so you can read only one of them.',
  one: 'One window is in its half of the screen. The other one is not in the second half yet.',
  ok: '',
};
const sideJudge = (pc: Pc, a: string, b: string): [boolean, string] => {
  const state = sideBySide(pc, a, b);
  return [state === 'ok', SIDE_WHY[state]];
};

const deliveryNote = (no: string, from: string, lines: [string, number][]) =>
  letter({ kind: 'p', style: 'title', runs: [{ text: from }] }, { kind: 'p', style: 'h1', runs: [{ text: `Delivery note ${no}` }] }, { kind: 'table', header: true, rows: [['Item', 'Quantity'], ...lines.map(([n, q]) => [n, String(q)])] });

const snapPractice: Task = {
  id: 'side-by-side.practice',
  title: 'Compare an order with a delivery',
  minutes: 2,
  competences: ['5.2'],
  from: 'priya',
  ask: 'Our order and the delivery note from Northmill are both open. Please put them next to each other. I want to compare the numbers.',
  start(pc) {
    const note = put(pc, 'Downloads/Delivery note 4417.pdf', pdf(deliveryNote('4417', SUPPLIERS.northmill.name, [[PRODUCTS.bread.name, 40], [PRODUCTS.rye.name, 10]])));
    const order = put(pc, 'Documents/Orders/Order to Northmill.txt', words(`Order to Northmill, 9 April\n\n${PRODUCTS.bread.name}: 40\n${PRODUCTS.rye.name}: 12`));
    openNode(pc, note);
    openNode(pc, order);
  },
  goal: (pc) => judge('Both windows are on the screen. You can read the order and the delivery note together.', sideJudge(pc, 'Delivery note 4417.pdf', 'Order to Northmill.txt')),
  guide: [
    hover('maximize@notepad', 'Move the pointer to the square at the top right of the order. Do not click. Wait until small boxes appear.', (pc) => pc.shell.snapFor !== null),
    click('snap:left', 'Click the left half of the first box.', (pc) => fileOpen(pc, 'Order to Northmill.txt')?.zone === 'left'),
    click('assist:viewer', 'Windows shows your other windows. Click the delivery note.'),
  ],
  other: [go.press('Win+Left', 'title-bar@notepad'), go.click('assist:viewer')],
  wrong: { act: [go.click('maximize@notepad')], expect: 'covers the other' },
  hints: { question: 'Do you need the whole screen for each window, or half of it?', area: 'Look at the three buttons at the top right of a window.' },
  reply: 'Thank you. We ordered 12 rye flour and got 10. I will call them.',
};

const snapAlone: Task = {
  id: 'side-by-side.alone',
  title: 'Find what is missing on the van',
  minutes: 4,
  competences: ['5.2', '1.3'],
  from: 'owen',
  ask: 'Morning! In Documents > Orders you find the order from Corner Loaf and my van list. Something from the order is not on the van. Put the two side by side, add the missing thing at the end of the van list and save it. Leave both on the screen, I will come and look.',
  start(pc) {
    putAll(pc, [
      ['Documents/Orders/Corner Loaf order.pdf', pdf(letter({ kind: 'p', style: 'h1', runs: [{ text: 'Order from Corner Loaf, Eastholt' }] }, { kind: 'table', header: true, rows: [['Item', 'Quantity'], [PRODUCTS.bread.name, '6'], [PRODUCTS.salt.name, '2'], [PRODUCTS.yeast.name, '10'], [PRODUCTS.bags.name, '1']] }))],
      ['Documents/Orders/Van list.txt', words(`Corner Loaf\n${PRODUCTS.bread.name}: 6\n${PRODUCTS.salt.name}: 2\n${PRODUCTS.bags.name}: 1`)],
    ]);
  },
  goal(pc) {
    const list = at(pc, 'Documents/Orders/Van list.txt');
    const saved = list?.content?.type === 'text' ? list.content.text.toLowerCase() : '';
    const typed = winOf(pc, 'notepad')?.data.text.toLowerCase() ?? '';
    return judge(
      'You compared the two lists, found the yeast and saved the van list.',
      [typed.includes('yeast') || saved.includes('yeast'), 'The van list is still not complete. Read both lists line by line. One product is only in the order.'],
      [saved.includes('yeast'), 'You typed the missing product, but the file is not saved. The dot or star next to the name shows that. Press Ctrl+S.'],
      sideJudge(pc, 'Corner Loaf order.pdf', 'Van list.txt'),
    );
  },
  guide: [
    openExplorer,
    openFolder('Documents'),
    double('file:Orders', 'Double-click the folder Orders.', explorerAt('Documents/Orders')),
    double('file:Corner Loaf order.pdf', 'Double-click the order to open it.', (pc) => Boolean(fileOpen(pc, 'Corner Loaf order.pdf'))),
    click('task:explorer', 'Go back to File Explorer at the bottom.'),
    double('file:Van list.txt', 'Now open the van list.', (pc) => Boolean(fileOpen(pc, 'Van list.txt'))),
    hover('maximize@notepad', 'Rest the pointer on the square at the top right of the van list.', (pc) => pc.shell.snapFor !== null),
    click('snap:left', 'Choose the left half.', (pc) => fileOpen(pc, 'Van list.txt')?.zone === 'left'),
    click('assist:viewer', 'Click the order.', (pc) => sideBySide(pc, 'Corner Loaf order.pdf', 'Van list.txt') === 'ok'),
    { say: 'Click at the end of the van list, press Enter and type what is missing: Fresh yeast 1 kg: 10', act: { do: 'type', t: 'notepad-text', text: `\n${PRODUCTS.yeast.name}: 10`, add: true }, until: (pc) => /yeast/i.test(winOf(pc, 'notepad')?.data.text ?? '') },
    press('Ctrl+S', 'Save the list: hold Ctrl and press S.', (pc) => { const c = at(pc, 'Documents/Orders/Van list.txt')?.content; return c?.type === 'text' && /yeast/i.test(c.text); }, 'notepad-text'),
  ],
  other: [
    go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Orders'), go.double('file:Van list.txt'),
    { do: 'type', t: 'notepad-text', text: '\nyeast 10', add: true }, go.click('menu-file@notepad'), go.click('menu:Save'),
    go.click('task:explorer'), go.double('file:Corner Loaf order.pdf'), go.press('Win+Right', 'title-bar@viewer'), go.click('assist:notepad'),
  ],
  wrong: {
    act: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Orders'), go.double('file:Van list.txt'), { do: 'type', t: 'notepad-text', text: '\nyeast 10', add: true }],
    expect: 'not saved',
  },
  hints: { question: 'Which product is in the order, but not in the van list?', area: 'Both files are in Documents > Orders. File Explorer opens them.' },
  reply: 'Yeast! Of course. Ten packs are on the van now. Thanks.',
  keep: 'Documents/Orders/Van list.txt',
};

const snapAgain: Task = {
  ...snapPractice,
  id: 'side-by-side.again',
  title: 'Compare two lists',
  minutes: 3,
  from: 'tomas',
  ask: 'on the desktop are the shelf count and the stock list. open both and put them next to each other pls, i check them from here',
  start: (pc) => putAll(pc, [
    ['Desktop/Shelf count.txt', words(`Shelf count\n\n${PRODUCTS.boxes.name}: 31\n${PRODUCTS.trays.name}: 18`)],
    ['Desktop/Stock list.pdf', pdf(letter('Stock list', { kind: 'table', header: true, rows: [['Item', 'In stock'], [PRODUCTS.boxes.name, '31'], [PRODUCTS.trays.name, '20']] }))],
  ]),
  goal: (pc) => judge('Both lists are open next to each other.', sideJudge(pc, 'Shelf count.txt', 'Stock list.pdf')),
  guide: [
    double('file:Shelf count.txt', 'Double-click the shelf count on the desktop.', (pc) => Boolean(fileOpen(pc, 'Shelf count.txt'))),
    hover('maximize@notepad', 'Rest the pointer on the square at the top right.', (pc) => pc.shell.snapFor !== null),
    click('snap:right', 'Choose the right half, so that you still see the desktop.', (pc) => fileOpen(pc, 'Shelf count.txt')?.zone === 'right'),
    double('file:Stock list.pdf', 'Double-click the stock list.', (pc) => Boolean(fileOpen(pc, 'Stock list.pdf'))),
    hover('maximize@viewer', 'Rest the pointer on its square.', (pc) => pc.shell.snapFor !== null),
    click('snap:left', 'Choose the left half.'),
  ],
  other: [go.double('file:Shelf count.txt'), go.press('Win+Right', 'title-bar@notepad'), go.double('file:Stock list.pdf'), go.press('Win+Left', 'title-bar@viewer')],
  wrong: { act: [go.double('file:Shelf count.txt')], expect: 'not open' },
  reply: 'trays are wrong. 18 on the shelf, 20 in the list. fixing it',
};

/* 2. Names that say what is inside */

const sameName = (a: string, b: string): boolean => a.toLowerCase().replace(/\s+/g, ' ').trim() === b.toLowerCase();

const renamed = (pc: Pc, folder: string, old: string, name: string, said: string) => {
  const ext = splitName(old).ext;
  const items = Object.values(pc.fs.nodes).filter((n) => n.parent === find(pc.fs, folder)?.id);
  const right = items.some((n) => sameName(n.name, name));
  const double = items.find((n) => ext && sameName(n.name, `${name}.${ext}`));
  const near = items.find((n) => n.name !== old && splitName(n.name).ext === ext && n.name.slice(0, 4).toLowerCase() === name.slice(0, 4).toLowerCase());
  return judge(
    said,
    [!double, `The name now ends with .${ext} two times. Windows hides the ending, so you do not need to type it.`],
    [right || !near, `The name is "${splitName(near?.name ?? '').base}". Compare it letter by letter with "${splitName(name).base}".`],
    [right, `No file in ${folder.replaceAll('/', ' > ')} is called "${splitName(name).base}" yet.`],
  );
};

const scan = (from: { name: string }, no: string, item: { name: string; price: number }, count: number) =>
  pdf(invoiceDoc({ no, from: from.name, date: '2027-04-08', lines: [{ name: item.name, count, price: Math.round(item.price * 72) / 100 }] }));

const namePractice: Task = {
  id: 'name-files.practice',
  title: 'Give the scan a real name',
  minutes: 2,
  competences: ['1.3'],
  from: 'priya',
  ask: 'The scanner saved the new Northmill invoice as "scan0041" in Downloads. Nobody will find that again. Please call it "Northmill invoice 2027-04".',
  start: (pc) => putAll(pc, [['Downloads/scan0041.pdf', scan(SUPPLIERS.northmill, 'N-2307', PRODUCTS.bread, 40)]]),
  goal: (pc) => renamed(pc, 'Downloads', 'scan0041.pdf', 'Northmill invoice 2027-04.pdf', 'The file has a name that says who sent it, what it is and when.'),
  guide: [
    openExplorer,
    openFolder('Downloads'),
    click('file:scan0041.pdf', 'Click the file one time. It turns blue: it is selected.', selected('scan0041.pdf')),
    press('F2', 'Press the key F2 at the top of the keyboard. Now you can change the name.', (pc) => winOf(pc, 'explorer')?.data.renaming !== null, 'file:scan0041.pdf'),
    typeEnter('rename-box', 'Northmill invoice 2027-04', 'Type: Northmill invoice 2027-04. Then press Enter.', (pc) => inFolder(pc, 'Downloads', 'Northmill invoice 2027-04.pdf')),
  ],
  other: [go.click('task:explorer'), go.click('nav:Downloads'), go.right('file:scan0041.pdf'), go.click('menu:Rename'), go.typeEnter('rename-box', 'Northmill invoice 2027-04')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Downloads'), go.click('file:scan0041.pdf'), go.click('rename'), go.typeEnter('rename-box', 'Northmil invoice 04')], expect: 'letter by letter' },
  hints: { question: 'How does Windows know which file you want to rename?', area: 'The file is in Downloads. Downloads is on the left in File Explorer.' },
  mishaps: [EXTENSION],
  reply: 'Found it at the first try. That is how I like it.',
};

const nameAlone: Task = {
  ...namePractice,
  id: 'name-files.alone',
  title: 'Which scan is the Kestrel invoice?',
  minutes: 3,
  ask: 'There are two new scans in Downloads. One of them is the invoice from Kestrel Packaging. Open them to see which one, and call it "Kestrel invoice 2027-04". Leave the other one as it is, please.',
  start: (pc) => putAll(pc, [
    ['Downloads/scan0042.pdf', scan(SUPPLIERS.dalby, 'D-880', PRODUCTS.butter, 6)],
    ['Downloads/scan0043.pdf', scan(SUPPLIERS.kestrel, 'KP-1190', PRODUCTS.boxes, 20)],
  ]),
  goal: (pc) => {
    const swapped = at(pc, 'Downloads/Kestrel invoice 2027-04.pdf')?.content;
    const dalby = swapped?.type === 'pdf' && JSON.stringify(swapped.doc).includes('Dalby');
    if (dalby) return { ok: false, why: 'You renamed the wrong scan. Open the file: this invoice is from Dalby Dairy.' };
    const done = renamed(pc, 'Downloads', 'scan0043.pdf', 'Kestrel invoice 2027-04.pdf', 'You looked inside before you renamed. The Kestrel invoice has its name.');
    return done.ok ? judge(done.said, [has(pc, 'Downloads/scan0042.pdf'), 'The other scan also changed. Priya asked you to leave it.']) : done;
  },
  guide: [
    openExplorer,
    openFolder('Downloads'),
    double('file:scan0043.pdf', 'Double-click the second scan and read who sent it.', (pc) => Boolean(fileOpen(pc, 'scan0043.pdf'))),
    click('close@viewer', 'This is the one from Kestrel. Close the window with the X.', (pc) => !openOn(pc, 'viewer')),
    click('file:scan0043.pdf', 'Click the file one time.', selected('scan0043.pdf')),
    press('F2', 'Press F2.', (pc) => winOf(pc, 'explorer')?.data.renaming !== null, 'file:scan0043.pdf'),
    typeEnter('rename-box', 'Kestrel invoice 2027-04', 'Type: Kestrel invoice 2027-04. Then press Enter.', (pc) => inFolder(pc, 'Downloads', 'Kestrel invoice 2027-04.pdf')),
  ],
  other: [go.click('task:explorer'), go.click('nav:Downloads'), go.click('file:scan0043.pdf'), go.click('rename'), go.typeEnter('rename-box', 'Kestrel invoice 2027-04')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Downloads'), go.click('file:scan0042.pdf'), go.click('rename'), go.typeEnter('rename-box', 'Kestrel invoice 2027-04')], expect: 'Dalby Dairy' },
  hints: { question: 'The names do not help. Where can you see who sent an invoice?', area: 'Both scans are in Downloads. A double-click opens a file.' },
  reply: 'Right file, right name. Thank you.',
};

const nameAgain: Task = {
  ...namePractice,
  id: 'name-files.again',
  title: 'A folder without a name',
  from: 'ines',
  ask: 'Someone made a folder in Documents and left it as "New folder". The returns forms are in it. Please call it "Returns 2027".',
  start: (pc) => putAll(pc, [['Documents/New folder/Return form Fennel and Rye.docx', wordDoc(letter('Return form', `${CUSTOMERS.fennel.name}: 2 x ${PRODUCTS.trays.name}, dented`))]]),
  goal: (pc) => renamed(pc, 'Documents', 'New folder', 'Returns 2027', 'The folder now says what is inside.'),
  guide: [
    openExplorer,
    openFolder('Documents'),
    click('file:New folder', 'Click the folder one time.', selected('New folder')),
    press('F2', 'Press F2.', (pc) => winOf(pc, 'explorer')?.data.renaming !== null, 'file:New folder'),
    typeEnter('rename-box', 'Returns 2027', 'Type: Returns 2027. Then press Enter.', (pc) => has(pc, 'Documents/Returns 2027')),
  ],
  other: [go.click('task:explorer'), go.click('nav:Documents'), go.right('file:New folder'), go.click('menu:Rename'), go.typeEnter('rename-box', 'Returns 2027')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.click('new'), go.click('menu:Folder'), go.typeEnter('rename-box', 'Retuns')], expect: 'called "Returns 2027"' },
  hints: { question: 'Folders change their name in the same way as files. Do you remember the key?', area: 'The folder is in Documents.' },
  reply: 'Good. Everything in this office has a name from now on.',
};

/* 3. Move files */

const notThere = (pc: Pc, file: string, folder: string): string => {
  const node = whereIs(pc, file);
  return node ? `"${splitName(file).base}" is in ${placeText(pc, node)}. It should be in ${folder.replaceAll('/', ' > ')}.` : `"${splitName(file).base}" is not on the PC any more. Look in the Recycle Bin.`;
};
const moved = (pc: Pc, files: string[], from: string, to: string, said: string) =>
  judge(
    said,
    [has(pc, to), `There is no folder "${nameOf(to)}" in ${to.split('/').slice(0, -1).join(' > ')} yet.`],
    ...files.map((f): [boolean, string] => [inFolder(pc, to, f), notThere(pc, f, to)]),
    ...files.map((f): [boolean, string] => [!inFolder(pc, from, f), `The file is in the right folder, but a second copy is still in ${from.replaceAll('/', ' > ')}. "Copy" makes a second file. "Cut" moves the one you have.`]),
  );

const flourInvoice = 'Northmill invoice 2027-04.pdf';
const movePractice: Task = {
  id: 'move-files.practice',
  title: 'Put the invoice away',
  minutes: 2,
  competences: ['1.3'],
  from: 'tomas',
  ask: 'the flour invoice is still in downloads. can you move it to the invoices folder in documents',
  start: (pc) => putAll(pc, [[`Downloads/${flourInvoice}`, scan(SUPPLIERS.northmill, 'N-2307', PRODUCTS.bread, 40)], ['Downloads/Forklift manual.pdf', pdf(letter('Forklift manual, page 1 of 64'))]]),
  goal: (pc) => moved(pc, [flourInvoice], 'Downloads', 'Documents/Invoices', 'The invoice is in Documents > Invoices, and there is only one of it.'),
  guide: [
    openExplorer,
    openFolder('Downloads'),
    click(`file:${flourInvoice}`, 'Click the invoice one time to select it.', selected(flourInvoice)),
    press('Ctrl+X', 'Hold the Ctrl key and press X. This is "cut". The icon turns pale: the file waits for you to place it.', (pc) => pc.clipboard?.kind === 'files' && pc.clipboard.cut, `file:${flourInvoice}`),
    openFolder('Documents'),
    double('file:Invoices', 'Double-click the folder Invoices to open it.', explorerAt('Documents/Invoices')),
    press('Ctrl+V', 'Hold Ctrl and press V. This is "paste".', (pc) => inFolder(pc, 'Documents/Invoices', flourInvoice), 'file-area'),
  ],
  other: [go.click('task:explorer'), go.click('nav:Documents'), go.click('nav:Downloads'), go.right(`file:${flourInvoice}`), go.click('menu:Cut'), go.click('nav:Documents'), go.double('file:Invoices'), go.click('paste')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Downloads'), go.click(`file:${flourInvoice}`), go.click('copy'), go.click('nav:Documents'), go.double('file:Invoices'), go.click('paste')], expect: 'second copy' },
  hints: { question: 'Do you want two files at the end, or one file in a new place?', area: 'Cut, copy and paste are the first icons in the row under the address.' },
  mishaps: [REPLACED, DELETED],
  reply: 'ok thx. northmill is paid now',
};

const FAIR = ['Fair stand.jpg', 'Fair visitors.jpg', 'Fair bread table.jpg'];
const moveAlone: Task = {
  ...movePractice,
  id: 'move-files.alone',
  title: 'Photos from the trade fair',
  minutes: 3,
  from: 'owen',
  ask: 'I put three photos from the trade fair on your desktop, sorry about that! Can you make a folder "Trade fair" in Pictures and move all three into it?',
  start: (pc) => putAll(pc, [
    [`Desktop/${FAIR[0]}`, photo('shop', 'The Lumen stand at the trade fair')],
    [`Desktop/${FAIR[1]}`, photo('van', 'Visitors in front of the van')],
    [`Desktop/${FAIR[2]}`, photo('bread', 'A table with two loaves')],
  ]),
  goal: (pc) => moved(pc, FAIR, 'Desktop', 'Pictures/Trade fair', 'All three photos are in Pictures > Trade fair, and the desktop is clean.'),
  guide: [
    openExplorer,
    openFolder('Pictures'),
    click('new', 'Click New.'),
    click('menu:Folder', 'Click Folder.', (pc) => winOf(pc, 'explorer')?.data.renaming !== null),
    typeEnter('rename-box', 'Trade fair', 'Type the name: Trade fair. Press Enter.', (pc) => has(pc, 'Pictures/Trade fair')),
    openFolder('Desktop'),
    click(`file:${FAIR[2]}@explorer`, 'Click the first photo.', (pc) => winOf(pc, 'explorer')?.data.selected.length === 1),
    { say: 'Hold Shift and click the last photo. Now all three are selected.', act: { do: 'click', t: `file:${FAIR[1]}@explorer`, shift: true }, until: (pc) => winOf(pc, 'explorer')?.data.selected.length === 3 },
    click('cut', 'Click Cut, the scissors.', (pc) => pc.clipboard?.kind === 'files' && pc.clipboard.cut),
    openFolder('Pictures'),
    double('file:Trade fair', 'Open the folder Trade fair.', explorerAt('Pictures/Trade fair')),
    click('paste', 'Click Paste, the small board.', (pc) => inFolder(pc, 'Pictures/Trade fair', FAIR[0] ?? '')),
  ],
  other: [
    go.click('task:explorer'), go.click('nav:Pictures'), go.press('Ctrl+Shift+N', 'file-area'), go.typeEnter('rename-box', 'Trade fair'), go.click('nav:Desktop'),
    go.click(`file:${FAIR[0]}@explorer`), go.ctrlClick(`file:${FAIR[1]}@explorer`), go.ctrlClick(`file:${FAIR[2]}@explorer`), go.press('Ctrl+X'), go.click('nav:Pictures'), go.double('file:Trade fair'), go.press('Ctrl+V'),
  ],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Desktop'), go.click(`file:${FAIR[0]}@explorer`), go.press('Ctrl+A'), go.press('Ctrl+X'), go.click('nav:Pictures'), go.click('paste')], expect: 'no folder "Trade fair"' },
  hints: { question: 'What must be there first, before you can move the photos into it?', area: 'Start in Pictures. The button New is at the top left.' },
  reply: 'Perfect, now I can show them to Ruth. Your desktop looks tidy too.',
  keep: 'Pictures/Trade fair/Fair stand.jpg',
};

const moveAgain: Task = {
  ...movePractice,
  id: 'move-files.again',
  title: 'An order in the wrong folder',
  from: 'ines',
  ask: 'The order from Harbour Street Bakery is in Documents > Invoices. An order is not an invoice. Please move it to Documents > Orders.',
  start: (pc) => putAll(pc, [['Documents/Invoices/Harbour Street order.docx', wordDoc(letter(`Order from ${CUSTOMERS.harbour.name}`, `8 x ${PRODUCTS.bread.name}`))]]),
  goal: (pc) => moved(pc, ['Harbour Street order.docx'], 'Documents/Invoices', 'Documents/Orders', 'The order is with the other orders.'),
  guide: [
    openExplorer,
    openFolder('Documents'),
    double('file:Invoices', 'Open the folder Invoices.', explorerAt('Documents/Invoices')),
    click('file:Harbour Street order.docx', 'Click the order.', selected('Harbour Street order.docx')),
    press('Ctrl+X', 'Press Ctrl and X.', (pc) => pc.clipboard?.kind === 'files' && pc.clipboard.cut, 'file:Harbour Street order.docx'),
    openFolder('Documents'),
    double('file:Orders', 'Open the folder Orders.', explorerAt('Documents/Orders')),
    press('Ctrl+V', 'Press Ctrl and V.', (pc) => inFolder(pc, 'Documents/Orders', 'Harbour Street order.docx'), 'file-area'),
  ],
  other: [
    go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Invoices'), go.drag('file:Harbour Street order.docx', 'nav:Documents'), go.click('nav:Documents'), go.drag('file:Harbour Street order.docx', 'file:Orders'),
  ],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Invoices'), go.drag('file:Harbour Street order.docx', 'nav:Documents')], expect: 'It should be in Documents > Orders' },
  hints: { question: 'Where is the file now, and where should it be?', area: 'Open Documents, then Invoices.' },
  reply: 'Thank you. Now I can plan the Port Alder round.',
};

/* 4. Get a deleted file back */

const back = (pc: Pc, name: string, folder: string, said: string) => {
  const node = whereIs(pc, name);
  return judge(
    said,
    [Boolean(node), `"${splitName(name).base}" is gone. It was deleted for good.`],
    [node?.parent !== 'bin', `"${splitName(name).base}" is still in the Recycle Bin.`],
    [inFolder(pc, folder, name), notThere(pc, name, folder)],
  );
};
const throwAway = (pc: Pc, ...paths: string[]) => {
  recycle(pc.fs, paths.flatMap((p) => at(pc, p)?.id ?? []), pc.now);
  pc.fs.undo = [];
};

const binPractice: Task = {
  id: 'get-back.practice',
  title: 'The opening hours are gone',
  minutes: 2,
  competences: ['1.3', '5.1'],
  from: 'ines',
  ask: 'I cleaned up your Documents folder and deleted the opening hours by mistake. Please get the file back.',
  start: (pc) => { put(pc, 'Documents/Old menu.docx', wordDoc(letter('Menu 2019'))); throwAway(pc, 'Documents/Opening hours.docx', 'Documents/Old menu.docx'); },
  goal: (pc) => back(pc, 'Opening hours.docx', 'Documents', 'The file is back in Documents, where it was before.'),
  guide: [
    double('file:Recycle Bin', 'Double-click the Recycle Bin at the top left of the desktop.', (pc) => winOf(pc, 'explorer')?.data.folder === 'bin'),
    click('file:Opening hours.docx', 'Click "Opening hours".', selected('Opening hours.docx')),
    click('restore', 'Click "Restore the selected items".', (pc) => inFolder(pc, 'Documents', 'Opening hours.docx')),
  ],
  other: [go.double('file:Recycle Bin'), go.right('file:Opening hours.docx'), go.click('menu:Restore')],
  wrong: { act: [go.double('file:Recycle Bin'), go.click('file:Old menu.docx'), go.click('restore')], expect: 'still in the Recycle Bin' },
  hints: { question: 'Where does Windows put a file when someone deletes it?', area: 'Look at the top left corner of the desktop.' },
  mishaps: [DELETED],
  reply: 'You saved me ten minutes of typing. Thank you.',
};

const binAlone: Task = {
  ...binPractice,
  id: 'get-back.alone',
  title: 'Only one of the three',
  from: 'priya',
  ask: 'I need the order list of week 15 again. Somebody deleted it with other old lists. Please bring back only week 15. The others can stay where they are.',
  start: (pc) => {
    const list = (n: number) => sheetFile(sheetOf(`Week ${n}`, [['Customer', 'Total'], [CUSTOMERS.corner.name, 100 + n]], { currency: ['B'] }));
    putAll(pc, [13, 14, 15].map((n) => [`Documents/Orders/Orders week ${n}.xlsx`, list(n)]));
    throwAway(pc, ...[13, 14, 15].map((n) => `Documents/Orders/Orders week ${n}.xlsx`));
  },
  goal: (pc) => {
    const done = back(pc, 'Orders week 15.xlsx', 'Documents/Orders', 'Week 15 is back in Documents > Orders. The old lists stayed in the bin.');
    return done.ok ? judge(done.said, [!has(pc, 'Documents/Orders/Orders week 13.xlsx') && !has(pc, 'Documents/Orders/Orders week 14.xlsx'), 'You restored all the lists. Priya wants only week 15. The old ones can go back to the bin.']) : done;
  },
  guide: [
    double('file:Recycle Bin', 'Double-click the Recycle Bin.', (pc) => winOf(pc, 'explorer')?.data.folder === 'bin'),
    click('file:Orders week 15.xlsx', 'Click the list of week 15.', selected('Orders week 15.xlsx')),
    click('restore', 'Click "Restore the selected items".', (pc) => inFolder(pc, 'Documents/Orders', 'Orders week 15.xlsx')),
  ],
  other: [go.double('file:Recycle Bin'), go.right('file:Orders week 15.xlsx'), go.click('menu:Restore')],
  wrong: { act: [go.double('file:Recycle Bin'), go.click('restore')], expect: 'You restored all the lists' },
  hints: { question: 'Three files were deleted. How do you tell Windows that you want only one?', area: 'Open the Recycle Bin and select before you restore.' },
  reply: 'Week 15 is here. That is all I needed.',
};

const binAgain: Task = {
  ...binPractice,
  id: 'get-back.again',
  title: 'The file that was here a second ago',
  from: 'tomas',
  ask: 'i leaned on your keyboard and the pallet plan in documents is gone. can you fix that',
  start: (pc) => { const plan = put(pc, 'Documents/Pallet plan.xlsx', sheetFile(sheetOf('Plan', [['Row', 'Goods'], ['A', PRODUCTS.bread.name], ['B', PRODUCTS.rye.name]]))); recycle(pc.fs, [plan.id], pc.now); },
  goal: (pc) => back(pc, 'Pallet plan.xlsx', 'Documents', 'The pallet plan is back in Documents.'),
  guide: [
    double('file:Recycle Bin', 'Double-click the Recycle Bin.', (pc) => winOf(pc, 'explorer')?.data.folder === 'bin'),
    click('file:Pallet plan.xlsx', 'Click the pallet plan.', selected('Pallet plan.xlsx')),
    click('restore', 'Click "Restore the selected items".', (pc) => inFolder(pc, 'Documents', 'Pallet plan.xlsx')),
  ],
  other: [go.click('task:explorer'), go.click('nav:Documents'), go.press('Ctrl+Z', 'file-area')],
  wrong: { act: [go.double('file:Recycle Bin')], expect: 'still in the Recycle Bin' },
  hints: { question: 'Was the file deleted for good, or did it only move?', area: 'The Recycle Bin on the desktop, or the keys Ctrl and Z in Documents.' },
  reply: 'back. i will sit somewhere else',
};

/* 5. Find a file */

const opened = (pc: Pc, name: string, said: string, others: Record<string, string> = {}) => {
  const wrong = Object.entries(others).find(([file]) => fileOpen(pc, file));
  return judge(said, [Boolean(fileOpen(pc, name)) || !wrong, wrong?.[1] ?? ''], [Boolean(fileOpen(pc, name)), 'The file is not open yet. Double-click it when you have found it.']);
};

const findPractice: Task = {
  id: 'find-files.practice',
  title: 'Where is the parking permit?',
  minutes: 2,
  competences: ['1.1', '1.3'],
  from: 'ines',
  ask: 'Somewhere in Documents is a letter from the town about the parking permit for the van. I forgot the name of the file. Can you find it and open it?',
  start: (pc) => putAll(pc, [
    ['Documents/Office/Town/Letter 2026-11-03.docx', wordDoc(letter('Town of Millbrook', 'Your parking permit for one delivery van in Canal Yard is valid until 30 November 2027.', 'Permit number 0448'))],
    ['Documents/Office/Town/Letter 2026-06-20.docx', wordDoc(letter('Town of Millbrook', 'Road works in Canal Yard from 1 to 5 July.'))],
    ['Documents/Office/Cleaning plan.docx', wordDoc(letter('Cleaning plan', 'Monday: kitchen'))],
  ]),
  goal: (pc) => opened(pc, 'Letter 2026-11-03.docx', 'You found the letter by a word inside it, without knowing its name.', { 'Letter 2026-06-20.docx': 'This letter is about road works. The other one is about the permit.' }),
  guide: [
    openExplorer,
    openFolder('Documents'),
    type('explorer-search', 'parking permit', 'Click the search box at the top right and type: parking permit', (pc) => /parking/i.test(winOf(pc, 'explorer')?.data.query ?? '')),
    double('file:Letter 2026-11-03.docx', 'Windows also looks inside the files. Double-click the letter that it found.'),
  ],
  other: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Office'), go.double('file:Town'), go.double('file:Letter 2026-11-03.docx')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Office'), go.double('file:Town'), go.double('file:Letter 2026-06-20.docx')], expect: 'road works' },
  hints: { question: 'You do not know the name. Which word is surely inside the letter?', area: 'File Explorer has a search box at the top right.' },
  reply: 'Permit 0448, valid until November. Thank you, I will tell Owen.',
};

const KESTREL = ['Kestrel prices.pdf', 'Kestrel prices (1).pdf', 'Kestrel prices final.pdf', 'Kestrel prices new.pdf'] as const;
const findAlone: Task = {
  ...findPractice,
  id: 'find-files.alone',
  title: 'The newest price list',
  minutes: 3,
  from: 'priya',
  ask: 'Kestrel sent their prices four times. All four files are in Downloads and the names do not help. Please open the newest one.',
  start: (pc) => putAll(pc, KESTREL.map((name, i) => [
    `Downloads/${name}`,
    pdf(letter(`${SUPPLIERS.kestrel.name}, prices`, `Cake boxes 25 cm: €${(9.8 + i * 0.35).toFixed(2)}`)),
    ['2027-02-02T10:11:00', '2027-04-09T16:42:00', '2027-02-19T08:30:00', '2027-01-14T12:05:00'][i] ?? '',
  ])),
  goal: (pc) => opened(pc, 'Kestrel prices (1).pdf', 'You used the date, not the name. This list is from 9 April.', Object.fromEntries(KESTREL.filter((k) => !k.includes('(1)')).map((k) => [k, `"${splitName(k).base}" is not the newest one. "Final" and "new" are only words in a name. The date tells the truth.`]))),
  guide: [
    openExplorer,
    openFolder('Downloads'),
    click('column:Date modified', 'Click the words "Date modified" above the files. Now the files are in the order of their dates.', (pc) => winOf(pc, 'explorer')?.data.sort.key === 'modified'),
    click('column:Date modified', 'Click it again. The newest file is at the top.', (pc) => winOf(pc, 'explorer')?.data.sort.down === true),
    double('file:Kestrel prices (1).pdf', 'Double-click the file at the top.'),
  ],
  other: [go.click('task:explorer'), go.click('nav:Downloads'), go.click('sort'), go.click('menu:Date modified'), go.double('file:Kestrel prices (1).pdf')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Downloads'), go.double('file:Kestrel prices final.pdf')], expect: 'not the newest one' },
  hints: { question: 'What does Windows know about each file, besides its name?', area: 'Look at the columns in Downloads: Name, Date modified, Type, Size.' },
  reply: 'Correct, that is the one from Friday. I threw away the other three.',
};

const findAgain: Task = {
  ...findPractice,
  id: 'find-files.again',
  title: 'The alarm code letter',
  from: 'ruth',
  ask: 'Good morning. Some time ago we got a letter from the alarm company with the date of the next inspection. Would you find it in Documents and open it?',
  start: (pc) => putAll(pc, [
    ['Documents/Office/Contracts/Contract 88120.docx', wordDoc(letter('Harrow Alarm Service', 'The next inspection of your alarm is on 11 May 2027 at 10:00.'))],
    ['Documents/Office/Contracts/Contract 40077.docx', wordDoc(letter('Millbrook Waste', 'Paper is collected every Thursday.'))],
  ]),
  goal: (pc) => opened(pc, 'Contract 88120.docx', 'You found the letter with one good word.', { 'Contract 40077.docx': 'This contract is about waste paper, not about the alarm.' }),
  guide: [
    openExplorer,
    openFolder('Documents'),
    type('explorer-search', 'alarm', 'Type in the search box: alarm', (pc) => /alarm/i.test(winOf(pc, 'explorer')?.data.query ?? '')),
    double('file:Contract 88120.docx', 'Double-click the file.'),
  ],
  other: [go.click('task:explorer'), go.click('nav:Documents'), go.press('Ctrl+F'), go.type('explorer-search', 'inspection'), go.double('file:Contract 88120.docx')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Office'), go.double('file:Contracts'), go.double('file:Contract 40077.docx')], expect: 'waste paper' },
  reply: 'The eleventh of May. I have written it down. Thank you.',
};

/* 6. Zip files */

const labels: Files = [
  ['Downloads/tmp/Label bread flour.pdf', pdf(letter('Label: Bread flour 16 kg'))],
  ['Downloads/tmp/Label rye flour.pdf', pdf(letter('Label: Rye flour 16 kg'))],
];
const zipOf = (entries: Files): FileContent => ({ type: 'zip', entries: entries.map(([path, content]) => ({ name: nameOf(path), kind: 'file', modified: '2027-04-09T14:00:00', size: 42_000, content })) });

const zipPractice: Task = {
  id: 'zip.practice',
  title: 'Unpack the labels',
  minutes: 2,
  competences: ['1.3'],
  from: 'tomas',
  ask: 'kestrel sent the new labels as a zip in downloads. unpack it pls so i can print them',
  start: (pc) => putAll(pc, [['Downloads/Labels.zip', zipOf(labels)]]),
  goal: (pc) => judge('The labels are in a normal folder now. Every app can open and save them there.', [has(pc, 'Downloads/Labels/Label rye flour.pdf') || (whereIs(pc, 'Label rye flour.pdf') !== undefined), 'The labels are still packed. You looked into the zip, but the files were not taken out.']),
  guide: [
    openExplorer,
    openFolder('Downloads'),
    right('file:Labels.zip', 'Click the zip file with the right mouse button. A menu opens.', (pc) => pc.shell.menu?.kind === 'file'),
    click('menu:Extract All...', 'Click "Extract All...".', (pc) => pc.dialog?.kind === 'extract'),
    click('extract', 'Windows makes a folder with the same name. Click Extract.', (pc) => has(pc, 'Downloads/Labels')),
  ],
  other: [go.click('task:explorer'), go.click('nav:Downloads'), go.double('file:Labels.zip'), go.click('extract-all'), go.click('extract')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Downloads'), go.double('file:Labels.zip')], expect: 'still packed' },
  hints: { question: 'A zip is like a closed box. What must happen before Tomas can use the labels?', area: 'The right mouse button on the zip file in Downloads.' },
  reply: 'printing them now',
};

const CERTS = ['Certificate salt.pdf', 'Certificate rye.pdf', 'Certificate butter.pdf'];
const zipAlone: Task = {
  ...zipPractice,
  id: 'zip.alone',
  title: 'Three files as one',
  minutes: 3,
  competences: ['1.3', '2.2'],
  from: 'ruth',
  ask: 'The food inspector wants our three certificates as one single file. They are in Documents > Certificates. Would you pack the three into one zip file, please? The name is not important.',
  start: (pc) => putAll(pc, CERTS.map((c) => [`Documents/Certificates/${c}`, pdf(letter(splitName(c).base, 'Valid until 31 December 2027'))])),
  goal: (pc) => {
    const zips = Object.values(pc.fs.nodes).flatMap((n) => (n.content?.type === 'zip' ? [JSON.stringify(n.content.entries)] : []));
    const best = Math.max(0, ...zips.map((z) => CERTS.filter((c) => z.includes(c)).length));
    return judge('One zip file with all three certificates. The originals are still in the folder.', [zips.length > 0, 'There is no zip file yet.'], [best === 3, `The zip has ${best} of the three certificates. Select all three before you pack them.`]);
  },
  guide: [
    openExplorer,
    openFolder('Documents'),
    double('file:Certificates', 'Open the folder Certificates.', explorerAt('Documents/Certificates')),
    press('Ctrl+A', 'Hold Ctrl and press A. This selects everything in the folder.', (pc) => winOf(pc, 'explorer')?.data.selected.length === 3, 'file:Certificate butter.pdf'),
    right('file:Certificate rye.pdf', 'Click one of the blue files with the right mouse button.', (pc) => pc.shell.menu?.kind === 'file'),
    click('menu:Compress to...', 'Click "Compress to...".'),
    click('menu:ZIP File', 'Click "ZIP File".'),
    press('Enter', 'Windows offers a name. Press Enter to keep it.', (pc) => winOf(pc, 'explorer')?.data.renaming === null, 'rename-box'),
  ],
  other: [
    go.click('task:explorer'), go.click('nav:Documents'), go.click('file:Certificates'), go.right('file:Certificates'), go.click('menu:Show more options'), go.click('menu:Send to'), go.click('menu:Compressed (zipped) folder'), go.press('Enter', 'rename-box'),
  ],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Certificates'), go.right('file:Certificate rye.pdf'), go.click('menu:Compress to...'), go.click('menu:ZIP File'), go.press('Enter', 'rename-box')], expect: '1 of the three' },
  hints: { question: 'How do you select all three files before you pack them?', area: 'Documents > Certificates, then the right mouse button on a selected file.' },
  reply: 'One file, three certificates. The inspector was pleased, and so am I.',
};

const zipAgain: Task = {
  ...zipPractice,
  id: 'zip.again',
  title: 'The photos in the box',
  from: 'owen',
  ask: 'Fennel & Rye sent a zip with a photo of the broken delivery. It is in Downloads. Could you unpack it for me? I cannot send a photo that is still inside a zip.',
  start: (pc) => putAll(pc, [['Downloads/Broken trays.zip', zipOf([['x/Broken trays.jpg', photo('flour', 'Two torn flour bags')], ['x/Delivery note.pdf', pdf(letter('Delivery note 4402'))]])]]),
  goal: (pc) => judge('The photo is out of the zip and ready to use.', [whereIs(pc, 'Broken trays.jpg') !== undefined, 'The photo is still inside the zip file.']),
  guide: [
    openExplorer,
    openFolder('Downloads'),
    click('file:Broken trays.zip', 'Click the zip file.', selected('Broken trays.zip')),
    click('extract-all', 'Click "Extract all" at the top.', (pc) => pc.dialog?.kind === 'extract'),
    click('extract', 'Click Extract.', (pc) => has(pc, 'Downloads/Broken trays')),
  ],
  other: [go.click('task:explorer'), go.click('nav:Downloads'), go.right('file:Broken trays.zip'), go.click('menu:Extract All...'), go.click('extract')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Downloads'), go.double('file:Broken trays.zip')], expect: 'still inside' },
  reply: 'Got the photo, thanks. Those bags look bad.',
};

/* 7. The USB stick */

const PULLED: Mishap = {
  when: (pc) => pc.facts.includes('usb-damaged'),
  say: 'You pulled the stick out while Windows was still writing. The file on it is damaged and cannot be opened. First click the arrow near the clock, then the stick, then "Eject".',
};
const onStick = (pc: Pc, name: string) => pc.usb.shelf[name] ?? Object.values(pc.fs.nodes).find((n) => n.name === name && n.parent === 'usb');

const stick = (pc: Pc, file: string, said: string) => {
  const node = onStick(pc, file);
  return judge(
    said,
    [Boolean(node), `"${splitName(file).base}" is not on the USB stick.`],
    [node?.content?.type !== 'damaged', 'The file on the stick is damaged, because the stick came out too early.'],
    [!pc.usb.plugged || pc.usb.ejected, 'The file is on the stick. Now tell Windows that you want to take the stick out: the arrow near the clock, then the stick, then Eject.'],
    [!pc.usb.plugged, 'Windows says that it is safe. Now take the stick out. You find it on your desk, on the left.'],
  );
};
const ejectSteps = [
  click('tray', 'Click the small arrow near the clock.', (pc) => pc.shell.panel === 'tray' || pc.usb.ejected),
  click('tray:usb', 'Click the picture of the USB stick.', (pc) => pc.shell.menu?.kind === 'usb' || pc.usb.ejected),
  click('menu:Eject USB', 'Click "Eject USB Mass Storage Device".', (pc) => pc.usb.ejected),
  click('desk:usb', 'Windows says that it is safe. Now pull out the stick on your desk.', (pc) => !pc.usb.plugged),
];
const copied = (pc: Pc) => pc.usb.writing.length === 0;

const usbPractice: Task = {
  id: 'usb.practice',
  title: 'The price list for the van',
  minutes: 3,
  competences: ['1.3', '4.1'],
  from: 'owen',
  ask: 'There is a USB stick in your PC. Can you copy the price list from Documents onto it and give me the stick? I show it to customers on the road.',
  start: (pc) => { plugIn(pc); pc.desk = ['usb']; },
  goal: (pc) => stick(pc, 'Price list 2027.xlsx', 'The price list is on the stick, and you took it out safely.'),
  guide: [
    openExplorer,
    openFolder('Documents'),
    click('file:Price list 2027.xlsx', 'Click the price list.', selected('Price list 2027.xlsx')),
    press('Ctrl+C', 'Hold Ctrl and press C. This is "copy". The file stays here, and you get a second one.', (pc) => pc.clipboard?.kind === 'files', 'file:Price list 2027.xlsx'),
    click('nav:USB', 'On the left, click USB Drive (E:).', (pc) => winOf(pc, 'explorer')?.data.folder === 'usb'),
    press('Ctrl+V', 'Hold Ctrl and press V. Wait until the green line is gone.', (pc) => Boolean(onStick(pc, 'Price list 2027.xlsx')) && copied(pc), 'file-area'),
    ...ejectSteps,
  ],
  other: [go.click('task:explorer'), go.click('nav:Documents'), go.drag('file:Price list 2027.xlsx', 'nav:USB'), go.wait(4000), go.click('nav:This PC'), go.right('nav:USB'), go.click('drive:usb'), go.click('eject'), go.click('desk:usb')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.drag('file:Price list 2027.xlsx', 'nav:USB'), go.click('desk:usb')], expect: 'damaged' },
  hints: { question: 'Two jobs: the file must be on the stick, and the stick must come out. Which one are you at?', area: 'The stick is on the left in File Explorer, under This PC.' },
  mishaps: [PULLED, REPLACED],
  reply: 'Works in the van too. Thanks a lot!',
};

const usbAlone: Task = {
  ...usbPractice,
  id: 'usb.alone',
  title: 'The delivery round on a stick',
  from: 'owen',
  ask: 'Me again. Tomorrow I drive to Port Alder. Put the file "Round Port Alder" on the stick, please. It is in Documents > Orders. And take the stick out properly this time, last week a file broke.',
  start: (pc) => { plugIn(pc); pc.desk = ['usb']; put(pc, 'Documents/Orders/Round Port Alder.docx', wordDoc(letter('Round Port Alder', `1. ${CUSTOMERS.harbour.name}`, '2. Ferry office'))); },
  goal: (pc) => stick(pc, 'Round Port Alder.docx', 'The file is on the stick and the stick came out safely.'),
  guide: [
    openExplorer,
    openFolder('Documents'),
    double('file:Orders', 'Open the folder Orders.', explorerAt('Documents/Orders')),
    drag('file:Round Port Alder.docx', 'nav:USB', 'Hold the file with the left button, pull it onto USB Drive on the left, and let go. Wait until the green line is gone.', (pc) => Boolean(onStick(pc, 'Round Port Alder.docx')) && copied(pc)),
    ...ejectSteps,
  ],
  other: [
    go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Orders'), go.click('file:Round Port Alder.docx'), go.press('Ctrl+C'), go.click('nav:USB'), go.press('Ctrl+V'), go.wait(4000), go.click('tray'), go.click('tray:usb'), go.click('menu:Eject USB'), go.click('desk:usb'),
  ],
  wrong: { act: [go.click('desk:usb')], expect: 'not on the USB stick' },
  reply: 'All good. Port Alder, here I come.',
};

const usbAgain: Task = {
  ...usbPractice,
  id: 'usb.again',
  title: 'A file from the stick',
  from: 'priya',
  ask: 'The accountant gave us a USB stick with the file "VAT 2026". Please copy it to Documents, and then take the stick out safely. I will send it back.',
  start: (pc) => { plugIn(pc); pc.desk = ['usb']; put(pc, 'usb/VAT 2026.xlsx', sheetFile(sheetOf('VAT', [['Quarter', 'VAT'], ['Q1', 2210.4], ['Q2', 2388.15]], { currency: ['B'] }))); },
  goal: (pc) => judge(
    'The file is in Documents, and you took the stick out safely.',
    [has(pc, 'Documents/VAT 2026.xlsx'), 'The file is not in Documents yet.'],
    [!pc.usb.plugged || pc.usb.ejected, 'The file is copied. Before you take the stick out, tell Windows: arrow near the clock, stick, Eject.'],
    [!pc.usb.plugged, 'Windows says that it is safe. Now take out the stick on your desk.'],
    [!pc.facts.includes('usb-not-ejected'), 'You took the stick out without "Eject". This time nothing broke, but one day a file will.'],
  ),
  guide: [
    openExplorer,
    click('nav:USB', 'On the left, click USB Drive (E:).', (pc) => winOf(pc, 'explorer')?.data.folder === 'usb'),
    click('file:VAT 2026.xlsx', 'Click the file.', selected('VAT 2026.xlsx')),
    press('Ctrl+C', 'Press Ctrl and C.', (pc) => pc.clipboard?.kind === 'files', 'file:VAT 2026.xlsx'),
    openFolder('Documents'),
    press('Ctrl+V', 'Press Ctrl and V.', (pc) => has(pc, 'Documents/VAT 2026.xlsx'), 'file-area'),
    ...ejectSteps,
  ],
  other: [go.click('task:explorer'), go.click('nav:USB'), go.drag('file:VAT 2026.xlsx', 'nav:Documents'), go.click('nav:This PC'), go.click('drive:usb'), go.click('eject'), go.click('desk:usb')],
  wrong: { act: [go.click('task:explorer'), go.click('nav:USB'), go.drag('file:VAT 2026.xlsx', 'nav:Documents'), go.click('desk:usb')], expect: 'without "Eject"' },
  reply: 'Received and stored. The stick is on its way back.',
};

export const DAY1: Skill[] = [
  {
    id: 'side-by-side', day: 1, title: 'Put two windows side by side', minutes: 5, competences: ['5.2'], can: 'put two windows next to each other and compare them',
    lesson: [
      {
        title: 'Half a screen for each window',
        text: [
          'Every app opens in a [[window]]. At the top right of a window are three buttons: a line, a square and an X. The line hides the window. The square makes it as big as the screen. The X closes it.',
          'When you compare two things, you want to see both. Rest the pointer on the square, without a click. Small boxes appear. Each box is a plan for your screen. Click the left half, and the window jumps there. Then choose the window for the other half.',
          'A hidden window is not closed. Its icon stays on the [[taskbar]] at the bottom, with a small line under it. Click the icon and the window comes back.',
        ],
        keys: [{ keys: 'Win+Left', does: 'puts the window in the left half' }, { keys: 'Win+Right', does: 'puts it in the right half' }, { keys: 'Alt+Tab', does: 'goes to the window that you used before' }],
      },
    ],
    questions: [
      {
        id: 'q-side-1', competence: '5.2', ask: 'You typed a letter for ten minutes. You click the small line at the top right of the window. What happens to your letter?',
        options: [
          { text: 'It is still open. I click its icon at the bottom to see it again.', right: true, because: 'The line only hides the window. The app keeps running with everything in it.' },
          { text: 'It is closed, and I must type it again.', because: 'Only the X closes a window. And before it closes, the app asks if you want to save.' },
          { text: 'It is saved in Documents.', because: 'Hiding a window saves nothing. Only Save does that.' },
        ],
      },
    ],
    practice: snapPractice, alone: snapAlone, again: snapAgain,
  },
  {
    id: 'name-files', day: 1, title: 'Name files so that you find them again', minutes: 5, competences: ['1.3'], can: 'give a file a name that you will understand next year',
    lesson: [
      {
        title: 'A name that works in one year',
        text: [
          'Scanners and phones give names such as "scan0041" or "IMG_2231". Next month nobody knows what is inside.',
          'A good name answers three questions: who, what, when. "Northmill invoice 2027-04" does. Write the date with the year first. Then the files stand in the right order by themselves.',
          'These signs are not allowed in a name: \\ / : * ? " < > |',
          'To rename: click the file one time, press F2, type, press Enter. The end of the name, such as .pdf, is the [[file extension]]. It tells Windows which app opens the file. Leave it as it is.',
        ],
        keys: [{ keys: 'F2', does: 'changes the name of the selected file' }],
      },
    ],
    questions: [
      {
        id: 'q-name-1', competence: '1.3', ask: 'Which name will help you most in one year?',
        options: [
          { text: 'invoice new final 2', because: 'New compared with what? And from whom? In one year you must open it to know.' },
          { text: 'Dalby Dairy invoice 2027-04', right: true, because: 'It says who, what and when. The date with the year first keeps the files in order.' },
          { text: 'scan 12.04.27 IMPORTANT', because: 'You see the date, but not who sent it or what it is. In capitals, everything looks important.' },
        ],
      },
    ],
    practice: namePractice, alone: nameAlone, again: nameAgain,
  },
  {
    id: 'move-files', day: 1, title: 'Move files into the right folder', minutes: 5, competences: ['1.3'], can: 'move files into a folder without making a second copy',
    lesson: [
      {
        title: 'Cut moves, copy doubles',
        text: [
          'Downloads is like the table near the door: everything lands there, and nothing should stay there. Put each file into the [[folder]] where it belongs.',
          'Moving takes two steps. First you cut the file. It turns pale, but it is still there. Then you open the new folder and paste. Now the file is in the new place, and only there.',
          'Copy works in the same way, but the first file stays. At the end you have two. Two copies of an invoice are a problem: you change one, and somebody reads the other.',
          'You can also hold a file with the left mouse button and pull it onto a folder.',
        ],
        keys: [{ keys: 'Ctrl+X', does: 'cuts' }, { keys: 'Ctrl+C', does: 'copies' }, { keys: 'Ctrl+V', does: 'pastes' }, { keys: 'Ctrl+Z', does: 'takes back the last step' }],
      },
    ],
    questions: [
      {
        id: 'q-move-1', competence: '1.3', ask: 'You cut a file. Then the phone rings, and you forget to paste. What happened to the file?',
        options: [
          { text: 'Nothing. It is still in the old folder.', right: true, because: 'Cut only marks the file. It moves when you paste.' },
          { text: 'It is in the Recycle Bin.', because: 'Only Delete sends a file to the Recycle Bin.' },
          { text: 'It is lost.', because: 'A file that you cut stays where it is until you paste it somewhere.' },
        ],
      },
    ],
    practice: movePractice, alone: moveAlone, again: moveAgain,
  },
  {
    id: 'get-back', day: 1, title: 'Get a deleted file back', minutes: 4, competences: ['1.3', '5.1'], can: 'bring back a file that somebody deleted',
    lesson: [
      {
        title: 'Deleted is not yet gone',
        text: [
          'When you delete a file, Windows puts it in the [[Recycle Bin]]. It waits there until somebody empties the bin.',
          'If you see the mistake at once, press Ctrl and Z in the same folder. The file comes back.',
          'If you see it later, open the Recycle Bin on the desktop. Select the file and click Restore. The file goes back to the folder where it was.',
          'Two things do not go to the bin: files on a USB stick, and files that you delete with Shift and Delete. Windows asks first, because these files are really gone.',
        ],
        keys: [{ keys: 'Ctrl+Z', does: 'takes back the last step' }, { keys: 'Delete', does: 'sends the file to the Recycle Bin' }],
      },
    ],
    questions: [
      {
        id: 'q-bin-1', competence: '1.3', ask: 'You delete a photo from a USB stick. Can you get it back from the Recycle Bin?',
        options: [
          { text: 'No. Files on a stick do not go to the bin.', right: true, because: 'The bin only works for the disk inside the PC. That is why Windows asks before it deletes from a stick.' },
          { text: 'Yes, like every other file.', because: 'Files on a USB stick are deleted at once. Read the question that Windows asks before you click Yes.' },
        ],
      },
    ],
    practice: binPractice, alone: binAlone, again: binAgain,
  },
  {
    id: 'find-files', day: 1, title: 'Find a file when you forgot its name', minutes: 5, competences: ['1.1', '1.3'], can: 'find a file when you forgot its name',
    lesson: [
      {
        title: 'Search for a word, or sort by date',
        text: [
          'File Explorer has a search box at the top right. It searches in the folder that is open and in all folders inside it. So first open a big folder, such as Documents.',
          'Windows looks at the names, and also inside Word and text files. Type one word that is surely in the file: a place, a name, a number.',
          'If you know when you saved the file, sort instead. Click "Date modified" above the files. Click again to put the newest on top.',
          'You cannot see the end of the names? Click View, then Show, then "File name extensions". Now you see .docx, .pdf and .xlsx.',
        ],
        keys: [{ keys: 'Ctrl+F', does: 'goes to the search box' }],
      },
    ],
    questions: [
      {
        id: 'q-find-1', competence: '1.1', ask: 'You search for "insurance" in Downloads and find nothing. You are sure that the letter is on the PC. What do you do?',
        options: [
          { text: 'Open Documents or This PC and search there.', right: true, because: 'The search only looks in the folder that is open and in the folders inside it.' },
          { text: 'Type a longer sentence.', because: 'More words make the search stricter. It finds less, not more.' },
          { text: 'Ask for the letter again.', because: 'The letter is probably in another folder. Search there first.' },
        ],
      },
    ],
    practice: findPractice, alone: findAlone, again: findAgain,
  },
  {
    id: 'zip', day: 1, title: 'Pack and unpack a zip file', minutes: 5, competences: ['1.3', '2.2'], can: 'pack several files into one zip, and take them out again',
    lesson: [
      {
        title: 'Many files in one box',
        text: [
          'A [[zip file]] is one file with other files inside. It is practical when you send ten photos: the other person gets one thing, not ten.',
          'You can look into a zip with a double-click, but do not work in there. Take the files out first. Windows calls this "Extract All...". It makes a normal folder next to the zip.',
          'To pack files, select them, click one of them with the right mouse button and choose "Compress to...", then "ZIP File".',
          'After you extract, you have both: the zip and the folder. You can delete the zip.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-zip-1', competence: '1.3', ask: 'You open a zip, open a letter inside it and change the letter. Later your changes are not there. Why?',
        options: [
          { text: 'I worked on a temporary copy. I must extract the files first.', right: true, because: 'Windows opens files from a zip only for reading. Extract them, then change them.' },
          { text: 'Zip files delete changes to save space.', because: 'A zip does not decide anything. You worked on a temporary copy.' },
        ],
      },
    ],
    practice: zipPractice, alone: zipAlone, again: zipAgain,
  },
  {
    id: 'usb', day: 1, title: 'Use a USB stick without losing files', minutes: 5, competences: ['1.3', '4.1'], can: 'take out a USB stick without breaking a file',
    lesson: [
      {
        title: 'Say goodbye before you pull',
        text: [
          'A [[USB stick]] appears in File Explorer under This PC, like one more folder. You copy files onto it in the same way.',
          'Windows sometimes still writes when you think that it is ready. If you pull the stick out then, the file on it can break.',
          'So tell Windows first. Click the small arrow near the clock. Click the picture of the stick and choose Eject. Windows says "Safe To Remove Hardware". Then pull.',
          'A stick is small and easy to lose. Do not keep the only copy of a file on it. And never put a stick that you found into your PC.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-usb-1', competence: '4.1', ask: 'You find a USB stick in the car park. It has a label: "Salaries". What do you do?',
        options: [
          { text: 'I give it to Ines and do not put it into a PC.', right: true, because: 'Criminals leave sticks like this on purpose. The label should make you curious. One stick can bring a harmful program onto the PC.' },
          { text: 'I look at the files to find the owner.', because: 'That is what the person who left it hopes for. The stick can start a harmful program.' },
          { text: 'I empty it and use it.', because: 'To empty it you must put it in, and then it may be too late.' },
        ],
      },
    ],
    practice: usbPractice, alone: usbAlone, again: usbAgain,
  },
];
