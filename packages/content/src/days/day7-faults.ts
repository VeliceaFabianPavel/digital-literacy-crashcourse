import { APP_NAMES, blockText, docOf, online, openApp, OFFICE_PRINTER, para, PDF_PRINTER, saidIn, winOf, type Pc } from '@lumen/sim';
import { invoiceDoc, letter, mail, pdf, printerOf, put, sheetFile, sheetOf, wordDoc } from '../build.ts';
import { COMPANY, CUSTOMERS, PRODUCTS, SERVICES, SUPPLIERS, WIFI } from '../company.ts';
import { docOfFile, isSaved, line, NOT_SAVED, openLarge, save } from '../office.ts';
import { click, double, fileOpen, go, press, right, type, typeEnter, verdict } from '../steps.ts';
import type { Skill, Step, Task } from '../types.ts';
import { chatStart, openChat, openExplorer, openFolder, openMail, today } from './shared.ts';

const frozen = (pc: Pc): boolean => pc.windows.some((w) => w.frozen);
const freeze = (pc: Pc): void => {
  const w = pc.windows.at(-1);
  if (w) w.frozen = true;
};
const settingsAt = (page: string) => (pc: Pc): boolean => winOf(pc, 'settings')?.data.page === page;
const taskManager: Step[] = [
  right('start', 'Click the Start button with the right mouse button. On a real PC you can also press Ctrl, Shift and Esc.', (pc) => pc.shell.menu?.kind === 'quicklink'),
  click('menu:Task Manager', 'Click "Task Manager".', (pc) => Boolean(winOf(pc, 'taskmgr'))),
];
const selectedIs = (name: string, id: (pc: Pc) => string | undefined): Step => click(`process:${name}`, `Click the line "${name}".`, (pc) => winOf(pc, 'taskmgr')?.data.selected === id(pc));

/* 1. A program does not answer */

const DELIVERIES = 'Documents/Deliveries.xlsx';
const DELIVERIES_TITLE = `Deliveries - ${APP_NAMES.sheet}`;
const frozenPractice: Task = {
  id: 'frozen.practice',
  title: 'The list does not answer',
  minutes: 3,
  competences: ['5.1'],
  from: 'tomas',
  ask: 'the list with the deliveries does not react any more. i clicked everything, twenty times. can you close it and open it again? and please dont touch the notepad, my notes are not saved yet',
  start(pc) {
    openApp(pc, 'notepad', { text: 'Call from Hana 08:40\n2 boxes were wet\nshe sends a photo', saved: '' });
    put(pc, DELIVERIES, sheetFile(sheetOf('Tuesday', [['Time', 'Customer', 'Boxes'], ['07:30', CUSTOMERS.brightwater.name, 8], ['08:15', CUSTOMERS.fennel.name, 5], ['10:00', CUSTOMERS.corner.name, 6]], { widths: { B: 24 } })));
    openLarge(pc, DELIVERIES);
    freeze(pc);
  },
  goal: (pc) => verdict(
    'The list is open again, and the notes were not touched.',
    frozen(pc) && 'The window that does not answer is still there. Task Manager can end it: click its line, then "End task".',
    !winOf(pc, 'notepad') && 'The notes of Tomas are gone. They were not saved. Click "Start again" and end only the spreadsheet.',
    !fileOpen(pc, 'Deliveries.xlsx') && 'The window that did not answer is gone. Now open the list again: File Explorer, Documents, Deliveries.',
  ),
  guide: [
    ...taskManager,
    selectedIs(DELIVERIES_TITLE, (pc) => pc.windows.find((w) => w.app === 'sheet')?.id),
    click('end-task', 'Its status is "Not responding". Click "End task" at the top. Only this program ends.', (pc) => !frozen(pc)),
    openExplorer,
    openFolder('Documents'),
    double('file:Deliveries.xlsx', 'Double-click "Deliveries".', (pc) => Boolean(fileOpen(pc, 'Deliveries.xlsx')) && !frozen(pc)),
  ],
  other: [go.click('close@sheet'), go.click('close-program'), go.click('task:explorer'), go.click('nav:Documents'), go.double('file:Deliveries.xlsx')],
  wrong: { act: [go.click('close@sheet'), go.click('wait-program')], expect: 'still there' },
  hints: { question: 'How do you end one program and leave the others alone?', area: 'Right-click the Start button and look for Task Manager. Or click the X of the window and read the question.' },
  reply: 'nice. my notes are still there. i was close to pulling out the plug',
};

