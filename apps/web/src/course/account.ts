import type { CourseEvent } from '@lumen/content/progress';
import { useSyncExternalStore } from 'react';
import { api, ApiError, OfflineError } from '../lib/api.ts';
import { dropThing, getThing, putEvents, putThing, unsentEvents } from './db.ts';
import type { Note } from './MentorNote.tsx';
import { addEvents, courseEvents, forgetEverything, onRecord } from './store.ts';

/** The version for GitHub Pages has no server. */
export const HAS_SERVER = import.meta.env.MODE !== 'static';

export interface Account {
  role: 'learner' | 'mentor';
  name: string;
  /** The server gives a new word each time that everything is deleted. */
  era: string | null;
  /** The last line of the server that this browser has. */
  since: number;
}
export type Link = 'ok' | 'offline' | 'signed-out';
export interface Status { account: Account | null; link: Link; waiting: number }

const AT_ONCE = 500;
const AFTER_RECORD = 1500;
const EVERY = 5 * 60_000;

let status: Status = { account: null, link: 'ok', waiting: 0 };
const listeners = new Set<() => void>();
function show(change: Partial<Status>): void {
  status = { ...status, ...change };
  for (const listener of listeners) listener();
}
async function keep(account: Account): Promise<void> {
  await putThing('account', account);
  show({ account });
}

export const useAccount = (): Status =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, () => status);

/** The text of a check can repeat words that he typed. It stays in this browser. */
const forServer = (event: CourseEvent): CourseEvent => {
  if (event.kind !== 'task') return event;
  const { why: _why, ...rest } = event;
  return rest;
};

interface Answer { era: string; deleted?: true; behind: boolean; seq: number; events: CourseEvent[]; note: Note | null }

async function exchange(account: Account): Promise<void> {
  const mine = await unsentEvents();
  const batch = mine.slice(0, AT_ONCE);
  const answer = await api<Answer>('POST', 'sync', { era: account.era, since: account.since, events: batch.map(forServer) });
  if (answer.deleted) {
    await forgetEverything();
    await keep({ ...account, era: answer.era, since: 0 });
    return;
  }
  if (answer.behind) {
    await putEvents(courseEvents(), 0);
    await exchange({ ...account, since: 0 });
    return;
  }
  await putEvents(batch, 1);
  await addEvents(answer.events);
  if (answer.note) await putThing('note', answer.note);
  else await dropThing('note');
  window.dispatchEvent(new Event('lumen-note'));
  await keep({ ...account, era: answer.era, since: answer.seq });
  show({ waiting: mine.length - batch.length });
  if (mine.length > batch.length) await exchange({ ...account, era: answer.era, since: answer.seq });
}

let running: Promise<void> | null = null;
async function run(account: Account): Promise<void> {
  try {
    await exchange(account);
    show({ link: 'ok' });
  } catch (error) {
    if (error instanceof OfflineError) show({ link: 'offline', waiting: (await unsentEvents()).length });
    else if (error instanceof ApiError && (error.status === 401 || error.status === 403)) show({ link: 'signed-out', waiting: (await unsentEvents()).length });
    else throw error;
  }
}

/** Sends what the server does not have yet, and takes what he did on another device. */
export function sync(): Promise<void> {
  const { account } = status;
  if (account?.role !== 'learner') return Promise.resolve();
  running ??= run(account).finally(() => {
    running = null;
  });
  return running;
}

export async function startSync(): Promise<void> {
  if (!HAS_SERVER) return;
  show({ account: (await getThing<Account>('account')) ?? null });
  let timer = 0;
  onRecord(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void sync(), AFTER_RECORD);
  });
  window.addEventListener('online', () => void sync());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void sync();
  });
  window.setInterval(() => void sync(), EVERY);
  void sync();
}

export async function signIn(key: string, pin: string): Promise<Account> {
  const { role, name } = await api<Pick<Account, 'role' | 'name'>>('POST', 'session', { key, pin });
  const before = status.account;
  const account: Account = before?.role === role ? { ...before, name } : { role, name, era: null, since: 0 };
  await keep(account);
  show({ link: 'ok' });
  await sync();
  return account;
}

/** This device forgets who he is. His progress stays here, and also on the server. */
export async function signOut(): Promise<void> {
  await api('DELETE', 'session');
  await dropThing('account');
  await dropThing('note');
  // If he signs in here again, everything is offered once more. The server takes nothing twice.
  await putEvents(courseEvents(), 0);
  window.dispatchEvent(new Event('lumen-note'));
  show({ account: null, link: 'ok', waiting: 0 });
}

/** Deletes his progress, files and note: on the server first, then here. */
export async function deleteEverything(): Promise<void> {
  const { account } = status;
  if (account?.role === 'learner') {
    const { era } = await api<{ era: string }>('DELETE', 'everything');
    await forgetEverything();
    await keep({ ...account, era, since: 0 });
  } else {
    await forgetEverything();
    if (account) await keep(account);
  }
  window.dispatchEvent(new Event('lumen-note'));
  show({ waiting: 0 });
}
