import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { DAYS } from '@lumen/content/days/info';
import { cvDoc, letterDoc } from '@lumen/content/real/office';
import { billsZip } from './bills.ts';
import { budgetFile, offerFile, ordersFile } from './excel.ts';
import { mentorHandbook } from './handbook.ts';
import { messyZip } from './messy.ts';
import { phishingPaper } from './paper.ts';
import { cheatSheet, wallSheet } from './sheets.ts';
import { wordOf } from './word.ts';

const out = new URL('../../apps/web/public/materials/', import.meta.url);

/** Every file that the course offers for download. */
export const files: Record<string, () => Promise<Uint8Array>> = {
  'messy-folder.zip': messyZip,
  'invoices-to-check.zip': billsZip,
  'letter-with-mistakes.docx': () => wordOf('Information for new customers', letterDoc()),
  'orders-april.xlsx': ordersFile,
  'offer-with-errors.xlsx': offerFile,
  'monthly-budget.xlsx': budgetFile,
  'my-cv.docx': () => wordOf('CV', cvDoc()),
  'phishing-examples.pdf': phishingPaper,
  'wall-sheet.pdf': wallSheet,
  'mentor-handbook.docx': mentorHandbook,
  ...Object.fromEntries(DAYS.map((d) => [`cheat-sheet-day-${d.n}.pdf`, cheatSheet(d.n)])),
};

export async function buildAll(): Promise<void> {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const [name, make] of Object.entries(files)) {
    const bytes = await make();
    writeFileSync(new URL(name, out), bytes);
    console.log(`${name}  ${Math.ceil(bytes.length / 1024)} KB`);
  }
}
