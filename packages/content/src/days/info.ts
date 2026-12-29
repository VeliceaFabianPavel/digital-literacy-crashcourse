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
];
