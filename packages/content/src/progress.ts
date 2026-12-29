/** What the learner did, one line per event. Nothing that he types is ever written here. */
interface Base {
  id: string;
  at: string;
}
export type TaskMode = 'help' | 'alone' | 'again' | 'check' | 'final';
export type CourseEvent = Base &
  (
    | { kind: 'step'; skill: string; step: 'lesson' | 'see' }
    /** `help` is the highest stage of help that he opened, from 0 to 4. `tries` counts how often he checked. */
    | { kind: 'task'; task: string; mode: TaskMode; done: boolean; help: number; tries: number; seconds: number; why?: string }
    | { kind: 'answer'; question: string; right: boolean }
    | { kind: 'real'; task: string; how: 'file' | 'ticked'; done: boolean; tries: number }
    | { kind: 'day'; day: number }
  );
export type NewEvent = CourseEvent extends infer E ? (E extends CourseEvent ? Omit<E, 'id' | 'at'> : never) : never;

export interface Attempt { at: string; mode: TaskMode; done: boolean; help: number; tries: number; seconds: number; task: string; why?: string }

export interface SkillState {
  lesson: boolean;
  see: boolean;
  help: boolean;
  alone: boolean;
  /** He did it without help in the first look, so the course does not teach it again. It only comes back as a review. */
  known: boolean;
  attempts: Attempt[];
  /** How many reviews went well one after the other. */
  stage: number;
  /** The date of the next review, or null when none is planned. */
  due: string | null;
}

export interface CourseState {
  skills: Record<string, SkillState>;
  answers: Record<string, { right: boolean; at: string; times: number }>;
  real: Record<string, { done: boolean; how: 'file' | 'ticked'; at: string; tries: number }>;
  days: Record<number, string>;
  final: Attempt[];
  checked: boolean;
  /** The final assessment was handed in at least once. */
  finalDone: boolean;
  lastSeen: string | null;
}

/** Marks the end of the first look and of the final assessment. */
export const CHECK_END = 'check.end';
export const FINAL_END = 'final.end';

const emptySkill = (): SkillState => ({ lesson: false, see: false, help: false, alone: false, known: false, attempts: [], stage: 0, due: null });

/** Days until the next review after 0, 1 and 2 good reviews. */
export const INTERVALS = [1, 3, 7] as const;

/** Adds days to a date without the time of day, so that a review is due from the morning on. */
export function plusDays(iso: string, days: number): string {
  const date = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** With more than a hint, the skill comes back tomorrow. */
const easy = (a: Pick<Attempt, 'done' | 'help'>): boolean => a.done && a.help <= 1;

function plan(skill: SkillState, a: Attempt): void {
  if (a.mode === 'again') {
    if (!a.done) skill.stage = 0;
    else if (easy(a)) skill.stage += 1;
  }
  const days = easy(a) ? INTERVALS[skill.stage] : 1;
  skill.due = days === undefined ? null : plusDays(a.at, days);
}

export const skillOf = (task: string): string => task.split('.')[0] ?? task;

export function fold(events: CourseEvent[]): CourseState {
  const state: CourseState = { skills: {}, answers: {}, real: {}, days: {}, final: [], checked: false, finalDone: false, lastSeen: null };
  const seen = new Set<string>();
  const sorted = [...events].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  for (const e of sorted) {
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    state.lastSeen = e.at;
    if (e.kind === 'step') {
      state.skills[e.skill] ??= emptySkill();
      (state.skills[e.skill] as SkillState)[e.step] = true;
    } else if (e.kind === 'task') {
      const { at, mode, done, help, tries, seconds, task, why } = e;
      const attempt: Attempt = { at, mode, done, help, tries, seconds, task, ...(why && { why }) };
      if (mode === 'final') {
        if (task === FINAL_END) state.finalDone = true;
        else state.final.push(attempt);
        continue;
      }
      if (mode === 'check') state.checked = true;
      if (task === CHECK_END) continue;
      const id = skillOf(task);
      state.skills[id] ??= emptySkill();
      const skill = state.skills[id] as SkillState;
      skill.attempts.push(attempt);
      if (mode === 'check') {
        if (done && help === 0) Object.assign(skill, { known: true, stage: 1, due: plusDays(at, INTERVALS[1]) });
        continue;
      }
      if (mode === 'help') skill.help ||= done;
      if (mode === 'alone') skill.alone ||= done;
      if ((mode === 'alone' && done) || mode === 'again') plan(skill, attempt);
    } else if (e.kind === 'answer') {
      const old = state.answers[e.question];
      state.answers[e.question] = { right: e.right, at: e.at, times: (old?.times ?? 0) + 1 };
    } else if (e.kind === 'real') {
      state.real[e.task] = { done: e.done || (state.real[e.task]?.done ?? false), how: e.how, at: e.at, tries: e.tries };
    } else state.days[e.day] ??= e.at;
  }
  return state;
}

/** Skills whose review is due today or earlier, the oldest first. */
export const dueSkills = (state: CourseState, today: string): string[] =>
  Object.entries(state.skills)
    .filter(([, s]) => s.due !== null && s.due <= today)
    .sort(([, a], [, b]) => (a.due ?? '').localeCompare(b.due ?? '') || a.stage - b.stage)
    .map(([id]) => id);

/** The working day that comes next. 8 means that the course is finished. */
export const currentDay = (state: CourseState): number => {
  let day = 1;
  while (state.days[day]) day += 1;
  return day;
};

/** Reviews change their form each time, so that he remembers the skill and not the exercise. */
export const reviewTask = (skill: string, stage: number): string => `${skill}.${['again', 'alone', 'practice'][stage % 3]}`;

export const bestTime = (state: CourseState, task: string): number | null => {
  const times = (state.skills[skillOf(task)]?.attempts ?? []).filter((a) => a.task === task && a.done && a.help === 0 && a.mode !== 'help').map((a) => a.seconds);
  return times.length ? Math.min(...times) : null;
};
