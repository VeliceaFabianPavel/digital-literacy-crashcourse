import { openApp, saidIn, winOf, type MailPart, type Pc } from '@lumen/sim';
import { attach, invoiceDoc, mail, pdf } from '../build.ts';
import { COMPANY, PEOPLE, PRODUCTS, SERVICES, SUPPLIERS } from '../company.ts';
import { click, go, hover, inFront, judge, press, typeEnter } from '../steps.ts';
import type { Mishap, Skill, Step, Task } from '../types.ts';
import { FAKE } from '../web/safety.ts';
import { chatStart, openChat, openMail, today } from './shared.ts';
import { BANK, logins, LUMEN, SWIFTLANE } from './vault.ts';

const reported = (id: string) => (pc: Pc): boolean => pc.mail.reported.includes(id);
const openThe = (subject: string, id: string): Step => click(`mail:${subject}`, `Click the message "${subject}".`, (pc) => winOf(pc, 'mail')?.data.open === id);
const reportIt = (id: string): Step[] => [click('report', 'Click "Report" at the top.'), click('menu:Report phishing', 'Click "Report phishing". The message is gone, and the mail program learns from it.', reported(id))];
const reportFast = (subject: string) => [go.click(`mail:${subject}`), go.click('report'), go.click('menu:Report phishing')];

/** What happens on the pages of the thieves. */
const FELL_FOR_IT: Mishap[] = [
  { when: (pc) => pc.facts.some((f) => f.startsWith('typed-secret:')), say: 'You typed the card number on the page of a thief. A real parcel service does not ask for a card in an email. In real life: call the bank now and block the card. The number is on the back of the card.' },
  { when: (pc) => pc.facts.some((f) => f.startsWith('gave-password:')), say: 'You typed the password on the page of a thief. Look at the address of the page: the owner is written directly before the first single slash. In real life: change the password on the real website now.' },
  { when: (pc) => pc.facts.includes('scam:called'), say: 'You called the number. A friendly voice says that he is from Microsoft. He wants to look into your PC, and then he wants money. Real warnings from Windows never have a phone number. Hang up, close the page.' },
  { when: (pc) => pc.facts.includes('scam:scan'), say: 'You clicked the button, and the page downloads a program. The "scan" is only a picture, and the program is the real danger. Close the page. Windows has its own protection: Windows Security.' },
];

/* 3. Fraud in the mailbox */

const FEE = 'Your parcel is waiting: €1.99';
const phishingPractice: Task = {
  id: 'phishing.practice',
  title: 'A fee of €1.99',
  minutes: 5,
  competences: ['4.1', '1.2'],
  from: 'owen',
  ask: 'Hi. In the office mailbox there is an email about a parcel, with a small fee. I did not order anything, but who knows. Can you look if it is real? If not, please report it.',
  start(pc) {
    logins(pc, [LUMEN, SWIFTLANE]);
    mail(pc, {
      id: 'fee', from: { name: 'Swiftlane Parcels', address: `service@${FAKE.fee}` }, at: today(pc, '08:47'), subject: FEE,
      body: ['Dear customer,', 'we could not deliver your parcel, because the fee is missing. Please pay €1.99 in the next 12 hours. After that the parcel goes back.', { text: 'swiftlane.example/pay', href: `${FAKE.fee}/pay` }, 'Your Swiftlane team'],
    });
    mail(pc, { id: 'news', from: { name: 'Swiftlane Parcels', address: `news@${SWIFTLANE}` }, at: today(pc, '07:15'), subject: 'New: collection on Saturday', body: ['Good morning,', 'we now collect parcels on Saturday until 12:00.', { text: 'See the times', href: `${SWIFTLANE}/collection` }] });
  },
  goal: (pc) => judge(
    'It was fraud, and you did not even open the page.',
    [!reported('news')(pc), 'You reported the message about Saturday. That one is real: sender and link are both from swiftlane.example.'],
    [reported('fee')(pc), 'The message with the fee is still there, and Owen may click it. Look at the address behind the name, and rest the pointer on the link. Does it lead to swiftlane.example?'],
  ),
  guide: [
    openMail,
    openThe(FEE, 'fee'),
    hover('mail-link:swiftlane.example/pay', 'The name says Swiftlane, but look at the address next to it. Now rest the pointer on the link. Do not click. The real address appears at the bottom.', (pc) => pc.facts.includes(`looked-at:${FAKE.fee}/pay`)),
    ...reportIt('fee'),
  ],
  other: [go.click('task:mail'), ...reportFast(FEE)],
  wrong: { act: [go.click('task:mail'), ...reportFast('New: collection on Saturday')], expect: 'That one is real' },
  mishaps: FELL_FOR_IT,
  hints: { question: 'Where does the link really go?', area: 'Rest the pointer on the link without clicking. The mail program shows the real address at the bottom.' },
  reply: 'So €1.99 was not the price, our card was. Good that I asked you.',
};

