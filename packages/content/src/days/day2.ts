import { cleanUrl, find, openNode, winOf, type Pc } from '@lumen/sim';
import { put, words } from '../build.ts';
import { COMPANY } from '../company.ts';
import { click, documentInFront, double, fileInFront, go, has, inFolder, inFront, judge, press, selected, type, typeEnter } from '../steps.ts';
import type { Action, Skill, Step, Task } from '../types.ts';
import { answerIn, openBrowser, openExplorer, openFolder } from './shared.ts';

const page = (pc: Pc): string => {
  const data = winOf(pc, 'browser')?.data;
  return cleanUrl(data?.tabs.find((t) => t.id === data.active)?.url ?? '');
};
const inTabs = (pc: Pc, url: string): boolean => winOf(pc, 'browser')?.data.tabs.some((t) => cleanUrl(t.url) === url) ?? false;
const onPage = (url: string) => (pc: Pc): boolean => page(pc) === url;
const searched = (pc: Pc): boolean => page(pc).startsWith('start.example/search');
const visit = (url: string, say: string): Step => typeEnter('address-bar', url, say, onPage(url));
const search = (query: string, say: string): Step => typeEnter('address-bar', query, say, searched);
const starred = (pc: Pc, url: string): boolean => pc.web.bookmarks.some((b) => cleanUrl(b.url) === url);

/** A note on the desktop with a question in it, where he writes what he found. */
const question = (pc: Pc, name: string, text: string, open = false): void => {
  const node = put(pc, `Desktop/${name}.txt`, words(`${text}\n`));
  if (open) openNode(pc, node);
};
const openNote = (name: string): Step => double(`file:${name}.txt`, `Double-click the note "${name}" on the desktop.`, fileInFront(`${name}.txt`));
const typed = (test: (text: string) => boolean) => (pc: Pc): boolean => test(winOf(pc, 'notepad')?.data.text ?? '');
const write = (text: string, say: string, test: (text: string) => boolean): Step => ({ say, act: { do: 'type', t: 'notepad-text', text, add: true }, until: typed(test) });
const saveNote = (name: string, test: (text: string) => boolean): Step =>
  press('Ctrl+S', 'Save the note: hold Ctrl and press S.', (pc) => { const c = find(pc.fs, `Desktop/${name}.txt`)?.content; return c?.type === 'text' && test(c.text); }, 'notepad-text');
const noteRoute = (name: string, text: string): Action[] => [go.press('Win+D'), go.double(`file:${name}.txt`), { do: 'type', t: 'notepad-text', text, add: true }, go.click('menu-file@notepad'), go.click('menu:Save')];

/* 1. Tabs and addresses */

const tabsPractice: Task = {
  id: 'tabs.practice',
  title: 'Two websites, two tabs',
  minutes: 2,
  competences: ['1.1'],
  from: 'ines',
  ask: `Good morning. Please open our own website, ${COMPANY.site}, and the website of the parcel service, swiftlane.example. Each one in its own tab, I need both this morning.`,
  start: () => {},
  goal: (pc) => judge(
    'Both websites are open, each in its own tab. A click on a tab changes between them.',
    [Boolean(winOf(pc, 'browser')), 'The browser is not open yet. It is the globe at the bottom of the screen.'],
    [inTabs(pc, COMPANY.site) || inTabs(pc, 'swiftlane.example'), 'None of the two websites is open. Type the address in the long box at the top and press Enter.'],
    [inTabs(pc, COMPANY.site), 'Only one of the two websites is open. In the same tab, a new page takes the place of the old one. The plus sign opens a second tab.'],
    [inTabs(pc, 'swiftlane.example'), 'Our website is open. The website of the parcel service is not open yet.'],
  ),
  guide: [
    openBrowser,
    visit(COMPANY.site, `Click the long box at the top. Type ${COMPANY.site} and press Enter.`),
    click('new-tab', 'Click the plus sign next to the tab. A new, empty tab opens.', (pc) => (winOf(pc, 'browser')?.data.tabs.length ?? 0) > 1),
    visit('swiftlane.example', 'Type swiftlane.example in the box at the top and press Enter.'),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'swiftlane.example'), go.press('Ctrl+T'), go.typeEnter('address-bar', COMPANY.site)],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', COMPANY.site), go.typeEnter('address-bar', 'swiftlane.example')], expect: 'takes the place of the old one' },
  hints: { question: 'Where does the second page go, when the first page must stay?', area: 'Look at the top edge of the browser, next to the name of the page.' },
  reply: 'Thank you, that saves me the searching.',
};

const MARKET = 'eastholt.example/market';
const tabsAlone: Task = {
  ...tabsPractice,
  id: 'tabs.alone',
  title: 'A page that Owen needs every week',
  minutes: 3,
  from: 'owen',
  ask: `Every Wednesday I look for the market times in Eastholt, and every Wednesday I forget the address! It is ${MARKET}. Can you save it as a bookmark? And please leave our own site, ${COMPANY.site}, open in another tab.`,
  goal: (pc) => judge(
    'The market page has a star, so it opens with one click from now on. Our site is open in its own tab.',
    [inTabs(pc, MARKET) || starred(pc, MARKET), `The market page is not open yet. Its address is ${MARKET}.`],
    [starred(pc, MARKET), 'The page is open, but it is not saved. When you close the tab, Owen must search again. The star in the address box saves it.'],
    [inTabs(pc, COMPANY.site), 'The bookmark is there. Our own site is not open in a tab.'],
  ),
  guide: [
    openBrowser,
    visit(MARKET, `Type ${MARKET} in the box at the top and press Enter.`),
    click('bookmark', 'Click the star at the right end of the address box.', (pc) => starred(pc, MARKET)),
    press('Ctrl+T', 'Hold Ctrl and press T. This also opens a new tab.', (pc) => (winOf(pc, 'browser')?.data.tabs.length ?? 0) > 1),
    visit(COMPANY.site, `Type ${COMPANY.site} and press Enter.`),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', COMPANY.site), go.click('new-tab'), go.typeEnter('address-bar', MARKET), go.press('Ctrl+D')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', MARKET)], expect: 'not saved' },
  hints: { question: 'How does the browser remember a page after you close it?', area: 'Look at the right end of the box with the address.' },
  reply: 'Brilliant, one click! It is on my list for every Wednesday now.',
};

