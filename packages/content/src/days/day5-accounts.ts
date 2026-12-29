import { mail } from '../build.ts';
import { winOf, saidIn, type Pc } from '@lumen/sim';
import { COMPANY, PEOPLE, SERVICES } from '../company.ts';
import { click, go, inFront, judge, type, typeEnter } from '../steps.ts';
import type { Mishap, Skill, Step, Task } from '../types.ts';
import { FAKE } from '../web/safety.ts';
import { chatStart, openBrowser, openChat, openMail, today } from './shared.ts';
import { BANK, CARD_END, changed, DALBY, isIn, KESTREL, loginOf, logins, LUMEN, SWIFTLANE, weakOf } from './vault.ts';

const openPasswords = click('task:passwords', 'Click the key at the bottom. It opens the password manager.', inFront('passwords'));
const vaultOn = (site: string) => (pc: Pc): boolean => winOf(pc, 'passwords')?.data.open === loginOf(pc, site)?.id;
/** From the password manager to the account page, signed in. */
const signIn = (site: string, name: string): Step[] => [
  openPasswords,
  click(`login:${name}`, `Click ${name}.`, vaultOn(site)),
  click('open-site', 'Click "Open website". The password manager always opens the real one.', inFront('browser')),
  click('fill', 'Click "Fill in". The password manager writes the name and the password for you.'),
  click('submit', 'Click "Sign in".', isIn(site)),
];
const newPassword = (site: string): Step[] => [
  click('change-password', 'Click "Change password".'),
  click('use-strong', 'Click "Use strong password". You do not need to remember it.'),
  click('save-password', 'Click "Save the new password".', changed(site)),
];
const signInFast = (site: string, own = false) => [
  go.click('task:browser'), go.typeEnter('address-bar', `${site}/account`), ...(own ? [go.type('field:user', COMPANY.email), go.type('field:password', PASSWORD_TWICE)] : [go.click('fill')]), go.click('submit'),
];

const GAVE_PASSWORD: Mishap[] = Object.values(FAKE).map((host) => ({
  when: (pc: Pc) => pc.facts.includes(`gave-password:${host}`),
  say: `You typed the password on ${host}. This page belongs to a thief and only looks like the real one. The password manager did not offer to fill it in, and that is a sign. On a real PC: change the password on the real website now.`,
}));

/* 1. One password for each account */

const PASSWORD_TWICE = 'flour and yeast 1988';

const passwordsPractice: Task = {
  id: 'passwords.practice',
  title: 'The same password twice',
  minutes: 5,
  competences: ['4.1', '2.6'],
  from: 'ines',
  ask: 'Good morning. The password manager shows a warning. Swiftlane and Kestrel have the same password. If a thief gets one, the other is open too. Please give Swiftlane a new password.',
  start: (pc) => logins(pc, [LUMEN, SWIFTLANE, KESTREL, BANK], { [SWIFTLANE]: PASSWORD_TWICE, [KESTREL]: PASSWORD_TWICE }),
  goal: (pc) => judge(
    'Every account has its own password now, and the password manager remembers it for you.',
    [isIn(SWIFTLANE)(pc) || isIn(KESTREL)(pc), 'You are not signed in at Swiftlane yet. The new password must be set on the website. The password manager only remembers it.'],
    [weakOf(pc, SWIFTLANE) === null && weakOf(pc, KESTREL) === null, 'Swiftlane still has the same password as Kestrel. On the page of your account, click "Change password", choose one that you use nowhere else, and save it.'],
  ),
  guide: [...signIn(SWIFTLANE, SERVICES.parcels.name), ...newPassword(SWIFTLANE)],
  other: [...signInFast(SWIFTLANE, true), go.click('change-password'), go.type('field:new-password', 'ladder seven green river'), go.click('save-password')],
  wrong: { act: [...signInFast(SWIFTLANE), go.click('change-password'), go.type('field:new-password', PASSWORD_TWICE), go.click('save-password')], expect: 'still has the same password' },
  hints: { question: 'Where do you change a password: in the password manager, or on the website?', area: 'In the password manager, click Swiftlane, then "Open website". On that page there is a part called "Password".' },
  reply: 'The warning is gone. Thank you. Two minutes of work, and one problem less.',
};

