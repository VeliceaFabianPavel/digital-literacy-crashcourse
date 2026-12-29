import { activeSheet, chartData, hiddenRows, isError, readsCells, type Cell, type Pc } from '@lumen/sim';
import { put, sheetFile, sheetOf } from '../build.ts';
import { CUSTOMERS, PRODUCTS, SMALL_CUSTOMERS } from '../company.ts';
import { cellShows, checkCells, look, NOT_SAVED, openLarge, sheetOpen, sheetSaved } from '../office.ts';
import { click, double, fileOpen, go, judge, press, type, typeEnter } from '../steps.ts';
import type { Skill, Step, Task } from '../types.ts';
import { openExplorer, openFolder } from './shared.ts';

const EURO: Partial<Cell> = { raw: '', format: 'currency' };
const rows = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const column = (col: string, from: number, to: number): string[] => rows(from, to).map((r) => `${col}${r}`);
const sum = (read: (c: string) => number, cells: string[]): number => cells.reduce((s, c) => s + read(c), 0);

const onCell = (cell: string) => (pc: Pc): boolean => { const d = sheetOpen(pc); return d?.cell === cell && !d.editing; };
const shows = (cell: string) => (pc: Pc): boolean => cellShows(pc, cell) !== '';
const enter = (cell: string, text: string, say: string): Step => typeEnter(`cell:${cell}`, text, say, (pc) => sheetOpen(pc)?.editing === null && (activeSheetOf(pc)?.cells[cell]?.raw ?? '') !== '' && cellShows(pc, cell) !== '');
const activeSheetOf = (pc: Pc) => { const d = sheetOpen(pc); return d && activeSheet(d); };
const fillDown = (cell: string, last: string): Step[] => [
  click(`cell:${cell}`, `Click ${cell} again.`, onCell(cell)),
  double('fill-handle', 'See the small square at the corner of the cell? Double-click it. The formula goes down to the end of the list.', shows(last)),
];
const save = (path: string): Step => press('Ctrl+S', 'Press Ctrl and S.', (pc) => sheetSaved(pc, path));
const openIn = (folder: string | null, name: string): Step[] => [
  openExplorer,
  openFolder('Documents'),
  ...(folder ? [double(`file:${folder}`, `Double-click the folder ${folder}.`)] : []),
  double(`file:${name}`, `Double-click "${name.replace('.xlsx', '')}".`, (pc) => Boolean(fileOpen(pc, name))),
];
const openRoute = (name: string) => [go.click('task:explorer'), go.click('nav:Documents'), go.double(`file:${name}`)];

/* 3. Let the sheet count */

const ORDER = 'Documents/Orders/Corner Loaf order.xlsx';
const sumPractice: Task = {
  id: 'sum.practice',
  title: 'Finish the order of Corner Loaf',
  minutes: 5,
  competences: ['3.1', '1.3', '3.4'],
  from: 'priya',
  ask: 'The order from Corner Loaf has quantities and prices, but no totals. Please let the sheet calculate them: one total for each product, and the sum at the bottom. They often change the quantities, so please do not type the results.',
  start(pc) {
    const lines = [[PRODUCTS.bread, 6], [PRODUCTS.yeast, 10], [PRODUCTS.salt, 2], [PRODUCTS.butter, 3], [PRODUCTS.bags, 1]] as const;
    put(pc, ORDER, sheetFile(sheetOf('Order', [['Product', 'Quantity', 'Price', 'Total'], ...lines.map(([p, n]) => [p.name, n, p.price, EURO]), [{ raw: 'To pay', bold: true }, '', '', EURO]], { widths: { A: 20 }, currency: ['C'] })), '2027-04-15T08:30:00');
    openLarge(pc, ORDER);
  },
  goal(pc) {
    const problem = checkCells(pc, ORDER, [
      ...rows(2, 6).map((r) => ({ cell: `D${r}`, is: (read: (c: string) => number) => read(`B${r}`) * read(`C${r}`), from: [`B${r}`, `C${r}`] })),
      { cell: 'D7', is: (read) => rows(2, 6).reduce((s, r) => s + read(`B${r}`) * read(`C${r}`), 0), from: column('B', 2, 6) },
    ]);
    return judge('Every total is right, and it stays right when a quantity changes.', [!problem, problem ?? ''], [sheetSaved(pc, ORDER), NOT_SAVED]);
  },
  guide: [
    enter('D2', '=B2*C2', 'Click the cell D2. Type =B2*C2 and press Enter. The star means "times".'),
    ...fillDown('D2', 'D6'),
    click('cell:D7', 'Click D7, beside "To pay".', onCell('D7')),
    click('autosum', 'On the right side of the tab Home, click AutoSum.'),
    click('menu:Sum', 'Click Sum.', (pc) => Boolean(sheetOpen(pc)?.editing) || shows('D7')(pc)),
    press('Enter', 'The sheet proposes D2 to D6. This is right. Press Enter.', shows('D7')),
    save(ORDER),
  ],
  other: [go.typeEnter('cell:D2', '=PRODUCT(B2;C2)'), go.click('cell:D2'), go.drag('fill-handle', 'cell:D6'), go.typeEnter('cell:D7', '=sum(d2:d6)'), go.click('save-button')],
  wrong: { act: [go.typeEnter('cell:D2', '=B2*C2'), go.click('cell:D2'), go.double('fill-handle'), go.typeEnter('cell:D7', '312.5'), go.press('Ctrl+S')], expect: 'D7' },
  hints: { question: 'With which sign does every formula begin?', area: 'Begin in D2. The result for flour is the quantity in B2 times the price in C2.' },
  reply: 'Marta changed the yeast to 12 five minutes later. The total changed by itself. Perfect.',
  keep: ORDER,
};

