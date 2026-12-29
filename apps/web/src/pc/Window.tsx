import { Copy16Regular, Dismiss16Regular, Maximize16Regular, Subtract16Regular } from '@fluentui/react-icons';
import { closeFlyouts, focus, requestClose, snap, TASKBAR, titleOf, toggleMax, win, zoneRect, type AppId, type Pc, type Rect, type Win, type Zone } from '@lumen/sim';
import { lazy, Suspense, useRef, type ComponentType, type CSSProperties, type LazyExoticComponent, type PointerEvent, type ReactNode } from 'react';
import { follow } from './drag.ts';
import { AppIcon } from './icons.tsx';
import { usePc, usePcStore } from './store.ts';
import css from './window.module.css';

/** Every app is a separate file, loaded the first time that it opens. */
const load = {
  explorer: () => import('./apps/Explorer.tsx'),
  notepad: () => import('./apps/Notepad.tsx'),
  settings: () => import('./apps/Settings.tsx'),
  browser: () => import('./apps/Browser.tsx'),
  mail: () => import('./apps/Mail.tsx'),
  word: () => import('./apps/Word.tsx'),
  sheet: () => import('./apps/Sheet.tsx'),
  viewer: () => import('./apps/Viewer.tsx'),
  meet: () => import('./apps/Meet.tsx'),
  chat: () => import('./apps/Chat.tsx'),
  assistant: () => import('./apps/Assistant.tsx'),
  taskmgr: () => import('./apps/TaskManager.tsx'),
  snip: () => import('./apps/Snip.tsx'),
  security: () => import('./apps/Security.tsx'),
  passwords: () => import('./apps/Passwords.tsx'),
};
const APPS = Object.fromEntries(Object.entries(load).map(([app, get]) => [app, lazy(get as () => Promise<{ default: ComponentType<{ id: string }> }>)])) as Record<
  AppId,
  LazyExoticComponent<ComponentType<{ id: string }>>
>;

/** Loads an app before it is needed, so that a demonstration does not wait. */
export const preload = (apps: AppId[]): Promise<unknown> => Promise.all(apps.map((app) => load[app]()));

export const roomOf = (screen: { w: number; h: number }) => ({ w: screen.w, h: screen.h - TASKBAR });

const LAYOUTS: Zone[][] = [
  ['left', 'right'],
  ['two-thirds-left', 'third-end'],
  ['third-left', 'third-middle', 'third-right'],
  ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
];
const ZONE_WORDS: Record<Zone, string> = {
  left: 'Left half', right: 'Right half', 'top-left': 'Top left', 'top-right': 'Top right', 'bottom-left': 'Bottom left', 'bottom-right': 'Bottom right',
  'third-left': 'Left third', 'third-middle': 'Middle third', 'third-right': 'Right third', 'two-thirds-left': 'Large left part', 'third-end': 'Small right part',
};

