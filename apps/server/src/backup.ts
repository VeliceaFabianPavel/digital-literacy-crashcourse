import { config, databaseFile } from './config.ts';
import { backUp } from './copies.ts';
import { Store } from './store.ts';

const store = new Store(databaseFile());
const file = backUp(store, process.argv[2] ?? config.backupDir);
store.close();
console.log(`Saved ${file}`);