const HELPER = 'Deal Finder Helper';
const helper = (pc: Pc) => pc.system.load.find((p) => p.name === HELPER);
const starts = (pc: Pc): boolean => pc.system.startup.some((s) => s.name === HELPER && s.on);
const frozenAlone: Task = {
  id: 'frozen.alone',
  title: 'A slow PC and a loud fan',
  minutes: 4,
  competences: ['5.1', '4.4'],
  from: 'priya',
  ask: 'My PC has been terribly slow since this morning, and the fan is loud. I only have Mail open. Could you find out which program makes all this work, and stop it? It should not come back tomorrow morning either.',
  start(pc) {
    openApp(pc, 'mail');
    pc.system.load.push({ id: 'deals', name: HELPER, cpu: 78.3, memory: 944 }, { id: 'print', name: 'Print Spooler', cpu: 0.1, memory: 12 });
  },
  goal: (pc) => verdict(
    'The PC is quiet again, and the program does not start with Windows any more.',
    !winOf(pc, 'mail') && 'Mail is closed now. It was not the reason: look at the column CPU in Task Manager.',
    helper(pc) && `${HELPER} is still running and uses most of the processor. In Task Manager, look for the high number in the column CPU.`,
    starts(pc) && 'It has stopped for today. But it starts together with Windows, so it is back tomorrow. In Task Manager, open the page "Startup apps".',
  ),
  guide: [
    ...taskManager,
    click(`process:${HELPER}`, `Look at the column CPU. "${HELPER}" uses most of it. Click its line.`, (pc) => winOf(pc, 'taskmgr')?.data.selected === 'deals'),
    click('end-task', 'Click "End task".', (pc) => !helper(pc)),
    click('tm:Startup apps', 'On the left, click "Startup apps". These programs start together with Windows.', (pc) => winOf(pc, 'taskmgr')?.data.page === 'startup'),
    click(`startup-item:${HELPER}`, `Click "${HELPER}".`, (pc) => winOf(pc, 'taskmgr')?.data.selected === 'deals'),
    click('startup-off', 'Click "Disable". The program stays on the PC, but it does not start by itself.', (pc) => !starts(pc)),
  ],
  other: [go.click('task:settings'), go.click('settings-nav:apps'), go.click('setting:installed'), go.click('app-more:Deal Finder'), go.click('menu:Uninstall'), go.click('uninstall-yes')],
  wrong: { act: [go.right('start'), go.click('menu:Task Manager'), go.click(`process:${HELPER}`), go.click('end-task')], expect: 'back tomorrow' },
  hints: { question: 'Which program works hard although nobody uses it?', area: 'Task Manager has a column CPU. Its page "Startup apps" shows what starts with Windows.' },
  reply: 'I can hear myself think again. I have no idea how this Deal Finder came onto my PC.',
};

