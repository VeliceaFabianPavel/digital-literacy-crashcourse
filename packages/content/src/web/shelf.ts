import type { FileShelf } from '@lumen/sim';
import { letter, pdf, photo } from '../build.ts';

const title = (text: string) => ({ kind: 'p' as const, style: 'title' as const, runs: [{ text }] });

/** The files that can be downloaded in the practice web, by the name that the pages use. */
export const SHELF: FileShelf = {
  'Collection form.pdf': pdf(letter(title('Swiftlane Parcels'), 'Collection form for companies', 'Company: ______________________', 'Number of parcels: ______', 'Date: ____ / ____ / ______', 'Give this form to the driver.')),
  'LP-40 manual.pdf': pdf(letter(title('LabelPro LP-40'), 'Manual, 24 pages', 'Page 1: Put in the label roll with the printed side up.', 'Page 2: Clean the roller once a month with a dry cloth.')),
  'LP-40_driver_setup.exe': { type: 'program', title: 'Super Driver Updater 2027', bad: true },
  'Stall plan.pdf': pdf(letter(title('Port Alder spring market'), 'Plan of the stalls, 8 May 2027', 'Stalls 1 to 12: harbour side', 'Stalls 13 to 30: Church Street')),
  'Market helper.exe': { type: 'program', title: 'Market Helper Toolbar', bad: true },
  'Rye loaf by M Okoro.jpg': photo('bread', 'Two rye loaves on a table'),
  'Wheat field by D Lund.jpg': photo('wheat', 'A wheat field in summer'),
  'Flour bags by Studio North.jpg': photo('flour', 'Bags of flour on a shelf'),
};
