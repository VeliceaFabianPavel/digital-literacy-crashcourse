import { ArrowLeft16Regular, Power20Regular, Search16Regular } from '@fluentui/react-icons';
import { askRestart, APP_NAMES, closeFlyouts, openApp, openNode, searchStart, type AppId, type FsNode, type StartHit } from '@lumen/sim';
import { useEffect, useRef, useState } from 'react';
import { cx } from '../lib/cx.ts';
import { shownDate, shownName } from './FileItem.tsx';
import { AppIcon, FileIcon } from './icons.tsx';
import css from './shell.module.css';
import { useNotPart, usePc, usePcStore } from './store.ts';
import { Drop } from './ui.tsx';

const PINNED: AppId[] = ['browser', 'mail', 'word', 'sheet', 'explorer', 'settings', 'notepad', 'meet', 'chat', 'assistant', 'passwords', 'snip'];

const CATEGORIES: { name: string; apps: AppId[] }[] = [
  { name: 'Productivity', apps: ['word', 'sheet', 'notepad', 'viewer', 'assistant', 'snip'] },
  { name: 'Communication', apps: ['mail', 'meet', 'chat', 'browser'] },
  { name: 'System', apps: ['explorer', 'settings', 'taskmgr', 'security', 'passwords'] },
];

const HitIcon = ({ hit, size }: { hit: StartHit; size: number }) =>
  hit.kind === 'file' ? <FileIcon node={hit.node} size={size} /> : <AppIcon app={hit.kind === 'app' ? hit.app : 'settings'} size={size} />;

const KIND = { app: 'App', setting: 'System settings', file: 'File' } as const;

