import type { Skill } from '../types.ts';
import { DAY1 } from './day1.ts';
import { DAY2 } from './day2.ts';
import { DAY3 } from './day3.ts';
import { DAY4 } from './day4.ts';
import { DAY5 } from './day5.ts';
import { DAY6 } from './day6.ts';
import { DAY7 } from './day7.ts';
import { DAYS } from './info.ts';

export const SKILLS: Skill[] = [...DAY1, ...DAY2, ...DAY3, ...DAY4, ...DAY5, ...DAY6, ...DAY7];

export { DAYS };

export const skillById = (id: string): Skill | undefined => SKILLS.find((s) => s.id === id);
export const skillsOf = (day: number): Skill[] => SKILLS.filter((s) => s.day === day);
export const dayOf = (n: number) => DAYS.find((d) => d.n === n);

export const ALL_TASKS = SKILLS.flatMap((s) => [s.practice, s.alone, s.again]);
export const taskById = (id: string) => ALL_TASKS.find((t) => t.id === id);
export const ALL_QUESTIONS = SKILLS.flatMap((s) => s.questions);