const passwordsAlone: Task = {
  id: 'passwords.alone',
  title: 'A new account at the dairy',
  minutes: 5,
  competences: ['4.1', '2.6', '2.3'],
  from: 'priya',
  ask: `Dalby Dairy puts its invoices online now. The website is ${DALBY}. Please make an account for us with the address ${COMPANY.email}, and a strong password that you keep in the password manager.`,
  start: (pc) => logins(pc, [LUMEN, SWIFTLANE, KESTREL, BANK]),
  goal(pc) {
    const account = pc.accounts[DALBY];
    return judge(
      'The account is ready, with its own strong password, and the password manager knows it.',
      [Boolean(account), `There is no account yet. Open ${DALBY} and look for "Create an account".`],
      [account?.user.toLowerCase() === COMPANY.email, `The account has the address ${account?.user}. The invoices for the office go to ${COMPANY.email}. For work, use the address of your work.`],
    );
  },
  guide: [
    openBrowser,
    typeEnter('address-bar', DALBY, `Type ${DALBY} in the box at the top and press Enter.`, (pc) => pc.facts.includes(`opened:${DALBY}`)),
    click('link:Create an account', 'Click "Create an account".', (pc) => pc.facts.includes(`opened:${DALBY}/signup`)),
    type('field:user', COMPANY.email, `Type the address of the office: ${COMPANY.email}`),
    click('use-strong', 'Click "Use strong password".'),
    click('save-password', 'Click "Create the account". The password manager saves the password.', (pc) => Boolean(pc.accounts[DALBY])),
  ],
  other: [go.click('task:browser'), go.typeEnter('address-bar', `${DALBY}/signup`), go.type('field:user', COMPANY.email), go.type('field:new-password', 'three words together 4'), go.click('save-password')],
  wrong: { act: [go.click('task:browser'), go.typeEnter('address-bar', `${DALBY}/signup`), go.type('field:user', 'private@post.example'), go.click('use-strong'), go.click('save-password')], expect: 'use the address of your work' },
  hints: { question: 'Who should get the invoices: you at home, or the office?', area: 'The website of the dairy has a link "Create an account".' },
  reply: 'I see the April invoice already. Thank you.',
};

const LEAKED = 'Bakery2024';
const passwordsAgain: Task = {
  ...passwordsPractice,
  id: 'passwords.again',
  title: 'A stolen password',
  ask: 'A website was robbed, and its list of passwords is public now. "Bakery2024" is on it. We used that one in more than one place. Please look in the password manager and change it everywhere.',
  start: (pc) => logins(pc, [LUMEN, SWIFTLANE, KESTREL, DALBY, BANK], { [KESTREL]: LEAKED, [DALBY]: LEAKED }),
  goal(pc) {
    const open = [KESTREL, DALBY].filter((site) => weakOf(pc, site) !== null).map((site) => loginOf(pc, site)?.name);
    return judge('No account uses the stolen password any more.', [open.length === 0, `${open.join(' and ')} still ${open.length > 1 ? 'have' : 'has'} the stolen password. Thieves try it on every website that they know. Change it there too.`]);
  },
  guide: [...signIn(KESTREL, 'Kestrel Packaging'), ...newPassword(KESTREL), ...signIn(DALBY, 'Dalby Dairy'), ...newPassword(DALBY)],
  other: [...signInFast(DALBY), go.click('change-password'), go.click('use-strong'), go.click('save-password'), go.typeEnter('address-bar', `${KESTREL}/account`), go.click('fill'), go.click('submit'), go.click('change-password'), go.type('field:new-password', 'yellow boat under snow'), go.click('save-password')],
  wrong: { act: [...signInFast(KESTREL), go.click('change-password'), go.click('use-strong'), go.click('save-password')], expect: 'Dalby Dairy still has' },
  hints: { question: 'Which logins have a yellow sign?', area: 'The list on the left of the password manager marks them. Each one must be changed on its own website.' },
  reply: 'Good. Now they can try "Bakery2024" as long as they like.',
};

/* 2. A second step and a passkey */

const CODE = '482913';
const secondPractice: Task = {
  id: 'second-step.practice',
  title: 'A code from your phone',
  minutes: 4,
  competences: ['4.1', '2.6'],
  from: 'ines',
  ask: 'A password alone is not enough for the Lumen account, because all our emails are in it. Please turn on two-step sign-in. Your phone is on the desk next to you.',
  start(pc) {
    logins(pc, [LUMEN, SWIFTLANE, BANK]);
    pc.desk = ['phone'];
  },
  goal: (pc) => judge(
    'From now on a thief needs your password and your phone.',
    [isIn(LUMEN)(pc) || Boolean(pc.accounts[LUMEN]?.twoStep), 'You are not signed in to the Lumen account yet. Open it from the password manager.'],
    [Boolean(pc.accounts[LUMEN]?.twoStep), 'Two-step sign-in is still off. Click "Turn on", then copy the newest code from your phone, exactly as it is there.'],
  ),
  guide: [
    ...signIn(LUMEN, 'Lumen account'),
    click('two-step', 'At "Two-step sign-in", click "Turn on".', (pc) => pc.phone.sent > 0),
    type('field:code', CODE, 'Look at the phone on the left. Type the code that just arrived.'),
    click('submit', 'Click "Turn on".', (pc) => Boolean(pc.accounts[LUMEN]?.twoStep)),
  ],
  other: [...signInFast(LUMEN), go.click('two-step'), go.typeEnter('field:code', '482 913')],
  wrong: { act: [...signInFast(LUMEN), go.click('two-step'), go.typeEnter('field:code', '482931')], expect: 'still off' },
  mishaps: GAVE_PASSWORD,
  hints: { question: 'What do you have in your hand that a thief on the internet does not have?', area: 'The code comes to the phone on your desk. The page of the Lumen account has a part called "Two-step sign-in".' },
  reply: 'Perfect. If a code ever arrives and you did not ask for it, somebody has your password. Then tell me.',
};

