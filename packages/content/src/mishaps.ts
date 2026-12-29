import type { Pc } from '@lumen/sim';
import type { Mishap } from './types.ts';

/** Accidents that can happen in any task. The practice PC writes them down as facts. */
const SAY: Record<string, string> = {
  'deleted-forever': 'The file is gone for good. "Delete" sends a file to the Recycle Bin first. When you empty the bin, or delete a file inside it, Windows cannot bring it back.',
  'extension-changed': 'You changed the letters after the dot. Windows uses them to choose the app that opens the file, so the file may not open now.',
  'replaced-file': 'A file with the same name was already there. You chose "Replace", so the old file is gone.',
  'usb-damaged': 'You pulled the stick out while Windows was still writing. The file on it is damaged and cannot be opened. First click the arrow near the clock, then the stick, then "Eject".',
  'discarded-changes': 'You closed the window with "Don\'t save". Everything that you changed since the last save is gone.',
  'lost-work': 'Something in this program was not saved, and now it is gone. Before you restart the PC or end a program that still works, save with Ctrl+S.',
  'ran-bad-program': 'You started a program that came from a stranger. On a real PC it could now read your files and your passwords. Run a program only when you know who made it and why you need it.',
};

export const COMMON_MISHAPS: Mishap[] = Object.entries(SAY).map(([fact, say]) => ({ when: (pc: Pc) => pc.facts.includes(fact), say }));
