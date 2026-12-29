import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { buildApp } from './app.ts';
import { config, databaseFile } from './config.ts';
import { everyNight } from './copies.ts';
import { Store } from './store.ts';

if (!existsSync(join(config.webDir, 'index.html'))) throw new Error('The course is not built yet. Run "npm run build" first.');
const store = new Store(databaseFile());
const app = await buildApp({ store, webDir: config.webDir, secure: config.publicUrl.startsWith('https:') });
await app.listen({ port: config.port, host: config.host });
const stopCopies = everyNight(store, config.backupDir, (error) => app.log.error(error, 'The backup did not work'));
console.log(`The course runs on http://${config.host}:${config.port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    stopCopies();
    void app.close().then(() => {
      store.close();
      process.exit(0);
    });
  });
}