const TRAYS = 'Documents/Letter Harbour Street.docx';
const ARRIVES = '13:40';
const LETTER_LINE = 'Your trays arrive today at';
const frozenAgain: Task = {
  id: 'frozen.again',
  title: 'Mail hangs, and the letter is not saved',
  minutes: 5,
  competences: ['5.1', '4.1'],
  from: 'ruth',
  ask: 'Mail does not answer any more. The letter to Harbour Street Bakery is open, and I have not saved it, so please do not turn off the PC. I need the time from the message of Kestrel Packaging. Write it into the letter, after "arrive today at", and save.',
  start(pc) {
    mail(pc, { id: 'time', from: SUPPLIERS.kestrel, at: today(pc, '08:31'), subject: 'Your trays are on the way', body: ['Good morning Ruth,', `the driver is with Harbour Street Bakery at ${ARRIVES} today.`, 'Kestrel Packaging'] });
    put(pc, TRAYS, wordDoc(letter('Dear Mr Teale,', '')));
    openLarge(pc, TRAYS);
    const w = winOf(pc, 'word');
    if (w) w.data.doc = docOf([para('Dear Mr Teale,'), para(LETTER_LINE), para('We are sorry that you had to wait.'), para(`Ruth Lindqvist, ${COMPANY.name}`)]);
    openApp(pc, 'mail');
    freeze(pc);
  },
  goal(pc) {
    const doc = docOfFile(pc, TRAYS);
    const written = line(doc, LETTER_LINE);
    return verdict(
      'The time is in the letter, the letter is saved, and Mail works again.',
      !doc || !written ? 'The letter of Ruth is gone. It was not saved. Click "Start again" and end only Mail.' : null,
      frozen(pc) && 'Mail still does not answer. End it with Task Manager, and open it again.',
      !(written && blockText(written).includes(ARRIVES)) && 'The time is not in the letter yet, or it is another one. It is in the message of Kestrel Packaging.',
      !isSaved(pc, TRAYS) && NOT_SAVED,
    );
  },
  guide: [
    ...taskManager,
    selectedIs(APP_NAMES.mail, (pc) => winOf(pc, 'mail')?.id),
    click('end-task', 'Click "End task". The letter stays open.', (pc) => !frozen(pc)),
    openMail,
    click('mail:Your trays are on the way', 'Click the message from Kestrel Packaging. Read the time.', (pc) => winOf(pc, 'mail')?.data.open === 'time'),
    click('task:word', 'Go back to the letter. Click the blue icon with the lines.', (pc) => pc.windows.find((w) => w.app === 'word')?.z === pc.topZ),
    type('line:2', ` ${ARRIVES}`, `Click at the end of the second line and type ${ARRIVES}.`, (pc) => (winOf(pc, 'word')?.data.doc.blocks ?? []).some((b) => blockText(b).includes(ARRIVES))),
    save(TRAYS),
  ],
  other: [
    go.click('task:word'), go.press('Ctrl+S'), go.click('task:mail'), go.click('close@mail'), go.click('close-program'), go.click('task:mail'), go.click('mail:Your trays are on the way'),
    go.click('task:word'), go.type('line:2', ` ${ARRIVES}.`), go.press('Ctrl+S'),
  ],
  wrong: { act: [go.click('close@mail'), go.click('close-program'), go.type('line:2', ` ${ARRIVES}`)], expect: 'not saved' },
  hints: { question: 'Which program does not answer? The other one may stay as it is.', area: 'Task Manager shows "Not responding" next to one program only.' },
  reply: 'I was afraid to click anything. Now I know that one program can fall over without the others.',
};

/* 2. The printer */

const NOTE = 'Delivery note Brightwater';
const copies = (pc: Pc, name: string, printer = OFFICE_PRINTER): number => pc.system.printed.filter((p) => p.name === name && p.printer === printer).length;
const NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const tooMany = (n: number): string => `${NUMBER[n] ?? n} copies came out. Every click on "Print" puts one more copy into the queue. The queue remembers all of them. Click "Start again" and look into the queue before you print.`;
const openPrinters: Step[] = [
  click('task:settings', 'Open Settings. Click the gear at the bottom.', (pc) => Boolean(winOf(pc, 'settings'))),
  click('settings-nav:bluetooth', 'On the left, click "Bluetooth & devices".', settingsAt('bluetooth')),
  click('setting:printers', 'Click "Printers & scanners".', settingsAt('printers')),
];
const officePrinter = click(`printer:${OFFICE_PRINTER}`, 'Click "Office printer".', settingsAt(`printer:${OFFICE_PRINTER}`));
const printerFast = [go.click('task:settings'), go.click('settings-nav:bluetooth'), go.click('setting:printers'), go.click(`printer:${OFFICE_PRINTER}`)];
const noJobs = (pc: Pc): boolean => printerOf(pc).jobs.length === 0;
const printIt = (name: string, app: 'word' | 'viewer'): Step[] => [
  press('Ctrl+P', 'Press Ctrl and P.', (pc) => pc.dialog?.kind === 'print' || winOf(pc, app)?.app === undefined),
  click('print', 'The printer is right, and one copy is right. Click "Print" once.', (pc) => copies(pc, name) > 0),
];

