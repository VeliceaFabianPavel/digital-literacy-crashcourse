import { currentDay, fold, type CourseEvent, type CourseState, type NewEvent } from '@lumen/content/progress';
import { useSyncExternalStore } from 'react';
import { allEvents, clearAll, putEvents } from './db.ts';

let events: CourseEvent[] = [];
let state: CourseState = fold([]);
const listeners = new Set<() => void>();
const afterRecord = new Set<() => void>();

function refresh(): void {
  state = fold(events);
  for (const listener of listeners) listener();
}

export async function loadCourse(): Promise<void> {
  events = await allEvents();
  refresh();
}

export const courseState = (): CourseState => state;
export const courseEvents = (): CourseEvent[] => events;
export const today = (): string => new Date().toISOString().slice(0, 10);
export const dayNow = (): number => Math.min(7, currentDay(state));

/** Writes down what he did. The page shows it at once, the disk and the server follow. */
export async function record(event: NewEvent): Promise<void> {
  const full = { ...event, id: crypto.randomUUID(), at: new Date().toISOString() } as CourseEvent;
  events = [...events, full];
  refresh();
  await putEvents([full], 0);
  for (const listener of afterRecord) listener();
}

/** Adds events from another device of his. */
export async function addEvents(more: CourseEvent[]): Promise<void> {
  const known = new Set(events.map((e) => e.id));
  const fresh = more.filter((e) => !known.has(e.id));
  if (!fresh.length) return;
  await putEvents(fresh, 1);
  events = [...events, ...fresh];
  refresh();
}

export async function forgetEverything(): Promise<void> {
  await clearAll();
  events = [];
  refresh();
}

export const onRecord = (listener: () => void): (() => void) => {
  afterRecord.add(listener);
  return () => afterRecord.delete(listener);
};

export const useCourse = (): CourseState =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, courseState);