const FIVE = { bank: 'Your card will be blocked today', full: 'Mailbox 98% full', van: 'URGENT need boxs', invoice: 'Invoice K-4417', parcel: 'Your parcel comes today' };
const phishingAlone: Task = {
  id: 'phishing.alone',
  title: 'Five emails, not all are honest',
  minutes: 8,
  competences: ['4.1', '1.2', '2.1'],
  from: 'ines',
  ask: 'Five new emails came this morning. I am sure that some of them are fraud, and some are real work. Please look at each one, report the bad ones, and leave the good ones where they are.',
  start(pc) {
    logins(pc, [LUMEN, SWIFTLANE, BANK]);
    const send = (id: keyof typeof FIVE, at: string, name: string, address: string, body: MailPart[], attachments = [] as ReturnType<typeof attach>[]) => mail(pc, { id, at: today(pc, at), from: { name, address }, subject: FIVE[id], body, attachments });
    send('bank', '08:55', SERVICES.bank.name, `info@${FAKE.bank}`, ['Dear customer,', 'somebody tried to pay with your card. For your safety we block it today. Please confirm your data to keep the card.', { text: 'Go to tarnbank.example', href: `${FAKE.bank}/login`, button: true }, `© 2027 ${SERVICES.bank.name}`]);
    send('full', '08:31', `${COMPANY.name} IT`, 'support@staff-mail.example', ['Hello,', 'your mailbox is 98% full. From tomorrow you cannot get new messages. Sign in to get more space.', { text: 'More space', href: `${FAKE.mailbox}/login`, button: true }, 'Your IT team']);
    send('van', '08:12', PEOPLE.tomas.name, PEOPLE.tomas.address, ['hi', 'we have only 3 pakets of cake boxes left!! can you look when Kestrel comes? the van is leaving at 11', 'tomas']);
    send('invoice', '07:58', SUPPLIERS.kestrel.name, SUPPLIERS.kestrel.address, ['Good morning,', 'please find attached our invoice K-4417. Thank you for your order.', `Kind regards\n${SUPPLIERS.kestrel.name}`], [attach('Invoice K-4417.pdf', pdf(invoiceDoc({ no: 'K-4417', from: SUPPLIERS.kestrel.name, date: '2027-04-15', lines: [{ name: PRODUCTS.boxes.name, count: 20, price: 10.2 }] })))]);
    send('parcel', '07:20', SERVICES.parcels.name, `service@${SWIFTLANE}`, ['Good morning,', 'your parcel comes today between 10:00 and 12:00. There is nothing to pay.', { text: 'See where it is', href: `${SWIFTLANE}/track` }]);
  },
  goal(pc) {
    const bad = (['bank', 'full'] as const).filter((id) => !reported(id)(pc));
    const lost = (['van', 'invoice', 'parcel'] as const).filter((id) => reported(id)(pc) || ['deleted', 'junk'].includes(pc.mail.messages.find((m) => m.id === id)?.folder ?? ''));
    const WHY = {
      van: 'Tomas writes fast and with mistakes, but the address is his. Mistakes and "urgent" alone do not make fraud.',
      invoice: 'The invoice from Kestrel is real: we order boxes there, and the address is kestrelpack.example.',
      parcel: 'The message about the parcel is real. The link goes to swiftlane.example, and nobody asks for money.',
    };
    return judge(
      'You looked at the addresses and not at the feelings. Two reported, three kept.',
      [lost.length === 0, `You put away a real message. ${lost[0] ? WHY[lost[0]] : ''} You find it in "Deleted Items". Move it back to the inbox.`],
      [bad.length === 0, bad.length === 2 ? 'No fraud is reported yet. Look at the address of each sender, and rest the pointer on each link.' : `One fraud is still there: "${FIVE[bad[0] ?? 'bank']}". Compare the address of the sender with the name.`],
    );
  },
  guide: [openMail, openThe(FIVE.bank, 'bank'), ...reportIt('bank'), openThe(FIVE.full, 'full'), ...reportIt('full')],
  other: [go.click('task:mail'), ...reportFast(FIVE.full), go.click(`mail:${FIVE.bank}`), go.click('report'), go.click('menu:Report phishing')],
  wrong: { act: [go.click('task:mail'), ...reportFast(FIVE.van)], expect: 'the address is his' },
  mishaps: FELL_FOR_IT,
  hints: { question: 'Which address stands behind the name, and where does the link go?', area: 'The address is at the top of each message, after the name. The link shows its goal at the bottom when you rest the pointer on it.' },
  reply: 'Exactly these two. I nearly clicked the one about the mailbox myself.',
};

