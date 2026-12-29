import { existsSync } from 'node:fs';
import { databaseFile } from './config.ts';
import { restore } from './copies.ts';

const copy = process.argv[2];
if (!copy || !existsSync(copy)) {
  console.error('Stop the server first. Then write which copy you want back. For example:\n  npm run restore -- data/backup/lumen-2027-04-14T03-00-00.db');
  process.exit(1);
}
const before = restore(copy, databaseFile());
console.log(`The course uses ${copy} again.\nThe database from before is kept as ${before}`);