const printerPractice: Task = {
  id: 'printer.practice',
  title: 'Nothing comes out of the printer',
  minutes: 4,
  competences: ['5.1'],
  from: 'owen',
  ask: 'The delivery note for Brightwater does not come out! I clicked Print three times. I need one copy, Hana is waiting for it. The route list from Monday can go, by the way.',
  start(pc) {
    put(pc, `Documents/${NOTE}.docx`, wordDoc(letter(para('Delivery note', 'title'), `${CUSTOMERS.brightwater.name}, ${CUSTOMERS.brightwater.town}`, `8 bags of ${PRODUCTS.bread.name}`, 'Received by: ____________________')));
    printerOf(pc).jobs = [{ id: 'old', name: 'Route Monday', status: 'error' }, ...[1, 2, 3].map((n) => ({ id: `note${n}`, name: NOTE, status: 'waiting' as const }))];
  },
  goal(pc) {
    const count = copies(pc, NOTE);
    return verdict(
      'One delivery note, and the queue is empty for the next person.',
      count > 1 && tooMany(count),
      printerOf(pc).jobs.some((j) => j.status === 'error') && 'The route list from Monday is stuck at the front of the queue. Everything behind it waits. Open the print queue and cancel it.',
      count === 0 && 'The queue is free now, but the delivery note has not been printed. Open it in Documents and print it once.',
    );
  },
  guide: [
    ...openPrinters,
    officePrinter,
    click('open-queue', 'Click "Open print queue".'),
    click('queue-more', 'The route list has an error, and three delivery notes wait behind it. Click the three dots.'),
    click('menu:Cancel all', 'Click "Cancel all". Now the queue is empty.', noJobs),
    openExplorer,
    openFolder('Documents'),
    double(`file:${NOTE}.docx`, `Double-click "${NOTE}".`, (pc) => Boolean(fileOpen(pc, `${NOTE}.docx`))),
    ...printIt(NOTE, 'word'),
  ],
  other: [...printerFast, go.click('open-queue'), go.click(`cancel-job:${NOTE}`), go.click(`cancel-job:${NOTE}`), go.click('cancel-job:Route Monday')],
  wrong: { act: [...printerFast, go.click('open-queue'), go.click('cancel-job:Route Monday')], expect: 'Three copies' },
  hints: { question: 'What is waiting in front of the delivery note?', area: 'Settings, Bluetooth & devices, Printers & scanners, Office printer. There you can open the print queue.' },
  reply: 'One copy, warm from the printer! I promise to click only once from now on.',
};

const BILL = 'Invoice 2027-0412 Fennel';
const printerAlone: Task = {
  id: 'printer.alone',
  title: 'Two copies for the tax office',
  minutes: 4,
  competences: ['5.1', '5.2'],
  from: 'priya',
  ask: `Could you print "${BILL}" for me, two copies? It is in Documents. The tax office wants one, and one is for our folder. The printer has been strange today. You sit next to it, so please look at it as well.`,
  start(pc) {
    Object.assign(printerOf(pc), { online: false, paper: false });
    pc.desk = ['printer'];
    put(pc, `Documents/${BILL}.pdf`, pdf(invoiceDoc({ no: '2027-0412', from: COMPANY.name, to: CUSTOMERS.fennel.name, date: '2027-04-19', lines: [{ name: PRODUCTS.rye.name, count: 6, price: PRODUCTS.rye.price }, { name: PRODUCTS.yeast.name, count: 10, price: PRODUCTS.yeast.price }] })));
  },
  goal(pc) {
    const count = copies(pc, BILL);
    const printer = printerOf(pc);
    return verdict(
      'Two copies, exactly.',
      count > 2 && tooMany(count),
      printer.jobs.length > 0 && !printer.online && 'The invoice waits in the queue, because the printer is off. Look at the printer beside your screen.',
      printer.jobs.length > 0 && !printer.paper && 'The printer is on now. But it still does not print. What else does a printer need?',
      count === 0 && 'The invoice has not been printed yet. Open it and press Ctrl+P.',
      count === 1 && 'One copy came out. Priya needs two.',
    );
  },
  guide: [
    openExplorer,
    openFolder('Documents'),
    double(`file:${BILL}.pdf`, `Double-click "${BILL}".`, (pc) => Boolean(fileOpen(pc, `${BILL}.pdf`))),
    press('Ctrl+P', 'Press Ctrl and P.', (pc) => pc.dialog?.kind === 'print'),
    type('copies', '2', 'Click the box "Copies" and type 2.', (pc) => pc.dialog?.kind === 'print' && pc.dialog.copies === 2),
    click('print', 'Click "Print". A message says that the printer is offline. Do not click again: both copies wait in the queue.', (pc) => printerOf(pc).jobs.length > 0),
    click('desk:printer-power', 'The printer stands beside your screen. It is off. Turn it on.', (pc) => printerOf(pc).online),
    click('desk:paper', 'It has no paper. Put some in. The two copies come out by themselves.', (pc) => copies(pc, BILL) === 2),
  ],
  other: [go.click('desk:paper'), go.click('desk:printer-power'), go.click('task:explorer'), go.click('nav:Documents'), go.double(`file:${BILL}.pdf`), go.click('viewer-print'), go.type('copies', '2'), go.click('print')],
  wrong: {
    act: [go.click('task:explorer'), go.click('nav:Documents'), go.double(`file:${BILL}.pdf`), go.press('Ctrl+P'), go.type('copies', '2'), go.click('print'), go.press('Ctrl+P'), go.type('copies', '2'), go.click('print'), go.click('desk:printer-power'), go.click('desk:paper')],
    expect: 'Four copies',
  },
  hints: { question: 'What does a printer need before it can print?', area: 'The printer stands on your desk, beside the screen. Your document waits in the queue in the meantime.' },
  reply: 'Two copies, thank you. So it was simply off, and I called it strange.',
};