const secondAlone: Task = {
  id: 'second-step.alone',
  title: 'Sign in without a password',
  minutes: 5,
  competences: ['4.1', '5.2', '2.6'],
  from: 'tomas',
  ask: 'i read that a passkey is safer than a password and also faster. can you make one for the Lumen account on your PC? then sign out and sign in with it, so we know it works',
  start: (pc) => logins(pc, [LUMEN, SWIFTLANE, BANK]),
  goal: (pc) => judge(
    'The passkey works. One PIN, no password, and it works only on the real website.',
    [Boolean(loginOf(pc, LUMEN)?.passkey), 'There is no passkey yet. On the page of the Lumen account, look for the part "Passkey". Windows then asks for your PIN.'],
    [pc.facts.includes(`signed-in:${LUMEN}:passkey`), 'The passkey is there, but nobody has tried it. Sign out, then sign in again with "Use passkey".'],
  ),
  guide: [
    ...signIn(LUMEN, 'Lumen account'),
    click('create-passkey', 'At "Passkey", click "Create a passkey".', (pc) => pc.dialog?.kind === 'passkey'),
    type('pin', '2580', 'Windows asks if it is really you. Type any four numbers here.'),
    click('ok', 'Click OK.', (pc) => Boolean(loginOf(pc, LUMEN)?.passkey)),
    click('sign-out', 'At the top of the page, click "Sign out".', (pc) => !isIn(LUMEN)(pc)),
    click('use-passkey', 'Click "Use passkey".', (pc) => pc.facts.includes(`signed-in:${LUMEN}:passkey`)),
  ],
  other: [...signInFast(LUMEN), go.click('create-passkey'), go.typeEnter('pin', '1234'), go.click('sign-out'), go.click('use-passkey')],
  wrong: { act: [...signInFast(LUMEN), go.click('create-passkey'), go.type('pin', '1234'), go.click('ok')], expect: 'nobody has tried it' },
  hints: { question: 'What does Windows ask you every morning when you start the PC?', area: 'The page of the Lumen account has a part called "Passkey". "Sign out" is at the top of the same page.' },
  reply: 'nice, no more yellow paper under the keyboard. i will do it too',
};

const secondAgain: Task = {
  id: 'second-step.again',
  title: 'Your phone asks a question',
  minutes: 5,
  competences: ['4.1', '2.6'],
  from: 'ines',
  ask: 'Your phone just lit up. Are you signing in somewhere? You are sitting here, and nobody of us is in Port Alder today. Please do the right thing with the phone. Then make the Lumen account safe again.',
  start(pc) {
    logins(pc, [LUMEN, SWIFTLANE, BANK]);
    pc.desk = ['phone'];
    pc.phone.prompt = { service: 'Lumen account', place: 'Port Alder, a PC that we do not know' };
  },
  goal: (pc) => judge(
    'The stranger is outside, and the password that they had is worth nothing now.',
    [pc.phone.answered.length > 0, 'The phone still waits for an answer. Somebody has typed your password in Port Alder. It was not you.'],
    [pc.phone.answered.every((a) => !a.approved), 'You said yes, and the stranger is in the account now. Say yes only when you are signing in yourself at this moment.'],
    [changed(LUMEN)(pc), 'You stopped the sign-in. But this question comes only after the right password. So somebody knows your password. Change it.'],
  ),
  guide: [
    click('phone:no', 'Look at the phone on the left. Click "No, it is not me".', (pc) => pc.phone.answered.length > 0),
    ...signIn(LUMEN, 'Lumen account'),
    ...newPassword(LUMEN),
  ],
  other: [...signInFast(LUMEN), go.click('change-password'), go.click('use-strong'), go.click('save-password'), go.click('phone:no')],
  wrong: { act: [go.click('phone:no')], expect: 'somebody knows your password' },
  mishaps: [{ when: (pc) => pc.phone.answered.some((a) => a.approved), say: 'You clicked "Yes", and the stranger is in the Lumen account now. They can read every email. Some thieves send this question ten times, until the person gets tired and says yes. Say yes only when you are signing in yourself at this moment.' }],
  hints: { question: 'Why does the phone ask, if the stranger does not have your phone?', area: 'First the phone on the left. Then the password of the Lumen account.' },
  reply: 'Well done. They had the password from an old list. Now it is useless.',
};

/* 5. After a mistake */

const toldInes = (pc: Pc): string => saidIn(pc, PEOPLE.ines.name).join(' ');
const STRANGE = 'Unknown phone';