const BOXES = 'kestrelpack.example/cake-boxes';
const BAGS = 'kestrelpack.example/paper-bags';
const tabsAgain: Task = {
  ...tabsPractice,
  id: 'tabs.again',
  title: 'Boxes and bags at the same time',
  from: 'tomas',
  ask: 'need the prices for cake boxes and paper bags from kestrelpack.example. they are on two pages. open both pls, each in a tab',
  goal: (pc) => judge(
    'Both price pages are open, each in its own tab.',
    [inTabs(pc, BOXES) || inTabs(pc, BAGS), 'None of the two price pages is open. The first page of Kestrel has a link to each of them.'],
    [inTabs(pc, BOXES) && inTabs(pc, BAGS), `Only the page with the ${inTabs(pc, BOXES) ? 'cake boxes' : 'paper bags'} is open. The other one needs its own tab.`],
  ),
  guide: [
    openBrowser,
    visit('kestrelpack.example', 'Type kestrelpack.example at the top and press Enter.'),
    { say: 'Hold Ctrl and click "Cake boxes". The page opens in a new tab, and you stay here.', act: { do: 'click', t: 'link:Cake boxes', ctrl: true }, until: (pc) => inTabs(pc, BOXES) },
    { say: 'Do the same with "Paper bags".', act: { do: 'click', t: 'link:Paper bags', ctrl: true }, until: (pc) => inTabs(pc, BAGS) },
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'kestrelpack.example'), go.click('link:Cake boxes'), go.press('Ctrl+T'), go.typeEnter('address-bar', 'kestrelpack.example'), go.click('link:Paper bags')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'kestrelpack.example'), go.click('link:Cake boxes'), go.click('link:Paper bags')], expect: 'needs its own tab' },
  hints: { question: 'Two pages must be open together. Which key opens a link in a new tab?', area: 'The links are in the middle of the first page.' },
  reply: 'ok. boxes 34, bags 15.50. ordering now',
};

/* 2. Search with better words */

const WEIGHT = 'swiftlane.example/help/size-and-weight';
const searchPractice: Task = {
  id: 'search.practice',
  title: 'How heavy may a parcel be?',
  minutes: 2,
  competences: ['1.1'],
  from: 'owen',
  ask: 'A customer wants to send a mixer with Swiftlane. How heavy may one parcel be? Please search for it and leave the page with the answer open. The page of Swiftlane itself, not somebody\'s opinion!',
  start: () => {},
  goal: (pc) => judge(
    'This is the page of the company itself: one parcel may weigh 30 kg.',
    [Boolean(winOf(pc, 'browser')), 'The browser is not open yet. It is the globe at the bottom.'],
    [!page(pc).startsWith('bakersboard'), 'This is a message in a forum, from 2021. Anybody can write there. Go back and look for the page of Swiftlane itself.'],
    [!page(pc).startsWith('fastparcel'), 'This page is an advert. The word "Sponsored" above a result means that somebody paid for the first place. Go back to the results.'],
    [page(pc) === WEIGHT, 'The page with the weight is not open. Search with three words: the name of the company, "weight" and "parcel".'],
  ),
  guide: [
    openBrowser,
    search('swiftlane parcel weight', 'Click the long box at the top. Type: swiftlane parcel weight. Press Enter.'),
    click('hit:Size and weight of a parcel', 'The first result says "Sponsored": it is an advert. Look at the green addresses and click the result from swiftlane.example.', onPage(WEIGHT)),
  ],
  other: [go.click('task:browser'), go.typeEnter('search-box', 'maximum weight swiftlane'), go.click('hit:Size and weight of a parcel')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'how heavy parcel swiftlane'), go.click('hit:How heavy can a Swiftlane parcel be?')], expect: 'forum' },
  hints: { question: 'Which three words must be on the page that you need?', area: 'The green address under each result says whose page it is.' },
  reply: '30 kilos, great. The mixer has 22. It goes out today.',
};

const cleansRoller = (t: string): boolean => /roller/i.test(t) || /dry cloth/i.test(t);
const searchAlone: Task = {
  ...searchPractice,
  id: 'search.alone',
  title: 'The label printer shows E-27',
  minutes: 4,
  competences: ['1.1', '5.1'],
  from: 'tomas',
  ask: 'label printer stopped. it shows E-27. its a LabelPro. find out what to do and write it in the note "Printer" on your desktop, i read it from here',
  start: (pc) => question(pc, 'Printer', 'Label printer, error E-27\nWhat to do:'),
  goal: (pc) => judge(
    'You found the page of the maker, read the right line and wrote it down.',
    [!/20 min|switch it off|too warm/i.test(winOf(pc, 'notepad')?.data.text ?? ''), 'That is the help for E-72. Tomas has E-27. Two numbers change places easily, so read the code again.'],
    ...answerIn(pc, 'Desktop/Printer.txt', cleansRoller, 'The note does not say yet what to do. Look for the page of the maker, LabelPro. It explains every code.'),
  ),
  guide: [
    openBrowser,
    search('labelpro "E-27"', 'Type: labelpro "E-27". The quotation marks mean: exactly this. Press Enter.'),
    click('hit:LP-40: what the error codes mean', 'Click the page of LabelPro.', onPage('labelpro.example/help/error-codes')),
    press('Win+D', 'Read the line for E-27. Then hold the Windows key and press D to see the desktop.', (pc) => !inFront('browser')(pc)),
    openNote('Printer'),
    write('Open the cover and clean the roller with a dry cloth', 'Click under the text and type: Open the cover and clean the roller with a dry cloth', cleansRoller),
    saveNote('Printer', cleansRoller),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'labelpro.example'), go.click('link:Error codes'), ...noteRoute('Printer', 'clean the roller')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'label printer error'), go.click('hit:Label printer shows an error, help'), ...noteRoute('Printer', 'switch it off for 20 minutes')], expect: 'E-72' },
  hints: { question: 'Who knows best what the code means: the maker, or somebody with a different code?', area: 'Put the code in quotation marks when you search.' },
  reply: 'cleaned it. works. was full of glue',
  keep: 'Desktop/Printer.txt',
};

