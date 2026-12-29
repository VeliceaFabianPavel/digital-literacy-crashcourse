import { beforeEach, describe, expect, it } from 'vitest';
import {
  acceptPerson, activeTab, answerPermission, answerUnsaved, applyRules, askRestart, askSaveAs, checkMessage, checkUpdates, children, cleanStorage, closeTab, commitRename, createFile, createFolder, deleteItems, deliver, endTask, find, finishSaveAs, fromAddressBar,
  installUpdates, joinMeeting, leaveMeeting, navigate, newPc, newTab, OFFICE_PRINTER, openApp, openChannel, openMessage, paste, presentWindow, print, putAway, queryOf, readRecipients, reportMessage, requestClose, restartPc, restoreItems, saidIn, save, say,
  searchMail, searchStart, sendToPrinter, shareableWindows, signInFrom, snipText, startMessage, step, submitForm, suggest, takeSnip, toClipboard, transfer, trySend, updatesReady, winOf, write, type Pc,
} from '../src/index.ts';

const me = { name: 'Office', address: 'office@lumenbakery.example' };
const ines = { name: 'Ines Calder', address: 'ines@lumenbakery.example' };
const tomas = { name: 'Tomas Reiter', address: 'tomas@lumenbakery.example' };
const NOW = '2027-04-12T09:00:00';

let pc: Pc;
beforeEach(() => {
  pc = newPc(NOW, me, ['explorer']);
  pc.mail.contacts = [ines, tomas];
});

describe('browser', () => {
  const data = () => {
    const w = winOf(pc, 'browser');
    if (!w) throw new Error('The browser is closed.');
    return w.data;
  };
  beforeEach(() => openApp(pc, 'browser'));

  it('reads the address bar as an address or as a search', () => {
    expect(fromAddressBar('millbrook.example/recycling')).toBe('millbrook.example/recycling');
    expect(queryOf(fromAddressBar('rye flour & price'))).toBe('rye flour & price');
  });

  it('goes back and forward, and forgets the way forward after a new page', () => {
    navigate(pc, data(), 'a.example');
    navigate(pc, data(), 'b.example');
    step(pc, data(), 'back');
    expect(activeTab(data()).url).toBe('a.example');
    step(pc, data(), 'forward');
    expect(activeTab(data()).url).toBe('b.example');
    step(pc, data(), 'back');
    navigate(pc, data(), 'c.example');
    expect(activeTab(data()).forward).toEqual([]);
  });

  it('opens a tab beside the active one and keeps the last tab open', () => {
    newTab(pc, data(), 'a.example');
    expect(data().tabs).toHaveLength(2);
    expect(closeTab(data(), data().active)).toBe(true);
    expect(closeTab(data(), data().active)).toBe(false);
  });

  it('writes no history in a private tab', () => {
    newTab(pc, data(), 'secret.example', { private: true });
    expect(pc.web.history).toEqual([]);
  });

  it('never keeps a password, a code or a card number from a form', () => {
    submitForm(pc, 'parcel.example/pay', 'pay', { street: 'Canal Yard 3', cardNumber: '4111 1111', password: 'hunter2', smsCode: '123456' });
    expect(pc.web.sent[0]?.values).toEqual({ street: 'Canal Yard 3' });
    expect(JSON.stringify(pc)).not.toMatch(/4111|hunter2|123456/);
    expect(pc.facts).toContain('typed-secret:parcel.example');
  });

  it('shows false warnings after notifications were allowed', () => {
    answerPermission(pc, 'junk.example', 'notifications', true);
    expect(pc.notices).toHaveLength(1);
  });

  it('signs in with the password of the vault or with a passkey', () => {
    const item = { id: 'v1', name: 'Tarn Bank', site: 'tarnbank.example', user: 'Office', password: 'three-random-words', weak: null, passkey: false } as const;
    expect(signInFrom(item, 'password', 'office', 'three-random-words')).toBeNull();
    expect(signInFrom(item, 'password', 'office', 'wrong')).toMatch(/not correct/);
    expect(signInFrom(item, 'passkey', '', '')).toMatch(/no passkey/);
  });
});

