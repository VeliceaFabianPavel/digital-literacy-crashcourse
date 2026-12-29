import type { Skill } from '../types.ts';
import { AI_SKILLS } from './day6-ai.ts';
import { OFFICE_SKILLS } from './day6-office.ts';

export const DAY6: Skill[] = [...AI_SKILLS, ...OFFICE_SKILLS];