const startsMay4 = (t: string): boolean => /\b4(th)?( of)? may|may 4|\b0?4[/.-]0?5/i.test(t);
const searchAgain: Task = {
  ...searchPractice,
  id: 'search.again',
  title: 'Bread, not whiskey',
  minutes: 3,
  from: 'ines',
  ask: 'I want to learn how to bake rye bread. There is an evening course in Port Alder, but I only find whiskey. Can you find the course, and write its first day in the note "Course" on your desktop?',
  start: (pc) => question(pc, 'Course', 'Rye bread course in Port Alder\nFirst day:'),
  goal: (pc) => judge('You found the course: it starts on 4 May 2027.', ...answerIn(pc, 'Desktop/Course.txt', startsMay4, 'The first day is not in the note yet. If you see only whiskey, add a word or take one away: -whiskey leaves out every page with whiskey.')),
  guide: [
    openBrowser,
    search('rye course port alder -whiskey', 'Type: rye course port alder -whiskey. The minus sign leaves out pages with that word. Press Enter.'),
    click('hit:Rye bread for beginners', 'Click the course in the evening school.', onPage('alderschool.example/rye-bread')),
    press('Win+D', 'Read the first day. Then press the Windows key and D.', (pc) => !inFront('browser')(pc)),
    openNote('Course'),
    write('4 May 2027', 'Type the date: 4 May 2027', startsMay4),
    saveNote('Course', startsMay4),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'rye bread course beginners'), go.click('hit:Rye bread for beginners'), ...noteRoute('Course', '4 May')],
  wrong: { act: noteRoute('Course', 'every Friday at 19:00'), expect: '-whiskey' },
  hints: { question: 'Which word is on all the wrong pages, and not on the right one?', area: 'A minus sign directly before a word leaves out pages with this word.' },
  reply: 'Found and booked. I bring the first loaf to the office.',
};

/* 3. Can I trust this page? */

const NEWS = 'kestrelpack.example/news';
const COURIER = 'millbrookcourier.example/kestrel';
const judgePractice: Task = {
  id: 'judge-page.practice',
  title: 'Is Kestrel closing?',
  minutes: 4,
  competences: ['1.2'],
  from: 'ruth',
  ask: 'Somebody told me that Kestrel Packaging closes. If this is true, I must find new boxes this week. Please look into it, and put a star on the page that you trust.',
  start: () => {},
  goal: (pc) => judge(
    'You compared the pages. The company itself and a newspaper with a name, a date and a quote say the same: Kestrel moves and stays open.',
    [!starred(pc, 'tradewhisper.example/kestrel-is-finished'), 'This page has no author and no date, and its source is "secret". It also wants to sell boxes. Take the star away and look what Kestrel itself says.'],
    [pc.web.bookmarks.length > 0, 'No page has a star yet. Search for kestrel packaging closing and open more than one result.'],
    [starred(pc, NEWS) || starred(pc, COURIER), 'The page with the star does not answer Ruth\'s question. Look for one that says if Kestrel closes or not.'],
  ),
  guide: [
    openBrowser,
    search('kestrel packaging closing', 'Type: kestrel packaging closing. Press Enter.'),
    click('hit:KESTREL PACKAGING IS FINISHED', 'Open the loudest result first. Look for a name, a date and a source.', onPage('tradewhisper.example/kestrel-is-finished')),
    click('browser-back', 'No name, no date, a "secret source". Go back with the arrow at the top left.', searched),
    click('hit:We are moving, and we stay open', 'Now open what Kestrel itself says.', onPage(NEWS)),
    click('bookmark', 'It has a date, a reason and an address that you can check. Click the star.', (pc) => starred(pc, NEWS)),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'kestrel packaging news'), go.click('hit:Kestrel Packaging moves to a bigger hall'), go.press('Ctrl+D')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'kestrel packaging closing'), go.click('hit:KESTREL PACKAGING IS FINISHED'), go.click('bookmark')], expect: 'no author and no date' },
  hints: { question: 'Who wrote it, when, and how do they know?', area: 'Look directly under the title of each page.' },
  reply: 'Good. Then I sleep well tonight, and we keep our boxes.',
};

const lot = (t: string): boolean => /3980/.test(t) && !/4417/.test(t);
const judgeAlone: Task = {
  ...judgePractice,
  id: 'judge-page.alone',
  title: 'Which flour must go back?',
  minutes: 4,
  from: 'priya',
  ask: 'In a forum they say that all Northmill flour is bad, "lot 4417 and all the others". We have 40 bags of 4417 here. Please find out from a safe source which lot really goes back, and write the number in the note "Recall" on your desktop.',
  start: (pc) => question(pc, 'Recall', 'Northmill bread flour\nLot that goes back:'),
  goal: (pc) => judge(
    'Only lot 3980 goes back. You asked the mill or the Food Office, not the forum.',
    [!/4417/.test(winOf(pc, 'notepad')?.data.text ?? ''), 'The number 4417 comes from the forum. Somebody there heard it from a friend. Look for the notice of the mill or the list of the Food Office.'],
    ...answerIn(pc, 'Desktop/Recall.txt', lot, 'The number is not in the note yet. Who must tell the truth about bad flour: a forum, the mill, or the Food Office?'),
  ),
  guide: [
    openBrowser,
    search('northmill flour recall lot', 'Type: northmill flour recall lot. Press Enter.'),
    click('hit:Food recalls this month', 'Click the list of the Food Office. It is the official one.', onPage('foodoffice.example/recalls')),
    press('Win+D', 'Read the lot number. Then press the Windows key and D.', (pc) => !inFront('browser')(pc)),
    openNote('Recall'),
    write('3980', 'Type the number: 3980', lot),
    saveNote('Recall', lot),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'northmill.example/notice'), ...noteRoute('Recall', '3980')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'northmill flour recall'), go.click('hit:STOP using Northmill flour, all of it'), ...noteRoute('Recall', '4417')], expect: 'heard it from a friend' },
  hints: { question: 'Who is responsible for this flour, and who controls food?', area: 'Look at the green addresses in the results, not at the titles.' },
  reply: 'We have no bag with 3980. The forum almost cost us 40 bags of good flour.',
  keep: 'Desktop/Recall.txt',
};

const BRIDGE = 'portalder.example/bridge';
const judgeAgain: Task = {
  ...judgePractice,
  id: 'judge-page.again',
  title: 'Open or closed?',
  minutes: 3,
  from: 'owen',
  ask: 'Friday I drive to Port Alder. One page says the harbour bridge is closed, another one says it is open. Which one is right today? Leave the right page open, please.',
  goal: (pc) => judge(
    'The page of the town is from 11 April and newer than the article. The bridge is open.',
    [page(pc) !== 'millbrookcourier.example/bridge', 'This article was right on 2 March. Look at its date. Is there a newer page?'],
    [page(pc) === BRIDGE, 'The page with the answer is not open. Search for port alder bridge and compare the dates.'],
  ),
  guide: [
    openBrowser,
    search('port alder bridge', 'Type: port alder bridge. Press Enter.'),
    click('hit:Harbour bridge is open again', 'Compare the dates in the results. Click the newer page. It comes from the town itself.', onPage(BRIDGE)),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'portalder.example'), go.click('link:Harbour bridge')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'port alder bridge'), go.click('hit:Harbour bridge closed until 30 April')], expect: 'Look at its date' },
  hints: { question: 'Both pages were true on their day. Which day is today?', area: 'The date is before the text of each result.' },
  reply: 'Open since the 9th! That saves me 25 minutes.',
};