const STOCK = 'Documents/Stock count.xlsx';
const sumAlone: Task = {
  ...sumPractice,
  id: 'sum.alone',
  title: 'Add up the stock count',
  from: 'tomas',
  ask: 'I counted everything, shelf A and shelf B. The file "Stock count" is in Documents. Please fill the column "Together", and the row "All" at the bottom. I count again next month, so the sheet should calculate by itself.',
  start(pc) {
    const list = [[PRODUCTS.bread, 38, 22], [PRODUCTS.rye, 14, 9], [PRODUCTS.yeast, 60, 0], [PRODUCTS.salt, 17, 25], [PRODUCTS.boxes, 120, 80], [PRODUCTS.trays, 35, 12]] as const;
    put(pc, STOCK, sheetFile(sheetOf('April', [['Product', 'Shelf A', 'Shelf B', 'Together'], ...list.map(([p, a, b]) => [p.name, a, b]), [{ raw: 'All', bold: true }]], { widths: { A: 20, D: 10 } })), '2027-04-14T16:55:00');
  },
  goal(pc) {
    const problem = checkCells(pc, STOCK, [
      ...rows(2, 7).map((r) => ({ cell: `D${r}`, is: (read: (c: string) => number) => read(`B${r}`) + read(`C${r}`), from: [`B${r}`, `C${r}`] })),
      ...['B', 'C'].map((c) => ({ cell: `${c}8`, is: (read: (x: string) => number) => sum(read, column(c, 2, 7)), from: column(c, 2, 7) })),
      { cell: 'D8', is: (read) => sum(read, [...column('B', 2, 7), ...column('C', 2, 7)]), from: ['B2', 'C5', 'B7'] },
    ]);
    return judge('All sums are right, and next month Tomas only types the new numbers.', [!problem, problem ?? ''], [sheetSaved(pc, STOCK), NOT_SAVED]);
  },
  guide: [
    ...openIn(null, 'Stock count.xlsx'),
    enter('D2', '=B2+C2', 'Click D2. Type =B2+C2 and press Enter.'),
    ...fillDown('D2', 'D7'),
    enter('B8', '=SUM(B2:B7)', 'Click B8. Type =SUM(B2:B7) and press Enter. The colon means "from here to there".'),
    enter('C8', '=SUM(C2:C7)', 'Click C8. Type =SUM(C2:C7) and press Enter.'),
    enter('D8', '=SUM(D2:D7)', 'Click D8. Type =SUM(D2:D7) and press Enter.'),
    save(STOCK),
  ],
  other: [
    ...openRoute('Stock count.xlsx'), go.click('cell:D2'), go.press('Alt+='), go.press('Enter'), go.click('cell:D2'), go.double('fill-handle'), go.typeEnter('cell:B8', '=SUM(B2:B7)'), go.click('cell:B8'), go.drag('fill-handle', 'cell:D8'), go.press('Ctrl+S'),
  ],
  wrong: { act: [...openRoute('Stock count.xlsx'), ...[60, 23, 60, 42, 200, 47].map((n, i) => go.typeEnter(`cell:D${i + 2}`, String(n))), go.press('Ctrl+S')], expect: 'typed in' },
  hints: { question: 'What happens to your numbers when Tomas counts again?', area: 'Write one formula in D2. The small square at its corner copies it down.' },
  reply: 'Two hundred cake boxes. I knew that we had too many.',
  keep: STOCK,
};

const WEEKS = 'Documents/Weekly sales.xlsx';
const sumAgain: Task = {
  ...sumPractice,
  id: 'sum.again',
  title: 'The average and the best week',
  from: 'ruth',
  ask: 'The bank wants to know our average sales per week, and our best week. The numbers are in "Weekly sales" in Documents. Please put both results into the two empty cells at the bottom, as formulas.',
  start(pc) {
    const sales = [4120, 3985, 4410, 4275, 3890, 4660, 4505, 4180, 4720, 4390];
    put(pc, WEEKS, sheetFile(sheetOf('Sales', [['Week', 'Sales'], ...sales.map((s, i) => [`Week ${i + 5}`, s]), [{ raw: 'Average', bold: true }, EURO], [{ raw: 'Best week', bold: true }, EURO]], { widths: { A: 14, B: 12 }, currency: ['B'] })), '2027-04-09T17:00:00');
  },
  goal(pc) {
    const weeks = column('B', 2, 11);
    const problem = checkCells(pc, WEEKS, [
      { cell: 'B12', is: (read) => sum(read, weeks) / weeks.length, from: weeks },
      { cell: 'B13', is: (read) => Math.max(...weeks.map(read)), from: ['B10'] },
    ]);
    return judge('The average and the best week are right, and both follow the list.', [!problem, problem ?? ''], [sheetSaved(pc, WEEKS), NOT_SAVED]);
  },
  guide: [
    ...openIn(null, 'Weekly sales.xlsx'),
    enter('B12', '=AVERAGE(B2:B11)', 'Click B12. Type =AVERAGE(B2:B11) and press Enter.'),
    enter('B13', '=MAX(B2:B11)', 'Click B13. Type =MAX(B2:B11) and press Enter. MAX finds the largest number.'),
    save(WEEKS),
  ],
  other: [...openRoute('Weekly sales.xlsx'), go.typeEnter('cell:B12', '=SUM(B2:B11)/10'), go.typeEnter('cell:B13', '=LARGE(B2:B11;1)'), go.press('Ctrl+S')],
  wrong: { act: [...openRoute('Weekly sales.xlsx'), go.typeEnter('cell:B12', '=SUM(B2:B11)'), go.press('Ctrl+S')], expect: 'B12 shows' },
  hints: { question: 'What is the English word for the middle of many numbers?', area: 'The arrow beside AutoSum has Average and Max too.' },
  reply: 'The man from the bank smiled. That does not happen often.',
  keep: WEEKS,
};

