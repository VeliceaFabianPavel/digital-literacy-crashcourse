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
];