export function Start() {
  const store = usePcStore();
  const { update } = store;
  const query = usePc((pc) => pc.shell.query);
  const all = usePc((pc) => pc.shell.allApps);
  const user = usePc((pc) => pc.user);
  const extensions = usePc((pc) => pc.system.extensions);
  const nodes = usePc((pc) => pc.fs.nodes);
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const notPart = useNotPart();
  useEffect(() => { input.current?.focus(); }, []);

  const hits = searchStart(store.get(), query);
  const current = hits[at] ?? hits[0];
  const recent = Object.values(nodes)
    .filter((n) => n.kind === 'file' && n.parent !== 'bin' && ['docx', 'xlsx', 'pdf', 'txt'].some((e) => n.name.endsWith(e)))
    .sort((a, b) => b.modified.localeCompare(a.modified))
    .slice(0, 4);

  const run = (hit: StartHit | undefined) => {
    if (!hit) return;
    update((pc) => {
      closeFlyouts(pc);
      if (hit.kind === 'app') openApp(pc, hit.app, undefined, store.screen);
      else if (hit.kind === 'setting') openApp(pc, 'settings', { page: hit.page, back: ['home'] }, store.screen);
      else openNode(pc, hit.node, store.screen);
    });
  };
  const openIt = (app: AppId) => () => update((pc) => { openApp(pc, app, undefined, store.screen); });
  const openFile = (node: FsNode) => () => update((pc) => { closeFlyouts(pc); openNode(pc, node, store.screen); });
  const appMenu = (app: AppId) => (event: React.MouseEvent) => {
    event.preventDefault();
    const p = store.point(event);
    update((pc) => { pc.shell.menu = { kind: 'start', app, ...p }; });
  };

  return (
    <div className={cx(css.flyout, css.start)} role="dialog" aria-label="Start" data-flyout>
      <div className={css.startSearch}>
        <Search16Regular />
        <input
          ref={input}
          value={query}
          placeholder="Search for apps, settings, and documents"
          aria-label="Search for apps, settings, and documents"
          data-t="start-search"
          spellCheck={false}
          onChange={(e) => {
            setAt(0);
            update((pc) => { pc.shell.query = e.target.value; });
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') run(current);
            if (e.key === 'ArrowDown') setAt(Math.min(hits.length - 1, at + 1));
            if (e.key === 'ArrowUp') setAt(Math.max(0, at - 1));
          }}
        />
      </div>
      <div className={css.startBody}>
        {query.trim() ? (
          current ? (
            <div className={css.results}>
              <div>
                <div className={css.startHead}>Best match</div>
                {hits.map((hit, i) => (
                  <button key={`${hit.kind}${hit.name}`} type="button" className={css.row} aria-current={hit === current} data-t={`result:${hit.name}`} onPointerEnter={() => setAt(i)} onClick={() => run(hit)}>
                    <HitIcon hit={hit} size={24} />
                    <span>
                      {hit.kind === 'file' ? shownName(hit.node, extensions) : hit.name}
                      <small>{KIND[hit.kind]}</small>
                    </span>
                  </button>
                ))}
              </div>
              <div className={css.detail}>
                <HitIcon hit={current} size={56} />
                <strong>{current.kind === 'file' ? shownName(current.node, extensions) : current.name}</strong>
                <span>{KIND[current.kind]}</span>
                <button type="button" className={css.small} onClick={() => run(current)}>Open</button>
              </div>
            </div>
          ) : (
            <p style={{ padding: 12 }}>No results found for “{query}”</p>
          )
        ) : all ? (
          <>
            <div className={css.startHead}>
              All
              <button type="button" className={css.small} data-t="start-back" onClick={() => update((pc) => { pc.shell.allApps = false; })}>
                <ArrowLeft16Regular /> Back
              </button>
            </div>
            <div className={css.recent}>
              {(Object.keys(APP_NAMES) as AppId[]).sort((a, b) => APP_NAMES[a].localeCompare(APP_NAMES[b])).map((app) => (
                <button key={app} type="button" className={css.row} data-t={`app:${app}`} onClick={openIt(app)} onContextMenu={appMenu(app)}>
                  <AppIcon app={app} size={24} />
                  <span>{APP_NAMES[app]}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className={css.startHead}>
              Pinned
              <button type="button" className={css.small} data-t="all-apps" onClick={() => update((pc) => { pc.shell.allApps = true; })}>Show all</button>
            </div>
            <div className={css.pins}>
              {PINNED.map((app) => (
                <button key={app} type="button" className={css.pin} data-t={`pin:${app}`} onClick={openIt(app)} onContextMenu={appMenu(app)}>
                  <AppIcon app={app} size={32} />
                  {APP_NAMES[app]}
                </button>
              ))}
            </div>
            {recent.length > 0 && (
              <>
                <div className={css.startHead}>Recent</div>
                <div className={css.recent}>
                  {recent.map((n) => (
                    <button key={n.id} type="button" className={css.row} data-t={`recent:${n.name}`} onClick={openFile(n)}>
                      <FileIcon node={n} size={26} />
                      <span>
                        {shownName(n, extensions)}
                        <small>{shownDate(n.modified)}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className={css.startHead}>All</div>
            {CATEGORIES.map((c) => (
              <div key={c.name}>
                <small style={{ paddingLeft: 10 }}>{c.name}</small>
                <div className={css.pins}>
                  {c.apps.map((app) => (
                    <button key={app} type="button" className={css.pin} onClick={openIt(app)} onContextMenu={appMenu(app)}>
                      <AppIcon app={app} size={32} />
                      {APP_NAMES[app]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
      <div className={css.startFoot}>
        <button type="button" className={css.row} style={{ width: 'auto' }} onClick={notPart('Account')}>
          <span className={css.person}>
            <span className={css.face}>{user.slice(0, 1)}</span>
            {user}
          </span>
        </button>
        <Drop
          t="power"
          label="Power"
          className={css.icon}
          align="right"
          entries={[
            { label: 'Lock', on: () => update((pc) => { closeFlyouts(pc); pc.shell.locked = true; }) },
            { label: 'Sleep', on: () => update((pc) => { closeFlyouts(pc); pc.shell.locked = true; }) },
            { label: 'Shut down', on: notPart('Shut down') },
            { label: 'Restart', on: () => update(askRestart) },
          ]}
        >
          <Power20Regular />
        </Drop>
      </div>
    </div>
  );
}
