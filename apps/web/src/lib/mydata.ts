import { realById, skillById, taskById, type CourseEvent } from '@lumen/content';
import { sheetOf, type Entry } from '@lumen/content/build';
import { writeXlsx } from '@lumen/sim/office/xlsx';
import { zipSync } from 'fflate';
import { getThing } from '../course/db.ts';
import type { Note } from '../course/MentorNote.tsx';
import { courseEvents } from '../course/store.ts';
import { t } from '../text/en.ts';

const text = t.data.sheet;

/** One event as a line that he can read. */
function lineOf(e: CourseEvent): Entry[] {
  const [date, time] = [new Date(e.at).toLocaleDateString('sv-SE'), new Date(e.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })];
  if (e.kind === 'step') return [date, time, text.steps[e.step], skillById(e.skill)?.title ?? e.skill, text.done];
  if (e.kind === 'task') return [date, time, t.modes[e.mode], taskById(e.task)?.title ?? e.task, e.done ? text.done : text.open];
  if (e.kind === 'answer') return [date, time, text.question, e.question, e.right ? text.right : text.wrong];
  if (e.kind === 'real') return [date, time, t.real.own, realById(e.task)?.title ?? e.task, e.done ? text.done : text.open];
  return [date, time, text.day, t.today.day(e.day), text.done];
}

/** Everything that the course knows about him, as files that he can open without the course. */
export async function exportAll(): Promise<Blob> {
  const events = [...courseEvents()].sort((a, b) => a.at.localeCompare(b.at));
  const note = await getThing<Note>('note');
  const book = { sheets: [sheetOf(text.name, [text.head, ...events.map(lineOf)], { widths: { A: 12, B: 8, C: 22, D: 46, E: 12 } })] };
  const files: Record<string, Uint8Array> = {
    [t.data.files.sheet]: writeXlsx(book, 0),
    [t.data.files.all]: new TextEncoder().encode(JSON.stringify({ events, note: note ?? null }, null, 2)),
  };
  for (const id of new Set(events.flatMap((e) => (e.kind === 'real' ? [e.task] : [])))) {
    const [bytes, task] = [await getThing<Uint8Array>(`handed:${id}`), realById(id)];
    if (bytes && task?.check) files[`${t.data.files.folder}/${task.title.replace(/[\\/:*?"<>|]/g, '')}.${task.check.accept}`] = bytes;
  }
  return new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
}
