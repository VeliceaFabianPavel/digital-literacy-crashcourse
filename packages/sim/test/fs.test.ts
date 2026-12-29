import { beforeEach, describe, expect, it } from 'vitest';
import * as fs from '../src/fs.ts';

const NOW = '2027-04-12T09:00:00';
const text = (t = 'x'): fs.FileContent => ({ type: 'text', text: t });
let disk: fs.Fs;
const names = (folder: string) => fs.sorted(fs.children(disk, folder), { key: 'name', down: false }).map((n) => n.name);
const add = (parent: string, name: string, content = text()) => fs.createFile(disk, parent, name, content, NOW);

beforeEach(() => {
  disk = fs.emptyFs(NOW);
});

describe('names', () => {
  it('splits the extension', () => {
    expect(fs.splitName('Price list.v2.XLSX')).toEqual({ base: 'Price list.v2', ext: 'xlsx' });
    expect(fs.splitName('.hidden')).toEqual({ base: '.hidden', ext: '' });
  });
  it('numbers new folders as Windows does', () => {
    fs.createFolder(disk, 'documents', NOW);
    fs.createFolder(disk, 'documents', NOW);
    expect(names('documents')).toEqual(['New folder', 'New folder (2)']);
  });
  it('refuses bad, empty and taken names', () => {
    const a = add('documents', 'a.txt');
    add('documents', 'b.txt');
    expect(fs.rename(disk, a.id, 'what?.txt')).toEqual({ ok: false, error: 'characters' });
    expect(fs.rename(disk, a.id, '  ')).toEqual({ ok: false, error: 'empty' });
    expect(fs.rename(disk, a.id, 'B.TXT')).toEqual({ ok: false, error: 'exists' });
    expect(fs.rename(disk, a.id, 'A.txt').ok).toBe(true);
  });
});

describe('copy and move', () => {
  it('names a copy in the same folder', () => {
    const a = add('documents', 'List.xlsx');
    fs.copy(disk, [a.id], 'documents');
    fs.copy(disk, [a.id], 'documents');
    expect(names('documents')).toEqual(['List - Copy (2).xlsx', 'List - Copy.xlsx', 'List.xlsx']);
  });
  it('copies a folder with everything in it', () => {
    const folder = fs.createFolder(disk, 'documents', NOW, 'Invoices');
    add(folder.id, 'March.pdf');
    fs.copy(disk, [folder.id], 'desktop');
    expect(fs.find(disk, 'Desktop/Invoices/March.pdf')).toBeDefined();
    expect(fs.find(disk, 'Documents/Invoices/March.pdf')).toBeDefined();
  });
  it('replaces or skips a file with the same name', () => {
    const fresh = add('downloads', 'a.txt', text('new'));
    add('documents', 'a.txt', text('old'));
    expect(fs.clashes(disk, [fresh.id], 'documents')).toHaveLength(1);
    fs.move(disk, [fresh.id], 'documents', 'skip');
    expect(fs.find(disk, 'Documents/a.txt')?.content).toEqual(text('old'));
    fs.move(disk, [fresh.id], 'documents', 'replace');
    expect(fs.find(disk, 'Documents/a.txt')?.content).toEqual(text('new'));
    expect(names('downloads')).toEqual([]);
  });
  it('does not move a folder into itself', () => {
    const outer = fs.createFolder(disk, 'documents', NOW, 'Outer');
    const inner = fs.createFolder(disk, outer.id, NOW, 'Inner');
    expect(fs.move(disk, [outer.id], inner.id)).toEqual({ ok: false, error: 'inside-itself' });
  });
});

describe('undo', () => {
  it('takes back rename, move, delete and copy, one at a time', () => {
    const a = add('documents', 'a.txt');
    fs.rename(disk, a.id, 'b.txt');
    fs.move(disk, [a.id], 'desktop');
    fs.recycle(disk, [a.id], NOW);
    expect([fs.undo(disk), fs.pathOf(disk, a.id)]).toEqual(['Delete', 'Desktop/b.txt']);
    expect([fs.undo(disk), fs.pathOf(disk, a.id)]).toEqual(['Move', 'Documents/b.txt']);
    expect([fs.undo(disk), fs.pathOf(disk, a.id)]).toEqual(['Rename', 'Documents/a.txt']);
    expect([fs.redo(disk), fs.pathOf(disk, a.id)]).toEqual(['Rename', 'Documents/b.txt']);
  });
});

describe('Recycle Bin', () => {
  it('puts a file back where it was, even when the name is taken now', () => {
    const a = add('documents', 'a.txt');
    fs.recycle(disk, [a.id], NOW);
    add('documents', 'a.txt');
    fs.restore(disk, [a.id]);
    expect(names('documents')).toEqual(['a (2).txt', 'a.txt']);
    expect(disk.nodes[a.id]?.origin).toBeUndefined();
  });
  it('cannot undo an emptied bin', () => {
    fs.recycle(disk, [add('documents', 'a.txt').id], NOW);
    fs.emptyBin(disk);
    expect(fs.undo(disk)).toBeNull();
    expect(fs.children(disk, 'bin')).toEqual([]);
  });
});

describe('search and sort', () => {
  it('finds names, endings and words inside files', () => {
    add('documents', 'Delivery round.docx', { type: 'text', text: 'side door' });
    const folder = fs.createFolder(disk, 'documents', NOW, 'Old');
    add(folder.id, 'door code.txt');
    expect(fs.search(disk, 'documents', 'DOOR').map((n) => n.name).sort()).toEqual(['Delivery round.docx', 'door code.txt']);
    expect(fs.search(disk, 'c', '*.docx')).toHaveLength(1);
    expect(fs.search(disk, 'downloads', 'door')).toEqual([]);
  });
  it('keeps folders first and counts like a person', () => {
    for (const n of ['File 10.txt', 'File 2.txt']) add('documents', n);
    fs.createFolder(disk, 'documents', NOW, 'Zoo');
    expect(names('documents')).toEqual(['Zoo', 'File 2.txt', 'File 10.txt']);
  });
});

describe('zip', () => {
  it('packs and unpacks a folder', () => {
    const folder = fs.createFolder(disk, 'documents', NOW, 'Invoices');
    add(folder.id, 'March.pdf');
    const zip = fs.zip(disk, [folder.id], NOW);
    expect(zip?.name).toBe('Invoices.zip');
    fs.move(disk, [zip?.id ?? ''], 'downloads');
    fs.extractAll(disk, zip?.id ?? '', NOW);
    expect(fs.find(disk, 'Downloads/Invoices/Invoices/March.pdf')).toBeDefined();
  });
});

describe('USB drive', () => {
  it('damages a file that was still being written', () => {
    fs.plugUsb(disk, 'USB Drive', NOW);
    const a = add('documents', 'Price list.xlsx');
    const made = fs.copy(disk, [a.id], fs.USB_ID);
    const id = made.ok ? (made.ids[0] ?? '') : '';
    expect(fs.pullUsb(disk, [id])).toEqual([id]);
    expect(disk.nodes[id]?.content).toEqual({ type: 'damaged' });
    expect(disk.nodes[a.id]?.content).toEqual(text());
  });
  it('deletes from USB at once, without the Recycle Bin', () => {
    fs.plugUsb(disk, 'USB Drive', NOW);
    fs.recycle(disk, [add(fs.USB_ID, 'a.txt').id], NOW);
    expect(fs.children(disk, 'bin')).toEqual([]);
  });
});
