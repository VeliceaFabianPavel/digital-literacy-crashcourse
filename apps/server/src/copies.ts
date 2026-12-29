import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Store } from './store.ts';

const KEPT = 30;
const HOUR = 3;
const DAY = 24 * 60 * 60 * 1000;

const stamp = (now: Date): string => now.toISOString().slice(0, 19).replaceAll(':', '-');
const copiesIn = (folder: string): string[] => readdirSync(folder).filter((f) => /^lumen-.*\.db$/.test(f)).sort();

/** Copies the database, also while people use it, and keeps the newest copies. */
export function backUp(store: Store, folder: string, now = new Date()): string {
  mkdirSync(folder, { recursive: true });
  const file = join(folder, `lumen-${stamp(now)}.db`);
  store.copyTo(file);
  for (const old of copiesIn(folder).slice(0, -KEPT)) rmSync(join(folder, old));
  return file;
}

/** True when the newest copy is older than a day, for example because the machine was off at night. */
export function isLate(folder: string, now = new Date()): boolean {
  mkdirSync(folder, { recursive: true });
  const newest = copiesIn(folder).at(-1);
  return !newest || newest < `lumen-${stamp(new Date(now.getTime() - DAY))}.db`;
}

export function untilNight(now = new Date()): number {
  const next = new Date(now);
  next.setHours(HOUR, 0, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next.getTime() - now.getTime();
}

/** Backs up now if the last copy is old, and then every night at three. Returns a function that stops it. */
export function everyNight(store: Store, folder: string, failed: (error: unknown) => void): () => void {
  let timer: NodeJS.Timeout;
  const run = () => {
    try {
      if (isLate(folder)) backUp(store, folder);
    } catch (error) {
      failed(error);
    }
  };
  const wait = () => {
    timer = setTimeout(() => {
      run();
      wait();
    }, untilNight());
  };
  run();
  wait();
  return () => clearTimeout(timer);
}

/** Puts a copy in the place of the database. The server has to be stopped. The database of now is kept beside it. */
export function restore(copy: string, database: string, now = new Date()): string {
  const check = new DatabaseSync(copy, { readOnly: true });
  const sound = check.prepare('PRAGMA integrity_check').get()?.integrity_check === 'ok';
  const ours = check.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name IN ('people', 'events')").get()?.n === 2;
  check.close();
  if (!sound || !ours) throw new Error(`${copy} is not a sound copy of the course database. Nothing was changed.`);
  const before = `${database}.before-${stamp(now)}`;
  const old = new Store(database);
  old.copyTo(before);
  old.close();
  const fresh = `${database}.new`;
  rmSync(fresh, { force: true });
  const source = new DatabaseSync(copy, { readOnly: true });
  source.prepare('VACUUM INTO ?').run(fresh);
  source.close();
  for (const end of ['-wal', '-shm']) rmSync(database + end, { force: true });
  renameSync(fresh, database);
  return before;
}
