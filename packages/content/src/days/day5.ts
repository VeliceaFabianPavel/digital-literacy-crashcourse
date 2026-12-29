import type { Skill } from '../types.ts';
import { ACCOUNT_SKILLS, REPAIR_SKILLS } from './day5-accounts.ts';
import { FRAUD_SKILLS } from './day5-fraud.ts';

export const DAY5: Skill[] = [...ACCOUNT_SKILLS, ...FRAUD_SKILLS, ...REPAIR_SKILLS];
