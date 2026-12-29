import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { DAYS } from '@lumen/content/days/info';
import { cvDoc, letterDoc } from '@lumen/content/real/office';
import { ordersFile } from './excel.ts';
import { messyZip } from './messy.ts';
import { cheatSheet } from './sheets.ts';
import { wordOf } from './word.ts';

const out = new URL('../../apps/web/public/materials/', import.meta.url);

export async function buildAll(): Promise<void> {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const files: Record<string, () => Promise<Uint8Array>> = {
    'messy-folder.zip': messyZip,
    'letter-with-mistakes.docx': () => wordOf('Information for new customers', letterDoc()),
    'orders-april.xlsx': ordersFile,
    'my-cv.docx': () => wordOf('CV', cvDoc()),
    ...Object.fromEntries(DAYS.map((d) => [`cheat-sheet-day-${d.n}.pdf`, cheatSheet(d.n)])),
  };
  for (const [name, make] of Object.entries(files)) {
    const bytes = await make();
    writeFileSync(new URL(name, out), bytes);
    console.log(`${name}  ${Math.ceil(bytes.length / 1024)} KB`);
  }
}
