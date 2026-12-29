import type { Skill } from '../types.ts';
import { FAULT_SKILLS } from './day7-faults.ts';
import { SELF_SKILLS } from './day7-self.ts';

export const DAY7: Skill[] = [...FAULT_SKILLS, ...SELF_SKILLS];