const mistakePractice: Task = {
  id: 'after-mistake.practice',
  title: 'The password went to the wrong page',
  minutes: 6,
  competences: ['4.1', '5.1', '2.2'],
  from: 'ines',
  ask: 'You told me about the email from this morning: you signed in, and then the page looked strange. That can happen to everybody, and it is good that you noticed. Please make the Lumen account safe now, and write me in the chat what you did.',
  start(pc) {
    logins(pc, [LUMEN, SWIFTLANE, BANK]);
    chatStart(pc);
    pc.accounts[LUMEN]?.devices.push({ id: 'x', name: STRANGE, place: 'Port Alder', seen: 'today, 08:52' }, { id: 't', name: 'Office tablet', place: 'Millbrook', seen: 'yesterday' });
  },
  goal(pc) {
    const devices = pc.accounts[LUMEN]?.devices.map((d) => d.name) ?? [];
    return judge(
      'New password, stranger out, and Ines knows. That is the right order.',
      [changed(LUMEN)(pc), 'The thief still has your password, and it still works. Change it first, on the real website. The password manager opens it.'],
      [!devices.includes(STRANGE), `A device is still signed in that is not ours: "${STRANGE}", ${pc.accounts[LUMEN]?.devices.find((d) => d.name === STRANGE)?.place}. A new password does not always throw it out. Look at "Where you are signed in".`],
      [devices.includes('Office tablet'), 'You signed out our own tablet too. That is not bad, somebody only has to sign in again. But write it to Ines, so that nobody wonders.'],
      [toldInes(pc).split(/\s+/).length >= 3, 'Ines does not know yet. In Team chat her name is under "People". One sentence is enough. When the others know, they can watch out too.'],
    );
  },
  guide: [
    ...signIn(LUMEN, 'Lumen account'),
    ...newPassword(LUMEN),
    click(`remove:${STRANGE}`, `Look at "Where you are signed in". Next to "${STRANGE}", click "Sign out".`, (pc) => !pc.accounts[LUMEN]?.devices.some((d) => d.name === STRANGE)),
    openChat,
    click(`channel:${PEOPLE.ines.name}`, 'Click Ines under "People".', (pc) => Boolean(winOf(pc, 'chat')?.data.channel)),
    typeEnter('chat-text', 'I changed the password of the Lumen account and signed out a phone that I do not know.', 'Type: I changed the password of the Lumen account and signed out a phone that I do not know. Press Enter.', (pc) => toldInes(pc).length > 0),
  ],
  other: [
    go.click('task:chat'), go.click(`channel:${PEOPLE.ines.name}`), go.typeEnter('chat-text', 'I am changing my password now, the page was fake'), ...signInFast(LUMEN), go.click(`remove:${STRANGE}`), go.click('change-password'),
    go.type('field:new-password', 'cold soup on monday'), go.click('save-password'),
  ],
  wrong: { act: [...signInFast(LUMEN), go.click('change-password'), go.click('use-strong'), go.click('save-password')], expect: 'signed in that is not ours' },
  hints: { question: 'What does the thief have now, and how do you make it worthless?', area: 'Everything for the account is on one page: the password at the top, the devices at the bottom.' },
  reply: 'Thank you for telling me at once. Two others got the same email, and now they know.',
};

