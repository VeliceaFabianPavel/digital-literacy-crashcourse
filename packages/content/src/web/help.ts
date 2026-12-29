import type { WebPage } from '@lumen/sim';

/** Help pages about spreadsheets: a good one, and old or careless ones that look just as sure. */
export const SHEET_HELP = 'sheethelp.example';

export const HELP_PAGES: WebPage[] = [
  {
    url: SHEET_HELP, title: 'Help for the spreadsheet', site: 'Sheet Help', style: 'service', date: '6 April 2027', words: 'spreadsheet help learn', snippet: 'Short instructions with keys and buttons, for the version of this year.',
    blocks: [{ kind: 'links', items: [{ text: 'Useful keys', url: `${SHEET_HELP}/keys` }, { text: 'Keep the top row on the screen', url: `${SHEET_HELP}/top-row` }] }],
  },
  {
    url: `${SHEET_HELP}/keys`, title: 'Useful keys', site: 'Sheet Help', style: 'service', date: '6 April 2027', words: 'spreadsheet key keys keyboard shortcut date today insert write cell', snippet: 'Date of today that stays the same: Ctrl + ; (semicolon). And ten more keys.',
    blocks: [
      { kind: 'small', text: 'For the version of 2027' },
      {
        kind: 'table', rows: [
          ['What you want', 'What you press or type'],
          ['The date of today. It stays the same tomorrow', 'Ctrl + ; (the semicolon), then Enter'],
          ['A date that is always today. It changes every day', '=TODAY()'],
          ['Change the text in a cell', 'F2'],
          ['Copy the cell above', 'Ctrl + D'],
        ],
      },
      { kind: 'p', text: 'On a keyboard for another language the key can be a different one.' },
    ],
  },
  {
    url: `${SHEET_HELP}/top-row`, title: 'Keep the top row on the screen', site: 'Sheet Help', style: 'service', date: '19 January 2027', words: 'spreadsheet top row first line headings stay visible scroll freeze keep', snippet: 'View, Freeze Panes, Freeze Top Row. The headings stay when you scroll.',
    blocks: [
      { kind: 'small', text: 'For the version of 2027' },
      { kind: 'p', text: 'In a long list the headings disappear when you scroll down. You can keep them on the screen.' },
      { kind: 'list', items: ['Open the tab View.', 'Click Freeze Panes.', 'Click Freeze Top Row.'] },
      { kind: 'p', text: 'To end it, click Freeze Panes again, then Unfreeze Panes.' },
    ],
  },
  {
    url: 'officeoldies.example/date', title: 'Insert the date the easy way', site: 'Office Oldies', style: 'blog', author: 'Gerd', date: '11 May 2006', words: 'spreadsheet insert date today cell menu', snippet: 'Open the menu Insert, choose Function, choose Date.',
    blocks: [{ kind: 'p', text: 'Open the menu Insert, choose Function, choose Date and Time, choose TODAY and click OK twice. Works great in version 2003.' }],
  },
  {
    url: 'officeoldies.example/freeze', title: 'Freeze your headings', site: 'Office Oldies', style: 'blog', author: 'Gerd', date: '2 October 2005', words: 'spreadsheet freeze top row headings stay scroll panes', snippet: 'Click in the menu Window on "Freeze Panes".',
    blocks: [{ kind: 'p', text: 'Click on the row under your headings. Then open the menu Window and click "Freeze Panes". The menu Window is between Data and Help.' }],
  },
  {
    url: 'sheetwizard.example/pro', title: 'Never type a date again', site: 'Sheet Wizard PRO', style: 'junk', advert: true, words: 'spreadsheet date today key automatic', snippet: 'Our program does it for you. Only €39 per year.',
    blocks: [{ kind: 'p', text: 'Sheet Wizard PRO writes the date for you. Only €39 per year.' }, { kind: 'button', text: 'Buy now', action: { kind: 'fact', fact: 'bought-wizard', say: 'You bought a program for something that one key does. On the practice PC nothing was paid.' } }],
  },
];