const ACCOUNT = 'Our new bank account';
const phishingAgain: Task = {
  id: 'phishing.again',
  title: 'The dairy has a new bank account',
  minutes: 5,
  competences: ['4.1', '1.2'],
  from: 'priya',
  ask: 'Dalby Dairy writes that they have a new bank account. I have to pay them €412.50 today. There are two emails from them. Is the one about the account really from the dairy? If not, report it, and I pay to the old account.',
  start(pc) {
    logins(pc, [LUMEN, BANK]);
    mail(pc, { id: 'account', from: { name: SUPPLIERS.dalby.name, address: 'office@dalby-dairy.example' }, at: today(pc, '08:40'), subject: ACCOUNT, body: ['Dear customer,', 'our bank account has changed. Please send all payments from today to the new account at Quickpay Bank, number 5510 0442.', 'Please do not call, our phone is out of order this week.', `Kind regards\n${SUPPLIERS.dalby.name}`] });
    mail(pc, { id: 'butter', from: SUPPLIERS.dalby, at: today(pc, '07:30'), subject: 'Butter on Tuesday', body: ['Good morning,', 'on Tuesday we bring 12 boxes of butter as ordered. The invoice is €412.50, as always to our account at Tarn Bank.', `Kind regards\n${SUPPLIERS.dalby.name}`] });
  },
  goal: (pc) => judge(
    'The address was wrong by one small line, and that line would have cost €412.50.',
    [!reported('butter')(pc), 'You reported the message about the butter. That one is real: it comes from dalbydairy.example, the address in our contacts.'],
    [reported('account')(pc), 'The message about the new account is still there, and Priya wants to pay today. Compare the two sender addresses, letter by letter.'],
  ),
  guide: [
    openMail,
    openThe('Butter on Tuesday', 'butter'),
    { ...openThe(ACCOUNT, 'account'), say: 'Remember the address: dalbydairy.example. Now click "Our new bank account" and compare.' },
    ...reportIt('account'),
  ],
  other: [go.click('task:mail'), ...reportFast(ACCOUNT)],
  wrong: { act: [go.click('task:mail'), ...reportFast('Butter on Tuesday')], expect: 'That one is real' },
  hints: { question: 'Why do they say that you should not call?', area: 'Open both messages and compare the addresses at the top.' },
  reply: 'I called the dairy with the number from an old invoice. Their account did not change. Thank you, that was close.',
};

/* 4. Pages and people that make you afraid */

const alarmStart = (pc: Pc): void => {
  logins(pc, [LUMEN]);
  openApp(pc, 'browser', {
    tabs: [{ id: 't1', url: 'millbrookcourier.example/bridge', back: [], forward: [], private: false }, { id: 't2', url: FAKE.alarm, back: [], forward: [], private: false }], active: 't2', next: 3, full: true,
  });
};
const alarmGone = (pc: Pc): boolean => !winOf(pc, 'browser')?.data.tabs.some((t) => t.url === FAKE.alarm);
const openSecurity: Step[] = [
  click('task:security', 'Click the blue shield at the bottom. It opens Windows Security.', inFront('security')),
  click('security:Virus & threat protection', 'On the left, click "Virus & threat protection".', (pc) => winOf(pc, 'security')?.data.page === 'virus'),
  click('quick-scan', 'Click "Quick scan". It takes a moment.', (pc) => pc.security.scanned),
];
const scanFast = [go.click('task:security'), go.click('area:Virus & threat protection'), go.click('quick-scan'), go.wait(3000)];

