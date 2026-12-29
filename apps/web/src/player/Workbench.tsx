import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Screen } from '../pc/Screen.tsx';
import type { PcStore } from '../pc/store.ts';
import { t } from '../text/en.ts';
import css from './bench.module.css';
import { Desk } from './parts.tsx';

const WIDE = '(min-width: 900px)';
export const useWide = (): boolean =>
  useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener('change', listener);
      return () => query.removeEventListener('change', listener);
    },
    () => window.matchMedia(WIDE).matches,
  );

interface KeyboardLock { lock?: (keys?: string[]) => Promise<void> }

/** In full screen, Edge and Chrome can give the page the Windows key and Alt+Tab as well. */
function useFullScreen(): [boolean, () => void] {
  const [on, setOn] = useState(document.fullscreenElement !== null);
  useEffect(() => {
    const change = () => setOn(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);
  const toggle = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await document.documentElement.requestFullscreen();
    await (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard?.lock?.();
  };
  return [on, () => void toggle()];
}

export const TooSmall = ({ children }: { children?: ReactNode }) => (
  <div className={css.tooSmall}>
    <h1>{t.small.title}</h1>
    <p>{t.small.text}</p>
    {children}
  </div>
);

export function Workbench({ store, mode, title, watch = false, reset, leave, clicked, children }: { store: PcStore; mode: string; title: string; watch?: boolean; reset?: () => void; leave: () => void; clicked?: (at: { x: number; y: number }) => void; children: ReactNode }) {
  const pc = useSyncExternalStore(store.subscribe, store.get);
  const [full, toggleFull] = useFullScreen();
  useEffect(() => {
    if (import.meta.env.DEV || import.meta.env.MODE === 'e2e') Object.assign(window, { practicePc: store.get });
  }, [store]);
  return (
    <div className={css.bench}>
      <header className={css.strip}>
        <b>{t.strip}</b>
        <span>{mode}: {title}</span>
        <div className={css.stripButtons}>
          <button type="button" onClick={toggleFull}>{full ? t.bench.fullOff : t.bench.fullOn}</button>
          {reset && <button type="button" title={t.bench.resetHint} onClick={reset}>{t.bench.reset}</button>}
          <button type="button" onClick={leave}>{t.bench.leave}</button>
        </div>
      </header>
      <aside className={css.docket} aria-label={mode}>
        {children}
        <Desk store={store} pc={pc} />
      </aside>
      <main className={css.pc} data-watch={watch ? '' : undefined} inert={watch} onPointerDownCapture={(e) => clicked?.(store.point(e))}>
        <Screen store={store} live={!watch} />
      </main>
    </div>
  );
}