describe('mail', () => {
  beforeEach(() => {
    openApp(pc, 'mail');
    deliver(pc.mail, { id: 'a', from: ines, to: [me, tomas], at: NOW, subject: 'Van', body: ['The van is in the garage.'] });
    deliver(pc.mail, { id: 'b', from: tomas, at: '2027-04-11T09:00:00', subject: 'Trays', body: ['18 trays'] });
  });
  const message = (id: string) => pc.mail.messages.find((m) => m.id === id);
  const composing = () => {
    const c = winOf(pc, 'mail')?.data.compose;
    if (!c) throw new Error('No message is being written.');
    return c;
  };

  it('fills in the people of an answer', () => {
    expect(startMessage(pc.mail, 'reply', message('a'))).toMatchObject({ to: ines.address, cc: '', subject: 'Re: Van' });
    expect(startMessage(pc.mail, 'reply-all', message('a')).cc).toBe(tomas.address);
    expect(startMessage(pc.mail, 'forward', message('a')).to).toBe('');
  });

  it('knows people by name and names a broken address', () => {
    expect(readRecipients(pc.mail, 'ines calder; tomas@lumenbakery').problems).toEqual(['tomas@lumenbakery']);
    expect(suggest(pc.mail, 'Ines; rei')).toEqual([tomas]);
    expect(acceptPerson('ines@lumenbakery.example; to', tomas)).toBe('ines@lumenbakery.example; tomas@lumenbakery.example; ');
  });

  it('stops when a file is mentioned but not attached', () => {
    write(pc, 'reply', 'a');
    composing().body = 'Please find the list attached.';
    expect(checkMessage(pc.mail, composing())).toEqual({ kind: 'attachment' });
    trySend(pc);
    expect(pc.dialog?.kind).toBe('send-check');
    composing().body = 'Thank you.';
    trySend(pc);
    expect(pc.mail.messages.at(-1)).toMatchObject({ folder: 'sent', answers: 'a' });
  });

  it('finds words in the text, but not in deleted messages', () => {
    expect(searchMail(pc.mail, 'garage').map((m) => m.id)).toEqual(['a']);
    expect(searchMail(pc.mail, 'from:tomas').map((m) => m.id)).toEqual(['b']);
    putAway(pc, 'a', 'deleted');
    expect(searchMail(pc.mail, 'garage')).toEqual([]);
  });

  it('applies a rule to old and new messages', () => {
    pc.mail.folders.push('Orders');
    pc.mail.rules.push({ id: 'r', field: 'subject', contains: 'tray', action: 'move', folder: 'Orders' });
    applyRules(pc.mail);
    deliver(pc.mail, { id: 'c', from: ines, at: NOW, subject: 'More trays', body: [''] });
    expect(pc.mail.messages.filter((m) => m.folder === 'Orders').map((m) => m.id)).toEqual(['b', 'c']);
  });

  it('takes a reported message out of the inbox', () => {
    openMessage(pc, 'a');
    reportMessage(pc, 'a', 'phishing');
    expect(pc.mail.reported).toEqual(['a']);
    expect(message('a')?.folder).toBe('deleted');
    expect(winOf(pc, 'mail')?.data.open).toBeNull();
  });
});

describe('chat and meetings', () => {
  it('keeps what he said apart by channel', () => {
    pc.chat.channels = [{ id: 'all', name: 'Everyone', people: ['Ines', 'Tomas'], unread: true, lines: [] }, { id: 't', name: 'Tomas', people: ['Tomas'], unread: false, lines: [] }];
    openApp(pc, 'chat');
    openChannel(pc, 'all');
    say(pc, 'all', ' Hello ');
    say(pc, 't', '   ');
    expect(saidIn(pc, 'Everyone')).toEqual(['Hello']);
    expect(saidIn(pc, 'Tomas')).toEqual([]);
    expect(pc.chat.channels[0]?.unread).toBe(false);
  });

  it('remembers that the whole screen was shown', () => {
    pc.meeting = { title: 'Team', people: ['Ines'], mic: true, camera: false, hand: false, sharing: null, shared: [], lines: [], joined: false, left: false };
    openApp(pc, 'meet');
    openApp(pc, 'notepad');
    joinMeeting(pc);
    expect(shareableWindows(pc)).toHaveLength(1);
    presentWindow(pc, null);
    expect(pc.facts).toContain('shared-whole-screen');
    leaveMeeting(pc);
    expect(pc.meeting).toMatchObject({ left: true, sharing: null });
  });
});