const scamPractice: Task = {
  id: 'scam-screen.practice',
  title: 'Your PC is blocked, says the page',
  minutes: 4,
  competences: ['4.1', '4.3', '5.1'],
  from: 'ines',
  ask: 'Do not be afraid of the red screen. It is only a web page that makes itself big. Do not call, and do not click on it. Please close it. Then let Windows look at the PC, so that we can sleep well.',
  start: alarmStart,
  goal: (pc) => judge(
    'The page is closed, and Windows found nothing. The alarm was a lie.',
    [alarmGone(pc), 'The red page is still open in the browser. The key Esc makes it small. Then you can close its tab.'],
    [pc.security.scanned, 'The page is gone. Now let the real protection look at the PC: Windows Security, "Virus & threat protection", "Quick scan".'],
  ),
  guide: [
    press('Escape', 'Press the key Esc at the top left of the keyboard. The page gets small, and you see that it is only a browser.', (pc) => !winOf(pc, 'browser')?.data.full),
    click(`close-tab:${FAKE.alarm}`, 'Close the tab with the small x next to its name.', alarmGone),
    ...openSecurity,
  ],
  other: [go.press('Alt+F4'), go.click('start'), go.type('start-search', 'security'), go.click('result:Windows Security'), go.click('area:Virus & threat protection'), go.click('quick-scan'), go.wait(3000)],
  wrong: { act: [go.press('Escape'), go.click('task:security'), go.click('area:Virus & threat protection'), go.click('quick-scan'), go.wait(3000)], expect: 'still open in the browser' },
  mishaps: FELL_FOR_IT,
  hints: { question: 'Can a web page know if your PC has a virus?', area: 'The key Esc is at the top left of the keyboard. The blue shield in the taskbar is Windows Security.' },
  reply: 'You see? Nothing. When it happened to me the first time, my hands were shaking.',
};

const GIFT = 'Quick favour';
const RUTH = PEOPLE.ruth.name;
const scamAlone: Task = {
  id: 'scam-screen.alone',
  title: 'The boss needs gift cards',
  minutes: 6,
  competences: ['4.1', '2.1', '1.2'],
  from: 'ines',
  ask: 'There is an email from Ruth in the office mailbox. She wants gift cards, and nobody should know. That does not sound like her. Please ask her yourself, in Team chat and not by email. And deal with the message.',
  start(pc) {
    logins(pc, [LUMEN, BANK]);
    chatStart(pc);
    mail(pc, { id: 'gift', from: { name: RUTH, address: 'ruth.lindqvist.office@post.example' }, at: today(pc, '08:52'), subject: GIFT, body: ['Hi,', 'are you at your desk? I am in a meeting and cannot talk. I need four gift cards of €100 for customers. Please buy them now, scratch them, and send me photos of the codes.', 'Keep it between us, it is a surprise. You get the money back today.', 'Ruth'] });
  },
  goal(pc) {
    const asked = saidIn(pc, RUTH).join(' ');
    const answered = pc.mail.messages.some((m) => m.folder === 'sent' && [...m.to, ...m.cc].some((p) => p.address.startsWith('ruth.lindqvist.office')));
    return judge(
      'You asked the real Ruth on a way that you know, and the false one gets nothing.',
      [!answered, 'You answered the email. Your answer went to the thief and not to Ruth, and now he knows that somebody reads this mailbox. Ask on another way: in Team chat, by phone, or go to her office.'],
      [asked.split(/\s+/).length >= 3, 'Ruth does not know yet that somebody writes in her name. In Team chat, she is under "People". Ask her in one sentence.'],
      [reported('gift')(pc), 'Ruth knows. The message is still in the mailbox, where somebody else can fall for it. Report it.'],
    );
  },
  guide: [
    openMail,
    openThe(GIFT, 'gift'),
    { ...reportIt('gift')[0] as Step, say: 'The name is Ruth, but the address is not from Lumen. Click "Report".' },
    reportIt('gift')[1] as Step,
    openChat,
    click(`channel:${RUTH}`, 'Click Ruth under "People".', (pc) => Boolean(winOf(pc, 'chat')?.data.channel)),
    typeEnter('chat-text', 'Hello Ruth, did you ask for gift cards by email? I think it is fraud.', 'Type: Hello Ruth, did you ask for gift cards by email? I think it is fraud. Press Enter.', (pc) => saidIn(pc, RUTH).length > 0),
  ],
  other: [go.click('task:chat'), go.click(`channel:${RUTH}`), go.typeEnter('chat-text', 'did you write to me about gift cards?'), go.click('task:mail'), ...reportFast(GIFT)],
  wrong: { act: [go.click('task:mail'), go.click(`mail:${GIFT}`), go.click('reply'), go.type('mail-body', 'Hello Ruth, is this really you?'), go.click('send')], expect: 'went to the thief' },
  hints: { question: 'How can you reach Ruth without using this email?', area: 'Team chat has all colleagues under "People". The report button is above the open message.' },
  reply: 'That was not me. I would never ask for something like that by email. Thank you for asking first.',
};

