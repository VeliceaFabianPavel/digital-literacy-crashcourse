import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { Plugin } from 'vite';

const WORKER = 'sw.js';

/** Puts the list of all files into the service worker. The static version also gets the page that GitHub shows for unknown addresses. */
export function offline(isStatic: boolean): Plugin {
  let folder = '';
  return {
    name: 'lumen-offline',
    apply: 'build',
    configResolved(config) {
      folder = join(config.root, config.build.outDir);
    },
    buildStart() {
      this.emitFile({ type: 'chunk', id: join(import.meta.dirname, 'src/worker/sw.ts'), fileName: WORKER });
    },
    closeBundle() {
      const files = readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== WORKER)
        .map((f) => join(f.parentPath, f.name));
      const version = createHash('sha256');
      for (const file of files.sort()) version.update(file).update(readFileSync(file));
      const names = files.map((f) => f.slice(folder.length + 1).split(sep).join('/')).map((f) => (f === 'index.html' ? './' : f));
      const worker = join(folder, WORKER);
      writeFileSync(worker, `const VERSION=${JSON.stringify(version.digest('hex').slice(0, 12))},FILES=${JSON.stringify(names)};\n${readFileSync(worker, 'utf8')}`);
      if (!isStatic) return;
      copyFileSync(join(folder, 'index.html'), join(folder, '404.html'));
      writeFileSync(join(folder, '.nojekyll'), '');
    },
  };
}