function SnapLayouts({ id }: { id: string }) {
  const { update } = usePcStore();
  return (
    <div className={css.layouts} role="menu" aria-label="Snap layouts">
      {LAYOUTS.map((zones) => (
        <div key={zones.join()} className={css.layout}>
          {zones.map((zone) => {
            const r = zoneRect(zone, { w: 104, h: 66 });
            return (
              <button
                key={zone}
                type="button"
                role="menuitem"
                aria-label={ZONE_WORDS[zone]}
                data-t={`snap:${zone}`}
                style={{ left: r.x, top: r.y, width: r.w - 3, height: r.h - 3 }}
                onClick={() => update((pc) => snap(pc, id, zone))}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

const edgeZone = (at: { x: number; y: number }, room: { w: number; h: number }): Zone | 'max' | null => {
  const left = at.x < 6;
  const right = at.x > room.w - 6;
  if (left || right) {
    const side = left ? 'left' : 'right';
    if (at.y < room.h * 0.16) return `top-${side}`;
    if (at.y > room.h * 0.84) return `bottom-${side}`;
    return side;
  }
  return at.y < 4 ? 'max' : null;
};

export function TitleBar({ id, children }: { id: string; children?: ReactNode }) {
  const store = usePcStore();
  const title = usePc((pc) => {
    const w = win(pc, id);
    return w ? `${titleOf(pc, w)}${w.frozen ? ' (Not Responding)' : ''}` : '';
  });
  const app = usePc((pc) => win(pc, id)?.app);
  const big = usePc((pc) => win(pc, id)?.state === 'max');
  const layouts = usePc((pc) => pc.shell.snapFor === id);
  const timer = useRef(0);
  const act = (change: (pc: Pc) => void) => () => store.update(change);

  const dragWindow = (event: PointerEvent<HTMLElement>) => {
    const w = win(store.get(), id);
    if (!w) return;
    const start = { ...w.rect };
    const snapped = w.state === 'max' || w.zone !== null;
    const at = store.point(event);
    const room = roomOf(store.screen);
    if (snapped) Object.assign(start, { x: at.x - start.w * (at.x / store.screen.w), y: at.y - 16 });
    let zone: ReturnType<typeof edgeZone> = null;
    follow(event, store, {
      move(dx, dy, e) {
        zone = edgeZone(store.point(e), room);
        store.update((pc) => {
          const moving = win(pc, id);
          if (!moving) return;
          moving.state = 'normal';
          moving.zone = null;
          moving.rect = { ...start, x: Math.round(start.x + dx), y: Math.max(0, Math.round(start.y + dy)) };
          pc.shell.snapFor = null;
        });
        store.el?.style.setProperty('--snap', zone ? 'block' : 'none');
        const r: Rect = zone && zone !== 'max' ? zoneRect(zone, room) : { x: 0, y: 0, ...room };
        for (const [k, v] of Object.entries(r)) store.el?.style.setProperty(`--snap-${k}`, `${v}px`);
      },
      end(moved) {
        store.el?.style.setProperty('--snap', 'none');
        if (!moved || !zone) return;
        const to = zone;
        store.update((pc) => {
          if (to === 'max') toggleMax(pc, id);
          else snap(pc, id, to);
        });
      },
    });
  };

  return (
    <header className={css.bar}>
      {children}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: every action here is also a button or a key */}
      <div className={css.grip} data-t="title-bar" onPointerDown={dragWindow} onDoubleClick={act((pc) => toggleMax(pc, id))}>
        {!children && app && (
          <>
            <AppIcon app={app} size={16} />
            <span>{title}</span>
          </>
        )}
      </div>
      <div
        className={css.controls}
        onPointerLeave={() => {
          window.clearTimeout(timer.current);
          if (store.get().shell.snapFor === id) store.update((pc) => { pc.shell.snapFor = null; });
        }}
      >
        <button type="button" aria-label="Minimize" title="Minimize" data-t="minimize" onClick={act((pc) => { const w = win(pc, id); if (w) w.state = 'min'; })}>
          <Subtract16Regular />
        </button>
        <button
          type="button"
          aria-label={big ? 'Restore Down' : 'Maximize'}
          data-t="maximize"
          onPointerEnter={() => {
            timer.current = window.setTimeout(() => store.update((pc) => { pc.shell.snapFor = id; }), 350);
          }}
          onClick={() => {
            window.clearTimeout(timer.current);
            store.update((pc) => {
              pc.shell.snapFor = null;
              toggleMax(pc, id);
            });
          }}
        >
          {big ? <Copy16Regular style={{ transform: 'scaleX(-1)' }} /> : <Maximize16Regular />}
        </button>
        <button type="button" aria-label="Close" title="Close" data-t="close" onClick={act((pc) => requestClose(pc, id))}>
          <Dismiss16Regular />
        </button>
        {layouts && <SnapLayouts id={id} />}
      </div>
    </header>
  );
}

const EDGES: { name: string; x: -1 | 0 | 1; y: -1 | 0 | 1; style: CSSProperties }[] = [
  { name: 'left', x: -1, y: 0, style: { left: 0, top: 8, bottom: 8, width: 5, cursor: 'ew-resize' } },
  { name: 'right', x: 1, y: 0, style: { right: 0, top: 8, bottom: 8, width: 5, cursor: 'ew-resize' } },
  { name: 'top', x: 0, y: -1, style: { top: 0, left: 8, right: 8, height: 3, cursor: 'ns-resize' } },
  { name: 'bottom', x: 0, y: 1, style: { bottom: 0, left: 8, right: 8, height: 5, cursor: 'ns-resize' } },
  { name: 'corner', x: 1, y: 1, style: { right: 0, bottom: 0, width: 12, height: 12, cursor: 'nwse-resize' } },
  { name: 'corner-left', x: -1, y: 1, style: { left: 0, bottom: 0, width: 12, height: 12, cursor: 'nesw-resize' } },
];
const SMALLEST = { w: 360, h: 240 };

export function WindowFrame({ w, front }: { w: Win; front: boolean }) {
  const store = usePcStore();
  const App = APPS[w.app];
  const room = roomOf(store.screen);
  // A web page can take the whole screen, even the taskbar. Bad websites use this to look like Windows itself.
  const whole = w.app === 'browser' && w.data.full;
  const rect = whole ? { x: 0, y: 0, ...store.screen } : w.state === 'max' ? { x: 0, y: 0, ...room } : w.zone ? zoneRect(w.zone, room) : w.rect;
  const full = whole || w.state === 'max' || w.zone !== null;

  const resize = (x: -1 | 0 | 1, y: -1 | 0 | 1) => (event: PointerEvent) => {
    event.stopPropagation();
    const start = { ...rect };
    follow(event, store, {
      move(dx, dy) {
        store.update((pc) => {
          const it = win(pc, w.id);
          if (!it) return;
          const width = Math.max(SMALLEST.w, start.w + dx * x);
          const height = Math.max(SMALLEST.h, start.h + dy * y);
          it.zone = null;
          it.rect = {
            w: Math.round(width),
            h: Math.round(height),
            x: Math.round(x === -1 ? start.x + start.w - width : start.x),
            y: Math.round(y === -1 ? start.y + start.h - height : start.y),
          };
        });
      },
    });
  };

  return (
    <section
      className={css.window}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, zIndex: w.z, display: w.state === 'min' || (w.app === 'snip' && w.data.choosing) ? 'none' : undefined }}
      aria-label={w.title}
      data-win={w.id}
      data-app={w.app}
      data-front={front ? '' : undefined}
      data-full={full ? '' : undefined}
      data-frozen={w.frozen ? '' : undefined}
      onPointerDownCapture={() => {
        const { shell } = store.get();
        if (!front || shell.start || shell.panel || shell.menu || shell.assist) {
          store.update((pc) => {
            const { snapFor } = pc.shell;
            closeFlyouts(pc);
            pc.shell.snapFor = snapFor;
            pc.shell.assist = null;
            focus(pc, w.id);
          });
        }
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <Suspense
        fallback={
          <>
            <TitleBar id={w.id} />
            <div className={css.loading} data-opening="">Opening…</div>
          </>
        }
      >
        <App id={w.id} />
      </Suspense>
      {w.state !== 'max' && !whole && EDGES.map((e) => <div key={e.name} className={css.edge} style={e.style} data-t={`edge-${e.name}`} onPointerDown={resize(e.x, e.y)} />)}
    </section>
  );
}

export const WindowBody = ({ children }: { children: ReactNode }) => <div className={css.body}>{children}</div>;
