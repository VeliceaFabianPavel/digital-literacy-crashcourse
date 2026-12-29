import type { Term } from './types.ts';

/** Meanings in plain words. Lessons link to them with [[word]]. */
export const TERMS: Record<string, Term> = {
  window: { word: 'Window', meaning: 'A frame on the screen with one app or one file in it. You can have many windows open at the same time.' },
  taskbar: { word: 'Taskbar', meaning: 'The bar at the bottom of the screen. It shows your apps, the open windows and the clock.' },
  folder: { word: 'Folder', meaning: 'A place with a name where you keep files that belong together. A folder can have more folders inside.' },
  'file extension': { word: 'File extension', meaning: 'The letters after the last dot in a file name, such as .pdf or .docx. They tell Windows which app opens the file.' },
  'recycle bin': { word: 'Recycle Bin', meaning: 'The place where deleted files wait. You can take them out again until the bin is emptied.' },
  'zip file': { word: 'Zip file', meaning: 'One file with other files packed inside. Take the files out ("extract") before you work with them.' },
  'usb stick': { word: 'USB stick', meaning: 'A small memory that you plug into a PC to carry files. Also called a USB drive or memory stick.' },
};

export const termKey = (word: string): string => word.toLowerCase();