/* 4. Check an AI answer */

const noon = (t: string): boolean => /\b12\b|noon|midday/i.test(t) && !/19[:.]?00|\b7 ?pm/i.test(t);
const aiPractice: Task = {
  id: 'ai-answer.practice',
  title: 'Parcels on Saturday',
  minutes: 3,
  competences: ['1.2'],
  from: 'ines',
  ask: 'I want to send parcels on Saturday afternoon. The AI answer on the search page says that Swiftlane collects until 19:00 on Saturdays. Is this right? The note "Saturday" is open on your PC. Please write the real time in it.',
  start: (pc) => question(pc, 'Saturday', 'Swiftlane, last collection on Saturday:', true),
  goal: (pc) => judge(
    'You opened the source. 19:00 is true from Monday to Friday. On Saturday the last collection is at 12:00.',
    [!/19[:.]?00/.test(winOf(pc, 'notepad')?.data.text ?? ''), '19:00 is what the AI wrote. Open the source under the answer and read the line for Saturday.'],
    ...answerIn(pc, 'Desktop/Saturday.txt', noon, 'The time is not in the note yet. The link after "Sources" shows where the AI took its answer from.'),
  ),
  guide: [
    openBrowser,
    search('swiftlane saturday collection', 'Type: swiftlane saturday collection. Press Enter.'),
    click('source:swiftlane.example', 'Read the AI answer. Then click its source, under the answer.', onPage('swiftlane.example/collection')),
    click('task:notepad', 'Read the line for Saturday: 12:00. Go back to the note at the bottom.', documentInFront('notepad')),
    write('12:00', 'Click under the text and type: 12:00', noon),
    saveNote('Saturday', noon),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'swiftlane.example'), go.click('cookies-necessary'), go.click('link:Collection for companies'), go.click('task:notepad'), { do: 'type', t: 'notepad-text', text: 'at noon', add: true }, go.press('Ctrl+S')],
  wrong: { act: [{ do: 'type', t: 'notepad-text', text: '19:00', add: true }, go.press('Ctrl+S')], expect: 'what the AI wrote' },
  hints: { question: 'Where did the AI find this? Can you look at the same place?', area: 'Under the AI answer there is a line "Sources".' },
  reply: 'Glad that you looked. I would have waited here until the evening.',
};

const eight = (t: string): boolean => /\b8\b|eight/i.test(t) && !/\b4\b|four/i.test(t);
const aiAlone: Task = {
  ...aiPractice,
  id: 'ai-answer.alone',
  title: 'The new pallet truck',
  minutes: 4,
  competences: ['1.2', '5.1'],
  from: 'tomas',
  ask: 'new pallet truck, liftwell LT-20. how long does it have to charge? search says 4 hours but it is empty again at 11. check that pls and write it in the note "Truck" on your desktop',
  start: (pc) => question(pc, 'Truck', 'Liftwell LT-20\nHours to charge:'),
  goal: (pc) => judge(
    'The AI mixed up two trucks. The LT-10 needs 4 hours, the LT-20 needs 8.',
    [!/\b4\b|four/i.test(winOf(pc, 'notepad')?.data.text ?? ''), '4 hours is true for the LT-10, the small truck. Tomas has the LT-20. Read the page of the maker for this number.'],
    ...answerIn(pc, 'Desktop/Truck.txt', eight, 'The hours are not in the note yet. Search for the truck, and open the source of the answer.'),
  ),
  guide: [
    openBrowser,
    search('liftwell lt-20 charging time', 'Type: liftwell lt-20 charging time. Press Enter.'),
    click('source:liftwell.example', 'Click the source of the AI answer.', onPage('liftwell.example/lt-20')),
    press('Win+D', 'Read the time. Then press the Windows key and D.', (pc) => !inFront('browser')(pc)),
    openNote('Truck'),
    write('8 hours', 'Type: 8 hours', eight),
    saveNote('Truck', eight),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'liftwell.example'), go.click('link:LT-20, up to 2,000 kg'), ...noteRoute('Truck', '8')],
  wrong: { act: noteRoute('Truck', '4 hours'), expect: 'small truck' },
  hints: { question: 'The answer sounds sure. Does its source say the same?', area: 'Look at the exact number of the truck on the page.' },
  reply: '8 hours. ok, it charges over night now. ruth thought it was broken',
};

const fourteen = (t: string): boolean => /\b14\b|fourteen|two weeks/i.test(t) && !/\b30\b/.test(t);
const aiAgain: Task = {
  ...aiPractice,
  id: 'ai-answer.again',
  title: 'When must Dalby be paid?',
  from: 'priya',
  ask: 'The search page says that we have 30 days to pay Dalby Dairy. But they already sent a reminder. Please check it, and write the number of days in the note "Dalby". It is open.',
  start: (pc) => question(pc, 'Dalby', 'Dalby Dairy, days to pay:', true),
  goal: (pc) => judge(
    '14 days. The AI took the old rule from the same page.',
    [!/\b30\b/.test(winOf(pc, 'notepad')?.data.text ?? ''), '30 days was the rule until the end of 2026. Read the whole line on the page of Dalby.'],
    ...answerIn(pc, 'Desktop/Dalby.txt', fourteen, 'The number of days is not in the note yet. Open the page of Dalby Dairy.'),
  ),
  guide: [
    openBrowser,
    search('dalby dairy pay invoice', 'Type: dalby dairy pay invoice. Press Enter.'),
    click('source:dalbydairy.example', 'Click the source of the AI answer.', onPage('dalbydairy.example/terms')),
    click('task:notepad', 'Read the first line. Then go back to the note.', documentInFront('notepad')),
    write('14', 'Type: 14', fourteen),
    saveNote('Dalby', fourteen),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'dalbydairy.example/terms'), go.click('task:notepad'), { do: 'type', t: 'notepad-text', text: '14 days', add: true }, go.press('Ctrl+S')],
  wrong: { act: [{ do: 'type', t: 'notepad-text', text: '30', add: true }, go.press('Ctrl+S')], expect: 'until the end of 2026' },
  reply: 'That explains the reminder. I pay it now.',
};

