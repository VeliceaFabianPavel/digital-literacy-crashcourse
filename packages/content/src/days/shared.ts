import { winOf, type FileContent, type Pc } from '@lumen/sim';
import { put } from '../build.ts';
import { PEOPLE } from '../company.ts';
import { at, click, explorerAt, inFront } from '../steps.ts';

/* What several days use in the same way */

export type Files = [path: string, content: FileContent, modified?: string][];
export const putAll = (pc: Pc, files: Files): void => {
  for (const [path, content, modified] of files) put(pc, path, content, modified);
};

export const openExplorer = click('task:explorer', 'Click the yellow folder at the bottom. It opens File Explorer.', inFront('explorer'));
export const openFolder = (name: string) => click(`nav:${name}`, `On the left, click ${name}.`, explorerAt(name));
export const openBrowser = click('task:browser', 'Click the globe at the bottom. It opens the browser.', inFront('browser'));
export const openMail = click('task:mail', 'Click the envelope at the bottom. It opens Mail.', inFront('mail'));
export const openChat = click('task:chat', 'Click the two speech bubbles at the bottom. They open Team chat.', inFront('chat'));

/** A time on the day of the task. */
export const today = (pc: Pc, time: string): string => `${pc.now.slice(0, 10)}T${time}:00`;

/** The groups and people in Team chat. */
export const chatStart = (pc: Pc): void => {
  pc.chat.channels = [
    { id: 'all', name: 'Everyone', people: Object.values(PEOPLE).map((p) => p.name), unread: false, lines: [{ id: 'a1', who: 'Ruth Lindqvist', text: 'Good morning. The heating is repaired.', at: today(pc, '08:02') }] },
    { id: 'hall', name: 'Warehouse', people: ['Tomas Reiter', 'Owen Blythe'], unread: false, lines: [{ id: 'h1', who: 'Tomas Reiter', text: 'gate 2 stays closed today', at: today(pc, '07:31') }] },
    ...Object.values(PEOPLE).map((p, i) => ({ id: `p${i}`, name: p.name, people: [p.name], unread: false, lines: [] })),
  ];
};

export const savedText = (pc: Pc, path: string): string => {
  const content = at(pc, path)?.content;
  return content?.type === 'text' ? content.text : '';
};

/** Two tests for an answer that he writes into a text file: is it right, and is it saved? */
export const answerIn = (pc: Pc, path: string, right: (text: string) => boolean, why: string): [boolean, string][] => {
  const typed = winOf(pc, 'notepad')?.data.text ?? '';
  const saved = savedText(pc, path);
  return [
    [right(typed) || right(saved), why],
    [right(saved), 'The answer is right, but the note is not saved. The dot or star next to its name shows that. Press Ctrl+S.'],
  ];
};
