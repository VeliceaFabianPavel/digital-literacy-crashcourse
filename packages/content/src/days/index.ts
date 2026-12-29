import type { Day, Skill } from '../types.ts';
import { DAY1 } from './day1.ts';

export const SKILLS: Skill[] = [...DAY1];

export const DAYS: Day[] = [
  { n: 1, title: 'The PC and files', goal: 'You find, name, move and bring back files, and you work with two windows.', sheet: [] },
];

export const skillById = (id: string): Skill | undefined => SKILLS.find((s) => s.id === id);
export const skillsOf = (day: number): Skill[] => SKILLS.filter((s) => s.day === day);
export const dayOf = (n: number): Day | undefined => DAYS.find((d) => d.n === n);

export const ALL_TASKS = SKILLS.flatMap((s) => [s.practice, s.alone, s.again]);
export const taskById = (id: string) => ALL_TASKS.find((t) => t.id === id);
export const ALL_QUESTIONS = SKILLS.flatMap((s) => s.questions);
