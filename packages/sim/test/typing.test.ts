import { describe, expect, it } from 'vitest';
import { addTableRow, backspace, blockText, caret, deleteNext, deleteTableRow, docOf, docText, emptyTable, inside, insertText, lookAt, para, removeSpan, selectedText, setTableCell, splitLine, wholeDoc, type Doc } from '../src/index.ts';

const doc = docOf([para('Dear Marta', 'h1'), para('We send flour.'), para('Kind regards')]);
const lines = (d: Doc) => d.blocks.map((b) => (b.kind === 'p' ? blockText(b) : b.kind));

describe('typing', () => {
  it('puts letters at the cursor and moves it', () => {
    const { doc: next, sel } = insertText(doc, caret(1, 8), 'rye ');
    expect(lines(next)[1]).toBe('We send rye flour.');
    expect(sel).toEqual(caret(1, 12));
  });

  it('takes the look of the letter before the cursor', () => {
    const bold = docOf([para('', 'normal', { runs: [{ text: 'Total', b: true }, { text: ' now' }] })]);
    expect(insertText(bold, caret(0, 5), 's').doc.blocks[0]).toMatchObject({ runs: [{ text: 'Totals', b: true }, { text: ' now' }] });
    expect(insertText(bold, caret(0, 9), '!', { i: true }).doc.blocks[0]).toMatchObject({ runs: [{ text: 'Total' }, { text: ' now' }, { text: '!', i: true }] });
  });

  it('replaces a selection over several paragraphs', () => {
    const { doc: next } = insertText(doc, { from: { block: 2, offset: 4 }, to: { block: 0, offset: 4 } }, ' ');
    expect(lines(next)).toEqual(['Dear  regards']);
  });

  it('makes a paragraph of each pasted line', () => {
    expect(lines(insertText(doc, caret(2, 12), ',\nOffice').doc)).toEqual(['Dear Marta', 'We send flour.', 'Kind regards,', 'Office']);
  });
});

describe('Enter, Backspace and Delete', () => {
  it('goes on with normal text after a heading', () => {
    const { doc: next, sel } = splitLine(doc, caret(0, 10));
    expect(next.blocks[1]).toMatchObject({ style: 'normal', runs: [] });
    expect(sel).toEqual(caret(1, 0));
    expect(splitLine(doc, caret(0, 4)).doc.blocks[1]).toMatchObject({ style: 'h1' });
  });

  it('ends a list with Enter on an empty line', () => {
    const list = docOf([para('Flour', 'normal', { list: 'bullet' })]);
    const more = splitLine(list, caret(0, 5));
    expect(more.doc.blocks[1]).toMatchObject({ list: 'bullet' });
    expect(splitLine(more.doc, more.sel).doc.blocks[1]).not.toHaveProperty('list');
  });

  it('joins two paragraphs and removes a page break', () => {
    expect(lines(backspace(doc, caret(1, 0)).doc)[0]).toBe('Dear MartaWe send flour.');
    const broken = docOf([para('a'), { kind: 'break' }, para('b')]);
    expect(lines(backspace(broken, caret(2, 0)).doc)).toEqual(['a', 'b']);
    expect(lines(deleteNext(broken, caret(0, 1)).doc)).toEqual(['a', 'b']);
  });

  it('deletes whole words with Ctrl', () => {
    expect(lines(backspace(doc, caret(1, 14), true).doc)[1]).toBe('We send ');
    expect(lines(deleteNext(doc, caret(1, 2), true).doc)[1]).toBe('We flour.');
  });

  it('stops at the start and at a table', () => {
    expect(backspace(doc, caret(0, 0)).doc).toBe(doc);
    const table = docOf([emptyTable(2, 2), para('x')]);
    expect(backspace(table, caret(1, 0)).doc).toBe(table);
  });
});

describe('selection', () => {
  it('reads the selected words', () => {
    expect(selectedText(doc, { from: { block: 0, offset: 5 }, to: { block: 1, offset: 2 } })).toBe('Marta\nWe');
    expect(selectedText(doc, wholeDoc(doc))).toBe(docText(doc));
    expect(docText(removeSpan(doc, wholeDoc(doc)).doc)).toBe('');
  });

  it('tells which look is on', () => {
    const mixed = docOf([para('', 'h2', { runs: [{ text: 'ab' }, { text: 'cd', b: true }] })]);
    expect(lookAt(mixed, caret(0, 3)).run.b).toBe(true);
    expect(lookAt(mixed, caret(0, 1)).run.b).toBeUndefined();
    expect(lookAt(mixed, caret(0, 1)).paragraph?.style).toBe('h2');
  });

  it('comes back into the text after an undo', () => {
    expect(inside(docOf([para('ab')]), caret(4, 9))).toEqual(caret(0, 0));
    expect(inside(docOf([emptyTable(1, 1), para('ab')]), null)).toEqual(caret(1, 0));
  });
});

describe('tables', () => {
  it('fills cells, adds and deletes rows', () => {
    const start = docOf([emptyTable(2, 2)]);
    const filled = addTableRow(setTableCell(start, 0, 1, 0, 'Flour'), 0, 1);
    expect(filled.blocks[0]).toMatchObject({ rows: [['', ''], ['Flour', ''], ['', '']] });
    expect(deleteTableRow(filled, 0, 2).blocks[0]).toMatchObject({ rows: [['', ''], ['Flour', '']] });
    expect(deleteTableRow(docOf([emptyTable(1, 1)]), 0, 0).blocks).toEqual([]);
  });
});