const HOURS = 'Opening hours';
const printerAgain: Task = {
  id: 'printer.again',
  title: 'The printer that asks for a file name',
  minutes: 4,
  competences: ['5.1', '5.2'],
  from: 'ines',
  ask: 'When I print, no paper comes out. The PC asks me for a file name instead. Please set it up so that it always takes the office printer, also tomorrow. Then print "Opening hours" from Documents once, for the door.',
  start(pc) {
    pc.system.defaultPrinter = PDF_PRINTER;
    pc.system.printed.push({ name: 'Cash book', printer: PDF_PRINTER });
  },
  goal(pc) {
    const count = copies(pc, HOURS);
    const s = pc.system;
    return verdict(
      'Windows always takes the office printer now, and the sheet for the door is ready.',
      count > 1 && tooMany(count),
      s.defaultPrinter !== OFFICE_PRINTER && 'The default printer is still "Microsoft Print to PDF". This one makes files, not paper. Go to Settings, Printers & scanners.',
      s.manageDefault && 'The office printer is the default printer now. But Windows still changes this by itself: it takes the printer that somebody used last. Switch off "Let Windows manage my default printer".',
      count === 0 && 'The setting is right. Now print "Opening hours" once.',
    );
  },
  guide: [
    ...openPrinters,
    click('toggle:manage-default', 'Scroll down. Switch off "Let Windows manage my default printer". Otherwise Windows takes the one that was used last.', (pc) => !pc.system.manageDefault),
    officePrinter,
    click('set-default', 'Click "Set as default".', (pc) => pc.system.defaultPrinter === OFFICE_PRINTER),
    openExplorer,
    openFolder('Documents'),
    double(`file:${HOURS}.docx`, `Double-click "${HOURS}".`, (pc) => Boolean(fileOpen(pc, `${HOURS}.docx`))),
    ...printIt(HOURS, 'word'),
  ],
  other: [
    go.click('task:explorer'), go.click('nav:Documents'), go.double(`file:${HOURS}.docx`), go.press('Ctrl+P'), go.click('printer'), go.click('menu:Office printer'), go.click('print'),
    go.click('task:settings'), go.click('settings-nav:bluetooth'), go.click('setting:printers'), go.click('toggle:manage-default'),
  ],
  wrong: { act: [go.click('task:explorer'), go.click('nav:Documents'), go.double(`file:${HOURS}.docx`), go.press('Ctrl+P'), go.click('printer'), go.click('menu:Office printer'), go.click('print')], expect: 'by itself' },
  hints: { question: 'Which printer does Windows take when you do not choose one?', area: 'Settings, Bluetooth & devices, Printers & scanners. Look at the bottom of the page too.' },
  reply: 'I have about twenty files called "Document1" in my folder. Now I know why.',
};

/* 3. No internet */

