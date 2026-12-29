import { basePc } from '../src/base.ts';
import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, ALL_TASKS, COMPETENCE_IDS, DAYS, FINAL_TASKS, LAST_DAY, REAL_TASKS, shownOptions, SKILLS, startMorning } from '../src/index.ts';
import { validateContent } from '../src/schema.ts';

describe('the course content', () => {
  it('follows the schema', () => {
    expect(validateContent).not.toThrow();
  });

  it.each(COMPETENCE_IDS)('has practice on the PC for competence %s', (id) => {
    expect(ALL_TASKS.filter((t) => t.competences.includes(id)).map((t) => t.id)).not.toEqual([]);
  });

  it('asks a question for every area', () => {
    const places = ALL_QUESTIONS.filter((q) => q.options.length === 3).map((q) => shownOptions(q).findIndex((o) => o.right));
    for (const place of [0, 1, 2]) expect(places.filter((p) => p === place).length, `right answers in place ${place + 1}`).toBeGreaterThan(places.length / 4);
    for (const q of ALL_QUESTIONS) expect(new Set(shownOptions(q))).toEqual(new Set(q.options));
    expect(new Set(ALL_QUESTIONS.map((q) => q.competence[0]))).toEqual(new Set(['1', '2', '3', '4', '5']));
  });

  it('has seven days', () => {
    expect(DAYS.map((d) => d.n)).toEqual(Array.from({ length: LAST_DAY }, (_, i) => i + 1));
  });

  it('has nothing done at the start of the final assessment', () => {
    const pc = basePc(LAST_DAY);
    startMorning(pc);
    for (const task of FINAL_TASKS) expect(task.goal(pc), task.id).toMatchObject({ ok: false });
  });

  it('has work on the own PC on every day', () => {
    expect(new Set(REAL_TASKS.map((r) => r.day))).toEqual(new Set(SKILLS.map((s) => s.day)));
  });

  it.each(ALL_TASKS.map((t) => [t.id, t] as const))('%s is not finished at the start and says what is missing', (id, task) => {
    const day = SKILLS.find((s) => id.startsWith(`${s.id}.`))?.day ?? 1;
    const pc = basePc(day);
    task.start(pc);
    const verdict = task.goal(pc);
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.why.split(' ').length).toBeGreaterThan(4);
  });
});
