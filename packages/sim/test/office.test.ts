import { zipSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { docOf, headings, para, docText, toggleMark, setStyle, toggleList, typos, replaceText, addComment, insertBlock } from '../src/doc.ts';
import { readDocx, writeDocx } from '../src/office/docx.ts';
import { parseXml, textOf } from '../src/office/xml.ts';
import { readXlsx, writeXlsx } from '../src/office/xlsx.ts';
import { unpack } from '../src/office/zipfile.ts';
import { emptySheet } from '../src/sheet/book.ts';
import { formatCells, parseRange, setCell, todaySerial } from '../src/sheet/edit.ts';

const TODAY = todaySerial('2027-04-12');
const span = (block: number, from: number, to: number, last = block) => ({ from: { block, offset: from }, to: { block: last, offset: to } });

describe('document editing', () => {
  const doc = docOf([para('Dear Ruth'), para('We recieved the flour.'), para('Kind regards')]);
  it('sets styles, lists and marks', () => {
    expect(headings(setStyle(doc, span(0, 0, 0), 'h1'))).toEqual([{ style: 'h1', text: 'Dear Ruth' }]);
    const listed = toggleList(doc, span(0, 0, 3, 1), 'bullet');
    expect(listed.blocks.map((b) => (b.kind === 'p' ? b.list : null))).toEqual(['bullet', 'bullet', undefined]);
    expect(toggleList(listed, span(0, 0, 3, 1), 'bullet').blocks[0]).toEqual(doc.blocks[0]);
    const bold = toggleMark(doc, span(0, 5, 9), 'b');
    expect(bold.blocks[0]).toMatchObject({ runs: [{ text: 'Dear ' }, { text: 'Ruth', b: true }] });
    expect(docText(toggleMark(bold, span(0, 5, 9), 'b'))).toBe(docText(doc));
  });
  it('finds and corrects typing errors', () => {
    const [typo] = typos(doc);
    expect(typo).toEqual({ block: 1, from: 3, to: 11, word: 'recieved', fix: 'received' });
    expect(docText(replaceText(doc, 1, 3, 11, 'received'))).toContain('We received the flour.');
  });
  it('splits a paragraph for a page break', () => {
    const out = insertBlock(doc, { block: 1, offset: 3 }, { kind: 'break' });
    expect(out.blocks.map((b) => b.kind)).toEqual(['p', 'p', 'break', 'p', 'p']);
  });
  it('marks the words a comment is about', () => {
    const out = addComment(doc, span(1, 0, 2), 'Priya', 'Who is we?');
    expect(out.blocks[1]).toMatchObject({ runs: [{ text: 'We', comment: 'c1' }, { text: ' recieved the flour.' }] });
  });
});

describe('Word files', () => {
  it('writes and reads back the same document', () => {
    const doc = docOf([para('CV', 'title'), para('Work', 'h1'), para('Oven & "trays" <2>', 'normal', { list: 'bullet' }), para('Second', 'normal', { list: 'number' }), { kind: 'table', header: true, rows: [['Item', 'Price'], ['Rye', '€21.90']] }]);
    const back = readDocx(writeDocx(doc));
    if (!back.ok) throw new Error(back.problem);
    expect(back.doc.blocks.slice(0, 4)).toEqual(doc.blocks.slice(0, 4));
    expect(back.doc.blocks[4]).toMatchObject({ kind: 'table', rows: [['Item', 'Price'], ['Rye', '€21.90']] });
  });
  it('recognises heading styles by their built-in name when the id is translated', () => {
    const styles = '<w:styles xmlns:w="w"><w:style w:styleId="Titlu1"><w:name w:val="heading 1"/></w:style></w:styles>';
    const body = '<w:document xmlns:w="w"><w:body><w:p><w:pPr><w:pStyle w:val="Titlu1"/></w:pPr><w:r><w:t>Work</w:t></w:r></w:p></w:body></w:document>';
    const back = readDocx(zipSync({ 'word/document.xml': strToU8(body), 'word/styles.xml': strToU8(styles) }));
    expect(back.ok && headings(back.doc)).toEqual([{ style: 'h1', text: 'Work' }]);
  });
  it('says what is wrong with other files', () => {
    expect(readDocx(strToU8('hello'))).toEqual({ ok: false, problem: 'not-a-zip' });
    expect(readDocx(new Uint8Array([0xd0, 0xcf, 1, 2]))).toEqual({ ok: false, problem: 'locked' });
    expect(readDocx(zipSync({ 'a.txt': strToU8('x') }))).toEqual({ ok: false, problem: 'not-word' });
    expect(readDocx(new Uint8Array(11 * 1024 * 1024))).toEqual({ ok: false, problem: 'too-big' });
  });
});

describe('Excel files', () => {
  it('writes and reads back values, formulas and formats', () => {
    let s = emptySheet('Orders');
    for (const [name, raw] of Object.entries({ A1: 'Item', B1: 'Price', A2: 'Rye', B2: '€21.90', A3: 'Date', B3: '12/04/2027', B4: '=B2*2', A5: "'007", B5: '19%' })) s = setCell(s, name, raw);
    s = formatCells(s, parseRange('A1:B1'), { bold: true });
    const back = readXlsx(writeXlsx({ sheets: [s] }, TODAY));
    if (!back.ok) throw new Error(back.problem);
    const cells = back.book.sheets[0]?.cells ?? {};
    expect(cells.B4).toMatchObject({ raw: '=B2*2', saved: 43.8, format: 'currency' });
    expect(cells.B3).toMatchObject({ raw: '12/04/2027', format: 'date' });
    expect(cells.A5?.raw).toBe("'007");
    expect(cells.B5).toMatchObject({ raw: '19%', format: 'percent' });
  });
  it('expands shared formulas, as Excel saves filled columns', () => {
    const sheet = '<worksheet><sheetData><row r="2"><c r="C2"><f t="shared" ref="C2:C3" si="0">A2*B2</f><v>6</v></c></row><row r="3"><c r="C3"><f t="shared" si="0"/><v>8</v></c></row></sheetData></worksheet>';
    const back = readXlsx(zipSync({
      'xl/workbook.xml': strToU8('<workbook><sheets><sheet name="S" r:id="rId1"/></sheets></workbook>'),
      'xl/_rels/workbook.xml.rels': strToU8('<Relationships><Relationship Id="rId1" Type="x/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'),
      'xl/worksheets/sheet1.xml': strToU8(sheet),
    }));
    expect(back.ok && back.book.sheets[0]?.cells.C3).toMatchObject({ raw: '=A3*B3', saved: 8 });
  });
});

describe('files from outside', () => {
  it('ignores entities and does not expand them', () => {
    const xml = '<!DOCTYPE x [<!ENTITY a "aaaa">]><r>&a; &amp; &#65;</r>';
    expect(textOf(parseXml(xml))).toContain('& A');
  });
  it('stops at too many entries', () => {
    const many = Object.fromEntries(Array.from({ length: 1600 }, (_, i) => [`${i}.txt`, strToU8('x')]));
    expect(unpack(zipSync(many))).toEqual({ ok: false, problem: 'too-many' });
  });
});