const FEE = 'Your parcel is waiting: fee €1.99';
const mistakeAlone: Task = {
  id: 'after-mistake.alone',
  title: 'The card number is out',
  minutes: 6,
  competences: ['4.1', '5.1', '1.1'],
  from: 'priya',
  ask: `I did something stupid. This morning an email wanted €1.99 for a parcel, and I typed in our card, the one that ends in ${CARD_END}. Then I saw that the page was not Swiftlane. The email is in the office mailbox too. Can you block the card at Tarn Bank and report the email?`,
  start(pc) {
    logins(pc, [LUMEN, SWIFTLANE, BANK]);
    mail(pc, { id: 'fee', from: { name: 'Swiftlane Parcels', address: `service@${FAKE.fee}` }, at: today(pc, '08:06'), subject: FEE, body: ['Dear customer,', 'your parcel could not be delivered. Please pay the fee of €1.99 today.', { text: 'Pay now', href: `${FAKE.fee}/pay`, button: true }, 'Swiftlane Parcels'] });
    mail(pc, { id: 'ok', from: { name: 'Swiftlane Parcels', address: `news@${SWIFTLANE}` }, at: today(pc, '07:15'), subject: 'New: collection on Saturday', body: ['Good morning,', 'we now collect parcels on Saturday until 12:00.', { text: 'See the times', href: `${SWIFTLANE}/collection` }] });
  },
  goal: (pc) => judge(
    'The card is blocked, and the mail program learns from the report.',
    [pc.facts.includes('card-blocked'), `The card ${CARD_END} still works, and the thief can pay with it. The website of the bank is ${BANK}. Use this address or the number on the card, never a link from an email.`],
    [!pc.mail.reported.includes('ok'), 'You reported the message about Saturday. That one is real: it comes from swiftlane.example.'],
    [pc.mail.reported.includes('fee'), 'The card is blocked. Now the email with the fee: open it and report it as phishing, so that nobody else pays.'],
  ),
  guide: [
    openBrowser,
    typeEnter('address-bar', BANK, `Type the address of the bank, ${BANK}, and press Enter. Do not take it from an email.`, (pc) => pc.facts.includes(`opened:${BANK}`)),
    click('link:Lost or stolen card', 'Click "Lost or stolen card".', (pc) => pc.facts.includes(`opened:${BANK}/cards`)),
    click('fill', 'Click "Fill in". The password manager knows this page, so it is the real one.'),
    click('submit', 'Click "Sign in".', isIn(BANK)),
    click(`button:Block the card ${CARD_END}`, 'Click "Block the card".', (pc) => pc.facts.includes('card-blocked')),
    openMail,
    click(`mail:${FEE}`, 'Click the message with the fee.', (pc) => winOf(pc, 'mail')?.data.open === 'fee'),
    click('report', 'Click "Report".'),
    click('menu:Report phishing', 'Click "Report phishing".', (pc) => pc.mail.reported.includes('fee')),
  ],
  other: [
    go.click('task:mail'), go.click(`mail:${FEE}`), go.click('report'), go.click('menu:Report phishing'), go.click('task:passwords'), go.click(`login:${SERVICES.bank.name}`), go.click('open-site'), go.typeEnter('address-bar', `${BANK}/cards`), go.click('fill'), go.click('submit'),
    go.click(`button:Block the card ${CARD_END}`),
  ],
  wrong: { act: [go.click('task:mail'), go.click(`mail:${FEE}`), go.click('report'), go.click('menu:Report phishing')], expect: 'the thief can pay with it' },
  mishaps: GAVE_PASSWORD,
  hints: { question: 'What costs money first: the email or the card?', area: `The bank has the address ${BANK}. In a search, the first line can be an advert of a thief.` },
  reply: 'Nothing is missing from the account. The bank says we were fast. Thank you for not laughing at me.',
};

const mistakeAgain: Task = {
  id: 'after-mistake.again',
  title: 'The office phone is gone',
  minutes: 5,
  competences: ['4.1', '5.1'],
  from: 'owen',
  ask: 'Bad news. I left the office phone in a café in Eastholt, and now it is gone. It is signed in to the Lumen account, with all our emails. Can you sign it out from your PC? The tablet is here with me, I still need it.',
  start(pc) {
    logins(pc, [LUMEN, SWIFTLANE, BANK]);
    pc.accounts[LUMEN]?.devices.push({ id: 'p', name: 'Office phone', place: 'Eastholt', seen: 'today, 08:20' }, { id: 't', name: 'Office tablet', place: 'Eastholt', seen: 'today, 08:55' });
  },
  goal(pc) {
    const devices = pc.accounts[LUMEN]?.devices.map((d) => d.name) ?? [];
    return judge(
      'Whoever has the phone cannot read our emails any more.',
      [devices.includes('Office tablet'), 'You signed out the tablet, and Owen needs it on his tour. The lost one is the phone. Reset the task and try once more.'],
      [!devices.includes('Office phone'), 'The office phone is still signed in. The page of the Lumen account shows every device under "Where you are signed in".'],
    );
  },
  guide: [...signIn(LUMEN, 'Lumen account'), click('remove:Office phone', 'Next to "Office phone", click "Sign out".', (pc) => !pc.accounts[LUMEN]?.devices.some((d) => d.name === 'Office phone'))],
  other: [...signInFast(LUMEN), go.click('remove:Office phone')],
  wrong: { act: [...signInFast(LUMEN), go.click('remove:Office tablet')], expect: 'Owen needs it' },
  hints: { question: 'Where can you see which phones and PCs are signed in?', area: 'The list is at the bottom of the page of the Lumen account.' },
  reply: 'Pfff, thank you. The café called, they found it under a chair. I sign in again tomorrow.',
};

/* 6. Keep the PC safe every day */

const openSettings = click('task:settings', 'Click the gear at the bottom. It opens Settings.', inFront('settings'));
const settingsPage = (page: string) => (pc: Pc): boolean => winOf(pc, 'settings')?.data.page === page;

