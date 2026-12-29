import { existsSync } from 'node:fs';
import { buildAll } from './build.ts';

if (!existsSync(new URL('../../apps/web/public/materials/', import.meta.url))) await buildAll();