const quick = click('quick', 'Click the small signs near the clock.', (pc) => pc.shell.panel === 'quick');
const wifiList: Step[] = [quick, click('quick-more:wifi', 'Click the small arrow next to the Wi-Fi sign. It shows all networks.', (pc) => pc.shell.panel === 'wifi')];
const COLLECT = `${SERVICES.parcels.host}/collection`;
const pageShown = (url: string) => (pc: Pc): boolean => {
  const d = winOf(pc, 'browser')?.data;
  return online(pc) && d?.tabs.find((t) => t.id === d.active)?.url === url;
};
const networkPractice: Task = {
  id: 'network.practice',
  title: 'No internet after the cleaning',
  minutes: 3,
  competences: ['5.1'],
  from: 'tomas',
  ask: `no internet on the pc in the hall. on my phone it works. i cleaned the keyboard before, maybe i pressed something?? i need the page ${COLLECT} to book the parcels`,
  start(pc) {
    pc.system.airplane = true;
    openApp(pc, 'browser');
  },
  goal: (pc) => verdict(
    'The PC is connected again, and the page is open.',
    pc.system.airplane && 'The PC still has no connection. Look at the sign near the clock: what does the small plane mean?',
    !online(pc) && 'The plane is gone, but the PC is not connected to a network. Click the signs near the clock and look at Wi-Fi.',
    !pageShown(COLLECT)(pc) && `The PC is connected again. Now open the page ${COLLECT} in the browser.`,
  ),
  guide: [
    quick,
    click('quick:airplane', 'Airplane mode is on. It switches off every radio in the PC. Click it, and it is off.', (pc) => !pc.system.airplane),
    typeEnter('address-bar', COLLECT, `Click the address bar, type ${COLLECT} and press Enter.`, pageShown(COLLECT)),
  ],
  other: [go.click('task:settings'), go.click('settings-nav:network'), go.click('toggle:Airplane mode'), go.click('task:browser'), go.typeEnter('address-bar', COLLECT)],
  wrong: { act: [go.typeEnter('address-bar', COLLECT)], expect: 'small plane' },
  hints: { question: 'The phone works, so the Wi-Fi is fine. What is different on this PC?', area: 'The signs near the clock show how the PC is connected.' },
  reply: 'there is a key with a plane on this keyboard. of course i hit it with the cloth',
};

const HALL_NEWS = 'The driver from Northmill comes at 11:15.';
const networkAlone: Task = {
  id: 'network.alone',
  title: 'My message does not go out',
  minutes: 4,
  competences: ['5.1', '4.1'],
  from: 'ruth',
  ask: `Yesterday I worked at the café across the street, on their Wi-Fi. Today the message to the group "Warehouse" does not go out. Could you bring the PC back to our own network, and send this: "${HALL_NEWS}"`,
  start(pc) {
    chatStart(pc);
    pc.system.wifi.network = 'Canal Yard Free WiFi';
    pc.system.wifi.known.push('Canal Yard Free WiFi');
    for (const n of pc.system.wifi.networks) if (n.name === 'Canal Yard Free WiFi') Object.assign(n, { bars: 1, works: false });
    openApp(pc, 'chat', { channel: 'hall', draft: HALL_NEWS });
  },
  goal(pc) {
    const { network } = pc.system.wifi;
    return verdict(
      'Ruth is on the office network again, and Tomas knows when to open the gate.',
      network === 'Canal Yard Free WiFi' && 'The PC is still connected to the Wi-Fi of the café. The signal is weak, and there is no internet behind it. Choose the network of the office.',
      network === WIFI.guest && `This is the network for visitors. For your own work you need ${WIFI.office}.`,
      !online(pc) && 'The PC is not connected to a network with internet yet.',
      !saidIn(pc, 'Warehouse').some((l) => l.includes('11:15')) && 'The connection works. The message is still waiting in Team chat. Press Send again.',
    );
  },
  guide: [
    ...wifiList,
    click(`network:${WIFI.office}`, `The PC is connected to "Canal Yard Free WiFi", without internet. Click ${WIFI.office}.`),
    click(`connect:${WIFI.office}`, 'Click "Connect". The PC knows this network already and does not ask for the password.', (pc) => pc.system.wifi.network === WIFI.office),
    click('chat-text', 'Click into the message in Team chat. It is still there.', (pc) => pc.shell.panel === null),
    click('chat-send', 'Click the arrow to send it.', (pc) => saidIn(pc, 'Warehouse').length > 0),
  ],
  other: [
    go.click('task:settings'), go.click('settings-nav:network'), go.click('setting:wifi'), go.click(`network:${WIFI.office}`), go.click(`connect:${WIFI.office}`), go.click('task:chat'), go.click('chat-text'), go.press('Enter'),
  ],
  wrong: { act: [go.click('chat-send'), go.click('quick'), go.click('quick:airplane'), go.click('quick:airplane')], expect: 'Wi-Fi of the café' },
  hints: { question: 'Which network does the PC use at the moment, and is there internet behind it?', area: 'Click the signs near the clock, then the arrow beside Wi-Fi.' },
  reply: 'So the PC remembered the café. It must have liked the coffee too.',
};