const safePractice: Task = {
  id: 'keep-safe.practice',
  title: 'The update that always waits',
  minutes: 4,
  competences: ['4.1', '5.1'],
  from: 'tomas',
  ask: 'windows on my PC wanted to restart for 3 weeks and i always clicked later. ines says this is how the virus came in last year. can you check your PC for updates and install them? also the restart please',
  start(pc) {
    logins(pc, [LUMEN]);
    pc.system.updates = ['2027-04 Cumulative Update for Windows 11 for x64-based Systems', 'Security Intelligence Update for Microsoft Defender Antivirus'];
  },
  goal(pc) {
    const { update } = pc.system;
    return judge(
      'Windows has the newest repairs. The holes that thieves know are closed.',
      [pc.facts.includes('checked-updates'), 'Nobody has looked for updates yet. In Settings, "Windows Update" is the last line on the left.'],
      [update !== 'found', 'Windows found updates, but they are not installed. Click "Download & install all".'],
      [update !== 'downloading', 'The updates are still being installed. Wait a moment.'],
      [update === 'done' || update === 'current', 'The updates are on the PC, but they only work after a restart. Save your files, then click "Restart now".'],
    );
  },
  guide: [
    openSettings,
    click('settings-nav:update', 'On the left, click "Windows Update".', settingsPage('update')),
    click('check-updates', 'Click "Check for updates".', (pc) => pc.facts.includes('checked-updates')),
    click('install-updates', 'Click "Download & install all".', (pc) => pc.system.update === 'restart'),
    click('restart-now', 'Nothing else is open, so nothing can get lost. Click "Restart now".', (pc) => pc.system.update === 'done'),
  ],
  other: [go.click('start'), go.type('start-search', 'update'), go.click('result:Windows Update'), go.click('check-updates'), go.click('install-updates'), go.wait(3000), go.click('restart-now')],
  wrong: { act: [go.click('task:settings'), go.click('settings-nav:update'), go.click('check-updates'), go.click('install-updates'), go.wait(3000)], expect: 'only work after a restart' },
  hints: { question: 'What does Windows need at the end, before an update really works?', area: 'Settings, the last line on the left.' },
  reply: 'ok i did mine too now. 11 minutes. i was afraid of 11 minutes for 3 weeks',
};

const NOSY = 'Deal Finder';
const safeAlone: Task = {
  id: 'keep-safe.alone',
  title: 'An app that wants too much',
  minutes: 4,
  competences: ['4.2', '4.1'],
  from: 'ines',
  ask: 'The app Deal Finder shows offers from shops. I read that it may use the microphone and the location. Why should it? Please take both away from it. Meetings must keep the microphone, you need it for calls.',
  start: (pc) => logins(pc, [LUMEN]),
  goal(pc) {
    const { microphone, location } = pc.system.privacy;
    const can = (which: typeof microphone) => which.on && Boolean(which.apps[NOSY]);
    return judge(
      'Deal Finder can still show offers, but it cannot listen, and it does not know where you are.',
      [microphone.on && Boolean(microphone.apps.Meetings), 'Now nobody can hear you in a video call: Meetings has no microphone any more. Switch it on again for Meetings, and off only for Deal Finder.'],
      [!can(microphone), 'Deal Finder may still use the microphone. In Settings, look under "Privacy & security".'],
      [!can(location), 'The microphone is off for Deal Finder. But it still knows where you are. The page "Location" is in the same list.'],
    );
  },
  guide: [
    openSettings,
    click('settings-nav:privacy', 'On the left, click "Privacy & security".', settingsPage('privacy')),
    click('setting:microphone', 'Click "Microphone".', settingsPage('microphone')),
    click(`allow:${NOSY}`, 'Switch it off for Deal Finder.', (pc) => !pc.system.privacy.microphone.apps[NOSY]),
    click('settings-nav:privacy', 'Go back to "Privacy & security".', settingsPage('privacy')),
    click('setting:location', 'Click "Location".', settingsPage('location')),
    click(`allow:${NOSY}`, 'Switch it off for Deal Finder here too.', (pc) => !pc.system.privacy.location.apps[NOSY]),
  ],
  other: [
    go.click('task:settings'), go.click('settings-nav:apps'), go.click('setting:installed'), go.click(`app-more:${NOSY}`), go.click('menu:Uninstall'), go.click('uninstall-yes'),
  ],
  wrong: { act: [go.click('task:settings'), go.click('settings-nav:privacy'), go.click('setting:microphone'), go.click('toggle:microphone')], expect: 'nobody can hear you' },
  hints: { question: 'Does an app for shop offers need to hear you?', area: 'Settings, "Privacy & security". Each right has its own page with a list of apps.' },
  reply: 'Good. I looked at my phone too. A torch app wanted my contacts.',
};

