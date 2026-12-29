import { activeSheet, openApp, readSnip, snipText, todaySerial, winOf, type Message, type Pc } from '@lumen/sim';
import { bookOf, folder, put, sheetFile, sheetOf } from '../build.ts';
import { CUSTOMERS, IT_HELP, PEOPLE, PRODUCTS, SMALL_CUSTOMERS } from '../company.ts';
import { look, NOT_SAVED, openLarge, sheetOpen, sheetSaved } from '../office.ts';
import { click, documentInFront, go, press, type, typeEnter, verdict } from '../steps.ts';
import type { Skill, Step, Task } from '../types.ts';
import { SHEET_HELP } from '../web/help.ts';
import { openBrowser, openMail } from './shared.ts';

const settingsAt = (page: string) => (pc: Pc): boolean => winOf(pc, 'settings')?.data.page === page;
const openSettings = click('task:settings', 'Open Settings. Click the gear at the bottom.', (pc) => Boolean(winOf(pc, 'settings')));
const settingsPath = (nav: string, name: string, page: string, label: string): Step[] => [
  click(`settings-nav:${nav}`, `On the left, click "${name}".`, settingsAt(nav)),
  click(`setting:${page}`, `Click "${label}".`, settingsAt(page)),
];
const quick = click('quick', 'Click the small signs near the clock.', (pc) => pc.shell.panel === 'quick');

/* 4. Comfort and energy */

const comfortPractice: Task = {
  id: 'comfort.practice',
  title: 'Easier for the eyes',
  minutes: 4,
  competences: ['4.3', '5.2'],
  from: 'ruth',
  ask: 'In the evening my eyes hurt, and I sit with my nose on the screen because the letters are so small. Could you set the text of this PC to at least 125%? And there is something that makes the light warmer in the evening. Please switch it on.',
  start: () => undefined,
  goal(pc) {
    const { textSize, nightLight } = pc.system;
    return verdict(
      `The text is at ${textSize}% now, and the light is warmer.`,
      textSize < 125 && `The text size is still ${textSize}%. Go to Settings, Accessibility, Text size. After the slider you need "Apply".`,
      textSize > 175 && `The text is at ${textSize}%. This is so big that many windows do not fit any more. Try something between 125% and 150%.`,
      !nightLight && 'The text is bigger. The warm light is still missing: Night light is behind the signs near the clock.',
    );
  },
  guide: [
    openSettings,
    ...settingsPath('accessibility', 'Accessibility', 'textsize', 'Text size'),
    { say: 'Pull the slider to 130%. The line above shows how it will look.', act: { do: 'slide', t: 'text-size', value: 130 } },
    click('apply-text', 'Click "Apply".', (pc) => pc.system.textSize >= 125),
    quick,
    click('quick:night', 'Click "Night light". The screen gets a warmer colour.', (pc) => pc.system.nightLight),
  ],
  other: [
    go.click('quick'), go.click('quick:night'), go.click('quick-settings'), go.typeEnter('settings-search', 'text size'), go.slide('text-size', 140), go.click('apply-text'),
  ],
  wrong: { act: [go.click('task:settings'), go.click('settings-nav:accessibility'), go.click('setting:textsize'), go.slide('text-size', 130), go.click('quick'), go.click('quick:night')], expect: 'After the slider' },
  hints: { question: 'Which part of Settings is for eyes, ears and hands?', area: 'Settings, Accessibility. The warm light is behind the signs near the clock.' },
  reply: 'I can lean back again. My neck says thank you too.',
};

