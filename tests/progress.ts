import { skillsOf, type CourseEvent, type NewEvent } from '@lumen/content';
import { expect, type Page } from '@playwright/test';

/** A learner in the middle of the course: the first six days are done, and he did the assessment once. */
export function progress(): CourseEvent[] {
  let minute = 0;
  const events: CourseEvent[] = [];
  const add = (e: NewEvent) => {
    minute += 1;
    events.push({ ...e, id: `e${minute}`, at: new Date(Date.UTC(2027, 3, 12, 8, minute)).toISOString() } as CourseEvent);
  };
  for (const day of [1, 2, 3, 4, 5, 6]) {
    for (const s of skillsOf(day)) {
      add({ kind: 'step', skill: s.id, step: 'lesson' });
      add({ kind: 'step', skill: s.id, step: 'see' });
      add({ kind: 'task', task: s.practice.id, mode: 'help', done: true, help: 0, tries: 1, seconds: 60 });
      add({ kind: 'task', task: s.alone.id, mode: 'alone', done: true, help: 2, tries: 2, seconds: 90 });
      for (const q of s.questions) add({ kind: 'answer', question: q.id, right: true });
    }
    add({ kind: 'day', day });
  }
  add({ kind: 'task', task: 'files.final', mode: 'final', done: true, help: 0, tries: 1, seconds: 2400, why: 'All three invoices are in the folder.' });
  add({ kind: 'task', task: 'price.final', mode: 'final', done: false, help: 0, tries: 1, seconds: 2400, why: 'The customer did not get an answer.' });
  add({ kind: 'task', task: 'final.end', mode: 'final', done: true, help: 0, tries: 1, seconds: 2400 });
  return events;
}

/** Puts this progress into the browser, as if he had worked there. */
export async function putProgress(page: Page): Promise<void> {
  await page.goto('/words');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate((events) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('lumen-course');
    request.onsuccess = () => {
      const tx = request.result.transaction('events', 'readwrite');
      for (const event of events) tx.objectStore('events').put({ event, sent: 1 }, event.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    };
  }), progress());
}