const safeAgain: Task = {
  id: 'keep-safe.again',
  title: 'Lunch, and the screen is open',
  minutes: 3,
  competences: ['4.1', '4.2'],
  from: 'ruth',
  ask: 'I walked past your desk at lunch. The screen was on, with the salaries. Customers walk past there too. Please set the PC so that it asks for the PIN when it wakes up. Then lock it. Do that every time you leave.',
  start(pc) {
    logins(pc, [LUMEN]);
    pc.system.signIn.requireSignIn = 'Never';
  },
  goal: (pc) => judge(
    'The screen is locked, and the PC asks for the PIN every time.',
    [pc.system.signIn.requireSignIn !== 'Never', 'When the PC wakes up, it still opens without a PIN. In Settings, look under Accounts, "Sign-in options".'],
    [pc.shell.locked, 'The setting is right. Now lock the PC, as if you went to lunch.'],
  ),
  guide: [
    openSettings,
    click('settings-nav:accounts', 'On the left, click "Accounts".', settingsPage('accounts')),
    click('setting:signin', 'Click "Sign-in options".', settingsPage('signin')),
    click('require-signin', 'Under "Additional settings", click the box that says "Never".'),
    click('menu:When PC wakes up from sleep', 'Click "When PC wakes up from sleep".', (pc) => pc.system.signIn.requireSignIn !== 'Never'),
    click('start', 'Click Start.', (pc) => pc.shell.start),
    click('power', 'Click the power button at the bottom right of the menu.'),
    click('menu:Lock', 'Click "Lock". On your own PC, the Windows key and L does the same.', (pc) => pc.shell.locked),
  ],
  other: [go.click('start'), go.type('start-search', 'sign-in'), go.click('result:Sign-in options'), go.click('require-signin'), go.click('menu:When PC wakes up from sleep'), go.press('Win+L')],
  wrong: { act: [go.press('Win+L')], expect: 'still opens without a PIN' },
  hints: { question: 'What should happen when somebody else moves your mouse?', area: 'Settings, Accounts, "Sign-in options". You lock the PC from the power button in Start, or with the Windows key and L.' },
  reply: 'Thank you. I lock mine too, even for a coffee.',
};