const comfortAlone: Task = {
  id: 'comfort.alone',
  title: 'Screens that shine for nobody',
  minutes: 4,
  competences: ['4.4', '5.2'],
  from: 'ines',
  ask: 'At lunch I walked through the office: all screens were on, and nobody was there. Please set this PC so that the screen goes off after 3 minutes. And switch on Energy saver. I will do the same on the others.',
  start(pc) {
    pc.system.screenOff = 'Never';
    pc.system.brightness = 100;
  },
  goal(pc) {
    const { screenOff, energySaver } = pc.system;
    return verdict(
      'After 3 minutes without you the screen goes dark. Your work stays open.',
      screenOff === 'Never' && 'The screen still never goes off. Go to Settings, System, Power & battery.',
      !['1 minute', '3 minutes'].includes(screenOff) && `The screen goes off after ${screenOff}. Ines asked for 3 minutes.`,
      !energySaver && 'The time is right. Energy saver is still off. You find it on the same page, or behind the signs near the clock.',
    );
  },
  guide: [
    openSettings,
    ...settingsPath('system', 'System', 'power', 'Power & battery'),
    click('screen-off', 'Next to "Turn my screen off after", click "Never".'),
    click('menu:3 minutes', 'Click "3 minutes".', (pc) => pc.system.screenOff === '3 minutes'),
    click('toggle:Energy saver', 'Switch on "Energy saver".', (pc) => pc.system.energySaver),
  ],
  other: [go.right('start'), go.click('menu:Power Options'), go.click('energy')],
  wrong: { act: [go.click('quick'), go.click('quick:saver')], expect: 'never goes off' },
  hints: { question: 'Where does a PC decide when to rest?', area: 'Settings, System, Power & battery.' },
  reply: 'I did all eight PCs. Next I will talk to the coffee machine.',
};

const comfortAgain: Task = {
  id: 'comfort.again',
  title: 'One quiet hour',
  minutes: 4,
  competences: ['4.3', '5.2'],
  from: 'owen',
  ask: 'I have to plan the routes, and every minute something pops up in the corner! Can you switch that off for a while? I still want to read the messages later. And I lose my mouse pointer all the time, it is so small. Please make it bigger.',
  start(pc) {
    pc.notices.push({ id: 'n1', app: 'Team chat', title: 'Everyone', text: 'Who took my cup?', at: pc.now, banner: true });
  },
  goal(pc) {
    const { dnd, pointer } = pc.system;
    return verdict(
      'Nothing pops up now. The messages wait behind the clock until Owen has time.',
      !dnd && 'New messages still pop up in the corner. "Do not disturb" stops them, and keeps them for later. Click the clock.',
      pointer <= 1 && 'It is quiet now. The pointer is still small. Go to Settings, Accessibility, Mouse pointer and touch.',
    );
  },
  guide: [
    click('clock', 'Click the clock at the bottom right.', (pc) => pc.shell.panel === 'notices'),
    click('dnd', 'Click the bell. "Do not disturb" is on.', (pc) => pc.system.dnd),
    openSettings,
    ...settingsPath('accessibility', 'Accessibility', 'pointer', 'Mouse pointer and touch'),
    { say: 'Pull the slider "Size" to 3.', act: { do: 'slide', t: 'pointer-size', value: 3 }, until: (pc) => pc.system.pointer > 1 },
  ],
  other: [
    go.click('task:settings'), go.click('settings-nav:system'), go.click('setting:notifications'), go.click('toggle:Do not disturb'), go.type('settings-search', 'pointer'), go.click('settings-result:pointer'), go.slide('pointer-size', 2),
  ],
  wrong: { act: [go.click('clock'), go.click('clear-notices')], expect: 'still pop up' },
  hints: { question: 'Should the messages be deleted, or only be quiet?', area: 'Messages are behind the clock. Everything about seeing better is in Settings, Accessibility.' },
  reply: 'Four routes planned in one hour! And I read about the cup afterwards.',
};

/* 5. Find out, and ask */

