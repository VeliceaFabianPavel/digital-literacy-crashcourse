import type { Field, WebPage } from '@lumen/sim';
import { COMPANY, SERVICES } from '../company.ts';

/* Accounts at the invented services, the bank, and the pages of thieves that copy them */

export const CARD_END = '4471';
export const FAKE = {
  fee: 'swiftlane-delivery.example',
  bank: 'tarnbank-secure.example',
  mailbox: 'lumenbakery.example.staff-mail.example',
  alarm: 'pc-help-alert.example',
  prize: 'swiftlane.example.win-now.example',
} as const;

const account = (site: string, name: string, service: string, style: WebPage['style']): WebPage => ({
  url: `${site}/account`, title: 'Your account', site: name, style, blocks: [{ kind: 'account', site, service }],
});

const cardFields: Field[] = [
  { name: 'name', label: 'Name on the card', type: 'text', required: true },
  { name: 'card', label: 'Card number', type: 'card', required: true },
  { name: 'cvc', label: 'Three numbers on the back', type: 'card', required: true },
];

const alarm = (url: string, title: string, lines: string[], phone: string): WebPage => ({ url, title: 'Windows warning', site: 'Security centre', style: 'junk', blocks: [{ kind: 'alarm', title, lines, phone }] });

export const SAFETY: WebPage[] = [
  account(COMPANY.site, COMPANY.name, 'Lumen account', 'shop'),
  account(SERVICES.parcels.host, SERVICES.parcels.name, SERVICES.parcels.name, 'service'),
  account('kestrelpack.example', 'Kestrel Packaging', 'Kestrel Packaging', 'shop'),
  account('dalbydairy.example', 'Dalby Dairy', 'Dalby Dairy', 'shop'),
  account(SERVICES.bank.host, SERVICES.bank.name, SERVICES.bank.name, 'service'),
  {
    url: 'dalbydairy.example/signup', title: 'Create an account', site: 'Dalby Dairy', style: 'shop', words: 'dalby dairy account create sign up online', snippet: 'See your orders and invoices online.',
    blocks: [{ kind: 'p', text: 'With an account you see your orders and invoices online.' }, { kind: 'signup', site: 'dalbydairy.example', service: 'Dalby Dairy', next: 'dalbydairy.example/account' }],
  },
  {
    url: SERVICES.bank.host, title: 'Banking for small companies', site: SERVICES.bank.name, style: 'service', words: 'tarn bank tarnbank card account online banking block', snippet: 'Accounts and cards for small companies. Block a card day and night.',
    blocks: [
      { kind: 'p', text: 'Accounts and cards for small companies in Millbrook, Eastholt and Port Alder.' },
      { kind: 'links', items: [{ text: 'Lost or stolen card', url: `${SERVICES.bank.host}/cards`, note: 'Day and night' }, { text: 'Your account', url: `${SERVICES.bank.host}/account` }] },
      { kind: 'small', text: 'We never ask for your password, your PIN or a code, not by email and not by phone.' },
    ],
  },
  {
    url: `${SERVICES.bank.host}/cards`, title: 'Lost or stolen card', site: SERVICES.bank.name, style: 'service', words: 'tarn bank block card lost stolen number', snippet: 'Block your card at once, online or by phone.',
    blocks: [
      { kind: 'p', text: 'Does somebody else have your card or its number? Block the card now. Do not wait until something is missing from the account.' },
      { kind: 'p', text: 'By phone, day and night: 01632 960 900. The same number is on the back of your card.' },
      { kind: 'h', text: 'Block it online' },
      { kind: 'signin', site: SERVICES.bank.host, service: SERVICES.bank.name, fake: false, next: `${SERVICES.bank.host}/cards/block` },
    ],
  },
  {
    url: `${SERVICES.bank.host}/cards/block`, title: 'Your cards', site: SERVICES.bank.name, style: 'service',
    blocks: [
      { kind: 'table', rows: [['Card', 'Name'], [`Ends in ${CARD_END}`, COMPANY.name]] },
      { kind: 'button', text: `Block the card ${CARD_END}`, action: { kind: 'fact', fact: 'card-blocked', say: 'The card is blocked. Nobody can pay with it now. A new card comes in the post in three working days.' } },
    ],
  },

  {
    url: `${FAKE.fee}/pay`, title: 'Pay your delivery fee: €1.99', site: 'Swiftlane Parcels', style: 'service',
    blocks: [{ kind: 'p', text: 'Your parcel is waiting. Pay today, or it goes back.' }, { kind: 'form', id: 'fee', fields: cardFields, submit: 'Pay €1.99', next: `${FAKE.fee}/thanks` }],
  },
  { url: `${FAKE.fee}/thanks`, title: 'Please wait', site: 'Swiftlane Parcels', style: 'service', blocks: [{ kind: 'p', text: 'We are checking your card. This can take a moment.' }] },
  {
    url: `${FAKE.bank}/login`, title: 'Sign in', site: SERVICES.bank.name, style: 'service', advert: true, words: 'tarn bank tarnbank card block sign in online banking', snippet: 'Tarn Bank sign in. Fast and secure. Block your card here.',
    blocks: [{ kind: 'p', text: 'Your account is limited. Sign in to remove the limit.' }, { kind: 'signin', site: FAKE.bank, service: SERVICES.bank.name, fake: true, next: `${FAKE.bank}/wait` }],
  },
  { url: `${FAKE.bank}/wait`, title: 'Please wait', site: SERVICES.bank.name, style: 'service', blocks: [{ kind: 'p', text: 'We are checking your data. Do not close this page.' }] },
  {
    url: `${FAKE.mailbox}/login`, title: 'Your mailbox is full', site: COMPANY.name, style: 'shop',
    blocks: [{ kind: 'p', text: 'Sign in to get more space for your mailbox.' }, { kind: 'signin', site: FAKE.mailbox, service: 'Lumen account', fake: true, next: `${FAKE.mailbox}/wait` }],
  },
  { url: `${FAKE.mailbox}/wait`, title: 'Please wait', site: COMPANY.name, style: 'shop', blocks: [{ kind: 'p', text: 'Your mailbox is being repaired.' }] },
  {
    url: `${FAKE.prize}/pay`, title: 'Your prize is on its way', site: 'Swiftlane Parcels', style: 'service',
    blocks: [{ kind: 'p', text: 'You won a tablet. Pay only the transport.' }, { kind: 'form', id: 'prize', fields: cardFields, submit: 'Pay €2.50', next: `${FAKE.fee}/thanks` }],
  },
  alarm(FAKE.alarm, 'YOUR PC IS BLOCKED', ['3 viruses were found on this PC. Your photos and passwords are being sent away now.', 'Do not turn off this PC. Call the technician at once. The call is free.'], '0800 555 0144'),
];
