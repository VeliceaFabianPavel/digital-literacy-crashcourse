import type { WebPage } from '@lumen/sim';

/* A library with pictures and their licences */

export const SHELF_SITE = 'pictureshelf.example';
interface Shot { id: string; image: string; alt: string; by: string; licence: string; file: string }

const LICENCES = {
  by: 'CC BY 4.0. You may use it and change it, also for business. You must name the maker and the licence.',
  nc: 'CC BY-NC 4.0. Name the maker. Not for business.',
  nd: 'CC BY-ND 4.0. Name the maker. You may use it, also for business, but you may not change it.',
  all: '© All rights reserved. Ask the maker first.',
} as const;

const shot = (id: string, image: string, alt: string, by: string, licence: keyof typeof LICENCES): Shot => ({ id, image, alt, by, licence: LICENCES[licence], file: `${alt} by ${by}.jpg` });

export const SHOTS = {
  basket: shot('basket', 'rolls', 'Basket with rolls', 'Studio North', 'all'),
  loaf: shot('loaf', 'bread', 'Rye loaf', 'M Okoro', 'by'),
  breakfast: shot('breakfast', 'breakfast', 'Breakfast', 'L Petit', 'nc'),
  sheaf: shot('sheaf', 'sheaf', 'Wheat sheaf', 'A Costa', 'nd'),
  sunset: shot('sunset', 'sunset', 'Wheat at sunset', 'L Petit', 'nc'),
  field: shot('field', 'wheat', 'Wheat field', 'D Lund', 'by'),
} as const;

const gallery = (url: string, title: string, words: string, items: Shot[]): WebPage => ({
  url: `${SHELF_SITE}/${url}`, title, site: 'Picture Shelf', style: 'reference', words: `picture shelf photos free licence ${words}`, snippet: `${items.length} photos with their licences.`,
  blocks: [{ kind: 'p', text: 'Every maker decides what you may do with the picture. Read the licence before you download.' }, { kind: 'pictures', items: items.map((s) => ({ ...s })) }, { kind: 'links', items: [{ text: 'What the licences mean', url: `${SHELF_SITE}/licences` }, { text: 'All pictures', url: SHELF_SITE }] }],
});

export const PICTURES: WebPage[] = [
  {
    url: SHELF_SITE, title: 'Pictures that you may use', site: 'Picture Shelf', style: 'reference', words: 'picture shelf photos free images licence', snippet: 'Photos from people who share them. Read the licence of each one.',
    blocks: [{ kind: 'p', text: 'Photos from people who share them. "Free" does not mean without rules: read the licence of each one.' }, { kind: 'links', items: [{ text: 'Bread', url: `${SHELF_SITE}/bread` }, { text: 'Wheat', url: `${SHELF_SITE}/wheat` }, { text: 'What the licences mean', url: `${SHELF_SITE}/licences` }] }],
  },
  gallery('bread', 'Bread', 'bread loaf rolls breakfast', [SHOTS.basket, SHOTS.loaf, SHOTS.breakfast]),
  gallery('wheat', 'Wheat', 'wheat field farm', [SHOTS.sheaf, SHOTS.sunset, SHOTS.field]),
  {
    url: `${SHELF_SITE}/licences`, title: 'What the licences mean', site: 'Picture Shelf', style: 'reference', words: 'creative commons licence meaning by nc nd cc0',
    blocks: [{ kind: 'table', rows: [['Letters', 'Meaning'], ['BY', 'Name the maker'], ['NC', 'Not for business'], ['ND', 'Do not change it'], ['SA', 'Share your version with the same licence'], ['CC0', 'No conditions']] }, { kind: 'p', text: 'No licence on a picture means: all rights reserved. You have to ask.' }],
  },
];
