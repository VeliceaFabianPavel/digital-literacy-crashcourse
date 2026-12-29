import { mkdtempSync, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { buildApp } from '../apps/server/src/app.ts';
import { restore } from '../apps/server/src/copies.ts';
import { hashPin } from '../apps/server/src/secrets.ts';
import { Store } from '../apps/server/src/store.ts';

const web = join(import.meta.dirname, '../apps/web');
export const PEOPLE = {
  learner: { name: 'Sam', key: 'link-of-the-learner-for-the-tests', pin: '204815' },
  mentor: { name: 'Kim', key: 'link-of-the-mentor-for-the-tests', pin: '731905' },
} as const;

/** The real server with the finished app and a database of its own. It can stop and start again. */
export async function courseServer() {
  const database = join(mkdtempSync(join(tmpdir(), 'lumen-e2e-')), 'lumen.db');
  let store = new Store(database);
  for (const role of ['learner', 'mentor'] as const) store.invite(role, PEOPLE[role].name, PEOPLE[role].key, await hashPin(PEOPLE[role].pin));
  let app = await buildApp({ store, webDir: join(web, 'dist'), secure: false });
  const url = await app.listen({ port: 0, host: 'localhost' });
  const port = (app.server.address() as AddressInfo).port;
  const stop = async () => {
    app.server.closeAllConnections();
    await app.close();
  };
  const start = async () => {
    app = await buildApp({ store, webDir: join(web, 'dist'), secure: false });
    await app.listen({ port, host: 'localhost' });
  };
  return {
    url: url.replace('127.0.0.1', 'localhost').replace('[::1]', 'localhost'),
    get store() {
      return store;
    },
    stop,
    start,
    restore: async (copy: string) => {
      await stop();
      store.close();
      restore(copy, database);
      store = new Store(database);
      await start();
    },
    end: async () => {
      await stop();
      store.close();
    },
  };
}

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
export const BASE = '/digital-literacy-crashcourse/';

/** Serves the static version as GitHub Pages does: under a folder name, and with 404.html for every unknown address. */
export async function pagesServer(): Promise<{ url: string; server: Server }> {
  const root = join(web, 'dist-static');
  const fileFor = (path: string): string | null => {
    const file = join(root, path.endsWith('/') ? `${path}index.html` : path);
    return file.startsWith(root) && statSync(file, { throwIfNoEntry: false })?.isFile() ? file : null;
  };
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const file = pathname.startsWith(BASE) ? fileFor(decodeURIComponent(pathname.slice(BASE.length)) || 'index.html') : null;
    const sent = file ?? join(root, '404.html');
    response.writeHead(file ? 200 : 404, { 'Content-Type': TYPES[extname(sent)] ?? 'application/octet-stream' });
    response.end(readFileSync(sent));
  });
  await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
  return { url: `http://localhost:${(server.address() as AddressInfo).port}${BASE}`, server };
}