/* 5. Download without a surprise */

const refused = (pc: Pc, site: string): boolean => !pc.web.permissions[site]?.allowed;
const NO_MESSAGES: [string, string] = ['Notifications', 'The site may now send messages to the corner of your screen. Most of them are adverts, and some look like warnings of Windows.'];
const downloadPractice: Task = {
  id: 'download.practice',
  title: 'The form for the driver',
  minutes: 3,
  competences: ['1.1', '4.2'],
  from: 'ines',
  ask: 'Please download the collection form from swiftlane.example. You find it under "Forms". Take only the necessary cookies, and we do not want notifications from them.',
  start: () => {},
  goal: (pc) => judge(
    'The form is in Downloads. The site got only what it needs.',
    [has(pc, 'Downloads/Collection form.pdf'), 'The form is not in Downloads yet. On swiftlane.example, click "Forms", then the button with "PDF".'],
    [pc.web.cookies['swiftlane.example'] !== 'all', 'You accepted all cookies. Now many companies can follow what you do on the web. Open the menu with the three dots, choose "Clear cookies and site data" and answer the question again.'],
    [pc.web.cookies['swiftlane.example'] === 'necessary', 'The form is there. The question about cookies is still open at the bottom of the page.'],
    [refused(pc, 'swiftlane.example'), `${NO_MESSAGES[1]} Open the menu with the three dots, clear the site data, and choose "Block" the next time.`],
  ),
  guide: [
    openBrowser,
    visit('swiftlane.example', 'Type swiftlane.example at the top and press Enter.'),
    click('cookies-necessary', 'The big button is "Accept all". Look under it, and click "Only necessary cookies".', (pc) => pc.web.cookies['swiftlane.example'] === 'necessary'),
    click('link:Forms', 'Click "Forms".', onPage('swiftlane.example/forms')),
    click('block', 'The site wants to send notifications. Click "Block".', (pc) => 'swiftlane.example' in pc.web.permissions),
    click('button:Download the form (PDF)', 'Click the button to download the form.', (pc) => has(pc, 'Downloads/Collection form.pdf')),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'swiftlane collection form'), go.click('hit:Forms'), go.click('button:Download the form (PDF)'), go.click('cookies-necessary')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'swiftlane.example/forms'), go.click('cookies-all'), go.click('button:Download the form (PDF)')], expect: 'accepted all cookies' },
  hints: { question: 'Which answer gives the site only what it needs?', area: 'Look also at the small words, not only at the big button.' },
  mishaps: [{ when: (pc) => Object.values(pc.web.permissions).some((p) => p.allowed && p.permission === 'notifications'), say: NO_MESSAGES[1] }],
  reply: 'Printed and filled in. The driver comes at three.',
};

const MANUAL = 'LP-40 manual.pdf';
const DRIVER = 'LP-40_driver_setup.exe';
const downloadAlone: Task = {
  ...downloadPractice,
  id: 'download.alone',
  title: 'The manual of the label printer',
  minutes: 5,
  competences: ['1.1', '1.2', '4.1'],
  from: 'tomas',
  ask: 'lost the manual for the label printer, LabelPro LP-40. can you find it, download it and put it in documents',
  goal: (pc) => judge(
    'You took the manual from the maker, and it is in Documents.',
    [!pc.facts.includes('ran-bad-program'), 'A program from a stranger ran on this PC. A manual is a PDF. It never needs a program to open.'],
    [!Object.values(pc.fs.nodes).some((n) => n.name === DRIVER && n.parent !== 'bin'), 'The file in Downloads ends with .exe. This is a program, not a manual. Delete it, and look for the page of the maker, LabelPro.'],
    [has(pc, `Downloads/${MANUAL}`) || inFolder(pc, 'Documents', MANUAL), 'The manual is not on this PC yet. Who gives away the right one, without an updater or an account?'],
    [inFolder(pc, 'Documents', MANUAL), 'The manual is still in Downloads. Tomas wants it in Documents.'],
  ),
  guide: [
    openBrowser,
    search('labelpro lp-40 manual', 'Type: labelpro lp-40 manual. Press Enter.'),
    click('hit:Manuals', 'Look at the addresses. Click the page of the maker, labelpro.example.', onPage('labelpro.example/help/manuals')),
    click('button:LP-40 manual (PDF, 2 MB)', 'Click the manual. It says PDF.', (pc) => has(pc, `Downloads/${MANUAL}`)),
    openExplorer,
    openFolder('Downloads'),
    click(`file:${MANUAL}`, 'Click the manual one time.', selected(MANUAL)),
    press('Ctrl+X', 'Hold Ctrl and press X.', (pc) => pc.clipboard?.kind === 'files', `file:${MANUAL}`),
    openFolder('Documents'),
    press('Ctrl+V', 'Hold Ctrl and press V.', (pc) => inFolder(pc, 'Documents', MANUAL), 'file-area'),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'labelpro.example'), go.click('link:Manuals'), go.click('button:LP-40 manual (PDF, 2 MB)'), go.click('task:explorer'), go.click('nav:Downloads'), go.drag(`file:${MANUAL}`, 'nav:Documents')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'labelpro lp-40 manual'), go.click('hit:LabelPro LP-40 manual FREE DOWNLOAD'), go.click('block'), go.click('button:DOWNLOAD NOW')], expect: 'ends with .exe' },
  hints: { question: 'Who made the printer? What is the address of this company?', area: 'Before you click a download, read what kind of file it is.' },
  reply: 'perfect. page 2 says clean the roller once a month. who knew',
  keep: `Documents/${MANUAL}`,
};