/* 4. A fixed cell, and errors */

const CAFES = 'Documents/Prices for cafes.xlsx';
const cafeRows = rows(4, 8);
/** The usual mistake: the address moved down with the formula. */
function slipped(pc: Pc, path: string, col: string, list: number[], fixed: string): string | null {
  const l = look(pc, path);
  const wrong = list.slice(1).find((r) => l?.raw(`${col}${r}`).startsWith('=') && !readsCells(l.raw(`${col}${r}`)).includes(fixed));
  if (!l || !wrong) return null;
  return `${col}${wrong} shows ${l.shown(`${col}${wrong}`) || 'nothing'}, because its formula is ${l.raw(`${col}${wrong}`)}. The address ${fixed} moved down with it. Write it as $${fixed[0]}$${fixed.slice(1)} in the first formula, then fill down again.`;
}
const fixedPractice: Task = {
  id: 'fixed-cell.practice',
  title: 'One discount for the whole list',
  minutes: 5,
  competences: ['3.1', '3.4', '5.1'],
  from: 'priya',
  ask: 'Good customers get a discount. The percentage is in the cell B1. Please calculate the discount for each product in the column C. When we change B1 next year, the whole list should change.',
  start(pc) {
    const list = [PRODUCTS.bread, PRODUCTS.rye, PRODUCTS.salt, PRODUCTS.boxes, PRODUCTS.butter];
    const sheet = sheetOf('Prices', [[{ raw: 'Discount' }, { raw: '5%', format: 'percent' }], [], [{ raw: 'Product', bold: true }, { raw: 'Price', bold: true }, { raw: 'Discount', bold: true }], ...list.map((p) => [p.name, { raw: String(p.price), format: 'currency' as const }, EURO])], { header: false, widths: { A: 20 } });
    put(pc, CAFES, sheetFile(sheet), '2027-04-12T14:00:00');
    openLarge(pc, CAFES);
  },
  goal(pc) {
    const problem = slipped(pc, CAFES, 'C', cafeRows, 'B1') ?? checkCells(pc, CAFES, cafeRows.map((r) => ({ cell: `C${r}`, is: (read) => read(`B${r}`) * read('B1'), from: [`B${r}`, 'B1'] })));
    return judge('One cell decides for the whole list now. Change B1, and all five results change.', [!problem, problem ?? ''], [sheetSaved(pc, CAFES), NOT_SAVED]);
  },
  guide: [
    type('cell:C4', '=B4*B1', 'Click C4 and type =B4*B1. Do not press Enter yet.', (pc) => /^=B4\*\$?B\$?1$/i.test(sheetOpen(pc)?.editing?.text ?? '') || shows('C4')(pc)),
    press('F4', 'Press F4. B1 becomes $B$1: this address stays fixed when you copy. On many laptops you hold Fn and press F4.', (pc) => /\$B\$1/i.test(sheetOpen(pc)?.editing?.text ?? activeSheetOf(pc)?.cells.C4?.raw ?? '')),
    press('Enter', 'Press Enter.', shows('C4')),
    ...fillDown('C4', 'C8'),
    save(CAFES),
  ],
  other: [go.typeEnter('cell:C4', '=B4*B$1'), go.click('cell:C4'), go.drag('fill-handle', 'cell:C8'), go.press('Ctrl+S')],
  wrong: { act: [go.typeEnter('cell:C4', '=B4*B1'), go.click('cell:C4'), go.double('fill-handle'), go.press('Ctrl+S')], expect: 'moved down' },
  hints: { question: 'Which address must stay the same in every row?', area: 'The signs $ hold an address in its place: $B$1. The key F4 writes them for you.' },
  reply: 'I changed B1 to 7% to test it, and everything moved. Then I changed it back.',
  keep: CAFES,
};

