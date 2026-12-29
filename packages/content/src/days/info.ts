import type { Day } from '../types.ts';

/** The title and goal of each day, and the lines of its printed cheat sheet. */
export const DAYS: Day[] = [
  {
    n: 1,
    title: 'The PC and files',
    goal: 'You find, name, move and bring back files, and you work with two windows.',
    sheet: [
      { heading: 'Two windows', lines: ['Windows key + left or right arrow: the window takes half of the screen', 'Alt + Tab: go to the window you used before', 'The small line at the top right hides a window. Its icon at the bottom brings it back'] },
      { heading: 'Files', lines: ['F2: change the name', 'Ctrl + X, then Ctrl + V: move', 'Ctrl + C, then Ctrl + V: copy', 'Ctrl + Z: take back the last step', 'Good name: who, what, year-month. Northmill invoice 2027-04'] },
      { heading: 'Find', lines: ['Open a big folder such as Documents, then type one word in the search box at the top right', 'Click "Date modified" to put the newest file at the top'] },
      { heading: 'Get it back', lines: ['Open the Recycle Bin on the desktop, click the file, click Restore'] },
      { heading: 'Zip and USB', lines: ['Unpack: right mouse button on the zip, "Extract All..."', 'Pack: select the files, right mouse button, "Compress to...", "ZIP File"', 'USB stick: arrow near the clock, stick, Eject. Then pull'] },
    ],
  },
  {
    n: 2,
    title: 'Search and check',
    goal: 'You find things online, decide what is true, download safely and use a public service.',
    sheet: [
      { heading: 'Browser', lines: ['Ctrl + T: new tab', 'Ctrl + click on a link: opens it in a new tab', 'Arrow at the top left: one page back', 'Star or Ctrl + D: save the page'] },
      { heading: 'Search', lines: ['Two or three words that must be on the page: company, thing, detail', '"E-27": exactly this', '-whiskey: without this word', '"Sponsored" means advert. Go past it'] },
      { heading: 'Can I trust it?', lines: ['Who wrote it? When? How do they know?', 'AI answer: open the source and compare the exact line', 'Important? Find a second page that did not copy the first'] },
      { heading: 'Cookies and downloads', lines: ['Take only the necessary cookies. Block notifications and location', 'A form or a manual is a PDF. A file that ends with .exe is a program', 'Take files from the company that made the thing'] },
      { heading: 'Forms', lines: ['Only fields with a star must be filled in', 'Read it once more, send it, write down the number'] },
    ],
  },
  {
    n: 3,
    title: 'Write, meet, share',
    goal: 'You answer emails in the right tone, take part in a video meeting and share a file with the right people.',
    sheet: [
      { heading: 'Email', lines: ['Paper clip first, then the text, then look, then send', 'Subject: three words that say what is inside', 'Greeting, one clear sentence, "Kind regards" and your name'] },
      { heading: 'Who gets it', lines: ['To: must do something. Cc: only needs to know. Bcc: hidden from the others', 'Reply: one person. Reply all: everybody. Do they all need it?'] },
      { heading: 'Tidy', lines: ['Open: inbox. Done: archive. Not needed: delete', 'Search: a name or one word from the text'] },
      { heading: 'Tone', lines: ['Angry message: wait two minutes. Then: sorry, what happens now, when', 'Mistakes of one person: in private. No CAPITAL LETTERS'] },
      { heading: 'Video meeting', lines: ['Microphone off when you do not speak', 'Share one window, not the entire screen. Leave with the red button'] },
      { heading: 'Share a file', lines: ['Who can open it? "Only people you choose"', 'What may they do? View means read, edit means change'] },
    ],
  },
  {
    n: 4,
    title: 'Documents and spreadsheets',
    goal: 'You write a clear letter and a CV, and you let a spreadsheet calculate, sort and draw.',
    sheet: [
      { heading: 'Documents', lines: ['Heading: click into the line, choose the style Heading 1', 'Red line: right mouse button on the word. Names and numbers you check yourself', 'Ctrl + Enter: new page', 'File, Export, "Create PDF/XPS": a PDF for reading and printing', 'File, Info, "Version History": go back to an older text'] },
      { heading: 'Formulas', lines: ['=B2*C2: B2 times C2', '=SUM(D2:D6): add up from D2 to D6', 'Small square at the corner of the cell, double-click: copy the formula down', 'F4: B1 becomes $B$1 and stays fixed'] },
      { heading: 'Errors', lines: ['#VALUE!: a word where a number should be', '#DIV/0!: divided by an empty cell', '#NAME?: typing mistake in the formula', '#####: the column is too narrow'] },
      { heading: 'Lists and charts', lines: ['Sort: click one cell in the list first', 'Filter: Ctrl + Shift + L. Rows are hidden, not deleted', 'Columns compare, a line shows time, a pie shows parts of a whole'] },
    ],
  },
  {
    n: 5,
    title: 'Safety',
    goal: 'You protect your accounts, recognise fraud, and know what to do when something went wrong.',
    sheet: [
      { heading: 'Passwords', lines: ['Every account has its own password. The password manager makes it and remembers it', 'Three words that do not belong together: long is strong', 'Two-step sign-in first for your email. Never tell anybody a code'] },
      { heading: 'Is this email real?', lines: ['Address of the sender, behind the name', 'Rest the pointer on the link: the owner is directly before the first single slash', 'Hurry, fear, secret: stop and check on another way'] },
      { heading: 'Red screen', lines: ['Esc, then close the tab. Or Alt + F4', 'Never call the number. Microsoft does not call you', 'Windows Security, Virus & threat protection, Quick scan'] },
      { heading: 'After a mistake', lines: ['Password: change it on the real website, sign out strange devices', 'Card: call the bank, block the card. Number of my bank: ______________', 'Tell somebody at once'] },
      { heading: 'Every day', lines: ['Windows key + L when you stand up', 'Settings, Windows Update: install and restart, for example at lunch'] },
    ],
  },
  {
    n: 6,
    title: 'AI tools and copyright',
    goal: 'You let an AI help with a text, check what it says, and use pictures that you may use.',
    sheet: [
      { heading: 'Ask an AI', lines: ['What, for whom, how long, and the facts', 'Not good yet? Same chat: "shorter", "more friendly"', 'What you do not tell it, it invents'] },
      { heading: 'Check the answer', lines: ['Numbers, names, dates: compare with the source', 'Health, law, money: ask a person', 'Sums: a spreadsheet, not an AI'] },
      { heading: 'Never tell an AI', lines: ['Passwords, codes, card numbers', 'Names, addresses, health and pay of other people', '"A customer" is enough. Put the name in at the end'] },
      { heading: 'Pictures', lines: ['No licence: ask first', 'BY: name the maker. NC: not for business. ND: do not change it. CC0: no conditions', 'Line under it: picture, maker, licence'] },
      { heading: 'Rules in Mail', lines: ['When ..., then ...', 'Try it with three messages in your head', 'Move first. Delete only when you are sure'] },
    ],
  },
  {
    n: 7,
    title: 'Fixing problems, comfort, and the final assessment',
    goal: 'You fix the usual faults yourself, make the PC comfortable for you, and work one whole morning alone.',
    sheet: [
      { heading: 'A program hangs', lines: ['Wait one minute. Do not click twenty times', 'Ctrl + Shift + Esc, or right mouse button on Start: Task Manager, click the program, "End task"', 'Nothing helps: save everything, then Start, Power, Restart'] },
      { heading: 'Nothing is printed', lines: ['Look at the printer: power, paper, light', 'Settings, Bluetooth & devices, Printers & scanners: open the print queue', 'Is it the right printer? Click Print only once'] },
      { heading: 'No internet', lines: ['Only me, or everybody? Look at the phone', 'Only me: signs near the clock. Airplane mode off, right network', 'Everybody: Wi-Fi box off, 30 seconds, on, wait some minutes. Tell the others first'] },
      { heading: 'Comfort', lines: ['Every 20 minutes: look at something far away for 20 seconds', 'Settings, Accessibility, Text size. In the evening: Night light', 'Settings, System, Power & battery: screen off after 3 minutes'] },
      { heading: 'Ask for help', lines: ['What I wanted, what happened, what I tried', 'Windows key + Shift + S: picture of the message. Ctrl + V puts it into the email', 'First look at what else is in the picture'] },
    ],
  },
];