const networkAgain: Task = {
  id: 'network.again',
  title: 'Nobody has internet',
  minutes: 4,
  competences: ['5.1', '2.1'],
  from: 'ines',
  ask: 'Nobody in the office has internet, on no PC and on no phone. The Wi-Fi box stands on your desk. Can you try something? I have told everybody that it may take a moment. When it works again, please write to the group "Everyone" in Team chat.',
  start(pc) {
    chatStart(pc);
    pc.desk = ['router'];
    for (const n of pc.system.wifi.networks) n.works = false;
  },
  goal: (pc) => verdict(
    'The box needed a fresh start. Everybody can work again, and everybody knows it.',
    pc.system.wifi.network !== WIFI.office && `The PC is not connected to ${WIFI.office} any more. This was not the fault: the phones have no internet either. Connect it again.`,
    !online(pc) && 'There is still no internet, and it is the same for all. So the reason is not in this PC. What do all PCs and phones use together?',
    saidIn(pc, 'Everyone').length === 0 && 'The internet works again. The others do not know it yet. Write to the group "Everyone" in Team chat.',
  ),
  guide: [
    { say: 'All devices have the same problem, so it is the box and not the PC. On your desk, turn the Wi-Fi box off and on again. Then wait until it has started.', act: { do: 'click', t: 'desk:router' }, until: online },
    openChat,
    click('channel:Everyone', 'Click the group "Everyone".', (pc) => winOf(pc, 'chat')?.data.channel === 'all'),
    typeEnter('chat-text', 'The internet works again.', 'Type: The internet works again. Then press Enter.', (pc) => saidIn(pc, 'Everyone').length > 0),
  ],
  other: [go.click('quick'), go.click('quick-more:wifi'), go.click('desk:router'), go.wait(3200), go.click('task:chat'), go.click('channel:Everyone'), go.typeEnter('chat-text', 'You can work online again')],
  wrong: { act: [go.click('quick'), go.click('quick:wifi'), go.click('quick:wifi')], expect: 'not in this PC' },
  hints: { question: 'Is it only this PC, or is it everybody? What does that tell you?', area: 'Look at the things on your desk, beside the screen.' },
  reply: 'Everybody cheered in the hall. Ruth wants to put a picture of you on the box.',
};