export const ACCOUNT_SKILLS: Skill[] = [
  {
    id: 'passwords', day: 5, title: 'One strong password for each account', minutes: 12, competences: ['4.1', '2.6'], can: 'give every account its own strong password without remembering them',
    lesson: [
      {
        title: 'Why one password is not enough',
        text: [
          'Thieves do not guess your password at the keyboard. They rob a website, get a list of thousands of passwords, and try each one everywhere else.',
          'So the rule is simple: every account gets its own password. Then one robbed website opens one door and not all of them.',
          'Long is stronger than complicated. Three words that do not belong together are good: "ladder soup window". Your birthday, your football club and "Password1" are on every list.',
        ],
      },
      {
        title: 'A program remembers them for you',
        text: [
          'Nobody can remember 40 passwords. A [[password manager]] can. It is a locked box: you remember one long password, and it knows all the others.',
          'It also makes new passwords and fills them in. And it does something that people cannot do well: it compares the [[address]] exactly. On a copy of the website it stays silent.',
          'Edge, Chrome and Firefox have a password manager inside. Paper at home in a drawer is better than one password for everything. Paper under the keyboard at work is not.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-passwords-1', competence: '4.1', ask: 'Which password is the strongest?',
        options: [
          { text: 'ladder soup window', right: true, because: 'It is long, and the words have nothing to do with each other or with you.' },
          { text: 'P@ssw0rd!', because: 'Programs try this one in the first second. They know that people write @ for a.' },
          { text: 'Liverpool1987', because: 'A club and a year. Both are easy to find out, and both are on the lists.' },
        ],
      },
      {
        id: 'q-passwords-2', competence: '4.1', ask: 'You open the page of your bank from a link, and the password manager does not offer to fill in your password. What now?',
        options: [
          { text: 'I stop and compare the address, letter by letter.', right: true, because: 'The password manager fills in only on the real address. When it is silent, the page is often a copy.' },
          { text: 'I look up the password and type it myself.', because: 'This is exactly what the thief hopes for. First find out why the password manager is silent.' },
          { text: 'I install a different password manager.', because: 'It is probably right. Look at the address first.' },
        ],
      },
    ],
    practice: passwordsPractice, alone: passwordsAlone, again: passwordsAgain,
  },
  {
    id: 'second-step', day: 5, title: 'A second step, and no password at all', minutes: 11, competences: ['4.1', '2.6'], can: 'protect an account with your phone and sign in with a passkey',
    lesson: [
      {
        title: 'Two locks are better than one',
        text: [
          'With [[two-step sign-in]] the website asks for two things: something that you know, the password, and something that you have, your phone.',
          'After the password a code comes to your phone, or the phone asks: "Are you trying to sign in?" A thief who has only the password stands in front of the second door.',
          'Two rules. Never tell a code to anybody, not even to somebody who says that he works for the bank. And if a code comes that you did not ask for, somebody has your password. Say no, and change it.',
          'Start with your email account. Whoever has your email can get new passwords for all the others.',
        ],
      },
      {
        title: 'Passkeys',
        text: [
          'A [[passkey]] replaces the password. The website asks your PC, and your PC asks you for your PIN, your finger or your face.',
          'There is nothing to type and nothing to steal. A passkey works only on the real website, so a copy cannot trick you.',
          'Your PIN stays on this PC. It is not sent to the website.',
          'When a website offers a passkey, take it. Keep a second way to sign in, for the day when the PC is broken: a second device with a passkey, or the codes for emergencies that some websites give you to print.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-second-step-1', competence: '4.1', ask: 'A man calls: "This is Tarn Bank. To stop a payment, please read me the code that we just sent you." What do you do?',
        options: [
          { text: 'I hang up and call the bank with the number on my card.', right: true, because: 'The code opens the door for him. A real bank never asks for it. If something is wrong, the bank will tell you when you call.' },
          { text: 'I read him the code, because it is urgent.', because: 'Then he has the password and the code, and the payment goes out.' },
          { text: 'I read him only the first three numbers.', because: 'He will ask for the rest with a good story. Give nothing.' },
        ],
      },
      {
        id: 'q-second-step-2', competence: '2.6', ask: 'Which account do you protect first with two-step sign-in?',
        options: [
          { text: 'My email', right: true, because: 'Almost every website sends "forgot password" to your email. Whoever has it can open the rest.' },
          { text: 'The shop where I bought shoes once', because: 'It is good there too, but the damage is smaller. Start with the email.' },
          { text: 'None, a good password is enough', because: 'A good password can be stolen too, for example from the website itself.' },
        ],
      },
    ],
    practice: secondPractice, alone: secondAlone, again: secondAgain,
  },
];

export const REPAIR_SKILLS: Skill[] = [
  {
    id: 'after-mistake', day: 5, title: 'What to do after a mistake', minutes: 13, competences: ['4.1', '5.1'], can: 'act fast and in the right order when something went wrong',
    lesson: [
      {
        title: 'Everybody clicks once',
        text: [
          'Fraud is made by people who do it all day. One day you are tired, and you click. That is not stupid. What you do in the next ten minutes decides how bad it gets.',
          'Password typed on a wrong page: open the real website, change the password, sign out devices that you do not know. Did you use it elsewhere too? Change it there as well.',
          'Card number given away: block the card at the bank, with the number on the back of the card.',
          'Program started or file opened: switch off the Wi-Fi, run a [[virus scan]], ask for help.',
          'Money sent: call the bank at once, then the police.',
          'And always: tell somebody. At work, tell them immediately. Nobody can help with a secret.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-after-mistake-1', competence: '5.1', ask: 'You typed your email password on a wrong page. What comes first?',
        options: [
          { text: 'I change the password on the real website.', right: true, because: 'The thief may try it in the next minutes. After that you have time for everything else.' },
          { text: 'I delete the email with the link.', because: 'The email is not the problem any more. The thief has your password.' },
          { text: 'I wait to see if something happens.', because: 'Thieves often read along quietly for weeks. You would see nothing.' },
        ],
      },
      {
        id: 'q-after-mistake-2', competence: '4.1', ask: 'You clicked a strange link at work, but typed nothing. Do you tell your boss?',
        options: [
          { text: 'Yes, right away.', right: true, because: 'Probably nothing happened. But maybe ten colleagues have the same email in front of them now.' },
          { text: 'No, nothing happened.', because: 'You cannot know that alone. A warning costs one minute and helps the others.' },
          { text: 'Only if somebody asks.', because: 'Then the most important hour is over. Nobody is angry about an early warning.' },
        ],
      },
    ],
    practice: mistakePractice, alone: mistakeAlone, again: mistakeAgain,
  },
  {
    id: 'keep-safe', day: 5, title: 'Small habits that keep the PC safe', minutes: 10, extra: true, competences: ['4.1', '4.2'], can: 'keep Windows up to date and decide what each app may use',
    lesson: [
      {
        title: 'Update, lock, look',
        text: [
          'An [[update]] closes holes that thieves already know. Windows installs most updates alone, but it needs a restart at the end. "Later" for three weeks means an open door for three weeks.',
          'Save your work, then restart. Lunch is a good time.',
          'Lock the PC when you stand up. Your work is still there when you come back.',
          'And from time to time look at what your apps may use. An app for recipes does not need your microphone. "No" breaks nothing: an app that really needs it will ask again.',
        ],
        keys: [{ keys: 'Windows key + L', does: 'locks the PC' }],
      },
    ],
    questions: [
      {
        id: 'q-keep-safe-1', competence: '4.2', ask: 'A calculator app wants to see your contacts. What do you do?',
        options: [
          { text: 'I say no.', right: true, because: 'A calculator does not need the phone numbers of your friends. If it does not work without them, take a different one.' },
          { text: 'I say yes, otherwise it does not work.', because: 'Try no first. Often the app works without them.' },
          { text: 'I say yes. My contacts are not secret.', because: 'They are the data of other people. They did not say yes.' },
        ],
      },
      {
        id: 'q-keep-safe-2', competence: '4.1', ask: 'A website says: "Your browser is old. Download the update here." What do you do?',
        options: [
          { text: 'I close the page and look for updates in the browser or in Windows.', right: true, because: 'A real update comes from the program itself, never from a web page.' },
          { text: 'I download it, because updates are important.', because: 'Updates are important, but this is a common way to spread bad programs.' },
          { text: 'I ignore updates from now on.', because: 'Then the holes stay open. Only the place matters: Settings, Windows Update.' },
        ],
      },
    ],
    practice: safePractice, alone: safeAlone, again: safeAgain,
  },
];