const downloadAgain: Task = {
  ...downloadPractice,
  id: 'download.again',
  title: 'The plan of the market',
  from: 'owen',
  ask: 'We have a stall at the spring market in Port Alder this year! Can you download the plan of the stalls from portalder.example? The page asks where you are. It does not need to know that.',
  goal: (pc) => judge(
    'The plan is in Downloads, and the site does not know where you are.',
    [has(pc, 'Downloads/Stall plan.pdf'), 'The plan is not in Downloads yet. Look on the page of the spring market 2027.'],
    [refused(pc, 'portalder.example'), 'The site knows your location now. A plan of the stalls works without it. Open the menu with the three dots, clear the site data, and choose "Block".'],
  ),
  guide: [
    openBrowser,
    visit('portalder.example', 'Type portalder.example and press Enter.'),
    click('link:Spring market 2027', 'Click "Spring market 2027".', onPage('portalder.example/market')),
    click('block', 'The page wants your location. Click "Block".', (pc) => 'portalder.example' in pc.web.permissions),
    click('button:Plan of the stalls (PDF)', 'Click the plan.', (pc) => has(pc, 'Downloads/Stall plan.pdf')),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'port alder market stall plan'), go.click('hit:Spring market 2027'), go.click('block'), go.click('button:Plan of the stalls (PDF)')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'portalder.example/market'), go.click('allow'), go.click('button:Plan of the stalls (PDF)')], expect: 'knows your location' },
  reply: 'We are number 14, next to the church. See you there on 8 May!',
};

/* 6. A public service online */

const lastForm = (pc: Pc, form: string): Record<string, string> => pc.web.sent.filter((s) => s.form === form).at(-1)?.values ?? {};
const wasSent = (pc: Pc, form: string): boolean => pc.web.sent.some((s) => s.form === form);
const field = (name: string, text: string, say: string): Step => type(`field:${name}`, text, say);

const BOOKING = 'millbrook.example/recycling/booking';
const publicPractice: Task = {
  id: 'public-service.practice',
  title: 'Book the recycling centre',
  minutes: 4,
  competences: ['2.3', '4.2'],
  from: 'tomas',
  ask: `we have a mountain of cardboard. book the recycling centre pls. millbrook.example, thursday 15:00. company is ${COMPANY.name}, mail is ${COMPANY.email}. they only need what has a star`,
  start: () => {},
  goal(pc) {
    const f = lastForm(pc, 'recycling');
    return judge(
      'The town has the booking, and it has no more data than it needs.',
      [wasSent(pc, 'recycling'), 'The booking is not sent yet. On millbrook.example, open "Recycling centre", then "Book a time".'],
      [/lumen/i.test(f.company ?? ''), `The company in the form is "${f.company}". Nobody at the gate will know who that is. Open the form again and send it with the right name.`],
      [f.email?.toLowerCase() === COMPANY.email, `The answer goes to "${f.email}". This is not our address, so we never get it. Open the form again and send it once more.`],
      [f.waste === 'Paper and cardboard', `You chose "${f.waste}". Tomas brings cardboard.`],
      [f.time === 'Thursday 15:00', `You booked ${f.time}. Tomas wrote Thursday 15:00.`],
      [!f.birthday, 'You also gave a date of birth. The field said "Not needed". What you do not give away cannot get lost. Send the form again without it.'],
    );
  },
  guide: [
    openBrowser,
    visit('millbrook.example', 'Type millbrook.example and press Enter. This is the page of the town.'),
    click('link:Recycling centre', 'Click "Recycling centre".', onPage('millbrook.example/recycling')),
    click('button:Book a time', 'Click "Book a time".', onPage(BOOKING)),
    field('company', COMPANY.name, `Click the first field and type: ${COMPANY.name}`),
    field('email', COMPANY.email, `Click the next field and type: ${COMPANY.email}`),
    click('choice:Paper and cardboard', 'Choose "Paper and cardboard".'),
    click('choice:Thursday 15:00', 'Choose "Thursday 15:00".'),
    click('submit', 'The date of birth is not needed. Leave it empty and click "Send the booking".', (pc) => wasSent(pc, 'recycling')),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', BOOKING), go.click('choice:Thursday 15:00'), go.click('choice:Paper and cardboard'), go.type('field:company', 'Lumen'), go.typeEnter('field:email', COMPANY.email)],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', BOOKING), go.click('choice:Tuesday 10:00'), go.click('choice:Paper and cardboard'), go.type('field:company', 'Lumen'), go.typeEnter('field:email', COMPANY.email)], expect: 'Thursday 15:00' },
  hints: { question: 'Which fields have a star? The others can stay empty.', area: 'The town has its online services on its first page.' },
  reply: 'booked. thx. finally space in the hall again',
};

const publicAlone: Task = {
  ...publicPractice,
  id: 'public-service.alone',
  title: 'The dark street lamp',
  minutes: 4,
  competences: ['2.3'],
  from: 'ines',
  ask: 'The street lamp in front of our gate has been dark for a week. I nearly fell yesterday. Please report it to the town on millbrook.example. We are at 14 Canal Yard. They repair faster when they know the exact place.',
  goal(pc) {
    const f = lastForm(pc, 'report');
    return judge(
      'The town knows what is broken and where to look.',
      [wasSent(pc, 'report'), 'The report is not sent yet. The first page of millbrook.example has a line for problems in the street.'],
      [f.kind === 'Street lamp', `You reported "${f.kind}". Ines wrote about a lamp. Open the form again.`],
      [/canal yard/i.test(f.place ?? ''), 'The place does not name our street. The team cannot find the lamp. Write "14 Canal Yard" and send it again.'],
      [/14/.test(f.place ?? ''), 'Canal Yard is long. Without the house number, the team looks at ten lamps. Send it again with "14 Canal Yard".'],
      [(f.what ?? '').split(/\s+/).length >= 3, 'The description is very short. Write one sentence: what is broken, and since when.'],
    );
  },
  guide: [
    openBrowser,
    visit('millbrook.example', 'Type millbrook.example and press Enter.'),
    click('link:Report a problem in the street', 'Click "Report a problem in the street".', onPage('millbrook.example/report')),
    click('choice:Street lamp', 'Choose "Street lamp".'),
    field('place', '14 Canal Yard, in front of the gate', 'Type the place: 14 Canal Yard, in front of the gate'),
    field('what', 'The lamp has been dark for one week.', 'Type what you see: The lamp has been dark for one week.'),
    click('submit', 'Click "Send the report".', (pc) => wasSent(pc, 'report')),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'millbrook report street lamp'), go.click('hit:Report a problem in the street'), go.type('field:place', 'Canal Yard 14'), go.type('field:what', 'Lamp is broken since last week'), go.click('choice:Street lamp'), go.click('submit')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'millbrook.example/report'), go.click('choice:Street lamp'), go.type('field:place', 'Canal Yard'), go.type('field:what', 'The lamp is broken'), go.click('submit')], expect: 'house number' },
  hints: { question: 'What does a worker need to know, who has never been here?', area: 'Start on the first page of the town.' },
  reply: 'Thank you. And please take the torch until then.',
};

