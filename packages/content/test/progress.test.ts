import { describe, expect, it } from 'vitest';
import { bestTime, canEnd, currentDay, dueSkills, fold, LAST_DAY, linesOf, nextStep, reviewsOn, skillById, skillsOf, type CourseEvent, type TaskMode } from '../src/index.ts';

let no = 0;
const id = () => {
  no += 1;
  return `e${String(no).padStart(5, '0')}`;
};
const did = (task: string, mode: TaskMode, at: string, help = 0, done = true, seconds = 60): CourseEvent => ({ id: id(), at: `${at}T10:00:00.000Z`, kind: 'task', task, mode, done, help, tries: 1, seconds });

describe('the review schedule', () => {
  it('brings a skill back after 1, 3 and 7 days when he needs no help', () => {
    const events = [did('usb.alone', 'alone', '2027-04-12')];
    expect(fold(events).skills.usb?.due).toBe('2027-04-13');
    events.push(did('usb.again', 'again', '2027-04-13'));
    expect(fold(events).skills.usb?.due).toBe('2027-04-16');
    events.push(did('usb.alone', 'again', '2027-04-16'));
    expect(fold(events).skills.usb?.due).toBe('2027-04-23');
    events.push(did('usb.practice', 'again', '2027-04-23'));
    expect(fold(events).skills.usb?.due).toBeNull();
  });

  it('comes back the next day after more than a hint, and keeps the stage', () => {
    const state = fold([did('usb.alone', 'alone', '2027-04-12'), did('usb.again', 'again', '2027-04-13'), did('usb.alone', 'again', '2027-04-16', 3)]);
    expect(state.skills.usb).toMatchObject({ due: '2027-04-17', stage: 1 });
  });

  it('waits when he misses days, and asks for at most four reviews', () => {
    const events = ['usb', 'zip', 'move-files', 'name-files', 'get-back', 'find-files'].map((s) => did(`${s}.alone`, 'alone', '2027-04-12'));
    const state = fold(events);
    expect(dueSkills(state, '2027-04-20')).toHaveLength(6);
    expect(reviewsOn(state, '2027-04-20')).toHaveLength(4);
    expect(currentDay(state)).toBe(1);
  });

  it('does not depend on the order or on doubles', () => {
    const events = [did('usb.alone', 'alone', '2027-04-12'), did('usb.again', 'again', '2027-04-13'), did('zip.alone', 'alone', '2027-04-12', 4)];
    expect(fold([...events].reverse())).toEqual(fold(events));
    expect(fold([...events, ...events])).toEqual(fold(events));
  });
});

describe('the plan of a day', () => {
  it('leaves out what he showed in the first look', () => {
    const state = fold([did('zip.alone', 'check', '2027-04-12'), did('usb.alone', 'check', '2027-04-12', 2)]);
    const line = (skill: string) => linesOf(1, state, '2027-04-12', true).find((l) => l.kind === 'skill' && l.id === skill);
    expect(line('zip')).toMatchObject({ done: true, note: 'You showed this in the first look' });
    expect(line('usb')?.done).toBe(false);
  });

  it('goes through reading, watching, help, alone and questions', () => {
    const usb = skillById('usb');
    if (!usb) throw new Error('usb is missing');
    const events: CourseEvent[] = [];
    const next = () => nextStep(fold(events), usb);
    expect(next()).toBe('lesson');
    events.push({ id: id(), at: '2027-04-12T09:00:00Z', kind: 'step', skill: 'usb', step: 'lesson' });
    expect(next()).toBe('see');
    events.push({ id: id(), at: '2027-04-12T09:01:00Z', kind: 'step', skill: 'usb', step: 'see' });
    expect(next()).toBe('help');
    events.push(did('usb.practice', 'help', '2027-04-12'));
    expect(next()).toBe('alone');
    events.push(did('usb.alone', 'alone', '2027-04-12'));
    expect(next()).toBe('questions');
    for (const q of usb.questions) events.push({ id: id(), at: '2027-04-12T11:00:00Z', kind: 'answer', question: q.id, right: false });
    expect(next()).toBeNull();
  });

  it('lets the day end when the skills are done, and moves open work to the next day', () => {
    const known = skillsOf(1).map((s) => did(`${s.id}.alone`, 'check', '2027-04-12'));
    const state = fold([...known, { id: id(), at: '2027-04-12T18:00:00Z', kind: 'day', day: 1 }]);
    expect(canEnd(1, state)).toBe(true);
    expect(linesOf(2, state, '2027-04-13', true).some((l) => l.id === 'real-folder' && l.note?.includes('day 1'))).toBe(true);
  });

  it('puts what he can leave out after the end of the day, and the day ends without it', () => {
    const core = skillsOf(4).filter((s) => !s.extra).map((s) => did(`${s.id}.alone`, 'check', '2027-04-15'));
    const state = fold(core);
    const lines = linesOf(4, state, '2027-04-15', true);
    expect(canEnd(4, state)).toBe(true);
    expect(lines.slice(lines.findIndex((l) => l.kind === 'end') + 1).every((l) => l.extra)).toBe(true);
    expect(linesOf(5, state, '2027-04-16', true).some((l) => l.id === 'real-orders')).toBe(false);
  });

  it('keeps the core of a day near one hour', () => {
    for (let day = 1; day < LAST_DAY; day += 1) {
      const minutes = linesOf(day, fold([]), '2027-04-12', false).filter((l) => !l.extra).reduce((n, l) => n + l.minutes, 0);
      expect(minutes, `day ${day}`).toBeLessThanOrEqual(day === 4 ? 90 : 75);
    }
  });

  it('compares him only with his own best time without help', () => {
    const state = fold([did('usb.alone', 'alone', '2027-04-12', 0, true, 90), did('usb.alone', 'again', '2027-04-13', 2, true, 20), did('usb.alone', 'again', '2027-04-14', 0, true, 70)]);
    expect(bestTime(state, 'usb.alone')).toBe(70);
  });
});