const TRANSPORT = 'Documents/Transport costs.xlsx';
const fixedAlone: Task = {
  ...fixedPractice,
  id: 'fixed-cell.alone',
  title: 'Repair a sheet full of errors',
  minutes: 6,
  competences: ['5.1', '3.2', '3.4'],
  ask: `My sheet "Transport costs" shows strange words such as #VALUE!, and I do not know why. It is in Documents. Please repair it. ${CUSTOMERS.station.name} got 8 boxes. I forgot to type that.`,
  start(pc) {
    const list: [string, string, number][] = [[CUSTOMERS.brightwater.name, '14', 21], [CUSTOMERS.corner.name, '12 boxes', 30], [CUSTOMERS.fennel.name, '9', 18], [CUSTOMERS.station.name, '', 26], [CUSTOMERS.harbour.name, '20', 48]];
    put(
      pc,
      TRANSPORT,
      sheetFile(sheetOf('April', [['Customer', 'Boxes', 'Cost', 'Cost per box'], ...list.map(([name, boxes, cost], i) => [name, boxes, cost, { raw: `=C${i + 2}/B${i + 2}`, format: 'currency' as const }]), [{ raw: 'All', bold: true }, '', { raw: '=SUMM(C2:C6)', format: 'currency' }]], { widths: { A: 23, D: 13 }, currency: ['C'] })),
      '2027-04-15T10:20:00',
    );
  },
  goal(pc) {
    const l = look(pc, TRANSPORT);
    const problem = checkCells(pc, TRANSPORT, [
      ...rows(2, 6).map((r) => ({ cell: `D${r}`, is: (read: (c: string) => number) => read(`C${r}`) / read(`B${r}`), from: [`C${r}`, `B${r}`] })),
      { cell: 'C7', is: (read) => sum(read, column('C', 2, 6)), from: column('C', 2, 6) },
    ]);
    const summ = l?.value('C7');
    return judge(
      'No error is left, and every formula still works.',
      [typeof l?.value('B3') === 'number', 'D3 cannot calculate, because B3 holds "12 boxes". For the sheet this is a word, not a number. Type only 12.'],
      [Number(l?.value('B3')) === 12, `${CUSTOMERS.corner.name} got 12 boxes. B3 says something else now.`],
      [Number(l?.value('B5')) === 8, `B5 has no right number yet, so D5 cannot divide. ${CUSTOMERS.station.name} got 8 boxes.`],
      [!isError(summ), 'C7 shows #NAME?. The sheet does not know the word SUMM. The function is called SUM, with one M.'],
      [!problem, problem ?? ''],
      [sheetSaved(pc, TRANSPORT), NOT_SAVED],
    );
  },
  guide: [
    ...openIn(null, 'Transport costs.xlsx'),
    click('cell:D3', 'Click D3. It shows #VALUE!.', onCell('D3')),
    click('error-help', 'Click the yellow sign beside the cell. It says what is wrong.'),
    enter('B3', '12', 'B3 holds a number and a word. Click B3, type 12 and press Enter.'),
    enter('B5', '8', 'D5 divides by an empty cell. Click B5, type 8 and press Enter.'),
    enter('C7', '=SUM(C2:C6)', 'C7 has a typing mistake in its formula. Click C7, type =SUM(C2:C6) and press Enter.'),
    save(TRANSPORT),
  ].map((s) => (s.act.do === 'type' && s.act.t !== 'cell:B5' ? { ...s, until: s.act.t === 'cell:B3' ? (pc: Pc) => cellShows(pc, 'B3') === '12' : (pc: Pc) => /^€/.test(cellShows(pc, 'C7')) } : s)),
  other: [...openRoute('Transport costs.xlsx'), go.typeEnter('cell:C7', '=SUM(C2;C3;C4;C5;C6)'), go.typeEnter('cell:B5', '8'), go.typeEnter('cell:B3', '12'), go.click('save-button')],
  wrong: { act: [...openRoute('Transport costs.xlsx'), go.typeEnter('cell:B3', '12'), go.typeEnter('cell:B5', '8'), go.press('Ctrl+S')], expect: 'SUMM' },
  hints: { question: 'Which cells does the formula with the error use?', area: 'Click the cell with the error. The bar above the sheet shows its formula, and the yellow sign explains the error.' },
  reply: 'Only three small mistakes? I looked at it for an hour yesterday.',
  keep: TRANSPORT,
};

const TRIPS = 'Documents/Van trips.xlsx';
const tripRows = rows(4, 8);
const fixedAgain: Task = {
  ...fixedPractice,
  id: 'fixed-cell.again',
  title: 'What does each trip cost?',
  from: 'owen',
  ask: 'I wrote down my trips with the van. One kilometre costs what you see in the cell B1. Please calculate the cost of each trip in the column C, and the sum in C9. The file "Van trips" is in Documents. The price of diesel changes all the time, so use the cell.',
  start(pc) {
    const list: [string, number][] = [['Millbrook, morning', 34], ['Eastholt', 58], ['Port Alder', 96], ['Eastholt, second trip', 58], ['Garage', 12]];
    put(pc, TRIPS, sheetFile(sheetOf('April', [['Cost per km', { raw: '0.42', format: 'currency' }], [], [{ raw: 'Trip', bold: true }, { raw: 'Km', bold: true }, { raw: 'Cost', bold: true }], ...list.map(([t, km]) => [t, km, EURO]), [{ raw: 'All', bold: true }, '', EURO]], { header: false, widths: { A: 22 } })), '2027-04-15T18:40:00');
  },
  goal(pc) {
    const problem =
      slipped(pc, TRIPS, 'C', tripRows, 'B1') ??
      checkCells(pc, TRIPS, [...tripRows.map((r) => ({ cell: `C${r}`, is: (read: (c: string) => number) => read(`B${r}`) * read('B1'), from: [`B${r}`, 'B1'] })), { cell: 'C9', is: (read) => sum(read, column('B', 4, 8)) * read('B1'), from: ['B5', 'B7'] }]);
    return judge('Every trip has its cost, and one cell holds the price for a kilometre.', [!problem, problem ?? ''], [sheetSaved(pc, TRIPS), NOT_SAVED]);
  },
  guide: [
    ...openIn(null, 'Van trips.xlsx'),
    enter('C4', '=B4*$B$1', 'Click C4. Type =B4*$B$1 and press Enter.'),
    ...fillDown('C4', 'C8'),
    enter('C9', '=SUM(C4:C8)', 'Click C9. Type =SUM(C4:C8) and press Enter.'),
    save(TRIPS),
  ],
  other: [...openRoute('Van trips.xlsx'), go.typeEnter('cell:C4', '=$B$1*B4'), go.click('cell:C4'), go.drag('fill-handle', 'cell:C8'), go.click('cell:C9'), go.press('Alt+='), go.press('Enter'), go.press('Ctrl+S')],
  wrong: { act: [...openRoute('Van trips.xlsx'), go.typeEnter('cell:C4', '=B4*0.42'), go.click('cell:C4'), go.double('fill-handle'), go.typeEnter('cell:C9', '=SUM(C4:C8)'), go.press('Ctrl+S')], expect: 'B1' },
  hints: { question: 'Which cell is the same for every trip?', area: 'Write $B$1 in the formula. Then fill down.' },
  reply: 'Port Alder is expensive. I will take two orders with me next time.',
  keep: TRIPS,
};