export const FAULT_SKILLS: Skill[] = [
  {
    id: 'frozen', day: 7, title: 'A program hangs, or the PC is slow', minutes: 8, competences: ['5.1', '4.4'], can: 'end a program that does not answer, without losing the rest',
    lesson: [
      {
        title: 'When nothing moves any more',
        text: [
          'Sometimes a program does not answer. Its title says "Not Responding", and clicks do nothing.',
          'First wait one minute. It may be busy with a big file. Do not click twenty times: many programs remember every click and do them all later.',
          'Still nothing? The [[Task Manager]] ends one program and leaves the others alone. Click with the right mouse button on Start and choose Task Manager. Click the program, then "End task".',
          'What was not saved in this program is lost. So press Ctrl+S often while you work.',
        ],
        keys: [{ keys: 'Ctrl+Shift+Esc', does: 'opens Task Manager at once' }],
      },
      {
        title: 'Slow is not broken',
        text: [
          'Task Manager also shows how hard each program works. A high number under CPU for a long time makes everything slow, and the fan loud.',
          'Some programs start together with Windows. You find them on the page "Startup apps". Disable what you do not need every day. The program stays on the PC.',
          'You do not know a name? Look it up on the web before you end it.',
          'And if nothing helps: save everything, then Start, Power, Restart. All programs begin fresh, and many small faults are gone.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-frozen-1', competence: '5.1', ask: 'Your browser says "Not Responding". A letter in Word is open and not saved. What do you do first?',
        options: [
          { text: 'I go to Word and save the letter.', right: true, because: 'Word still works. When the letter is safe, nothing that you do afterwards can hurt it.' },
          { text: 'I hold the power button until the PC is off.', because: 'Then the letter is lost, and the browser was the only problem.' },
          { text: 'I click in the browser until it moves.', because: 'The clicks wait in a line and make it worse. Wait a minute, then end only the browser.' },
        ],
      },
      {
        id: 'q-frozen-2', competence: '4.4', ask: 'You disable a program on the page "Startup apps". What happens?',
        options: [
          { text: 'It does not start by itself any more. I can still open it.', right: true, because: 'You only switched off the automatic start. The PC has less to do and needs less power.' },
          { text: 'It is deleted from the PC.', because: 'For that there is "Uninstall" in Settings, Apps.' },
          { text: 'It stops working.', because: 'You can open it from Start at any time.' },
        ],
      },
    ],
    practice: frozenPractice, alone: frozenAlone, again: frozenAgain,
  },
  {
    id: 'printer', day: 7, title: 'The printer does not print', minutes: 9, competences: ['5.1'], can: 'find out why nothing comes out of the printer, and fix it',
    lesson: [
      {
        title: 'Three questions for every printer',
        text: [
          '1. Is the printer ready? It needs power, paper and no red light. Look at the printer itself first, not at the screen.',
          '2. Is something stuck? Documents wait in a line, the [[print queue]]. If the first one has an error, nothing behind it is printed.',
          '3. Is it the right printer? When you do not choose one, Windows takes the [[default printer]]. "Microsoft Print to PDF" makes a file and no paper.',
          'Click "Print" only once. Every click puts one more copy into the queue. When the fault is gone, all of them come out.',
        ],
      },
      {
        title: 'Where you find the queue',
        text: [
          'Settings, Bluetooth & devices, Printers & scanners. Click your printer, then "Open print queue". There you can cancel one document or all of them.',
          'On the page "Printers & scanners" there is also a switch: "Let Windows manage my default printer". When it is on, Windows takes the printer that was used last. Switch it off, then you can choose one that stays.',
          'Still nothing? Turn the printer off, wait half a minute, and turn it on again.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-printer-1', competence: '5.1', ask: 'You clicked Print, and nothing comes out. What is a good next step?',
        options: [
          { text: 'I look at the printer: light, paper, message.', right: true, because: 'Most of the time the reason is there. Your document waits in the meantime.' },
          { text: 'I click Print some more times.', because: 'Then many copies wait, and later they all come out.' },
          { text: 'I install the printer again.', because: 'This is the last thing to try, not the first.' },
        ],
      },
      {
        id: 'q-printer-2', competence: '5.1', ask: 'After you click Print, the PC asks where to save a file. Why?',
        options: [
          { text: '"Microsoft Print to PDF" is chosen. It makes a file.', right: true, because: 'Choose the real printer in the print window, or set it as the default printer.' },
          { text: 'The printer has no paper.', because: 'Then the printer or the queue would say so. Nobody would ask for a file name.' },
          { text: 'The document was not saved.', because: 'You can print without saving. The question comes from the "printer" that makes PDF files.' },
        ],
      },
    ],
    practice: printerPractice, alone: printerAlone, again: printerAgain,
  },
  {
    id: 'network', day: 7, title: 'No internet', minutes: 8, competences: ['5.1'], can: 'bring a PC back online, or say who has to fix it',
    lesson: [
      {
        title: 'Only you, or everybody?',
        text: [
          'This question saves the most time. Look at your phone, or ask somebody next to you.',
          'Only you? Then it is your PC. Look at the sign near the clock. A small plane means that airplane mode is on. A globe with a sign means: connected to the Wi-Fi, but there is no internet behind it. Click it and choose the right network.',
          'Everybody? Then it is the [[router]], the box that makes the Wi-Fi, or the company that sells the internet. Nothing on your PC will help.',
        ],
      },
      {
        title: 'Off and on again',
        text: [
          'Pull out the plug of the box, and wait 30 seconds. Put it back in. Then wait some minutes until its lights are calm.',
          'This cuts the connection of everybody in the house for a while. So tell them first.',
          'It still does not work? Call your internet company with your phone. Tell them what you tried and which lights are on.',
          'In a café, choose the network that the people there tell you. Anybody can give a network the name "Free WiFi".',
        ],
      },
    ],
    questions: [
      {
        id: 'q-network-1', competence: '5.1', ask: 'Your PC has no internet. Your phone uses the same Wi-Fi and works. Where is the problem?',
        options: [
          { text: 'In my PC', right: true, because: 'The Wi-Fi and the internet are fine, because the phone uses them. Look at the sign near the clock.' },
          { text: 'In the Wi-Fi box', because: 'Then the phone would have the same problem.' },
          { text: 'At the internet company', because: 'Then nobody in the house would have internet.' },
        ],
      },
      {
        id: 'q-network-2', competence: '5.1', ask: 'You want to restart the Wi-Fi box in the office. What do you do first?',
        options: [
          { text: 'I tell the others.', right: true, because: 'Somebody may be in a video meeting or in the middle of an upload.' },
          { text: 'I pull the plug out and in again at once.', because: 'The others lose their connection without a warning. And the box needs about 30 seconds without power.' },
          { text: 'I change the password of the Wi-Fi.', because: 'Then every device would need the new password, and the fault would still be there.' },
        ],
      },
    ],
    practice: networkPractice, alone: networkAlone, again: networkAgain,
  },
];
