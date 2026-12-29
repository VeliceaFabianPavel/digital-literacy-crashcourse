import type { Person } from '@lumen/sim';

/** Every name, price, date and address in the course comes from here, so that they agree everywhere. */

export const COMPANY = {
  name: 'Lumen Bakery Supplies',
  address: '14 Canal Yard, Millbrook',
  phone: '01632 960 144',
  site: 'lumenbakery.example',
  email: 'office@lumenbakery.example',
} as const;

const at = (name: string, box: string, host: string = COMPANY.site): Person => ({ name, address: `${box}@${host}` });

/** The learner's own work account. */
export const ME: Person = { name: 'Office', address: COMPANY.email };

export const PEOPLE = {
  ines: at('Ines Calder', 'ines'),
  tomas: at('Tomas Reiter', 'tomas'),
  priya: at('Priya Nair', 'priya'),
  owen: at('Owen Blythe', 'owen'),
  ruth: at('Ruth Lindqvist', 'ruth'),
} as const;
export type Colleague = keyof typeof PEOPLE;

export const ROLES: Record<Colleague, string> = {
  ines: 'Office manager',
  tomas: 'Warehouse',
  priya: 'Accounts',
  owen: 'Sales and deliveries',
  ruth: 'Owner',
};

export const CUSTOMERS = {
  brightwater: { ...at('Brightwater Café', 'orders', 'brightwatercafe.example'), town: 'Millbrook', contact: 'Hana Osei' },
  fennel: { ...at('Fennel & Rye', 'kitchen', 'fennelandrye.example'), town: 'Millbrook', contact: 'Callum Dray' },
  corner: { ...at('Corner Loaf', 'hello', 'cornerloaf.example'), town: 'Eastholt', contact: 'Marta Vidal' },
  harbour: { ...at('Harbour Street Bakery', 'office', 'harbourstreet.example'), town: 'Port Alder', contact: 'Jon Teale' },
  station: { ...at('Old Station Kitchen', 'bookings', 'oldstation.example'), town: 'Eastholt', contact: 'Sofia Brandt' },
} as const;

/** Smaller customers, for lists that need many names. */
export const SMALL_CUSTOMERS = [
  { name: 'Mill Lane Tea Room', town: 'Eastholt' },
  { name: 'Bridge Café', town: 'Millbrook' },
  { name: 'The Green Oven', town: 'Port Alder' },
  { name: 'Rowan Street Deli', town: 'Eastholt' },
  { name: 'Sunday Pancakes', town: 'Millbrook' },
  { name: 'Hill Farm Shop', town: 'Eastholt' },
  { name: 'Quay Coffee', town: 'Port Alder' },
] as const;

/** People who apply for work. */
export const APPLICANTS = {
  lena: { name: 'Lena Marsh', address: 'lena.marsh@post.example' },
  karim: { name: 'Karim Doyle', address: 'karim.doyle@post.example' },
} as const;

export const SUPPLIERS = {
  northmill: at('Northmill Flour Co.', 'accounts', 'northmill.example'),
  kestrel: at('Kestrel Packaging', 'invoices', 'kestrelpack.example'),
  dalby: at('Dalby Dairy', 'office', 'dalbydairy.example'),
} as const;

/** The people who repair the PCs of the company. */
export const IT_HELP = at('Millbrook IT Help', 'help', 'millbrookit.example');

export const SERVICES = {
  bank: { name: 'Tarn Bank', host: 'tarnbank.example' },
  parcels: { name: 'Swiftlane Parcels', host: 'swiftlane.example' },
} as const;

/** Sales prices in euros. */
export const PRODUCTS = {
  bread: { name: 'Bread flour 16 kg', price: 18.4 },
  rye: { name: 'Rye flour 16 kg', price: 21.9 },
  yeast: { name: 'Fresh yeast 1 kg', price: 4.2 },
  salt: { name: 'Sea salt 10 kg', price: 6.8 },
  boxes: { name: 'Cake boxes 25 cm', price: 14.5 },
  bags: { name: 'Paper bags 500', price: 22.75 },
  trays: { name: 'Baking trays', price: 11.9 },
  butter: { name: 'Butter 5 kg', price: 41.25 },
} as const;

export const euro = (n: number): string => `€${n.toFixed(2)}`;

/** The seven working days on the practice PC: Monday 12 April to Tuesday 20 April 2027. */
export const DATES = ['2027-04-12', '2027-04-13', '2027-04-14', '2027-04-15', '2027-04-16', '2027-04-19', '2027-04-20'] as const;

export const dayDate = (day: number): string => DATES[day - 1] ?? DATES[0];

export const shortDate = (iso: string): string => iso.slice(0, 10).split('-').reverse().join('/');

export const WIFI = { office: 'Lumen-Office', guest: 'Lumen-Guest' } as const;