/* 5. Sort, filter, chart */

type List = [name: string, value: number][];
const pairs = (pc: Pc, path: string, list: List): boolean => {
  const l = look(pc, path);
  return list.every(([name, n]) => rows(2, list.length + 1).some((r) => l?.value(`A${r}`) === name && l.value(`B${r}`) === n));
};
export const chartOf = (pc: Pc, path: string) => {
  const l = look(pc, path);
  const chart = l?.sheet.charts.at(-1);
  return l && chart ? { ...chart, data: chartData(l.sheet, chart.range, l.value, l.shown) } : null;
};
export const named = (title: string | undefined, word: string): boolean => Boolean(title?.toLowerCase().includes(word));
const titleSteps = (title: string, word: string): Step[] => [
  click('chart-title', 'Click the title of the chart.'),
  typeEnter('chart-title-box', title, `Type "${title}" and press Enter.`, (pc) => named(activeSheetOf(pc)?.charts.at(-1)?.title, word)),
];

const MARCH = 'Documents/Sales March.xlsx';
const march: List = [[CUSTOMERS.fennel.name, 1240], [CUSTOMERS.brightwater.name, 2310], [CUSTOMERS.station.name, 870], [CUSTOMERS.corner.name, 1985], [CUSTOMERS.harbour.name, 3150], ['Shop in the yard', 460]];
const sorted = (pc: Pc): boolean => { const l = look(pc, MARCH); return rows(2, 6).every((r) => Number(l?.value(`B${r}`)) >= Number(l?.value(`B${r + 1}`))); };
const chartPractice: Task = {
  id: 'chart.practice',
  title: 'Show who buys the most',
  minutes: 5,
  competences: ['1.3', '3.1', '3.2'],
  from: 'ruth',
  ask: 'I want to see at one look who buys the most from us. Please put the largest number at the top. Then make a column chart with the title "Sales in March".',
  start(pc) {
    put(pc, MARCH, sheetFile(sheetOf('March', [['Customer', 'Sales'], ...march], { widths: { A: 23, B: 11 }, currency: ['B'] })), '2027-04-02T09:00:00');
    openLarge(pc, MARCH);
  },
  goal(pc) {
    const l = look(pc, MARCH);
    const chart = chartOf(pc, MARCH);
    const up = rows(2, 6).every((r) => Number(l?.value(`B${r}`)) <= Number(l?.value(`B${r + 1}`)));
    return judge(
      'The list has the right order, and the chart says what it shows.',
      [pairs(pc, MARCH, march), 'The names and the numbers do not belong together any more. Only one column was moved. Press Ctrl+Z until it is right again.'],
      [!up, 'The smallest number is at the top now. Ruth wants the largest one first. Click Sort & Filter again and take the other direction.'],
      [sorted(pc), 'The list is not sorted yet. Click one number in the column B. Then click Sort & Filter.'],
      [Boolean(chart), 'There is no chart yet. Click a cell in the list, then the tab Insert, then Column Chart.'],
      [chart?.kind === 'column', 'Ruth asked for a column chart. Click the chart, press Delete, and insert the other kind.'],
      [chart?.data.labels.length === march.length, 'The chart does not show all six customers. Delete it. Click one cell in the list and insert it again.'],
      [named(chart?.title, 'march'), `The chart has the title "${chart?.title}". Nobody knows which month that is. Click the title and type "Sales in March".`],
      [sheetSaved(pc, MARCH), NOT_SAVED],
    );
  },
  guide: [
    click('cell:B2', 'Click one number in the column B. One is enough.', onCell('B2')),
    click('sort-filter', 'Click "Sort & Filter" on the right.'),
    click('menu:Sort Largest to Smallest', 'Click "Sort Largest to Smallest". The names move with the numbers.', sorted),
    click('tab-Insert', 'Click the tab Insert.', (pc) => sheetOpen(pc)?.tab === 'Insert' || Boolean(activeSheetOf(pc)?.charts.length)),
    click('chart-column', 'Click Column Chart.', (pc) => Boolean(activeSheetOf(pc)?.charts.length)),
    ...titleSteps('Sales in March', 'march'),
    save(MARCH),
  ],
  other: [go.click('cell:B4'), go.click('tab-Data'), go.click('sort-down'), go.click('cell:A1'), go.click('tab-Insert'), go.click('chart-column'), go.click('chart-title'), go.typeEnter('chart-title-box', 'Sales, March 2027'), go.press('Ctrl+S')],
  wrong: { act: [go.click('cell:B2'), go.click('sort-filter'), go.click('menu:Sort Smallest to Largest'), go.click('tab-Insert'), go.click('chart-column'), go.press('Ctrl+S')], expect: 'smallest number is at the top' },
  hints: { question: 'Which two words does the chart need, so that everybody understands it?', area: 'Sort & Filter is on the tab Home. The charts are on the tab Insert.' },
  reply: 'Harbour Street buys more than two others together. I will drive there tomorrow with a cake.',
  keep: MARCH,
};

