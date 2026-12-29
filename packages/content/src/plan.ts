import { skillById, skillsOf } from './days/index.ts';
import { dueSkills, type CourseState, type SkillState } from './progress.ts';
import { REAL_TASKS } from './real/index.ts';
import type { Skill } from './types.ts';

export type LearnStep = 'lesson' | 'see' | 'help' | 'alone' | 'questions';
export interface Line {
  kind: 'check' | 'review' | 'skill' | 'real' | 'final' | 'end';
  id: string;
  title: string;
  minutes: number;
  done: boolean;
  to: string;
  /** For when he has time. */
  extra: boolean;
  /** Why the line is there, when it is not new work of this day. */
  note?: string;
}

export const LAST_DAY = 7;

/** About ten minutes of review. The rest waits for the next day. */
const REVIEWS_PER_DAY = 4;

const answered = (state: CourseState, skill: Skill): boolean => skill.questions.every((q) => state.answers[q.id]);

export function nextStep(state: CourseState, skill: Skill): LearnStep | null {
  const s: SkillState | undefined = state.skills[skill.id];
  if (s?.known) return null;
  if (!s?.lesson) return 'lesson';
  if (!s.alone) {
    if (!s.see) return 'see';
    return s.help ? 'alone' : 'help';
  }
  return answered(state, skill) ? null : 'questions';
}

/** The reviews of this date: those still to do, and those that he did today. */
export function reviewsOn(state: CourseState, today: string): { skill: string; done: boolean }[] {
  const did = Object.entries(state.skills)
    .filter(([, s]) => s.attempts.some((a) => a.mode === 'again' && a.at.slice(0, 10) === today))
    .map(([skill]) => ({ skill, done: true }));
  const due = dueSkills(state, today).filter((id) => !did.some((d) => d.skill === id));
  return [...did, ...due.map((skill) => ({ skill, done: false }))].slice(0, Math.max(REVIEWS_PER_DAY, did.length));
}

/** Work on his own PC that he did not do moves to the next day. Only this many tasks at once, so that a day stays a day. */
const LATE_AT_ONCE = 2;

/** Everything on the docket of one day, in the order of work. What he can leave out stands after the end of the day. */
export function linesOf(day: number, state: CourseState, today: string, isNow: boolean): Line[] {
  const lines: Line[] = [];
  const add = (line: Omit<Line, 'extra'>, extra = false) => lines.push({ ...line, extra });
  if (day === 1) add({ kind: 'check', id: 'check', title: 'First look: what do you know already?', minutes: 10, done: state.checked, to: '/check' });
  if (isNow) {
    for (const { skill, done } of reviewsOn(state, today)) {
      const title = skillById(skill)?.title ?? skill;
      add({ kind: 'review', id: skill, title, minutes: 2, done, to: `/review/${skill}`, note: 'Again, from an earlier day' });
    }
  }
  for (const skill of skillsOf(day)) {
    const next = nextStep(state, skill);
    const known = state.skills[skill.id]?.known;
    add({ kind: 'skill', id: skill.id, title: skill.title, minutes: skill.minutes, done: next === null, to: `/learn/${skill.id}/${next ?? 'lesson'}`, ...(known && { note: 'You showed this in the first look' }) }, skill.extra);
  }
  if (day === LAST_DAY) add({ kind: 'final', id: 'final', title: 'Final assessment: one working morning', minutes: 45, done: state.finalDone, to: '/assessment' });
  const late = isNow ? REAL_TASKS.filter((r) => !r.extra && r.day < day && !state.real[r.id]?.done).slice(0, LATE_AT_ONCE) : [];
  for (const real of [...late, ...REAL_TASKS.filter((r) => r.day === day)]) {
    add({ kind: 'real', id: real.id, title: real.title, minutes: real.minutes, done: state.real[real.id]?.done ?? false, to: `/real/${real.id}`, note: real.day < day ? `On your own PC, from day ${real.day}` : 'On your own PC' }, real.extra);
  }
  add({ kind: 'end', id: 'end', title: `Finish day ${day}`, minutes: 5, done: Boolean(state.days[day]), to: `/day/${day}/end` });
  return [...lines.filter((l) => !l.extra), ...lines.filter((l) => l.extra)];
}

/** The day can end when its skills are done, without the extra ones. Work on his own PC may move to the next day. */
export const canEnd = (day: number, state: CourseState): boolean =>
  skillsOf(day).every((s) => s.extra || nextStep(state, s) === null) && (day < LAST_DAY || state.finalDone);

export const doneOn = (state: CourseState, day: number): Skill[] => skillsOf(day).filter((s) => state.skills[s.id]?.alone);


