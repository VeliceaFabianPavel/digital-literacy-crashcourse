import type { CourseEvent } from '@lumen/content/progress';
import type { FastifyInstance } from 'fastify';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.ts';
import { backUp, isLate, restore, untilNight } from '../src/copies.ts';
import { hashPin } from '../src/secrets.ts';
import { Store, type Role } from '../src/store.ts';

const KEYS: Record<Role, string> = { learner: 'learner-link-with-enough-letters', mentor: 'mentor-link-with-enough-letters' };
const PINS: Record<Role, string> = { learner: '204815', mentor: '731905' };
const hashes = { learner: await hashPin(PINS.learner), mentor: await hashPin(PINS.mentor) };

let app: FastifyInstance;
let store: Store;
let folder: string;
beforeEach(async () => {
  folder = mkdtempSync(join(tmpdir(), 'lumen-'));
  mkdirSync(join(folder, 'web/assets'), { recursive: true });
  writeFileSync(join(folder, 'web/index.html'), '<title>Course</title>');
  writeFileSync(join(folder, 'web/assets/a.js'), 'export {};');
  store = new Store(join(folder, 'lumen.db'));
  store.invite('learner', 'Sam', KEYS.learner, hashes.learner);
  store.invite('mentor', 'Kim', KEYS.mentor, hashes.mentor);
  app = await buildApp({ store, webDir: join(folder, 'web'), secure: true });
});
afterEach(async () => {
  vi.useRealTimers();
  await app.close();
  store.close();
  rmSync(folder, { recursive: true, force: true });
});

const enter = (key: string, pin: string) => app.inject({ method: 'POST', url: '/api/session', payload: { key, pin } });
async function as(role: Role) {
  const answer = await enter(KEYS[role], PINS[role]);
  const cookie = String(answer.headers['set-cookie']).split(';')[0] ?? '';
  return (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object | Buffer, type?: string) =>
    app.inject({ method, url, headers: { cookie, ...(type && { 'content-type': type }) }, ...(payload && { payload }) });
}
let no = 0;
const event = (skill: string): CourseEvent => {
  no += 1;
  return { id: `00000000-0000-4000-8000-${String(no).padStart(12, '0')}`, at: '2027-04-12T09:00:00.000Z', kind: 'step', skill, step: 'lesson' };
};

describe('signing in', () => {
  it('gives a cookie that scripts cannot read, and never stores the link or the PIN', async () => {
    const answer = await enter(KEYS.learner, PINS.learner);
    expect(answer.json()).toEqual({ role: 'learner', name: 'Sam' });
    expect(answer.headers['set-cookie']).toMatch(/HttpOnly.*Secure.*SameSite=Strict/);
    const person = JSON.stringify(store.personOf(KEYS.learner));
    expect(person).not.toContain(PINS.learner);
    expect(person).not.toContain(KEYS.learner);
  });

  it('counts wrong PINs, locks for a while, and opens again', async () => {
    for (let left = 4; left > 0; left -= 1) expect((await enter(KEYS.learner, '000000')).json()).toEqual({ error: 'pin', left });
    expect((await enter(KEYS.learner, '000000')).statusCode).toBe(423);
    expect((await enter(KEYS.learner, PINS.learner)).statusCode).toBe(423);
    expect((await enter(KEYS.mentor, PINS.mentor)).statusCode).toBe(200);
    vi.useFakeTimers({ now: Date.now() + 16 * 60_000, toFake: ['Date'] });
    expect((await enter(KEYS.learner, PINS.learner)).statusCode).toBe(200);
  });

  it('allows five tries, also when they all come at the same moment', async () => {
    const answers = await Promise.all(Array.from({ length: 12 }, () => enter(KEYS.learner, '000000')));
    expect(answers.filter((a) => a.statusCode === 401)).toHaveLength(4);
  });

  it('does not know a wrong link and slows down who tries many', async () => {
    expect((await enter('a-link-that-nobody-ever-got', PINS.learner)).statusCode).toBe(404);
    const many = await Promise.all(Array.from({ length: 25 }, () => enter('a-link-that-nobody-ever-got', '000000')));
    expect(many.at(-1)?.statusCode).toBe(429);
  });

  it('makes old links and sessions useless after a new invitation', async () => {
    const learner = await as('learner');
    store.invite('learner', 'Sam', 'a-new-link-for-the-same-person', hashes.learner);
    expect((await learner('GET', '/api/progress')).statusCode).toBe(401);
    expect((await enter(KEYS.learner, PINS.learner)).statusCode).toBe(404);
  });

  it('ends the session when he signs out', async () => {
    const learner = await as('learner');
    await learner('DELETE', '/api/session');
    expect((await learner('GET', '/api/progress')).statusCode).toBe(401);
  });
});