const PAID = 'Documents/Customer list.xlsx';
const customers = [
  ...Object.values(CUSTOMERS).map((c) => ({ name: c.name, town: c.town })),
  ...SMALL_CUSTOMERS,
].map((c, i) => ({ ...c, boxes: [12, 5, 8, 21, 4, 3, 7, 6, 9, 2, 11, 5][i] ?? 1, paid: 'YNNYNYNNNNYN'[i] === 'Y' ? 'Yes' : 'No' }));
const wanted = customers.filter((c) => c.town === 'Eastholt' && c.paid === 'No').map((c) => c.name).sort();
const visible = (pc: Pc): string[] => {
  const l = look(pc, PAID);
  if (!l) return [];
  const hidden = hiddenRows(l.sheet, l.shown);
  return rows(2, 40).filter((r) => !hidden.has(r - 1) && l.raw(`A${r}`)).map((r) => l.shown(`A${r}`)).sort();
};
const all = (pc: Pc): number => { const l = look(pc, PAID); return rows(2, 40).filter((r) => l?.raw(`A${r}`)).length; };
const chartAlone: Task = {
  ...chartPractice,
  id: 'chart.alone',
  title: 'Who has not paid in Eastholt?',
  minutes: 5,
  competences: ['1.3', '1.1'],
  from: 'owen',
  ask: 'I am in Eastholt this afternoon. Which customers there have not paid yet? Please set a filter in the "Customer list", so that I see only them. It is in Documents. Do not delete anybody. Save it with the filter on.',
  start(pc) {
    put(pc, PAID, sheetFile(sheetOf('Customers', [['Customer', 'Town', 'Boxes', 'Paid'], ...customers.map((c) => [c.name, c.town, c.boxes, c.paid])], { widths: { A: 23, B: 12, C: 9, D: 9 } })), '2027-04-15T09:45:00');
  },
  goal(pc) {
    const now = visible(pc);
    const strangers = now.filter((n) => !wanted.includes(n)).map((n) => customers.find((c) => c.name === n));
    return judge(
      `Owen sees ${wanted.length} customers, and the others are only hidden.`,
      [all(pc) >= customers.length, 'Some customers are gone from the list. A filter only hides rows, but these were deleted. Press Ctrl+Z until they are back.'],
      [now.length < customers.length, 'The list still shows everybody. Click one cell in it. Then click Sort & Filter, and Filter.'],
      [!strangers.some((c) => c?.town !== 'Eastholt'), 'The list still shows customers from other towns. Click the arrow beside "Town" and leave only Eastholt.'],
      [!strangers.length, 'All of these are from Eastholt, but some have paid already. Click the arrow beside "Paid" and leave only No.'],
      [now.length === wanted.length, 'Now the filter hides somebody whom Owen needs. Look at both filters again.'],
      [sheetSaved(pc, PAID), NOT_SAVED],
    );
  },
  guide: [
    ...openIn(null, 'Customer list.xlsx'),
    click('cell:A1', 'Click one cell in the list.', onCell('A1')),
    click('sort-filter', 'Click "Sort & Filter".'),
    click('menu:Filter', 'Click Filter. Every heading gets an arrow.', (pc) => Boolean(activeSheetOf(pc)?.filter)),
    click('filter:B', 'Click the arrow beside "Town".'),
    click('filter-all', 'Click "(Select All)". All the ticks go away.'),
    click('filter-value:Eastholt', 'Click Eastholt.'),
    click('filter-ok', 'Click OK.', (pc) => Boolean(activeSheetOf(pc)?.filter?.off.B?.length)),
    click('filter:D', 'Click the arrow beside "Paid".'),
    click('filter-all', 'Click "(Select All)".'),
    click('filter-value:No', 'Click No.'),
    click('filter-ok', 'Click OK.', (pc) => Boolean(activeSheetOf(pc)?.filter?.off.D?.length)),
    save(PAID),
  ],
  other: [...openRoute('Customer list.xlsx'), go.click('cell:B3'), go.press('Ctrl+Shift+L'), go.click('filter:D'), go.click('filter-value:Yes'), go.click('filter-ok'), go.click('filter:B'), go.click('filter-value:Millbrook'), go.click('filter-value:Port Alder'), go.click('filter-ok'), go.press('Ctrl+S')],
  wrong: { act: [...openRoute('Customer list.xlsx'), go.click('cell:B3'), go.press('Ctrl+Shift+L'), go.click('filter:B'), go.click('filter-all'), go.click('filter-value:Eastholt'), go.click('filter-ok'), go.press('Ctrl+S')], expect: 'some have paid already' },
  hints: { question: 'Two things must be true for each customer. Which two?', area: 'After you switch on the filter, the arrows are in the first row, beside the headings.' },
  reply: 'Two paid at once. The third one gave me coffee.',
  keep: PAID,
};