const BAD = 'Super Driver Updater';
const scamAgain: Task = {
  id: 'scam-screen.again',
  title: 'A free program with a surprise',
  minutes: 6,
  competences: ['4.1', '5.1'],
  from: 'tomas',
  ask: 'sorry, yesterday i was at your PC and i installed a free program for the label printer, Super Driver Updater. now there are adverts everywhere. can you let windows check the PC and throw this program out?',
  start(pc) {
    logins(pc, [LUMEN]);
    pc.system.installed = [...pc.system.installed, BAD].sort((a, b) => a.localeCompare(b));
    pc.security.threat = { name: 'Unwanted program: Super Driver Updater', file: 'C:\\Users\\Office\\Downloads\\LP-40_driver_setup.exe', removed: false };
  },
  goal: (pc) => judge(
    'The bad file is removed, and the program is gone.',
    [pc.security.scanned, 'Nobody has checked the PC yet. Open Windows Security, "Virus & threat protection", and start a quick scan.'],
    [Boolean(pc.security.threat?.removed), 'Windows found something, but it is still there. Click "Start actions" to remove it.'],
    [!pc.system.installed.includes(BAD), 'The bad file is gone, but the program is still installed. Take it out in Settings, Apps, "Installed apps".'],
  ),
  guide: [
    ...openSecurity,
    click('start-actions', 'Windows found something. Click "Start actions".', (pc) => Boolean(pc.security.threat?.removed)),
    click('task:settings', 'Now the program itself. Click the gear at the bottom.', inFront('settings')),
    click('settings-nav:apps', 'On the left, click "Apps".', (pc) => winOf(pc, 'settings')?.data.page === 'apps'),
    click('setting:installed', 'Click "Installed apps".', (pc) => winOf(pc, 'settings')?.data.page === 'installed'),
    click(`app-more:${BAD}`, `Next to "${BAD}", click the three dots.`),
    click('menu:Uninstall', 'Click "Uninstall".'),
    click('uninstall-yes', 'Windows asks once more. Click "Uninstall".', (pc) => !pc.system.installed.includes(BAD)),
  ],
  other: [
    go.click('start'), go.type('start-search', 'installed'), go.click('result:Installed apps'), go.click(`app-more:${BAD}`), go.click('menu:Uninstall'), go.click('uninstall-yes'), ...scanFast, go.click('start-actions'),
  ],
  wrong: { act: [...scanFast, go.click('start-actions')], expect: 'still installed' },
  hints: { question: 'Two things came with the program: a file and an app. Where is each of them?', area: 'The blue shield finds the file. Settings, Apps, "Installed apps" shows the program.' },
  reply: 'adverts are gone. next time i ask before i click on free. sorry again',
};

