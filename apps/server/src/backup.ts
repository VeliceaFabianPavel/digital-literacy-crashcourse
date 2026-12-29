import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { config, databaseFile } from './config.ts';
import { Store } from './store.ts';

const KEPT = 30;

/** Copies the database while the server is running, and keeps the newest copies. */
const folder = process.argv[2] ?? join(config.dataDir, 'backup');
mkdirSync(folder, { recursive: true });
const file = join(folder, `lumen-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.db`);
const store = new Store(databaseFile());
store.copyTo(file);
store.close();
const copies = readdirSync(folder).filter((f) => /^lumen-.*\.db$/.test(f)).sort();
for (const old of copies.slice(0, -KEPT)) rmSync(join(folder, old));
console.log(`Saved ${file}`);