/** The one page for the wall beside his desk. */
export const WALL: Day['sheet'] = [
  { heading: 'Something is wrong', lines: ['Ctrl + Z: take back the last step', 'Esc: close what you did not want to open', 'Recycle Bin: click the file, Restore'] },
  { heading: 'Every day', lines: ['Ctrl + C: copy', 'Ctrl + V: paste', 'Ctrl + S: save', 'Alt + Tab: the window from before', 'Windows key + arrow: window left or right', 'Windows key + L: lock the PC'] },
  { heading: 'Before I send', lines: ['Right person? Is the file there?', 'Read it once more'] },
  { heading: 'Before I click', lines: ['Who sent it? Look behind the name', 'Where does the link go?', 'Hurry, fear or secret: stop, and ask on another way'] },
  { heading: 'It does not work', lines: ['Program hangs: Ctrl + Shift + Esc, End task', 'Printer: power, paper, print queue', 'Internet: look at the phone. Then box off, 30 seconds, on', 'Still broken: save, restart the PC'] },
  { heading: 'I clicked on fraud', lines: ['Password: change it on the real website', 'Card: call the bank at once', 'Tell somebody. It happens to everybody'] },
];
/** Lines to fill in by hand on that page. */
export const WALL_NUMBERS = ['My bank', 'Internet company', 'IT help at work', 'My mentor'];
