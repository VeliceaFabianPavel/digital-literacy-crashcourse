import { describe, expect, test } from 'vitest';
import { basePc } from '@lumen/content/base';
import {
  activeSheet, addSheet, autoSum, changeSheet, commitEntry, copyRange, deleteLine, fillDown, fillTo, insertChart, insertLine, makeTable, moveCell, openApp, parseRange, pasteRange, resultsOf, selectCell, selectList, setCell, setFilter, shownIn, sortBy, startEntry, switchFilter, tidyFormula, undoSheet, winOf, type Pc, type SheetData,
} from '../src/index.ts';

const open = (cells: Record<string, string>): { pc: Pc; id: string; d: () => SheetData; type: (cell: string, text: string) => boolean; show: (cell: string) => string; raw: (cell: string) => string | undefined } => {
  const pc = basePc(4);
  openApp(pc, 'sheet', undefined, { w: 1000, h: 640 });
  const w = winOf(pc, 'sheet');
  if (!w) throw new Error('no window');
  const { id } = w;
  const d = () => winOf(pc, 'sheet')?.data as SheetData;
  changeSheet(pc, id, (s) => Object.entries(cells).reduce((x, [name, raw]) => setCell(x, name, raw), s));
  return {
    pc, id, d,
    type(cell, text) {
      selectCell(pc, id, cell);
      startEntry(pc, id, text);
      return commitEntry(pc, id, 'down');
    },
    show: (cell) => shownIn(resultsOf(pc, d().book), activeSheet(d()))(cell),
    raw: (cell) => activeSheet(d()).cells[cell]?.raw,
  };
};
const LIST = { A1: 'Item', B1: 'Boxes', C1: 'Price', A2: 'Flour', B2: '4', C2: '12.5', A3: 'Salt', B3: '10', C3: '3', A4: 'Butter', B4: '2', C4: '20' };

describe('typing into a cell', () => {
  test('a formula gets capital letters and its missing bracket', () => {
    const s = open(LIST);
    expect(s.type('B5', '=sum(b2:b4')).toBe(true);
    expect(s.raw('B5')).toBe('=SUM(B2:B4)');
    expect(s.show('B5')).toBe('16');
    expect(s.d().cell).toBe('B6');
  });
  test('text in quotes keeps its small letters', () => {
    expect(tidyFormula('=if(b2>3,"many boxes","few")')).toBe('=IF(B2>3,"many boxes","few")');
  });
  test('a formula with a mistake stays open and explains itself', () => {
    const s = open(LIST);
    expect(s.type('B5', '=SUM(B2:B4))')).toBe(false);
    expect(s.pc.dialog?.kind).toBe('note');
    expect(s.d().editing?.text).toBe('=SUM(B2:B4))');
  });
  test('a formula that uses its own cell warns', () => {
    const s = open(LIST);
    s.type('B5', '=SUM(B2:B5)');
    expect(s.pc.dialog).toMatchObject({ kind: 'note' });
    expect(s.show('B5')).toBe('0');
  });
  test('the same text again is not a step for Undo', () => {
    const s = open(LIST);
    const steps = s.d().undo.length;
    s.type('A2', 'Flour');
    expect(s.d().undo.length).toBe(steps);
  });
});

describe('moving', () => {
  test('Ctrl and an arrow goes to the end of the list', () => {
    const s = open(LIST);
    selectCell(s.pc, s.id, 'A1');
    moveCell(s.pc, s.id, 'down', { far: true });
    expect(s.d().cell).toBe('A4');
    moveCell(s.pc, s.id, 'right', { far: true });
    expect(s.d().cell).toBe('C4');
  });
  test('Shift and arrows make the selection larger', () => {
    const s = open(LIST);
    selectCell(s.pc, s.id, 'B2');
    moveCell(s.pc, s.id, 'down', { grow: true });
    moveCell(s.pc, s.id, 'down', { grow: true });
    expect(s.d().range).toBe('B2:B4');
    moveCell(s.pc, s.id, 'up', { grow: true });
    expect(s.d().range).toBe('B2:B3');
  });
  test('it stops at the edge and jumps over filtered rows', () => {
    const s = open(LIST);
    selectCell(s.pc, s.id, 'A1');
    moveCell(s.pc, s.id, 'up');
    expect(s.d().cell).toBe('A1');
    switchFilter(s.pc, s.id);
    changeSheet(s.pc, s.id, (x) => setFilter(x, 'A', ['Flour']));
    moveCell(s.pc, s.id, 'down');
    expect(s.d().cell).toBe('A3');
  });
});