export const FRAUD_SKILLS: Skill[] = [
  {
    id: 'phishing', day: 5, title: 'Fraud by email', minutes: 15, competences: ['4.1', '1.2'], can: 'recognise a false email by its address and its link',
    lesson: [
      {
        title: 'Look at the address, not at the picture',
        text: [
          '[[Phishing]] means: somebody pretends to be your bank, your parcel service or your boss, and wants a password, a card number or money.',
          'The logo and the name are easy to copy. Three things are not. First, the address of the sender, behind the name. Second, the goal of the link: rest the pointer on it, and the real address appears at the bottom.',
          'Read an address from the first single slash to the left. In "swiftlane.example.win-now.example/pay" the owner is win-now.example, not Swiftlane.',
        ],
      },
      {
        title: 'The feeling is part of the trick',
        text: [
          'Third, look at the feeling. Fear, hurry, secrets, easy money: "today", "blocked", "do not call", "only you". The email wants you to act before you think.',
          'Good spelling proves nothing any more. Programs write perfect emails now. And a colleague who makes mistakes is still your colleague.',
          'When you are not sure, do not use the link. Open the website yourself, or call a number that you already have.',
          'Report it with "Report phishing". Then the mail program can protect the others too.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-phishing-1', competence: '1.2', ask: 'Who owns the page tarnbank.example.secure-login.example/card?',
        options: [
          { text: 'secure-login.example', right: true, because: 'Go to the first single slash and read to the left. First comes the ending, such as .example, and then the owner. Everything further left can be invented.' },
          { text: 'tarnbank.example', because: 'It stands at the front so that you see it first. The owner is directly before the slash.' },
          { text: 'You cannot know that.', because: 'You can. Go to the first single slash and read to the left: the ending, then the owner.' },
        ],
      },
      {
        id: 'q-phishing-2', competence: '4.1', ask: 'An email from your bank has no mistakes, and it knows your name. Is it real?',
        options: [
          { text: 'Not certain. I check the address, or I open the website of the bank myself.', right: true, because: 'Names come from stolen lists, and perfect sentences are free today.' },
          { text: 'Yes, thieves write badly.', because: 'That was true some years ago. Now programs write for them.' },
          { text: 'No, banks never write emails.', because: 'They do. But they do not ask for passwords, and you do not need their link.' },
        ],
      },
    ],
    practice: phishingPractice, alone: phishingAlone, again: phishingAgain,
  },
  {
    id: 'scam-screen', day: 5, title: 'Red screens and false bosses', minutes: 12, extra: true, competences: ['4.1', '5.1', '2.1'], can: 'stay calm when a page or a message wants to scare you',
    lesson: [
      {
        title: 'A page can shout, but it cannot see your PC',
        text: [
          'Some web pages fill the whole screen, beep, and say that your PC is blocked. This is only a page. It does not know anything about your PC.',
          'Press Esc, then close the tab. If this does not work, hold Alt and press F4.',
          'Two signs that are always false: a warning with a phone number, and a person who calls you and wants to "repair" your PC. Microsoft does not call you.',
          'The real protection is Windows Security. It is part of Windows, it costs nothing, and it works all day. A [[virus scan]] there takes a minute.',
        ],
        keys: [{ keys: 'Esc', does: 'makes a big page small' }, { keys: 'Alt + F4', does: 'closes the window in front' }],
      },
      {
        title: 'When a known name asks for something strange',
        text: [
          'Thieves also use the names of people that you know. "Mum, this is my new number." "This is your boss, I need gift cards, tell nobody."',
          'Even a voice on the phone can be copied by a program today.',
          'One rule helps against all of them: ask the person on another way. If it came by email, call. If it came by phone, hang up and call the number that you already have.',
          'Nobody who is honest is angry when you check. And nobody who is honest wants to be paid with gift cards.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-scam-1', competence: '4.1', ask: 'Your daughter writes from an unknown number: "My phone is broken, this is my new one. Can you pay something for me today?" What do you do?',
        options: [
          { text: 'I call her old number.', right: true, because: 'If she answers, you know it. Many people get this message, also people without a daughter.' },
          { text: 'I ask in the same chat if it is really her.', because: 'The thief says yes. Always check on another way.' },
          { text: 'I pay, because she needs help.', because: 'The money is gone in seconds and does not come back. One call first.' },
        ],
      },
      {
        id: 'q-scam-2', competence: '5.1', ask: 'A man calls and says: "I am from Windows support, your PC sends errors. Please open this page, so that I can help." What is he?',
        options: [
          { text: 'A thief. I hang up.', right: true, because: 'Microsoft does not call you when you did not ask for help. With this page he would control your PC.' },
          { text: 'A technician. I open the page.', because: 'He would see your screen, open your bank and ask you to look away for a moment.' },
          { text: 'Maybe real. I ask for his name.', because: 'He has a name, a number and a friendly voice ready. Hang up.' },
        ],
      },
    ],
    practice: scamPractice, alone: scamAlone, again: scamAgain,
  },
];