describe('progress', () => {
  it('joins two devices and takes every event only once', async () => {
    const learner = await as('learner');
    const [a, b, c] = [event('zip'), event('usb'), event('tabs')];
    const first = (await learner('POST', '/api/sync', { era: null, since: 0, events: [a, b] })).json();
    expect(first.events).toHaveLength(2);
    const second = (await learner('POST', '/api/sync', { era: first.era, since: 0, events: [b, c] })).json();
    expect(second.events.map((e: CourseEvent) => e.id)).toEqual([a?.id, b?.id, c?.id]);
    const third = (await learner('POST', '/api/sync', { era: first.era, since: second.seq, events: [] })).json();
    expect(third.events).toEqual([]);
  });

  it('says that it is behind after a restore, so that the browser sends everything again', async () => {
    const learner = await as('learner');
    const known = (await learner('POST', '/api/sync', { era: null, since: 0, events: [event('zip')] })).json();
    expect(known.behind).toBe(false);
    expect((await learner('POST', '/api/sync', { era: known.era, since: known.seq + 5, events: [event('usb')] })).json().behind).toBe(true);
  });

  it('throws away the text of a check, because it can repeat what he typed', async () => {
    const learner = await as('learner');
    const typed = { id: event('x').id, at: '2027-04-20T09:00:00.000Z', kind: 'task', task: 'files.final', mode: 'final', done: false, help: 0, tries: 1, seconds: 60, why: 'Its name is "my secret".' };
    await learner('POST', '/api/sync', { era: null, since: 0, events: [typed] });
    expect(JSON.stringify(store.eventsAfter(0))).toContain('files.final');
    expect(JSON.stringify(store.eventsAfter(0))).not.toContain('secret');
  });

  it('shows both people the same, and lets nobody else in', async () => {
    const [learner, mentor] = [await as('learner'), await as('mentor')];
    await learner('POST', '/api/sync', { era: null, since: 0, events: [event('zip')] });
    const [his, mine] = [(await learner('GET', '/api/progress')).json(), (await mentor('GET', '/api/progress')).json()];
    expect({ ...his, role: null }).toEqual({ ...mine, role: null });
    expect((await app.inject({ url: '/api/progress' })).statusCode).toBe(401);
    expect((await mentor('POST', '/api/sync', { era: null, since: 0, events: [] })).statusCode).toBe(403);
    expect((await mentor('DELETE', '/api/everything')).statusCode).toBe(403);
  });

  it('says no to what it does not understand', async () => {
    const learner = await as('learner');
    expect((await learner('POST', '/api/sync', { era: null, since: 0, events: [{ kind: 'step' }] })).statusCode).toBe(400);
  });

  it('brings the note of the mentor to him', async () => {
    const [learner, mentor] = [await as('learner'), await as('mentor')];
    await mentor('PUT', '/api/note', { text: 'Well done with the zip file.' });
    expect((await learner('POST', '/api/sync', { era: null, since: 0, events: [] })).json().note).toMatchObject({ from: 'Kim', text: 'Well done with the zip file.' });
    expect((await learner('PUT', '/api/note', { text: 'x' })).statusCode).toBe(403);
    await mentor('PUT', '/api/note', { text: '' });
    expect(store.note()).toBeNull();
  });
});

