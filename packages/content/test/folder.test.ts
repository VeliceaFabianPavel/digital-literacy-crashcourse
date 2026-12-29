import { describe, expect, it } from 'vitest';
import { checkFolder, marker, MESSY, type MessyFile } from '../src/real/folder.ts';

const bytes = (no: number) => new TextEncoder().encode(`something ${marker(no)} something`);
const good = (f: MessyFile) => `Sorted/${f.shelf}/${f.rename ? `${f.rename.who} invoice ${f.rename.month}.pdf` : f.name}`;
const hand = (path: (f: MessyFile) => string | null) => checkFolder({ name: 'x.zip', bytes: new Uint8Array(), parts: Object.fromEntries(MESSY.flatMap((f) => { const p = path(f); return p ? [[p, bytes(f.no)]] : []; })) });
const wrong = (points: { ok: boolean; text: string }[]) => points.filter((p) => !p.ok).map((p) => p.text);

describe('the messy folder', () => {
  it('has 40 files with different names', () => {
    expect(MESSY).toHaveLength(40);
    expect(new Set(MESSY.map((f) => f.name)).size).toBe(40);
  });
  it('accepts a sorted folder', () => {
    expect(wrong(hand(good))).toEqual([]);
  });
  it('accepts other ways to write the folder and the date', () => {
    expect(wrong(hand((f) => `${f.shelf.toLowerCase()}/${f.rename ? `2027 ${f.rename.month.slice(5)} ${f.rename.who.toUpperCase()}.pdf` : f.name}`.replace('invoices/', 'Invoice/')))).toEqual([]);
    expect(wrong(hand((f) => (f.name === 'scan0051.pdf' ? 'Invoices/Northmill March 2027.pdf' : good(f))))).toEqual([]);
  });
  it('names the file that is in the wrong place', () => {
    expect(wrong(hand((f) => (f.name === 'Untitled.docx' ? 'Letters/Untitled.docx' : good(f))))).toEqual(['Orders: 1 of 10 files are in another place. For example, "Untitled.docx" is in "Letters", and it is an order from Harbour Street Bakery.']);
  });
  it('says which files are missing', () => {
    expect(wrong(hand((f) => (f.name === 'asdf.txt' ? null : good(f))))).toEqual(['The zip has 39 of the 40 files. Missing: asdf.txt.']);
  });
  it('explains how a scan should be named', () => {
    expect(wrong(hand((f) => (f.name === 'scan0052.pdf' ? 'Invoices/scan0052.pdf' : good(f))))[0]).toContain('"Dalby invoice 2027-02"');
    expect(wrong(hand((f) => (f.name === 'scan0052.pdf' ? 'Invoices/Dalby.pdf' : good(f))))[0]).toContain('and the month');
  });
  it('recognises a zip that is not from the course', () => {
    expect(checkFolder({ name: 'x.zip', bytes: new Uint8Array(), parts: { 'a.txt': new TextEncoder().encode('hello') } })[0]?.text).toContain('none of the files');
  });
});
