import type { RealTask } from '../types.ts';
import { checkFolder } from './folder.ts';

/** Work on his own PC, with files that he downloads and brings back. */
export const REAL_TASKS: RealTask[] = [
  {
    id: 'real-snap',
    day: 1,
    title: 'Put two windows side by side on your PC',
    minutes: 3,
    competences: ['5.2'],
    skills: ['side-by-side'],
    why: 'From now on, keep this course in the left half and your work in the right half.',
    steps: [
      'Open File Explorer: hold the Windows key and press E.',
      'Hold the Windows key and press the right arrow. The window goes to the right half.',
      'Windows shows your other windows on the left. Click this course.',
    ],
    confirm: ['I see this course on the left and File Explorer on the right.', 'I hid File Explorer with the small line and brought it back from the taskbar.'],
  },
  {
    id: 'real-folder',
    day: 1,
    title: 'Sort a messy folder',
    minutes: 14,
    competences: ['1.3', '2.2', '3.1'],
    skills: ['name-files', 'move-files', 'zip'],
    why: 'Forty files from the old office PC. Nobody can find anything in them. After this, everybody can.',
    file: 'messy-folder.zip',
    steps: [
      'Download the zip file. It goes to your Downloads folder.',
      'Click it with the right mouse button and choose "Extract All...". Work in the new folder.',
      'Make four folders in it: Invoices, Orders, Letters, Photos.',
      'Move every file into the right folder. When the name does not help, open the file and look.',
      'Five invoices have bad names: scan0051, scan0052, scan0053, Document1 and download (4). Give them names with the sender and the month, such as "Northmill invoice 2027-03".',
      'Select the four folders, click them with the right mouse button and choose "Compress to...", then "ZIP File".',
      'Bring the new zip here.',
    ],
    check: { accept: 'zip', run: checkFolder },
  },
  {
    id: 'real-find',
    day: 1,
    title: 'Delete a file and bring it back',
    minutes: 3,
    competences: ['1.1', '1.3', '5.1'],
    skills: ['get-back', 'find-files'],
    why: 'When you have done this once on your own PC, a deleted file will not scare you again.',
    steps: [
      'In the messy folder, delete the file "x". Use a file that you do not need.',
      'Press Ctrl and Z. The file is back.',
      'Delete it again. This time open the Recycle Bin on your desktop and restore the file from there.',
      'In File Explorer, search for "forklift". Find the note from Tomas.',
    ],
    confirm: ['The file "x" is back in its folder.', 'I know on which day the forklift service is.'],
  },
];

export const realById = (id: string): RealTask | undefined => REAL_TASKS.find((r) => r.id === id);