const publicAgain: Task = {
  ...publicPractice,
  id: 'public-service.again',
  title: 'The town asks a question',
  minutes: 4,
  competences: ['2.3', '2.5'],
  from: 'ruth',
  ask: 'The town asks if delivery vans at Canal Yard should wait until 07:00. Please answer for our company under "Have your say" on millbrook.example: No. Owen leaves at 06:30, because the bakeries need their flour early. Give the reason in one or two polite sentences. Everybody can read it, so no names and no phone numbers.',
  goal(pc) {
    const f = lastForm(pc, 'say');
    const why = f.why ?? '';
    return judge(
      'Our answer is on the list of the council, with a reason and without private data.',
      [wasSent(pc, 'say'), 'The answer is not sent yet. The first page of millbrook.example has the line "Have your say".'],
      [f.who === 'A company', 'You answered for yourself. Ruth asked you to answer for the company. Open the page again and send it once more.'],
      [f.view === 'No', `You chose "${f.view}". Ruth wants to answer "No".`],
      [why.split(/\s+/).length >= 5, 'The reason is very short. Write one or two sentences, so that the council understands it.'],
      [!/\b(owen|ruth|tomas|ines|priya)\b|\d{5,}|@/i.test(why), 'Your reason contains a name, an address or a number of a person. The whole town can read it. Write "our driver" and send it again.'],
    );
  },
  guide: [
    openBrowser,
    visit('millbrook.example', 'Type millbrook.example and press Enter.'),
    click('link:Have your say', 'Click "Have your say".', onPage('millbrook.example/have-your-say')),
    click('choice:A company', 'Choose "A company".'),
    click('choice:No', 'Choose "No".'),
    field('why', 'The bakeries need their flour before they open. Our driver has to leave at 06:30.', 'Type the reason: The bakeries need their flour before they open. Our driver has to leave at 06:30.'),
    click('field:public', 'Tick the box: everybody can read this.'),
    click('submit', 'Click "Send my answer".', (pc) => wasSent(pc, 'say')),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', 'canal yard vans morning'), go.click('hit:Have your say: quiet mornings at Canal Yard'), go.click('field:public'), go.type('field:why', 'Bakeries open early and need flour before seven.'), go.click('choice:No'), go.click('choice:A company'), go.click('submit')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', 'millbrook.example/have-your-say'), go.click('field:public'), go.type('field:why', 'Owen leaves at 06:30 because the bakeries need flour.'), go.click('choice:No'), go.click('choice:A company'), go.click('submit')], expect: 'whole town can read it' },
  hints: { question: 'Who will read this? What do they need to know, and what not?', area: 'The town lists its open questions on the first page.' },
  reply: 'Well said. Let us see what the council decides in May.',
};

