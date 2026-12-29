import type { Skill } from '../types.ts';
import { SHEET_SKILLS } from './day4-sheet.ts';
import { CV_SKILL, WORD_SKILLS } from './day4-word.ts';

export const DAY4: Skill[] = [...WORD_SKILLS, ...SHEET_SKILLS, CV_SKILL];
