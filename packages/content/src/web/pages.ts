import type { WebPage } from '@lumen/sim';
import { COMPANIES } from './companies.ts';
import { HELP_PAGES } from './help.ts';
import { PICTURES } from './pictures.ts';
import { SAFETY } from './safety.ts';
import { TOWNS } from './towns.ts';
import { VOICES } from './voices.ts';

/** Every page of the practice web. Nothing here is a real company, and nothing leads to the real internet. */
export const PAGES: WebPage[] = [...COMPANIES, ...TOWNS, ...VOICES, ...SAFETY, ...PICTURES, ...HELP_PAGES];
