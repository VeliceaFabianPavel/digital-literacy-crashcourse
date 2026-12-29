import { DAYS, linesOf, skillById, SKILLS, taskById, type CourseState } from '@lumen/content';

/** What the mentor and the learner see about the course. Everything is worked out from the same events. */

export interface DayRow { n: number; title: string; done: number; of: number; finished: string | null }
export const dayRows = (course: CourseState, today: string): DayRow[] =>
  DAYS.map((d) => {
    const lines = linesOf(d.n, course, today, false).filter((l) => !l.extra);
    return { n: d.n, title: d.title, done: lines.filter((l) => l.done).length, of: lines.length, finished: course.days[d.n] ?? null };
  });

export interface HardRow {
  task: string;
  title: string;
  /** How often he started it alone, reviews included. */
  started: number;
  /** How often the check found that something was still open. */
  open: number;
  /** The highest stage of help that he used, from 0 to 4. */
  help: number;
}

/** The tasks that took him more than one check or more than a hint, the hardest first. */
export function hardRows(course: CourseState): HardRow[] {
  const rows = new Map<string, HardRow>();
  for (const state of Object.values(course.skills)) {
    for (const a of state.attempts) {
      if (a.mode === 'help' || a.mode === 'check') continue;
      const row = rows.get(a.task) ?? { task: a.task, title: taskById(a.task)?.title ?? a.task, started: 0, open: 0, help: 0 };
      rows.set(a.task, { ...row, started: row.started + 1, open: row.open + (a.done ? Math.max(0, a.tries - 1) : a.tries), help: Math.max(row.help, a.help) });
    }
  }
  return [...rows.values()].filter((r) => r.open > 0 || r.help > 1).sort((a, b) => b.help * 2 + b.open - (a.help * 2 + a.open));
}

/** Skills that he did alone at once, with no more than a hint. */
export function easySkills(course: CourseState): string[] {
  const hard = new Set(hardRows(course).map((r) => r.task.split('.')[0]));
  return SKILLS.filter((s) => (course.skills[s.id]?.alone || course.skills[s.id]?.known) && !hard.has(s.id)).map((s) => skillById(s.id)?.title ?? s.id);
}
