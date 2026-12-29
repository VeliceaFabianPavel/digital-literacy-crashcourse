import { COMPANY, IT_HELP, PEOPLE, SERVICES, SUPPLIERS } from '../company.ts';

/** Messages to print. All companies and addresses are invented. */
export interface PaperMessage {
  kind: 'Email' | 'Text message' | 'Paper on the car' | 'Chat message';
  from: string;
  /** The address or number behind the name. */
  address: string;
  subject?: string;
  text: string[];
  /** What the link says, and where it goes. */
  link?: { shows: string; goes: string };
  real: boolean;
  /** For the page with the answers. */
  signs: string[];
}

export const PAPER: PaperMessage[] = [
  {
    kind: 'Email', from: SERVICES.bank.name, address: 'safety@tarnbank-check.example', subject: 'Your card stops working tonight',
    text: ['Dear customer,', 'we have a new system. Please confirm your card until 23:59 today. After that time your card is blocked.'],
    link: { shows: 'tarnbank.example', goes: 'tarnbank.example.confirm-card.example/login' }, real: false,
    signs: ['The address behind the name is not tarnbank.example.', 'The link shows the bank, but it goes to confirm-card.example. The owner stands directly before the first single slash.', 'Hurry: tonight. Fear: your card is blocked.'],
  },
  {
    kind: 'Text message', from: 'Number that you do not know', address: '07700 900 318',
    text: ['Hi mum, my phone fell into the water. This is my new number, delete the old one. I have to pay a bill today and cannot get into my bank. Can you help me?'], real: false,
    signs: ['A new number, and a request for money soon after.', 'Call the old number. Or ask something that only your child knows.'],
  },
  {
    kind: 'Email', from: IT_HELP.name, address: IT_HELP.address, subject: 'Saturday: no shared files from 08:00 to 10:00',
    text: ['Good morning,', 'on Saturday we repair the shared folder. From 08:00 to 10:00 you cannot open the files in it. You do not have to do anything.', 'Kind regards', 'Millbrook IT Help'], real: true,
    signs: ['The address is the one that we know.', 'There is no link, no file, no password and no money.', 'It asks you for nothing. This one is real.'],
  },
  {
    kind: 'Email', from: SUPPLIERS.northmill.name, address: 'accounts@northmi11.example', subject: 'Invoice N-2340: new bank account',
    text: ['Dear Priya,', 'our bank account has changed. Please pay invoice N-2340 to the new account in the PDF. The old account is closed.', 'Accounts, Northmill Flour Co.'], real: false,
    signs: ['Look at the address letter by letter: northmi11 has two number ones where two letters L should be.', 'A new bank account by email: always call the company first. Use the number that you have from before, not one from this email.'],
  },
  {
    kind: 'Paper on the car', from: 'Millbrook Parking', address: 'parking-pay-millbrook.example',
    text: ['Your car stands in the wrong place.', 'Pay €25 in the next 24 hours, later it is €90.', 'Scan the code with your phone and pay with your card.'], real: false,
    signs: ['A square code is a link that you cannot read. Your phone shows the address before it opens it. Look at it.', 'Hurry again: 24 hours.', 'Open the website of the town yourself and look there, or call them.'],
  },
  {
    kind: 'Email', from: PEOPLE.ruth.name, address: 'ruth.lindqvist.office@post.example', subject: 'Are you at your desk?',
    text: ['I am in a meeting and cannot talk. I need four gift cards for customers, €50 each. Buy them now and send me the codes. You get the money back today. Please tell nobody, it is a surprise.', 'Ruth'], real: false,
    signs: ['The name is the owner of the company, but the address is a private one.', 'Gift cards, a secret, and no time to talk. No boss works like this.', `Go to Ruth, or call the office: ${COMPANY.phone}.`],
  },
  {
    kind: 'Chat message', from: 'Nadia, Work Team', address: 'Number that you do not know',
    text: ['Hello! We saw your CV. You can earn €300 a day from home. You only click "like" on videos. No interview. To begin, you pay €40 for the training. You get it back with your first money.'], real: false,
    signs: ['Real work never begins with you paying.', 'Much money for almost nothing, and no interview.', 'Which company? There is no name and no address that you can check.'],
  },
  {
    kind: 'Text message', from: 'Lumen', address: 'The same place in your phone where all codes from Lumen arrive',
    text: ['482 913 is your code to sign in. We never ask you for this code.'], real: true,
    signs: ['The message is real. But did you try to sign in just now?', 'Yes: type the code on the website.', 'No: somebody has your password and needs only this code. Tell the code to nobody, and change your password on the real website.'],
  },
];
