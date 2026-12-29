import { winOf, type FileContent, type Pc } from '@lumen/sim';
import { put } from '../build.ts';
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
