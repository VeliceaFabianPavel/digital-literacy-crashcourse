import type { CourseEvent } from '@lumen/content/progress';
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface StoredEvent {
  event: CourseEvent;
  /** 0 until the server has it. */
  sent: 0 | 1;
}
interface Schema extends DBSchema {
  events: { key: string; value: StoredEvent; indexes: { sent: number } };
  /** Single things by name: his own PC, the task he is in, replays, the note from the mentor. */
  things: { key: string; value: unknown };
}

let opened: Promise<IDBPDatabase<Schema>> | null = null;
const db = (): Promise<IDBPDatabase<Schema>> => {
  opened ??= openDB<Schema>('lumen-course', 1, {
    upgrade(database) {
      database.createObjectStore('events').createIndex('sent', 'sent');
      database.createObjectStore('things');
    },
  });
  return opened;
};

export const allEvents = async (): Promise<CourseEvent[]> => (await (await db()).getAll('events')).map((s) => s.event);
export const unsentEvents = async (): Promise<CourseEvent[]> => (await (await db()).getAllFromIndex('events', 'sent', 0)).map((s) => s.event);

export async function putEvents(events: CourseEvent[], sent: 0 | 1): Promise<void> {
  const tx = (await db()).transaction('events', 'readwrite');
  await Promise.all([...events.map((event) => tx.store.put({ event, sent }, event.id)), tx.done]);
}

export const getThing = async <T>(key: string): Promise<T | undefined> => (await (await db()).get('things', key)) as T | undefined;
export const putThing = async (key: string, value: unknown): Promise<void> => {
  await (await db()).put('things', value, key);
};
export const dropThing = async (key: string): Promise<void> => (await db()).delete('things', key);

export async function clearAll(): Promise<void> {
  const database = await db();
  await Promise.all([database.clear('events'), database.clear('things')]);
}
