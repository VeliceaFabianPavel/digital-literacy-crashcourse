import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import files from '@fastify/static';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { z } from 'zod';
import { courseEvent } from './event.ts';
import { isPin } from './secrets.ts';
import type { Role, Store } from './store.ts';

const COOKIE = 'lumen';
const DAY = 24 * 60 * 60 * 1000;
const SESSION_DAYS = 60;
const PIN_TRIES = 5;
const LOCK_MINUTES = 15;
const SIGN_INS_PER_MINUTE = 20;
const LARGEST_FILE = 20 * 1024 * 1024;
const MOST_FILES = 30;
const MOST_EVENTS = 500;

const signIn = z.object({ key: z.string().min(20).max(80), pin: z.string().regex(/^\d{6}$/) });
const sync = z.object({ era: z.string().max(80).nullable(), since: z.number().int().min(0), events: z.array(courseEvent).max(MOST_EVENTS) });
const fileInfo = z.object({ task: z.string().regex(/^real-[a-z-]{1,40}$/), name: z.string().min(1).max(120) });
const noteText = z.object({ text: z.string().max(1000) });

const POLICY = "default-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'";

export interface Options { store: Store; webDir: string; secure: boolean }

export async function buildApp({ store, webDir, secure }: Options): Promise<FastifyInstance> {
  const app = Fastify({ logger: { level: process.env.LOG_LEVEL ?? 'warn' }, trustProxy: 'loopback' });
  await app.register(cookie);
  await app.register(rateLimit, { global: false });
  app.addContentTypeParser('application/octet-stream', { parseAs: 'buffer', bodyLimit: LARGEST_FILE }, (_request, body, done) => done(null, body));

  app.addHook('onSend', async (_request, reply) => {
    reply.headers({ 'Content-Security-Policy': POLICY, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' });
    if (secure) reply.header('Strict-Transport-Security', 'max-age=15552000');
  });

  const roleOf = (request: FastifyRequest): Role | null => {
    const session = request.cookies[COOKIE];
    return session ? store.roleOf(session) : null;
  };
  /** Lets only these people through. */
  const only = (...roles: Role[]) => async (request: FastifyRequest, reply: FastifyReply) => {
    const role = roleOf(request);
    if (!role) return reply.code(401).send({ error: 'signed-out' });
    if (!roles.includes(role)) return reply.code(403).send({ error: 'not-allowed' });
  };
  const both = { preHandler: only('learner', 'mentor') };
  const learner = { preHandler: only('learner') };
  const mentor = { preHandler: only('mentor') };

  const read = <T>(schema: z.ZodType<T>, value: unknown, reply: FastifyReply): T | null => {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    void reply.code(400).send({ error: 'not-understood' });
    return null;
  };
  const cookieRules = { path: '/api', httpOnly: true, sameSite: 'strict', secure } as const;

  app.post('/api/session', { config: { rateLimit: { max: SIGN_INS_PER_MINUTE, timeWindow: 60_000, keyGenerator: (r) => String(r.headers['cf-connecting-ip'] ?? r.ip) } } }, async (request, reply) => {
    const wanted = read(signIn, request.body, reply);
    if (!wanted) return reply;
    const person = store.personOf(wanted.key);
    if (!person) return reply.code(404).send({ error: 'link' });
    if (person.lockedUntil) {
      if (person.lockedUntil > new Date().toISOString()) return reply.code(423).send({ error: 'locked', until: person.lockedUntil });
      store.forgetTries(person.role);
    }
    const until = new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString();
    const tries = store.countTry(person.role, PIN_TRIES, until);
    if (tries > PIN_TRIES) return reply.code(423).send({ error: 'locked', until });
    if (!(await isPin(wanted.pin, person.pin))) {
      return tries === PIN_TRIES ? reply.code(423).send({ error: 'locked', until }) : reply.code(401).send({ error: 'pin', left: PIN_TRIES - tries });
    }
    store.forgetTries(person.role);
    const ends = new Date(Date.now() + SESSION_DAYS * DAY);
    reply.setCookie(COOKIE, store.openSession(person.role, ends.toISOString()), { ...cookieRules, expires: ends });
    return { role: person.role, name: person.name };
  });
  app.delete('/api/session', async (request, reply) => {
    const session = request.cookies[COOKIE];
    if (session) store.endSession(session);
    reply.clearCookie(COOKIE, cookieRules);
    return { ok: true };
  });

  app.post('/api/sync', learner, async (request, reply) => {
    const wanted = read(sync, request.body, reply);
    if (!wanted) return reply;
    const era = store.era();
    // Everything was deleted on another device. This one has to delete its copy before it sends again.
    if (wanted.era && wanted.era !== era) return { era, deleted: true };
    // After a restore the server knows less than his browser. The browser then sends everything again.
    const behind = wanted.since > store.lastSeq();
    store.addEvents(wanted.events);
    return { era, behind, ...store.eventsAfter(wanted.since), note: store.note() };
  });

  /** Everything that the mentor can see. The learner gets exactly the same. */
  app.get('/api/progress', both, async (request) => ({ role: roleOf(request), learner: store.nameOf('learner'), mentor: store.nameOf('mentor'), events: store.eventsAfter(0).events, files: store.files(), note: store.note() }));

  app.put('/api/note', mentor, async (request, reply) => {
    const wanted = read(noteText, request.body, reply);
    if (!wanted) return reply;
    store.writeNote(wanted.text.trim(), new Date().toISOString());
    return { note: store.note() };
  });

  app.post('/api/files', { ...learner, bodyLimit: LARGEST_FILE }, async (request, reply) => {
    const info = read(fileInfo, request.query, reply);
    if (!info) return reply;
    if (!Buffer.isBuffer(request.body) || request.body.length === 0) return reply.code(400).send({ error: 'not-understood' });
    if (store.files().filter((f) => f.task !== info.task).length >= MOST_FILES) return reply.code(409).send({ error: 'full' });
    store.keepFile({ id: randomUUID(), ...info, size: request.body.length, at: new Date().toISOString() }, request.body);
    return { files: store.files() };
  });
  app.get<{ Params: { id: string } }>('/api/files/:id', both, async (request, reply) => {
    const file = store.file(request.params.id);
    if (!file) return reply.code(404).send({ error: 'gone' });
    // A file from somebody else is never shown inside the page. The browser only saves it.
    return reply.headers({ 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`, 'Cache-Control': 'no-store' }).send(Buffer.from(file.bytes));
  });
  app.delete<{ Params: { id: string } }>('/api/files/:id', learner, async (request) => {
    store.dropFile(request.params.id);
    return { files: store.files() };
  });
  app.delete('/api/everything', learner, async () => {
    store.forgetEverything();
    return { era: store.era() };
  });

  await app.register(files, {
    root: webDir,
    cacheControl: false,
    setHeaders: (reply, path) => reply.header('Cache-Control', /[\\/]assets[\\/]/.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache'),
  });
  app.setNotFoundHandler((request, reply) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    // Every address without a file ending is a page of the course, and the course finds the page itself.
    if (request.method === 'GET' && !pathname.startsWith('/api/') && !extname(pathname)) return reply.sendFile('index.html');
    return reply.code(404).send({ error: 'gone' });
  });
  return app;
}