const VISITS = 'Documents/Website visits.xlsx';
const visits: List = [112, 128, 119, 143, 171, 166, 208, 231].map((n, i) => [`Week ${i + 8}`, n]);
const chartAgain: Task = {
  ...chartPractice,
  id: 'chart.again',
  title: 'More visitors every week?',
  from: 'ines',
  ask: 'Did our website get more visitors since week 8? Please make a chart that shows how the number changes from week to week. It needs a title. The file "Website visits" is in Documents. Leave the weeks in their order.',
  start(pc) {
    put(pc, VISITS, sheetFile(sheetOf('Visits', [['Week', 'Visits'], ...visits], { widths: { A: 12 } })), '2027-04-12T07:50:00');
  },
  goal(pc) {
    const l = look(pc, VISITS);
    const chart = chartOf(pc, VISITS);
    return judge(
      'One look at the line is enough: the number of visitors is growing.',
      [visits.every(([week, n], i) => l?.value(`A${i + 2}`) === week && l.value(`B${i + 2}`) === n), 'The weeks are not in their order any more. Press Ctrl+Z.'],
      [Boolean(chart), 'There is no chart yet. Click one cell in the list, then the tab Insert.'],
      [chart?.kind !== 'pie', 'A pie shows the parts of one whole. The weeks are not parts of a whole. Something that changes over time needs a line. Click the chart, press Delete, and insert a line chart.'],
      [chart?.data.labels.length === visits.length, 'The chart does not show all eight weeks. Delete it. Click one cell in the list and insert it again.'],
      [Boolean(chart?.title && !['chart title', 'visits'].includes(chart.title.trim().toLowerCase())), `The title "${chart?.title}" does not say enough. Click it and write what the chart shows, for example "Visitors per week".`],
      [sheetSaved(pc, VISITS), NOT_SAVED],
    );
  },
  guide: [
    ...openIn(null, 'Website visits.xlsx'),
    click('cell:A2', 'Click one cell in the list.', onCell('A2')),
    click('tab-Insert', 'Click the tab Insert.', (pc) => sheetOpen(pc)?.tab === 'Insert' || Boolean(activeSheetOf(pc)?.charts.length)),
    click('chart-line', 'Click Line Chart. A line shows how something changes over time.', (pc) => Boolean(activeSheetOf(pc)?.charts.length)),
    ...titleSteps('Visitors per week', 'visitors'),
    save(VISITS),
  ],
  other: [...openRoute('Website visits.xlsx'), go.click('cell:B2'), go.press('Ctrl+a'), go.click('tab-Insert'), go.click('chart-column'), go.click('chart-title'), go.typeEnter('chart-title-box', 'Visitors on our website'), go.press('Ctrl+S')],
  wrong: { act: [...openRoute('Website visits.xlsx'), go.click('cell:A2'), go.click('tab-Insert'), go.click('chart-pie'), go.press('Ctrl+S')], expect: 'parts of one whole' },
  hints: { question: 'Do you want to show parts of a whole, or a change over time?', area: 'The charts are on the tab Insert.' },
  reply: 'So the new photos helped. I will tell Ruth.',
  keep: VISITS,
};

