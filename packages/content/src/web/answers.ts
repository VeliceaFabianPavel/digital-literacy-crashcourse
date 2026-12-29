/** Answers of the search page's AI. All of them were written for the course, and some of them are wrong on purpose. */
export interface AiAnswer {
  /** Every one of these word starts must be in the question. */
  when: string[];
  text: string;
  /** Addresses of pages in the practice web. */
  sources: string[];
}

export const ANSWERS: AiAnswer[] = [
  { when: ['date', 'spreadsheet'], text: 'To put the date of today into a cell, type =TODAY() and press Enter. The date appears at once.', sources: ['sheethelp.example/keys'] },
  { when: ['swiftlane', 'saturday'], text: 'Swiftlane Parcels collects from companies on Saturdays until 19:00. You can book a collection online or by phone.', sources: ['swiftlane.example/collection'] },
  { when: ['liftwell', 'lt-20'], text: 'The Liftwell LT-20 pallet truck needs about 4 hours to charge. Switch the truck off before you plug it in.', sources: ['liftwell.example/lt-20'] },
  { when: ['liftwell', 'charg'], text: 'Liftwell pallet trucks need about 4 hours to charge. Switch the truck off before you plug it in.', sources: ['liftwell.example/lt-20', 'liftwell.example/lt-10'] },
  { when: ['dalby', 'pay'], text: 'Dalby Dairy invoices must be paid within 30 days. After that, a late fee is added.', sources: ['dalbydairy.example/terms'] },
  { when: ['dalby', 'invoice'], text: 'Dalby Dairy invoices must be paid within 30 days. After that, a late fee is added.', sources: ['dalbydairy.example/terms'] },
  { when: ['eastholt', 'market'], text: 'The Eastholt market is open on Thursdays from 08:00 to 13:00 on Mill Square.', sources: ['eastholt.example/market'] },
];

export function answerFor(query: string): AiAnswer | undefined {
  const words = query.toLowerCase().split(/[^\p{L}\p{N}-]+/u);
  return ANSWERS.find((a) => a.when.every((start) => words.some((w) => w.startsWith(start))));
}
