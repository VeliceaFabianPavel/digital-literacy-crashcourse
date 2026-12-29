import { createFolder, find, writeFile } from './fs.ts';
import type { Pc, Snip } from './pc.ts';
import { closeWindow, winOf } from './windows.ts';

/* Screenshots. A picture of the practice screen is kept as the words that it shows and where they stand. */

const MARK = 'snip:';
const SHOTS = 'Screenshots';

export const snipImage = (snip: Snip): { type: 'image'; image: string; alt: string } => ({ type: 'image', image: MARK + JSON.stringify(snip), alt: `Screenshot of ${snip.title}` });
export const readSnip = (image: string): Snip | null => (image.startsWith(MARK) ? (JSON.parse(image.slice(MARK.length)) as Snip) : null);
export const snipText = (image: string): string => readSnip(image)?.items.map((i) => i.text).join(' ') ?? '';

export const shotName = (pc: Pc): string => `Screenshot ${pc.now.slice(0, 10)} ${pc.now.slice(11, 16).replace(':', '')}`;

/** Windows copies the picture and also saves it in Pictures > Screenshots. */
export function takeSnip(pc: Pc, snip: Snip): void {
  const w = winOf(pc, 'snip');
  if (!w) return;
  const folder = find(pc.fs, `Pictures/${SHOTS}`) ?? createFolder(pc.fs, 'pictures', pc.now, SHOTS);
  let name = shotName(pc);
  for (let n = 1; find(pc.fs, `Pictures/${SHOTS}/${name}.png`); n += 1) name = `${shotName(pc)} (${n})`;
  writeFile(pc.fs, folder.id, `${name}.png`, snipImage(snip), pc.now);
  Object.assign(w.data, { image: snip, choosing: false });
  w.state = 'normal';
  pc.clipboard = { kind: 'snip', snip };
}

export function stopSnip(pc: Pc): void {
  const w = winOf(pc, 'snip');
  if (!w) return;
  if (w.data.image) w.data.choosing = false;
  else closeWindow(pc, w.id);
}