describe('files in windows', () => {
  const at = (path: string) => find(pc.fs, path);

  it('asks before it replaces a file with the same name', () => {
    const orders = createFolder(pc.fs, 'documents', NOW, 'Orders');
    const a = createFile(pc.fs, 'documents', 'a.txt', { type: 'text', text: 'new' }, NOW);
    createFile(pc.fs, orders.id, 'a.txt', { type: 'text', text: 'old' }, NOW);
    transfer(pc, [a.id], orders.id, true);
    expect(pc.dialog?.kind).toBe('clash');
    pc.dialog = null;
    transfer(pc, [a.id], orders.id, true, 'replace');
    expect(at('Documents/Orders/a.txt')?.content).toEqual({ type: 'text', text: 'new' });
    expect(at('Documents/a.txt')).toBeUndefined();
  });

  it('cuts and pastes, and names a copy in the same folder', () => {
    const a = createFile(pc.fs, 'documents', 'a.txt', { type: 'text', text: 'x' }, NOW);
    toClipboard(pc, [a.id], false);
    paste(pc, 'documents');
    expect(at('Documents/a - Copy.txt')).toBeDefined();
    toClipboard(pc, [a.id], true);
    paste(pc, 'desktop');
    expect(at('Desktop/a.txt')?.id).toBe(a.id);
  });

  it('warns when the ending of a file name changes', () => {
    const a = createFile(pc.fs, 'desktop', 'a.txt', { type: 'text', text: '' }, NOW);
    pc.system.extensions = true;
    pc.desktop.renaming = a.id;
    commitRename(pc, 'desktop', 'a');
    expect(pc.dialog?.kind).toBe('extension');
  });

  it('brings a deleted file back to its place', () => {
    const a = createFile(pc.fs, 'documents', 'a.txt', { type: 'text', text: '' }, NOW);
    deleteItems(pc, [a.id], false);
    expect(at('Documents/a.txt')).toBeUndefined();
    restoreItems(pc, [a.id]);
    expect(at('Documents/a.txt')).toBeDefined();
  });
});

describe('saving and printing', () => {
  const notepad = () => {
    const w = winOf(pc, 'notepad');
    if (!w) throw new Error('Notepad is closed.');
    return w;
  };

  it('asks for a name the first time and saves at once later', () => {
    openApp(pc, 'notepad');
    notepad().data.text = 'Flour';
    save(pc, notepad().id);
    if (pc.dialog?.kind !== 'save-as') throw new Error('No save window.');
    pc.dialog.name = 'Shopping';
    expect(finishSaveAs(pc)).toBe(true);
    expect(find(pc.fs, 'Documents/Shopping.txt')?.content).toEqual({ type: 'text', text: 'Flour' });
    notepad().data.text = 'Flour, salt';
    save(pc, notepad().id);
    expect(pc.dialog).toBeNull();
    expect(find(pc.fs, 'Documents/Shopping.txt')?.content).toEqual({ type: 'text', text: 'Flour, salt' });
  });

  it('asks before it closes a text that is not saved', () => {
    openApp(pc, 'notepad');
    notepad().data.text = 'Flour';
    requestClose(pc, notepad().id);
    expect(pc.dialog?.kind).toBe('unsaved');
    answerUnsaved(pc, 'cancel');
    expect(winOf(pc, 'notepad')).toBeDefined();
    requestClose(pc, notepad().id);
    answerUnsaved(pc, 'discard');
    expect(winOf(pc, 'notepad')).toBeUndefined();
  });

  it('saves a copy as PDF and leaves the text as it was', () => {
    const note = createFile(pc.fs, 'documents', 'Rota.txt', { type: 'text', text: 'Friday: Owen' }, NOW);
    openApp(pc, 'notepad', { file: note.id, text: 'Friday: Owen', saved: 'Friday: Owen' });
    askSaveAs(pc, notepad().id, 'pdf');
    expect(finishSaveAs(pc)).toBe(true);
    expect(find(pc.fs, 'Documents/Rota.pdf')?.content?.type).toBe('pdf');
    expect(find(pc.fs, 'Documents/Rota.txt')?.content?.type).toBe('text');
  });

  it('puts work into the queue of a printer that is off', () => {
    const printer = pc.system.printers.find((p) => p.id === OFFICE_PRINTER);
    if (!printer) throw new Error('No printer.');
    printer.online = false;
    openApp(pc, 'notepad');
    print(pc, notepad().id, OFFICE_PRINTER, 1);
    sendToPrinter(pc, 'Rota', OFFICE_PRINTER);
    expect(printer.jobs).toHaveLength(2);
  });
});

