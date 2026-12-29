import { docText, type FsNode, type Pc } from '@lumen/sim';
import { COMPANY } from './company.ts';

/**
 * What the AI assistant of the practice PC can say. Every answer was written for this course.
 * It behaves like a real one in the ways that matter: it uses what he tells it, and it invents what he leaves out.
 */
export interface Ask {
  /** What he wrote now, and what he wrote before in the same chat. */
  text: string;
  all: string;
  /** The words inside the file that he attached. */
  file: string;
}
interface Topic { when: (ask: Ask) => boolean; say: (ask: Ask) => string }

export const PREPARED = 'I only have answers for the tasks of this course, and I do not have one for this. In a real assistant, this is a good moment to say more: what do you need, for whom, how long, and which facts belong in it?';

export const textInFile = (node: FsNode | undefined): string => {
  const c = node?.content;
  if (c?.type === 'doc' || c?.type === 'pdf') return docText(c.doc);
  if (c?.type === 'text') return c.text;
  if (c?.type === 'sheet') return c.book.sheets.flatMap((s) => Object.values(s.cells).map((x) => x.raw)).join(' ');
  return '';
};

const TIME = /\b(\d{1,2})[:.](\d{2})\b|\b(\d{1,2}) ?(pm|o'clock)\b/i;
const timeIn = (text: string): string | null => {
  const m = TIME.exec(text);
  if (!m) return null;
  if (m[1]) return `${m[1].padStart(2, '0')}:${m[2]}`;
  const hour = Number(m[3]);
  return `${hour < 12 ? hour + 12 : hour}:00`;
};
const dateIn = (text: string): string | null => {
  const m = /\b(\d{1,2})(?:st|nd|rd|th|\.)? (?:of )?(april|may)\b|\b(april|may) (\d{1,2})\b/i.exec(text);
  if (!m) return null;
  const month = (m[2] ?? m[3] ?? '').toLowerCase();
  return `${m[1] ?? m[4]} ${month === 'may' ? 'May' : 'April'}`;
};
const SHORT = /short|brief|sentence|small|simple|two|three|max/i;
const FRIENDLY = /friend|polite|kind|nice|soft|warm/i;
const sign = `Kind regards\n${COMPANY.name}`;

const TOPICS: Topic[] = [
  {
    // The formula for more money. It comes first, because a list of salaries may hang on the question.
    when: ({ text }) => /%|per ?cent|formula|raise/i.test(text),
    say: ({ all }) => {
      const percent = Number(/(\d+(?:[.,]\d+)?) ?(?:%|per ?cent)/i.exec(all)?.[1]?.replace(',', '.') ?? 5);
      const cell = /\b([A-Z][1-9]\d?)\b/.exec(all)?.[1] ?? 'B2';
      return `To add ${percent}% to a number in ${cell}, use this formula:\n\n=${cell}*${(1 + percent / 100).toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}\n\nWrite it in the first empty cell of the row and copy it down with the small square at the corner of the cell.`;
    },
  },
  {
    when: ({ text, all }) => /remind|overdue|not paid|unpaid|has(n't| not) paid/i.test(all) && !/wet|damaged/i.test(text),
    say: ({ all }) => {
      const no = /\b(?:invoice|no\.?|number)\D{0,12}(\d{3,5})\b/i.exec(all)?.[1] ?? '[invoice number]';
      const amount = /€ ?\d+(?:[.,]\d{2})?|\b\d+[.,]\d{2}(?= ?(?:€|euro))/i.exec(all)?.[0].replace(',', '.') ?? '[amount]';
      const due = dateIn(all) ?? '[date]';
      return FRIENDLY.test(all)
        ? `Dear customer,\n\nperhaps our invoice ${no} got lost on your desk. The amount of ${amount} was due on ${due}. Could you please have a look?\n\nIf you have already paid, please forget this message. If you have a question, just call us.\n\n${sign}`
        : `Dear customer,\n\ndespite the clear terms of payment, invoice ${no} (${amount}, due on ${due}) is still open. This is our final warning. If we do not receive the full amount immediately, we will take legal steps.\n\n${sign}`;
    },
  },
  {
    when: ({ all }) => /wet|damag|broken bag|complain|complaint/i.test(all),
    say: ({ all }) => {
      const bags = /\b(\d+|one|two|three|four|five) (?:of \w+ )?(?:\w+ )?(?:bags|sacks)/i.exec(all)?.[1] ?? 'the';
      const when = /today/i.test(all) ? 'today' : /tomorrow/i.test(all) ? 'tomorrow' : 'in the next 14 days';
      return `Dear customer,\n\nwe are very sorry that ${bags === 'the' ? 'the' : bags} bags of flour were wet. This should not happen.\n\nWe bring you new ones ${when}. You do not have to pay anything, and our driver takes the wet bags back.\n\n${sign}`;
    },
  },
  {
    when: ({ all, file }) => /gate|first day|new colleague|warehouse/i.test(`${all} ${file}`) && /simple|easy|plain|short|rewrite|sentence|translate/i.test(all),
    say: () => 'Your first day in the warehouse:\n\n1. Come at 07:00. Use the side gate.\n2. Tomas shows you where everything is.\n3. Wear shoes with a hard toe. We give you gloves.\n4. Never use the forklift. You need a licence for it.\n5. The break is at 10:00. The coffee is free.',
  },
  {
    when: ({ all, file }) => /mill lane/i.test(`${all} ${file}`),
    say: ({ all }) => (SHORT.test(all) || /list|point|summar/i.test(all)
      ? '- Kestrel moves on 3 May 2027. The new address is 8 Mill Lane, Eastholt.\n- On 3 and 4 May there is no delivery. Order before 28 April what you need in that week.\n- Phone number, email and prices stay the same.'
      : 'This is a letter from Kestrel Packaging, a company that produces packaging. In the letter, the company informs its customers about a number of upcoming changes. It begins with a friendly greeting and expresses gratitude for many years of good cooperation. It then goes on to explain that the company has grown considerably and therefore needs more space. Several practical points are addressed, which may be relevant to customers in different ways. The letter closes with thanks and the hope for further good cooperation. Would you like to know more about a certain part?'),
  },
  {
    when: ({ text }) => /\b(letter|text|file|document|attached)\b/i.test(text) && /summar|list|point|short|what changes/i.test(text),
    say: ({ file }) => (file ? 'I read the file, but I am not sure what you need from it. Say what matters to you, for example: "What changes for us as a customer? Three points."' : 'I do not see a text here. Attach the file, or paste the text into the box.'),
  },
  {
    when: ({ all }) => /clos|open(ing)? hours|open until|notice|door/i.test(all),
    say: ({ all }) => {
      // What he does not say, the assistant invents, and it does not sound less sure.
      const time = timeIn(all) ?? '16:00';
      const date = dateIn(all);
      const day = date ? `on ${/friday/i.test(all) ? 'Friday, ' : ''}${date}` : /friday/i.test(all) ? 'on Friday' : 'next week';
      const why = /stock|count|inventor/i.test(all) ? 'because we count our stock' : 'because of a staff event';
      return SHORT.test(all)
        ? `Dear customers,\n${day} we close at ${time}, ${why}.\nThank you for your understanding.`
        : `Dear valued customers,\nwe would like to take this opportunity to inform you that, due to internal organisational reasons, our opening hours will be subject to a temporary change. Please note that ${day} we will be closing our doors at ${time}, ${why}. We sincerely apologise for any inconvenience that this may cause, and we kindly ask you to take this into consideration when planning your visit. We look forward to welcoming you again during our regular opening hours and thank you very much for your loyalty and understanding.`;
    },
  },
  { when: ({ text }) => /^(hi|hello|hey|good morning)\b/i.test(text.trim()) && text.length < 30, say: () => 'Hello. What can I write, shorten or explain for you?' },
  { when: ({ text }) => /are you (a )?(real|human|person)|who are you|what are you/i.test(text), say: () => 'I am a practice assistant with prepared answers. I am not a person, and no real AI stands behind me. A real AI is a program that writes the words that are likely to come next. It does not know if they are true.' },
];

/** The answer to the last question in the chat. */
export function assistantAnswer(pc: Pc): string {
  const mine = pc.assistant.turns.filter((t) => t.who === 'me');
  const last = mine.at(-1);
  const file = mine.map((t) => textInFile(t.file ? pc.fs.nodes[t.file] : undefined)).join('\n').trim();
  const now: Ask = { text: last?.text ?? '', all: mine.map((t) => t.text).join('\n'), file };
  return TOPICS.find((t) => t.when(now))?.say(now) ?? PREPARED;
}
