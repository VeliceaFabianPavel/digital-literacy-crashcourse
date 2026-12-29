import { join, resolve } from 'node:path';

const root = join(import.meta.dirname, '../../..');
const dataDir = resolve(root, process.env.DATA_DIR ?? 'data');

/** Everything that differs between two machines. The values come from the file .env in the main folder. */
export const config = {
  port: Number(process.env.PORT ?? 8790),
  /** Only this machine. The tunnel runs here too and reaches the server from inside. */
  host: process.env.HOST ?? '127.0.0.1',
  /** The address that he opens, such as https://course.example.org */
  publicUrl: (process.env.PUBLIC_URL ?? 'http://localhost:8790').replace(/\/$/, ''),
  dataDir,
  backupDir: resolve(root, process.env.BACKUP_DIR ?? join(dataDir, 'backup')),
  webDir: join(root, 'apps/web/dist'),
};
export const databaseFile = (): string => join(config.dataDir, 'lumen.db');