describe('system', () => {
  it('installs updates in the order of Windows', () => {
    pc.system.updates = ['2027-04 Security Update'];
    checkUpdates(pc);
    expect(pc.system.update).toBe('found');
    installUpdates(pc);
    updatesReady(pc);
    openApp(pc, 'notepad');
    restartPc(pc);
    expect(pc.system).toMatchObject({ update: 'done', updates: [] });
    expect(pc.windows).toEqual([]);
    expect(pc.shell.locked).toBe(true);
  });

  it('frees only the space that was chosen', () => {
    pc.system.storage.items = [{ id: 'temp', name: 'Temporary files', gb: 4, clean: true }, { id: 'bin', name: 'Recycle Bin', gb: 2, clean: true }];
    pc.system.storage.picked = ['temp'];
    cleanStorage(pc);
    expect(pc.system.storage.items.map((i) => i.gb)).toEqual([0, 2]);
  });

  it('tells a frozen app from one that worked', () => {
    openApp(pc, 'notepad');
    const w = openApp(pc, 'browser');
    w.frozen = true;
    endTask(pc, w.id);
    expect(pc.facts).toContain('ended:browser');
    expect(children(pc.fs, 'desktop')).toEqual([]);
  });

  it('finds apps, settings and files from Start', () => {
    createFile(pc.fs, 'documents', 'Phone list.txt', { type: 'text', text: '' }, NOW);
    expect(searchStart(pc, 'print')[0]).toMatchObject({ kind: 'setting', page: 'printers' });
    expect(searchStart(pc, 'phone list')[0]).toMatchObject({ kind: 'file' });
    expect(searchStart(pc, 'screenshot')[0]).toMatchObject({ kind: 'app', app: 'snip' });
  });

  it('asks before a restart that would lose work', () => {
    openApp(pc, 'notepad');
    askRestart(pc);
    expect(pc.shell.locked).toBe(true);
    pc.shell.locked = false;
    openApp(pc, 'notepad', { text: 'Not saved', saved: '' });
    askRestart(pc);
    expect(pc.dialog?.kind).toBe('restart');
    expect(pc.facts).not.toContain('lost-work');
    restartPc(pc);
    expect(pc.facts).toContain('lost-work');
  });

  it('brings back after a restart what starts together with Windows', () => {
    pc.system.load.push({ id: 'deals', name: 'Deal Finder Helper', cpu: 70, memory: 600 });
    restartPc(pc);
    expect(pc.system.load).toHaveLength(1);
    for (const s of pc.system.startup) s.on = false;
    restartPc(pc);
    expect(pc.system.load).toEqual([]);
  });

  it('makes the printer that was used last the default, until he switches this off', () => {
    openApp(pc, 'notepad');
    pc.system.defaultPrinter = 'pdf';
    print(pc, winOf(pc, 'notepad')?.id ?? '', OFFICE_PRINTER, 1);
    expect(pc.system.defaultPrinter).toBe(OFFICE_PRINTER);
    pc.system.manageDefault = false;
    print(pc, winOf(pc, 'notepad')?.id ?? '', 'pdf', 1);
    expect(pc.system.defaultPrinter).toBe(OFFICE_PRINTER);
  });

  it('keeps a message back while there is no internet', () => {
    pc.chat.channels = [{ id: 'all', name: 'Everyone', people: [], unread: false, lines: [] }];
    pc.system.airplane = true;
    expect(say(pc, 'all', 'Hello')).toBe(false);
    pc.system.airplane = false;
    expect(say(pc, 'all', 'Hello')).toBe(true);
    expect(saidIn(pc, 'Everyone')).toEqual(['Hello']);
  });

  it('saves a screenshot as a file and copies it', () => {
    openApp(pc, 'snip');
    const snip = { title: 'Message', w: 200, h: 100, items: [{ x: 8, y: 20, size: 14, text: 'Error 4071' }] };
    takeSnip(pc, snip);
    takeSnip(pc, snip);
    const files = children(pc.fs, find(pc.fs, 'Pictures/Screenshots')?.id ?? '');
    expect(files.map((f) => f.name).sort()).toEqual(['Screenshot 2027-04-12 0900 (1).png', 'Screenshot 2027-04-12 0900.png']);
    expect(files[0]?.content?.type === 'image' && snipText(files[0].content.image)).toBe('Error 4071');
    expect(pc.clipboard?.kind).toBe('snip');
  });
});
