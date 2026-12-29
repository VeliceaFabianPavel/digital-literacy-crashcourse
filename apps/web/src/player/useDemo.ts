import { findTarget } from '@lumen/content/target';
import type { Step } from '@lumen/content/types';
import type { Pc } from '@lumen/sim';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePrefs } from '../lib/prefs.ts';
import type { PcStore } from '../pc/store.ts';
import { perform } from './dom.ts';
import { isDesk, targetOf } from './tracker.ts';

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const TARGET_WAIT = 8000;
const RESULT_WAIT = 9000;

export interface Demo {
  index: number;
  playing: boolean;
  finished: boolean;
  play: () => void;
  pause: () => void;
  back: () => void;
  restart: () => void;
  pointer: React.RefObject<HTMLDivElement | null>;
}

const readingTime = (text: string) => 900 + text.split(' ').length * 230;

/** Plays the steps of a task on a practice screen with a moving pointer. Each step can be played again. */
export function useDemo(store: PcStore, start: Pc, steps: Step[]): Demo {
  const { slow } = usePrefs();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [run, setRun] = useState(0);
  const pointer = useRef<HTMLDivElement>(null);
  const place = useRef({ x: window.innerWidth * 0.6, y: window.innerHeight * 0.6 });
  const before = useRef<Pc[]>([start]);
  const pace = slow ? 2 : 1;
  const finished = index >= steps.length;

  const show = useCallback((at: { x: number; y: number }, down: boolean) => {
    place.current = at;
    const el = pointer.current;
    if (!el) return;
    el.style.translate = `${at.x}px ${at.y}px`;
    if (down) el.dataset.down = '';
    else delete el.dataset.down;
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `run` starts the same step again
  useEffect(() => {
    const step = steps[index];
    if (!playing || !step) return;
    let live = true;
    const wait = async (ms: number) => {
      await sleep(ms);
      return live;
    };
    const glide = async (to: { x: number; y: number }) => {
      const from = { ...place.current };
      const parts = Math.max(6, Math.round((Math.hypot(to.x - from.x, to.y - from.y) / 26) * pace));
      for (let i = 1; i <= parts && live; i += 1) {
        const k = i / parts;
        const soft = k * k * (3 - 2 * k);
        show({ x: from.x + (to.x - from.x) * soft, y: from.y + (to.y - from.y) * soft }, false);
        await sleep(16);
      }
    };
    const work = async () => {
      before.current[index] = store.get();
      const name = targetOf(step);
      const look = () => (name && store.el ? findTarget(name, isDesk(name) ? document : store.el) : null);
      for (let t = 0; name && !look() && t < TARGET_WAIT && live; t += 100) await sleep(100);
      if (!live) return;
      const el = look();
      el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const reading = readingTime(step.say) * pace;
      const began = performance.now();
      if (el && step.act.do !== 'press') {
        const r = el.getBoundingClientRect();
        const wide = r.width > 320;
        await glide({ x: r.left + (wide ? 90 : r.width / 2), y: r.top + r.height / 2 });
      }
      if (!(await wait(Math.max(200, reading - (performance.now() - began))))) return;
      if (step.act.do !== 'press' && step.act.do !== 'hover' && step.act.do !== 'type') show(place.current, true);
      if (!(await wait(160 * pace))) return;
      if (store.el) await perform(step.act, store.el, document, 90 * pace, show);
      if (!live) return;
      show(place.current, false);
      for (let t = 0; step.until && !step.until(store.get()) && t < RESULT_WAIT && live; t += 100) await sleep(100);
      if (!(await wait(700 * pace))) return;
      setIndex(index + 1);
    };
    void work();
    return () => {
      live = false;
    };
  }, [index, playing, run, store, steps, pace, show]);

  const jump = (to: number) => {
    store.set(before.current[to] ?? start);
    setIndex(to);
    setRun((n) => n + 1);
  };
  return {
    index,
    playing: playing && !finished,
    finished,
    pointer,
    play: () => (finished ? jump(0) : setPlaying(true)),
    pause: () => {
      setPlaying(false);
      store.set(before.current[index] ?? store.get());
    },
    back: () => jump(Math.max(0, index - 1)),
    restart: () => {
      setPlaying(true);
      jump(0);
    },
  };
}