export const SHEET_SKILLS: Skill[] = [
  {
    id: 'sum',
    day: 4,
    title: 'Let the sheet calculate',
    minutes: 15,
    competences: ['3.1', '1.3', '3.4'],
    can: 'write a formula, copy it down and add up a list',
    lesson: [
      {
        title: 'An equal sign, then addresses',
        text: [
          'A spreadsheet is made of [[cell|cells]]. Each one has an address: the letter of the column and the number of the row. B2 is column B, row 2.',
          'A [[formula]] begins with an equal sign. =B2*C2 means: take the number in B2 and multiply it by the number in C2. The star is "times", the slash / is "divided by".',
          'Do not type the result yourself. A typed number stays old when the list changes. A formula calculates again.',
        ],
      },
      {
        title: 'One formula for the whole list',
        text: [
          'Write the formula once, in the first row. Then double-click the small square at the corner of the cell. The sheet copies the formula down and changes the row numbers for you.',
          'To add up a list, use =SUM(D2:D6). The colon means "from here to there". AutoSum writes this for you.',
          'Between two parts, some PCs want a comma and others a semicolon. When one does not work, try the other.',
        ],
        keys: [{ keys: 'Alt + =', does: 'add up the numbers above' }, { keys: 'F2', does: 'open a cell and change what is in it' }],
      },
    ],
    questions: [
      {
        id: 'q-sum-1',
        competence: '3.1',
        ask: 'You calculate a total on your phone and type 312.50 into the sheet. What is the problem?',
        options: [
          { text: 'There is no problem. The number is right.', because: 'It is right today. When somebody changes a quantity, the total stays at 312.50.' },
          { text: 'When the list changes, this number does not.', right: true, because: 'A formula calculates again each time. That is the reason to use a spreadsheet.' },
          { text: 'Phones calculate wrongly.', because: 'The phone is right. The number just does not change with the list.' },
        ],
      },
      {
        id: 'q-sum-2',
        competence: '3.4',
        ask: 'You write =B2*C2 in D2 and copy it down to D3. What does D3 calculate?',
        options: [
          { text: 'B2 times C2, the same as before.', because: 'The addresses move with the formula. One row lower, they are one row lower too.' },
          { text: 'B3 times C3.', right: true, because: 'The sheet changes the row numbers. So one formula works for the whole list.' },
          { text: 'Nothing. You have to write each formula yourself.', because: 'That would take all day. The small square at the corner of the cell copies it.' },
        ],
      },
    ],
    practice: sumPractice,
    alone: sumAlone,
    again: sumAgain,
  },
  {
    id: 'fixed-cell',
    day: 4,
    title: 'A fixed cell, and what errors mean',
    minutes: 16,
    extra: true,
    competences: ['3.1', '3.4', '5.1', '3.2'],
    can: 'use one cell for a whole list, and repair a sheet with errors',
    lesson: [
      {
        title: 'The sign $ holds an address',
        text: [
          'A discount, a tax or a price for one kilometre is the same for every row. Write it into one cell, for example B1, and use this cell in the formula.',
          'But when you copy the formula down, B1 becomes B2, then B3. These cells are empty, and the results are wrong.',
          'Write $B$1. The sign $ holds the address in its place. You do not have to type it: put the cursor beside B1 and press F4.',
        ],
        keys: [{ keys: 'F4', does: 'B1 becomes $B$1, while you write a formula' }],
      },
      {
        title: 'An error tells you where to look',
        text: [
          '#VALUE! There is a word where a number should be, such as "12 boxes".',
          '#DIV/0! The formula divides by zero or by an empty cell.',
          '#NAME? The name of the function has a typing mistake.',
          '#REF! The formula used a cell that somebody deleted. Press Ctrl and Z if it just happened.',
          '##### Nothing is wrong. The column is too narrow. Double-click the line between the two letters at the top.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-fixed-1',
        competence: '5.1',
        ask: 'A cell shows #####. What do you do?',
        options: [
          { text: 'Delete the formula and write it again.', because: 'The formula is right. The number is only too long for the column.' },
          { text: 'Make the column wider.', right: true, because: 'Double-click the line between two column letters. The column gets the right width.' },
          { text: 'Close the file. It is damaged.', because: 'The file is fine. You will see the number when the column is wider.' },
        ],
      },
      {
        id: 'q-fixed-2',
        competence: '3.4',
        ask: 'The tax is in B1. Which formula can you copy down the whole list?',
        options: [
          { text: '=B4*B1', because: 'One row lower it becomes =B5*B2, and B2 is empty.' },
          { text: '=B4*$B$1', right: true, because: 'B4 moves with the row, and $B$1 stays where it is.' },
          { text: '=B4*0.21', because: 'It gives the right result today. When the tax changes, you have to repair every formula.' },
        ],
      },
    ],
    practice: fixedPractice,
    alone: fixedAlone,
    again: fixedAgain,
  },
  {
    id: 'chart',
    day: 4,
    title: 'Sort, filter and show',
    minutes: 14,
    competences: ['1.3', '3.1', '3.2', '1.1'],
    can: 'sort and filter a list, and make a chart with a good title',
    lesson: [
      {
        title: 'Find the answer in a long list',
        text: [
          'Click one cell in the list. Then choose Sort: the largest number goes to the top, or the names go from A to Z. The whole row moves together.',
          'Do not select only one column before you sort. Then the names stay, the numbers move, and every line is wrong. Press Ctrl and Z if this happens.',
          'A [[filter]] shows only some rows, for example only one town. The others are hidden, not deleted. The row numbers turn blue and some are missing: this is how you see that a filter is on.',
        ],
        keys: [{ keys: 'Ctrl + Shift + L', does: 'filter on or off' }],
      },
      {
        title: 'Which chart?',
        text: [
          'Columns compare things: which customer buys the most?',
          'A line shows a change over time: are there more visitors every week?',
          'A pie shows the parts of one whole. Use it for two to five parts, not more.',
          'Every chart needs a title that says what, where and when. "Sales in March" is good. "Chart Title" helps nobody.',
        ],
      },
    ],
    questions: [
      {
        id: 'q-chart-1',
        competence: '1.3',
        ask: 'You open a customer list. The row numbers are blue and go 1, 4, 9. What happened?',
        options: [
          { text: 'Somebody deleted the other customers.', because: 'After deleting, the numbers would go 1, 2, 3 again.' },
          { text: 'A filter is on. The other rows are only hidden.', right: true, because: 'Click Clear on the tab Data, and all rows are back.' },
          { text: 'The file is damaged.', because: 'A damaged file does not open at all.' },
        ],
      },
      {
        id: 'q-chart-2',
        competence: '3.1',
        ask: 'You want to show how the price of flour changed in twelve months. Which chart do you take?',
        options: [
          { text: 'A pie chart.', because: 'Twelve months are not parts of one whole. Nobody could read twelve pieces.' },
          { text: 'A line chart.', right: true, because: 'The eye follows the line and sees at once if the price goes up or down.' },
          { text: 'No chart. A list is always better.', because: 'In a list of twelve numbers it is hard to see a direction.' },
        ],
      },
    ],
    practice: chartPractice,
    alone: chartAlone,
    again: chartAgain,
  },
];