describe('files that he sends', () => {
  const send = (who: Awaited<ReturnType<typeof as>>, name: string, words: string, task = 'real-cv') =>
    who('POST', `/api/files?task=${task}&name=${encodeURIComponent(name)}`, Buffer.from(words), 'application/octet-stream');
  it('keeps the newest file of a task and gives it out only as a download', async () => {
    const [learner, mentor] = [await as('learner'), await as('mentor')];
    await send(learner, 'CV.docx', 'old');
    const { files } = (await send(learner, 'CV "new" ü.docx', 'better')).json();
    expect(files).toEqual([expect.objectContaining({ task: 'real-cv', name: 'CV "new" ü.docx', size: 6 })]);
    const got = await mentor('GET', `/api/files/${files[0].id}`);
    expect(got.body).toBe('better');
    expect(got.headers['content-disposition']).toMatch(/^attachment; filename\*=UTF-8''CV%20%22new%22/);
    expect(got.headers['content-type']).toBe('application/octet-stream');
    expect((await send(mentor, 'x', 'x')).statusCode).toBe(403);
    expect((await learner('DELETE', `/api/files/${files[0].id}`)).json().files).toEqual([]);
  });
  it('takes no file over 20 MB', async () => {
    const learner = await as('learner');
    expect((await learner('POST', '/api/files?task=real-cv&name=x', Buffer.alloc(21 * 1024 * 1024), 'application/octet-stream')).statusCode).toBe(413);
  });
});

describe('deleting and copying', () => {
  it('deletes everything about him, and tells his other device', async () => {
    const [learner, mentor] = [await as('learner'), await as('mentor')];
    const { era } = (await learner('POST', '/api/sync', { era: null, since: 0, events: [event('zip')] })).json();
    await mentor('PUT', '/api/note', { text: 'Hello' });
    await learner('POST', '/api/files?task=real-cv&name=CV.docx', Buffer.from('CV'), 'application/octet-stream');
    await learner('DELETE', '/api/everything');
    expect((await mentor('GET', '/api/progress')).json()).toMatchObject({ learner: 'Sam', events: [], files: [], note: null });
    const other = (await learner('POST', '/api/sync', { era, since: 1, events: [event('usb')] })).json();
    expect(other).toMatchObject({ deleted: true });
    expect(store.eventsAfter(0).events).toEqual([]);
  });

  it('copies the database while it is open, keeps 30 copies, and knows when the last one is old', () => {
    const copies = join(folder, 'copies');
    expect(isLate(copies)).toBe(true);
    for (let day = 1; day <= 33; day += 1) backUp(store, copies, new Date(Date.UTC(2027, 0, day, 3)));
    expect(readdirSync(copies)).toHaveLength(30);
    expect(isLate(copies, new Date(Date.UTC(2027, 1, 3, 2)))).toBe(false);
    expect(isLate(copies, new Date(Date.UTC(2027, 1, 3, 4)))).toBe(true);
    expect(untilNight(new Date(2027, 3, 12, 2, 0))).toBe(60 * 60_000);
    expect(untilNight(new Date(2027, 3, 12, 4, 0))).toBe(23 * 60 * 60_000);
  });

  it('brings a copy back and keeps the database from before', () => {
    const [database, copies] = [join(folder, 'course.db'), join(folder, 'copies')];
    const course = new Store(database);
    course.invite('mentor', 'Kim', KEYS.mentor, hashes.mentor);
    course.addEvents([event('zip')]);
    const copy = backUp(course, copies);
    course.addEvents([event('usb')]);
    course.close();
    const before = restore(copy, database);
    const [now, old] = [new Store(database), new Store(before)];
    expect(now.eventsAfter(0).events).toHaveLength(1);
    expect(now.nameOf('mentor')).toBe('Kim');
    expect(old.eventsAfter(0).events).toHaveLength(2);
    now.close();
    old.close();
    writeFileSync(join(folder, 'letter.db'), 'This is not a database, only a letter with this name.');
    expect(() => restore(join(folder, 'letter.db'), database)).toThrow();
  });
});

describe('the pages', () => {
  it('sends the course for every page address, and says when a file is missing', async () => {
    const page = await app.inject({ url: '/learn/zip/lesson' });
    expect(page.body).toContain('Course');
    expect(page.headers['cache-control']).toBe('no-cache');
    expect(page.headers['content-security-policy']).toContain("default-src 'self'");
    expect((await app.inject({ url: '/assets/a.js' })).headers['cache-control']).toContain('immutable');
    expect((await app.inject({ url: '/materials/missing.pdf' })).statusCode).toBe(404);
    expect((await app.inject({ url: '/api/missing' })).statusCode).toBe(404);
    expect((await app.inject({ url: '/..%2f..%2flumen.db' })).statusCode).toBeGreaterThanOrEqual(400);
  });
});