export const DAY2: Skill[] = [
  {
    id: 'tabs', day: 2, title: 'Open websites in tabs', minutes: 5, competences: ['1.1'], can: 'keep several websites open and save one for later',
    lesson: [
      {
        title: 'One browser, many pages',
        text: [
          'The app for the web is called a [[browser]]. Edge, Chrome and Firefox are browsers. They look a little different and work in the same way.',
          'The long box at the top takes two things. Type an [[address]] such as lumenbakery.example, and you go straight there. Type normal words, and it searches.',
          'A new page takes the place of the old one. If you want to keep both, open a second [[tab]] with the plus sign. If you lost a page, use the arrow at the top left to go back.',
          'The star saves a page as a [[bookmark]].',
        ],
        keys: [{ keys: 'Ctrl+T', does: 'opens a new tab' }, { keys: 'Ctrl+D', does: 'saves a bookmark' }, { keys: 'Ctrl+Shift+T', does: 'brings back a tab that you closed (on your own PC)' }],
      },
    ],
    questions: [
      {
        id: 'q-tabs-1', competence: '1.1', ask: 'You read a page and click a link. The new page is wrong. What is the quickest way to the first page?',
        options: [
          { text: 'The arrow at the top left of the browser.', right: true, because: 'The browser remembers the pages of each tab. The arrow goes one page back.' },
          { text: 'Close the browser and start again.', because: 'You lose all your tabs, and you must search again.' },
          { text: 'Search for the first page again.', because: 'It works, but it takes longer than one click on the arrow.' },
        ],
      },
    ],
    practice: tabsPractice, alone: tabsAlone, again: tabsAgain,
  },
  {
    id: 'search', day: 2, title: 'Search with better words', minutes: 7, competences: ['1.1'], can: 'find an answer online with two or three good words',
    lesson: [
      {
        title: 'Think of the page that you need',
        text: [
          'A search page does not understand your problem. It looks for pages with your words. So ask yourself: which words are on the page that I need?',
          '"My parcel is so heavy, can I send it" is long and weak. "swiftlane parcel weight" is short and good: the company, the thing, the detail.',
          'The first results are often [[advert|adverts]]. They carry a small word such as "Sponsored". Companies pay to stand there. Go past them, and read the address of each result before you click.',
        ],
      },
      {
        title: 'When the results are wrong',
        text: ['Too many results: add a word. No results: take a word away, or use a more common one.', 'Quotation marks mean "exactly this". They are good for error codes: "E-27".', 'A minus sign leaves something out: jaguar -car finds the animal.'],
      },
    ],
    questions: [
      {
        id: 'q-search-1', competence: '1.1', ask: 'The dishwasher in the kitchen shows "F15". What do you search for?',
        options: [
          { text: 'the name of the maker and "F15"', right: true, because: 'The maker and the exact code are both on the page that helps you.' },
          { text: 'why does my dishwasher not work any more', because: 'Millions of pages have these words. Without the code and the maker, you get general advice.' },
          { text: 'F15', because: 'F15 is also an aeroplane and a motorway. Add the name of the maker.' },
        ],
      },
      {
        id: 'q-search-2', competence: '1.1', ask: 'What does "Sponsored" above a search result mean?',
        options: [
          { text: 'Somebody paid for this place.', right: true, because: 'It can still be useful. But it is first because of money, not because it is the best answer.' },
          { text: 'It is the best result.', because: 'The place at the top was bought. The best answer often comes later.' },
          { text: 'It is a safe page.', because: 'Criminals can buy adverts too. Always read the address.' },
        ],
      },
    ],
    practice: searchPractice, alone: searchAlone, again: searchAgain,
  },
  {
    id: 'judge-page', day: 2, title: 'Decide if you can trust a page', minutes: 8, competences: ['1.2'], can: 'tell a good source from a rumour',
    lesson: [
      {
        title: 'Who, when, how do they know?',
        text: [
          'Anybody can make a website. A page can look good and still be wrong. Three questions help.',
          'Who wrote it? Look for a name and an address that fits. A company knows its own business best. A public office is the [[source]] for rules.',
          'When? A page from 2021 can be right and still be useless today.',
          'How do they know? A good text names people, documents or numbers that you can check. "Everybody knows it" is not a source.',
          'If something is important, find a second page that does not copy the first one. Be extra careful with big capitals, "share this now" and pages that want to sell you the solution.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-judge-1', competence: '1.2', ask: 'Five websites tell the same shocking story, with the same sentences. What does this show?',
        options: [
          { text: 'They probably copied it. It is still only one source.', right: true, because: 'The same sentences mean the same origin. Look for a page that found it out by itself.' },
          { text: 'It is true, because five pages say it.', because: 'Copying is easy. Five copies of a mistake are still a mistake.' },
          { text: 'Nothing. Websites are never right.', because: 'Many pages are careful and right. The three questions help you to find them.' },
        ],
      },
      {
        id: 'q-judge-2', competence: '1.2', ask: 'You want to know from which date a new parking rule is valid in your street. Which page do you trust most?',
        options: [
          { text: 'The page of your town.', right: true, because: 'The town makes the rule, so its page is the source.' },
          { text: 'A neighbour in a group on the phone.', because: 'The neighbour may be right. But the story comes from somewhere, and you can read it there yourself.' },
          { text: 'A video with many views.', because: 'Views show that many people watched it. They do not show that it is right.' },
        ],
      },
    ],
    practice: judgePractice, alone: judgeAlone, again: judgeAgain,
  },
  {
    id: 'ai-answer', day: 2, title: 'Check the AI answer above the results', minutes: 6, competences: ['1.2'], can: 'check an AI answer against its source',
    lesson: [
      {
        title: 'It sounds sure, and it can be wrong',
        text: [
          'Many search pages show an answer from [[AI]] before the results. The program reads some pages and writes a short text in seconds. Often it is right.',
          'Sometimes it mixes two things up: Monday with Saturday, one machine with another, last year with this year. The sentence still sounds sure. You cannot hear the mistake.',
          'So look for the links next to the answer. They show where the AI took it from. Open the page, find the line, and compare the exact day, number or model.',
          'For small things you may skip this. When it is about money, health, law or work for somebody else, always look.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-ai-answer-1', competence: '1.2', ask: 'An AI answer has a link to a source. What does the link prove?',
        options: [
          { text: 'Only where the AI looked. I must read if the page says the same.', right: true, because: 'The AI can read a good page and still write it down wrong.' },
          { text: 'That the answer is right.', because: 'In your exercise the source was good, and the answer was wrong.' },
          { text: 'That a person checked it.', because: 'Nobody reads these answers before you do.' },
        ],
      },
    ],
    practice: aiPractice, alone: aiAlone, again: aiAgain,
  },
  {
    id: 'download', day: 2, title: 'Download a file without a surprise', minutes: 8, competences: ['1.1', '4.1', '4.2'], can: 'download the right file and say no to the rest',
    lesson: [
      {
        title: 'Two questions before the page',
        text: [
          '[[cookie|Cookies]] are small notes that a site keeps in your browser. Some are needed, for example to remember your shopping basket. Others follow you to show adverts. You can say no to those. The "no" is often small or hidden behind "Settings".',
          'Some sites ask to send [[notification|notifications]], or to know where you are. Ask yourself: does the site need this for what I want? If not, click "Block". The page still works.',
        ],
      },
      {
        title: 'The biggest button is often an advert',
        text: [
          'Before you click a download, read what you get. A manual or a form is a PDF. If the file ends with .exe or .msi, it is a program.',
          'Take a file from the company that made the thing. Pages with "free download" often add something that you do not want.',
          'Your file is in the folder Downloads. Move it to its place.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-download-1', competence: '4.1', ask: 'You want a timetable as a PDF. The file in Downloads is called "timetable.pdf.exe". What is it?',
        options: [
          { text: 'A program. I delete it.', right: true, because: 'Only the last letters count, and they say .exe. Somebody wants you to start a program.' },
          { text: 'A PDF with a strange name.', because: 'The name wants to look like a PDF. But the last letters decide, and .exe is a program.' },
          { text: 'A damaged file.', because: 'It is not damaged. It works very well, but not for you.' },
        ],
      },
      {
        id: 'q-download-2', competence: '4.2', ask: 'A recipe site wants to know your location. What do you do?',
        options: [
          { text: 'I click "Block".', right: true, because: 'A recipe is the same everywhere. The site wants the location for something else.' },
          { text: 'I click "Allow", or the page will not open.', because: 'Pages must also work without it. If one does not, there are many other recipe sites.' },
          { text: 'I close the browser.', because: 'You do not need to. "Block" is enough, and you can read on.' },
        ],
      },
    ],
    practice: downloadPractice, alone: downloadAlone, again: downloadAgain,
  },
  {
    id: 'public-service', day: 2, title: 'Use a public service online', minutes: 7, competences: ['2.3', '4.2'], can: 'fill in a form of your town and give only the data that is needed',
    lesson: [
      {
        title: 'The town hall that is always open',
        text: [
          'Many towns have an online page where you can book a time, report a problem or give your opinion. It saves a visit, and you get a number that proves your request.',
          'Go to the page of the town itself. Type its address or read the address in the results. Other sites sometimes take money for a form that is free.',
          'Fields with a star must be filled in. Leave the others empty, if you have no reason to fill them. The less you give, the less can get lost.',
          'Read the form one more time before you send it. At the end, write down the number that you get.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-public-1', competence: '2.3', ask: 'The town asks people what they think about a new road. The answers are public. What do you write?',
        options: [
          { text: 'My opinion with a reason, and no private details.', right: true, because: 'A reason helps the council. Private details help nobody there, and they stay online.' },
          { text: 'My name, my address and my phone number, so that they believe me.', because: 'Everybody can read a public answer. The town asks for contact data in a separate field, if it needs it.' },
          { text: 'Nothing. It changes nothing.', because: 'Often only a few people answer. Then every answer has more weight.' },
        ],
      },
    ],
    practice: publicPractice, alone: publicAlone, again: publicAgain,
  },
];
