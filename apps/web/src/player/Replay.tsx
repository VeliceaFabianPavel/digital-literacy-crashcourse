import { taskById } from '@lumen/content';
import { useEffect, useMemo, useRef, useState } from 'react';
import css from '../course/course.module.css';
import { Screen } from '../pc/Screen.tsx';
import { createPcStore } from '../pc/store.ts';
import type { Recording } from './bench.ts';
import { startOf } from './start.ts';

const LONGEST_PAUSE = 700;
const WIDTH = 1280;

/** Plays back what he did in a task, without the long pauses. The recording never leaves this PC. */
export function Replay({ recording, ended }: { recording: Recording; ended: () => void }) {
  const store = useMemo(() => {
    const task = taskById(recording.task);
    if (!task) throw new Error(`There is no task ${recording.task}.`);
    return createPcStore(startOf(task, recording.day, recording.looks));
  }, [recording]);
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.5);
  const [dot, setDot] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setZoom(el.clientWidth / WIDTH));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    let timer = 0;
    const show = (i: number) => {
      const now = recording.frames[i];
      if (!now) {
        ended();
        return;
      }
      if (now.patches) store.patch(now.patches);
      if (now.x !== undefined && now.y !== undefined) setDot({ x: now.x, y: now.y });
      const wait = (recording.frames[i + 1]?.at ?? now.at + 2 * LONGEST_PAUSE) - now.at;
      timer = window.setTimeout(() => show(i + 1), Math.min(Math.max(wait, 30), LONGEST_PAUSE));
    };
    timer = window.setTimeout(() => show(0), LONGEST_PAUSE);
    return () => window.clearTimeout(timer);
  }, [recording, store, ended]);

  return (
    <div ref={frame} className={css.replay} style={{ height: 720 * zoom }}>
      <div className={css.replayPc} style={{ transform: `scale(${zoom})` }} inert>
        <Screen store={store} live={false} />
        {dot && <span className={css.dot} style={{ left: dot.x, top: dot.y }} />}
      </div>
    </div>
  );
}
