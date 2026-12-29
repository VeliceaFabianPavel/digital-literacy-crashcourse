import type { CourseEvent } from '@lumen/content/progress';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fingerprint, newKey } from './secrets.ts';

export type Role = 'learner' | 'mentor';
export interface Person { role: Role; name: string; pin: string; failed: number; lockedUntil: string | null }
export interface SentFile { id: string; task: string; name: string; size: number; at: string }
export interface Note { from: string; text: string; at: string }

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS people (role TEXT PRIMARY KEY, name TEXT NOT NULL, link TEXT NOT NULL UNIQUE, pin TEXT NOT NULL, failed INTEGER NOT NULL DEFAULT 0, lockedUntil TEXT) STRICT;
  CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, role TEXT NOT NULL REFERENCES people(role) ON DELETE CASCADE, ends TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS events (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, event TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, task TEXT NOT NULL UNIQUE, name TEXT NOT NULL, size INTEGER NOT NULL, at TEXT NOT NULL, bytes BLOB NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS notes (one INTEGER PRIMARY KEY CHECK (one = 1), text TEXT NOT NULL, at TEXT NOT NULL) STRICT;
  CREATE TABLE IF NOT EXISTS facts (name TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
`;

/** The database: one learner, one mentor, what the learner did, the files that he sent and one note. */
export class Store {
  readonly #db: DatabaseSync;

  constructor(file: string) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    this.#db = new DatabaseSync(file);
    this.#db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');
    this.#db.exec(SCHEMA);
    this.#db.prepare("INSERT OR IGNORE INTO facts VALUES ('era', ?)").run(newKey());
  }

  close(): void {
    this.#db.close();
  }

  /** Writes a whole copy of the database into a new file, also while the server is running. */
  copyTo(file: string): void {
    this.#db.prepare('VACUUM INTO ?').run(file);
  }

  /** Gives a person a new link and PIN. The old ones and all open sessions stop working. */
  invite(role: Role, name: string, link: string, pinHash: string): void {
    this.#db.prepare('DELETE FROM sessions WHERE role = ?').run(role);
    this.#db.prepare('INSERT INTO people (role, name, link, pin) VALUES (?, ?, ?, ?) ON CONFLICT (role) DO UPDATE SET name = excluded.name, link = excluded.link, pin = excluded.pin, failed = 0, lockedUntil = NULL').run(role, name, fingerprint(link), pinHash);
  }

  nameOf(role: Role): string {
    return String(this.#db.prepare('SELECT name FROM people WHERE role = ?').get(role)?.name ?? '');
  }

  personOf(link: string): Person | null {
    const row = this.#db.prepare('SELECT role, name, pin, failed, lockedUntil FROM people WHERE link = ?').get(fingerprint(link));
    return row ? ({ ...row } as unknown as Person) : null;
  }

  /** Counts a try before the PIN is checked, so that many tries at the same moment do not help. */
  countTry(role: Role, limit: number, until: string): number {
    const { failed } = this.#db.prepare('UPDATE people SET failed = failed + 1 WHERE role = ? RETURNING failed').get(role) as { failed: number };
    if (failed >= limit) this.#db.prepare('UPDATE people SET lockedUntil = ? WHERE role = ?').run(until, role);
    return failed;
  }

  forgetTries(role: Role): void {
    this.#db.prepare('UPDATE people SET failed = 0, lockedUntil = NULL WHERE role = ?').run(role);
  }

  openSession(role: Role, ends: string): string {
    const key = newKey();
    this.#db.prepare('DELETE FROM sessions WHERE ends < ?').run(new Date().toISOString());
    this.#db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(fingerprint(key), role, ends);
    return key;
  }

  roleOf(session: string): Role | null {
    const row = this.#db.prepare('SELECT role FROM sessions WHERE key = ? AND ends > ?').get(fingerprint(session), new Date().toISOString());
    return (row?.role as Role | undefined) ?? null;
  }

  endSession(session: string): void {
    this.#db.prepare('DELETE FROM sessions WHERE key = ?').run(fingerprint(session));
  }

  /** Changes when he deletes everything. His other devices see it and delete their copy too. */
  era(): string {
    return String(this.#db.prepare("SELECT value FROM facts WHERE name = 'era'").get()?.value);
  }

  addEvents(events: CourseEvent[]): void {
    const add = this.#db.prepare('INSERT OR IGNORE INTO events (id, event) VALUES (?, ?)');
    this.#db.exec('BEGIN');
    for (const e of events) add.run(e.id, JSON.stringify(e));
    this.#db.exec('COMMIT');
  }

  lastSeq(): number {
    return Number(this.#db.prepare('SELECT max(seq) AS last FROM events').get()?.last ?? 0);
  }

  eventsAfter(seq: number): { seq: number; events: CourseEvent[] } {
    const rows = this.#db.prepare('SELECT seq, event FROM events WHERE seq > ? ORDER BY seq').all(seq);
    return { seq: Number(rows.at(-1)?.seq ?? seq), events: rows.map((r) => JSON.parse(String(r.event)) as CourseEvent) };
  }

  /** One file for each task: a better one takes the place of the one before. */
  keepFile(file: SentFile, bytes: Uint8Array): void {
    this.#db.prepare('INSERT INTO files VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (task) DO UPDATE SET id = excluded.id, name = excluded.name, size = excluded.size, at = excluded.at, bytes = excluded.bytes').run(file.id, file.task, file.name, file.size, file.at, bytes);
  }

  files(): SentFile[] {
    return this.#db.prepare('SELECT id, task, name, size, at FROM files ORDER BY at DESC').all().map((r) => ({ ...r }) as unknown as SentFile);
  }

  file(id: string): { name: string; bytes: Uint8Array } | null {
    const row = this.#db.prepare('SELECT name, bytes FROM files WHERE id = ?').get(id);
    return row ? { name: String(row.name), bytes: row.bytes as Uint8Array } : null;
  }

  dropFile(id: string): void {
    this.#db.prepare('DELETE FROM files WHERE id = ?').run(id);
  }

  note(): Note | null {
    const row = this.#db.prepare('SELECT text, at FROM notes').get();
    return row ? { from: this.nameOf('mentor'), text: String(row.text), at: String(row.at) } : null;
  }

  writeNote(text: string, at: string): void {
    if (text) this.#db.prepare('INSERT INTO notes VALUES (1, ?, ?) ON CONFLICT (one) DO UPDATE SET text = excluded.text, at = excluded.at').run(text, at);
    else this.#db.prepare('DELETE FROM notes').run();
  }

  /** Everything about the learner goes. The two accounts stay. */
  forgetEverything(): void {
    this.#db.exec('BEGIN; DELETE FROM events; DELETE FROM files; DELETE FROM notes; COMMIT;');
    this.#db.prepare("UPDATE facts SET value = ? WHERE name = 'era'").run(newKey());
    this.#db.exec('VACUUM; PRAGMA wal_checkpoint(TRUNCATE);');
  }
}