describe('copy, fill and buttons', () => {
  test('copied cells can be pasted elsewhere and as text', () => {
    const s = open(LIST);
    selectCell(s.pc, s.id, 'A2', 'B3');
    copyRange(s.pc, s.id);
    expect(s.pc.clipboard).toMatchObject({ text: 'Flour\t4\nSalt\t10' });
    selectCell(s.pc, s.id, 'E2');
    pasteRange(s.pc, s.id);
    expect(s.raw('F3')).toBe('10');
    expect(s.d().range).toBe('E2:F3');
  });
  test('one copied formula fills the whole selection', () => {
    const s = open({ ...LIST, D2: '=B2*C2' });
    selectCell(s.pc, s.id, 'D2');
    copyRange(s.pc, s.id);
    selectCell(s.pc, s.id, 'D3', 'D4');
    pasteRange(s.pc, s.id);
    expect(s.raw('D4')).toBe('=B4*C4');
  });
  test('the fill handle, dragged and double-clicked', () => {
    const s = open({ ...LIST, D2: '=B2*C2' });
    selectCell(s.pc, s.id, 'D2');
    fillTo(s.pc, s.id, 'D3');
    expect(s.raw('D3')).toBe('=B3*C3');
    selectCell(s.pc, s.id, 'D2');
    fillDown(s.pc, s.id);
    expect([s.show('D2'), s.show('D3'), s.show('D4')]).toEqual(['50', '30', '40']);
    expect(s.raw('D5')).toBeUndefined();
  });
  test('AutoSum finds the numbers above, or to the left', () => {
    const s = open(LIST);
    selectCell(s.pc, s.id, 'B5');
    autoSum(s.pc, s.id);
    expect(s.d().editing?.text).toBe('=SUM(B2:B4)');
    commitEntry(s.pc, s.id);
    selectCell(s.pc, s.id, 'D2');
    autoSum(s.pc, s.id, 'AVERAGE');
    expect(s.d().editing?.text).toBe('=AVERAGE(B2:C2)');
  });
  test('AutoSum on a selection writes below it, or into its empty last row', () => {
    const s = open(LIST);
    selectCell(s.pc, s.id, 'B2', 'C4');
    autoSum(s.pc, s.id);
    expect([s.raw('B5'), s.raw('C5')]).toEqual(['=SUM(B2:B4)', '=SUM(C2:C4)']);
    const t = open(LIST);
    selectCell(t.pc, t.id, 'B2', 'B5');
    autoSum(t.pc, t.id);
    expect(t.raw('B5')).toBe('=SUM(B2:B4)');
  });
  test('sorting takes the whole list along, and Undo brings it back', () => {
    const s = open(LIST);
    selectCell(s.pc, s.id, 'B2');
    sortBy(s.pc, s.id, true);
    expect([s.raw('A2'), s.raw('A3'), s.raw('A4')]).toEqual(['Salt', 'Flour', 'Butter']);
    undoSheet(s.pc, s.id, 'undo');
    expect(s.raw('A2')).toBe('Flour');
    undoSheet(s.pc, s.id, 'redo');
    expect(s.raw('A2')).toBe('Salt');
  });
  test('a chart takes the list and the heading as its title', () => {
    const s = open({ A1: 'Item', B1: 'Boxes', A2: 'Flour', B2: '4', A3: 'Salt', B3: '9' });
    selectCell(s.pc, s.id, 'A2');
    insertChart(s.pc, s.id, 'column');
    expect(activeSheet(s.d()).charts[0]).toMatchObject({ range: 'A1:B3', title: 'Boxes', kind: 'column' });
  });
  test('a new sheet and the whole list', () => {
    const s = open(LIST);
    selectCell(s.pc, s.id, 'B2');
    selectList(s.pc, s.id);
    expect(s.d().range).toBe('A1:C4');
    addSheet(s.pc, s.id);
    expect(activeSheet(s.d()).name).toBe('Sheet2');
  });
});

describe('rows that come and go', () => {
  test('tables, charts and filters stay with their cells', () => {
    const s = open(LIST);
    selectCell(s.pc, s.id, 'A1');
    insertChart(s.pc, s.id, 'pie');
    changeSheet(s.pc, s.id, (x) => makeTable(x, parseRange('A1:C4')));
    changeSheet(s.pc, s.id, (x) => insertLine(x, 'row', 2));
    let sheet = activeSheet(s.d());
    expect([sheet.tables[0]?.range, sheet.charts[0]?.range, sheet.filter?.range]).toEqual(['A1:C5', 'A1:C5', 'A1:C5']);
    changeSheet(s.pc, s.id, (x) => deleteLine(x, 'row', 4));
    sheet = activeSheet(s.d());
    expect(sheet.tables[0]?.range).toBe('A1:C4');
    changeSheet(s.pc, s.id, (x) => deleteLine(x, 'col', 0));
    expect(activeSheet(s.d()).tables[0]?.range).toBe('A1:B4');
  });
});