const CASH = 'Documents/Cash box April.xlsx';
const DATE_CELL = 'A7';
const cashDate = (pc: Pc) => look(pc, CASH);
const helpPractice: Task = {
  id: 'get-help.practice',
  title: 'There must be a key for this',
  minutes: 5,
  competences: ['5.4', '1.1', '1.2'],
  from: 'priya',
  ask: `In "Cash box April" I type the date on every line by hand. I am sure that there is a key for the date of today. Can you find out on the web which one? Please use it in ${DATE_CELL}, next to the stamps. Careful: next week the cell must still show the day when I paid.`,
  start(pc) {
    put(pc, CASH, sheetFile(sheetOf('April', [
      ['Date', 'What', 'Paid'], ['12/04/2027', 'Coffee', 14.9], ['13/04/2027', 'Light bulbs', 22.4], ['14/04/2027', 'Parking', 6], ['16/04/2027', 'Flowers for Hana', 18.5], ['19/04/2027', 'Tape', 7.2], ['', 'Stamps', 24],
    ], { widths: { A: 14, B: 20 }, currency: ['C'] })));
    openLarge(pc, CASH);
  },
  goal(pc) {
    const now = cashDate(pc);
    const raw = now?.raw(DATE_CELL) ?? '';
    return verdict(
      'The date is there, and it stays. With the key it takes one second.',
      !raw && `The cell ${DATE_CELL} is still empty. Search the web for "spreadsheet key date of today".`,
      /TODAY|NOW/i.test(raw) && 'This formula shows the date of today, every day a new one. Next week nobody knows any more when the stamps were paid. The help page has a key for a date that stays.',
      now?.value(DATE_CELL) !== todaySerial(pc.now) && `The cell ${DATE_CELL} shows "${now?.shown(DATE_CELL)}". Today is ${pc.now.slice(0, 10).split('-').reverse().join('/')}.`,
      !sheetSaved(pc, CASH) && NOT_SAVED,
    );
  },
  guide: [
    openBrowser,
    typeEnter('address-bar', 'spreadsheet key date of today', 'Click the address bar. Write the program and what you want: spreadsheet key date of today. Press Enter.', (pc) => pc.facts.some((f) => f.startsWith('opened:start.example/search'))),
    click('hit:Useful keys', 'Look at the dates of the results. One page is from 2006, one wants to sell something. Click "Useful keys", from this month.', (pc) => pc.facts.includes(`opened:${SHEET_HELP}/keys`)),
    click('task:sheet', 'There it is: Ctrl and the semicolon. The formula =TODAY() would change every day. Go back to the spreadsheet.', documentInFront('sheet')),
    click(`cell:${DATE_CELL}`, `Click ${DATE_CELL}.`, (pc) => sheetOpen(pc)?.cell === DATE_CELL),
    press('Ctrl+;', 'Hold Ctrl and press the key with the semicolon.', (pc) => Boolean(sheetOpen(pc)?.editing)),
    press('Enter', 'Press Enter.', (pc) => cashDate(pc)?.raw(DATE_CELL) !== '' && !sheetOpen(pc)?.editing),
    press('Ctrl+S', 'Press Ctrl and S.', (pc) => sheetSaved(pc, CASH)),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', SHEET_HELP), go.click('link:Useful keys'), go.click('task:sheet'), go.click(`cell:${DATE_CELL}`), go.press('Ctrl+;'), go.press('Enter'), go.press('Ctrl+S')],
  wrong: { act: [go.typeEnter(`cell:${DATE_CELL}`, '=TODAY()'), go.press('Ctrl+S')], expect: 'every day a new one' },
  hints: { question: 'Which words does a help page about this have in its title?', area: 'Search for the program, the thing and what you want to do. Then look at the date of the pages.' },
  reply: 'Ctrl and semicolon. I will write it on my screen. No, on paper.',
};

const ERROR_NO = 'LM-4071';
const PROGRAM = 'Label Maker';
const PAY = 'Pay list April';
const SECRET = '2,310';
const toHelp = (pc: Pc): Message | undefined => pc.mail.messages.findLast((m) => m.folder === 'sent' && m.to.some((p) => p.address === IT_HELP.address));
const shots = (m: Message | undefined): string[] => (m?.attachments ?? []).flatMap((a) => (a.content.type === 'image' ? [a.content.image] : []));
const helpAlone: Task = {
  id: 'get-help.alone',
  title: 'A question that can be answered',
  minutes: 7,
  competences: ['5.1', '5.4', '2.1', '4.2'],
  from: 'ines',
  ask: `The program "${PROGRAM}" does not start, it only shows an error. Please write to ${IT_HELP.name} and send them a picture of the message, so that they see the exact number. We tried two things already: I restarted the PC, and I plugged the label printer in again. The pay list is open too, so take care what is in the picture.`,
  start(pc) {
    const node = put(pc, `Desktop/${PROGRAM}.exe`, { type: 'program', title: PROGRAM, bad: false, error: `The label printer cannot be found.\nError ${ERROR_NO}` });
    folder(pc, 'Documents/Office');
    put(pc, `Documents/Office/${PAY}.xlsx`, sheetFile(sheetOf('April', [['Name', 'Pay'], ...Object.values(PEOPLE).map((p, i) => [p.name, `${SECRET.slice(0, 3)}${i + 1}0`])], { widths: { A: 20 } })));
    openApp(pc, 'sheet', { file: Object.values(pc.fs.nodes).find((n) => n.name === `${PAY}.xlsx`)?.id ?? null, ...payBook(pc) });
    if (node.content?.type === 'program') pc.dialog = { kind: 'note', icon: 'error', title: PROGRAM, text: node.content.error ?? '' };
  },
  goal(pc) {
    const m = toHelp(pc);
    const pictures = shots(m);
    const seen = pictures.map(snipText).join(' ');
    const text = m?.body.join(' ').toLowerCase() ?? '';
    return verdict(
      'They see the exact message, and they know what was tried. Now they can help with the first answer.',
      !m && `No message to ${IT_HELP.name} has been sent yet.`,
      !pictures.length && `The picture is missing. ${IT_HELP.name} would have to ask for the number first, and that costs a day. Take a screenshot with Windows key + Shift + S and paste it into the email.`,
      pictures.every((p) => !readSnip(p)) && 'This picture does not show the message.',
      !seen.includes(ERROR_NO) && `The picture does not show the number ${ERROR_NO}. Take the message, and not something beside it. If you closed it: a double-click on "${PROGRAM}" on the desktop shows it again.`,
      new RegExp(Object.values(PEOPLE).map((p) => p.name).join('|')).test(seen) && 'The picture shows the pay list too. A stranger can read now who earns what. Take only the window with the error, and send a new message.',
      !/restart|start(ed)? (it|the pc|again)|plug|cable|printer again/.test(text) && 'The message does not say what you tried already. They will ask Ines to restart the PC, and she did that. Write it down.',
    );
  },
  guide: [
    press('Win+Shift+S', 'The message is open. Hold the Windows key and Shift, and press S. The screen gets dark.', (pc) => winOf(pc, 'snip')?.data.choosing ?? false),
    click('snip-window', 'You want only the small message. At the top, click the second sign: Window.', (pc) => winOf(pc, 'snip')?.data.mode === 'window'),
    click('snip-target:dialog', 'Click the message with the error. Windows copies the picture.', (pc) => Boolean(winOf(pc, 'snip')?.data.image)),
    click('ok', 'Look at the picture later. First close the message. Click OK.', (pc) => pc.dialog === null),
    openMail,
    click('new-mail', 'Click "New mail".', (pc) => Boolean(winOf(pc, 'mail')?.data.compose)),
    type('to', IT_HELP.name, `Click the line "To" and type ${IT_HELP.name}.`, (pc) => winOf(pc, 'mail')?.data.compose?.to.includes(IT_HELP.name) ?? false),
    type('subject', `${PROGRAM} does not start, error ${ERROR_NO}`, `The subject says what it is about: ${PROGRAM} does not start, error ${ERROR_NO}`, (pc) => Boolean(winOf(pc, 'mail')?.data.compose?.subject)),
    type('mail-body', `Hello,\n${PROGRAM} shows this error when I open it. We restarted the PC and plugged the label printer in again. It did not help.\nThank you`, 'Write what happens and what you tried: the restart, and the plug.', (pc) => (winOf(pc, 'mail')?.data.compose?.body.length ?? 0) > 40),
    press('Ctrl+V', 'Press Ctrl and V. The picture is in the message now.', (pc) => (winOf(pc, 'mail')?.data.compose?.attachments.length ?? 0) > 0, 'mail-body'),
    click('send', 'Read it once more and click Send.', (pc) => Boolean(toHelp(pc))),
  ],
  other: [
    go.click('ok'), go.click('close@sheet'), go.click('task:mail'), go.click('new-mail'), go.type('to', IT_HELP.address), go.type('subject', 'Error in our label program'), go.type('mail-body', 'Hello, the label program does not open. I started the PC again and the cable is plugged in.'),
    go.click('minimize@mail'), go.double(`file:${PROGRAM}.exe`), go.press('Win+Shift+S'), go.click('snip-rectangle'), go.click('snip-window'), go.click('snip-target:dialog'), go.click('ok'), go.click('task:mail'), go.press('Ctrl+V', 'mail-body'), go.click('send'),
  ],
  wrong: {
    act: [
      go.press('Win+Shift+S'), go.click('snip-full'), go.click('ok'), go.click('task:mail'), go.click('new-mail'), go.type('to', IT_HELP.address), go.type('subject', 'Error'), go.type('mail-body', 'We restarted the PC. Please help.'), go.press('Ctrl+V', 'mail-body'), go.click('send'),
    ],
    expect: 'shows the pay list',
  },
  hints: { question: 'What does a person who cannot see your screen need to know?', area: 'Windows key + Shift + S takes a picture. It has three ways: a rectangle, one window, or the full screen.' },
  reply: 'They answered after ten minutes: a new cable. They wrote "Finally somebody who sends the number".',
};
function payBook(pc: Pc) {
  const content = Object.values(pc.fs.nodes).find((n) => n.name === `${PAY}.xlsx`)?.content;
  const book = content?.type === 'sheet' ? content.book : bookOf();
  return { book, saved: book };
}

const STOCK = 'Documents/Stock list.xlsx';
const helpAgain: Task = {
  id: 'get-help.again',
  title: 'The headings run away',
  minutes: 5,
  competences: ['5.4', '5.2', '1.1'],
  from: 'tomas',
  ask: 'in the stock list i scroll down and then i dont see any more which column is what. ines says the first line can stay on the screen, but she forgot how. find it out please and set it',
  start(pc) {
    const items = Object.values(PRODUCTS).map((p) => p.name);
    const shops = [...Object.values(CUSTOMERS), ...SMALL_CUSTOMERS].map((c) => c.name);
    put(pc, STOCK, sheetFile(sheetOf('Stock', [
      ['Product', 'Reserved for', 'Shelf', 'In stock', 'Reserved'],
      ...Array.from({ length: 48 }, (_, i) => [items[i % items.length] ?? '', shops[(i * 5) % shops.length] ?? '', `${'ABCD'[i % 4]}${1 + (i % 9)}`, 12 + ((i * 17) % 60), (i * 7) % 11]),
    ], { widths: { A: 20, B: 24, C: 10, D: 11, E: 11 } })));
    openLarge(pc, STOCK);
  },
  goal(pc) {
    const d = sheetOpen(pc);
    const sheet = d ? activeSheet(d) : look(pc, STOCK)?.sheet;
    return verdict(
      'The headings stay now, however far Tomas scrolls.',
      !sheet?.topRow && 'When you scroll down, the first line still goes away. Search the web for "spreadsheet keep top row". Look at the date of the page: the buttons were in other places twenty years ago.',
      !sheetSaved(pc, STOCK) && NOT_SAVED,
    );
  },
  guide: [
    openBrowser,
    typeEnter('address-bar', 'spreadsheet keep top row', 'Click the address bar. Type: spreadsheet keep top row. Press Enter.', (pc) => pc.facts.some((f) => f.startsWith('opened:start.example/search'))),
    click('hit:Keep the top row on the screen', 'One page is from 2005, one is from this year. Click "Keep the top row on the screen".', (pc) => pc.facts.includes(`opened:${SHEET_HELP}/top-row`)),
    click('task:sheet', 'The page says: View, Freeze Panes, Freeze Top Row. Go back to the spreadsheet.', documentInFront('sheet')),
    click('tab-View', 'Click the tab View.'),
    click('freeze', 'Click "Freeze Panes".'),
    click('menu:Freeze Top Row', 'Click "Freeze Top Row". Then scroll down and see what happens.', (pc) => Boolean(activeSheet(sheetOpen(pc) ?? { book: bookOf(), sheet: 0 })?.topRow)),
    press('Ctrl+S', 'Press Ctrl and S.', (pc) => sheetSaved(pc, STOCK)),
  ],
  other: [go.click('tab-View'), go.click('freeze'), go.click('menu:Freeze Top Row'), go.press('Ctrl+S')],
  wrong: { act: [go.click('cell:A1'), go.press('Ctrl+Shift+L'), go.press('Ctrl+S')], expect: 'still goes away' },
  hints: { question: 'How would you write this question in five words?', area: 'Search for the program and for what should happen. Then try it in the tab that the page names.' },
  reply: 'good. now i know that 4 means shelf and not pieces',
};

export const SELF_SKILLS: Skill[] = [
  {
    id: 'comfort', day: 7, title: 'A PC that fits you', minutes: 8, competences: ['4.3', '4.4', '5.2'], can: 'set up a PC so that it is good for your eyes and uses less power',
    lesson: [
      {
        title: 'Your eyes, your neck, your head',
        text: [
          'Eye doctors give a simple rule. Every 20 minutes, look at something far away for 20 seconds. A window is good for this.',
          'The screen is about as far away as your arm is long. Its top line is as high as your eyes, or a little lower.',
          'The letters are too small? Do not move your head closer. Make the text bigger: Settings, Accessibility, Text size.',
          'For the evening there is "Night light". It gives the screen a warmer colour.',
          'And for one quiet hour: click the clock, then the bell. "Do not disturb" keeps every [[notification]] for later.',
        ],
      },
      {
        title: 'Less power, less waste',
        text: [
          'A screen that nobody looks at uses power for nothing. Settings, System, Power & battery: let it go off after a few minutes. "Energy saver" is on the same page.',
          'Making a new device also costs energy and metals. So use the one that you have for as long as it does its work. Often it needs only free space or a restart.',
          'An old PC or phone does not go into the normal waste. Shops and towns collect them. First save your files and delete everything on it.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-comfort-1', competence: '4.3', ask: 'You have worked at the screen for two hours, and your eyes burn. What helps?',
        options: [
          { text: 'Look out of the window often, and make the text bigger.', right: true, because: 'The eyes rest when they look far away. With big letters you sit farther from the screen.' },
          { text: 'Go closer to the screen.', because: 'Then the eyes work harder, and the neck hurts too.' },
          { text: 'Finish everything first and rest in the evening.', because: 'Short breaks during the work help more than one long rest afterwards.' },
        ],
      },
      {
        id: 'q-comfort-2', competence: '4.4', ask: 'Your phone is three years old and slow. What is the best thing to try first, also for the environment?',
        options: [
          { text: 'Delete apps and files that I do not use, install updates, restart it.', right: true, because: 'It is free, and often it is enough. Every year longer saves the energy and metals of a new phone.' },
          { text: 'Buy a new one that uses less power.', because: 'Making a new phone also costs energy and metals. First see if the old one can work well again.' },
          { text: 'Put it into the bin.', because: 'Old devices go to a collection point. And your photos and passwords are still on it.' },
        ],
      },
    ],
    practice: comfortPractice, alone: comfortAlone, again: comfortAgain,
  },
  {
    id: 'get-help', day: 7, title: 'Find out by yourself, and ask well', minutes: 12, competences: ['5.4', '5.1', '2.1'], can: 'find out how something works, and ask for help so that you get a useful answer',
    lesson: [
      {
        title: 'Nobody knows everything',
        text: [
          'People who are good with computers do not remember every button. They look it up. You can do that too, after this week as well.',
          'Write three things into the search: the program, the thing, and what you want. "Spreadsheet top row keep" is better than "my list is strange".',
          'Then look at the date. In an old answer the buttons have other names or stand in other places. The pages of the maker are often the best.',
          'Try it with a copy of your file. With Ctrl+Z you can go back.',
        ],
      },
      {
        title: 'Four things in every question',
        text: [
          'Somebody who cannot see your screen needs four things.',
          'What did you want to do? What happened, word for word? What did you try already? And a picture.',
          'A picture of the screen is called a [[screenshot]]. Hold the Windows key and Shift, and press S. The screen gets dark. Draw a box around the message. The picture is copied, and Ctrl+V puts it into an email.',
          'Before you send it, look at the picture. Is there something in it that is not for others, such as a name, a price or a message?',
        ],
        keys: [{ keys: 'Win+Shift+S', does: 'takes a picture of a part of the screen' }],
      },
    ],
    questions: [
      {
        id: 'q-get-help-1', competence: '5.4', ask: 'Which question gets a useful answer first?',
        options: [
          { text: '"When I open Label Maker, I see Error LM-4071 (picture). I restarted the PC. What can I do?"', right: true, because: 'It says what you did, what happened and what you tried. Nobody has to ask back.' },
          { text: '"Label Maker does not work. Please help, it is urgent."', because: 'What does not work? The other person has to ask back, and you lose time.' },
          { text: '"Why are computers so bad?"', because: 'Everybody feels this sometimes. But nobody can repair it with an answer.' },
        ],
      },
      {
        id: 'q-get-help-2', competence: '5.4', ask: 'The help page says: "Open the menu Window". Your program has no such menu.',
        options: [
          { text: 'I look at the date of the page and search for a newer one.', right: true, because: 'Programs change. The page may be right for a version from twenty years ago.' },
          { text: 'My program is broken. I install it again.', because: 'It is not broken. The page describes another version.' },
          { text: 'I give up. This is not for me.', because: 'The page is old, not you. One more search with the current year often helps.' },
        ],
      },
    ],
    practice: helpPractice, alone: helpAlone, again: helpAgain,
  },
];
