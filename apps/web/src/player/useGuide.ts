import type { Step } from '@lumen/content/types';
import type { Pc } from '@lumen/sim';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PcStore } from '../pc/store.ts';
import { isReady, matches, skipDone, stepBack, type Did } from './tracker.ts';

const LOOK_EVERY = 250;
const LOST_AFTER = 4;

export interface Guide {
  index: number;
  /** The thing for this step is not on the screen, and no earlier step leads back to it. */
  lost: boolean;
  putBack: () => void;
  restart: () => void;
}

/** Follows him through the steps of a task. It looks at results first and at clicks only when a step has no result. */
export function useGuide(store: PcStore, steps: Step[], active: boolean): Guide {
  const [index, setIndex] = useState(() => skipDone(steps, 0, store.get()));
  const [lost, setLost] = useState(false);
  const at = useRef(index);
  const stepStart = useRef<Pc>(store.get());
  const misses = useRef(0);

  const goTo = useCallback(
    (to: number) => {
      const next = skipDone(steps, to, store.get());
      misses.current = 0;
      setLost(false);
      if (next === at.current) return;
      at.current = next;
      stepStart.current = store.get();
      setIndex(next);
    },
    [steps, store],
  );

  useEffect(() => {
    if (!active) return;
    const did = (what: Did) => {
      const now = at.current;
      const step = steps[now];
      if (!step || step.until || !store.el || !matches(step, what, store.el, document)) return;
      // The next step waits until the practice PC has had the event. Drawing in between would undo a click on a radio button.
      window.setTimeout(() => {
        if (at.current === now) goTo(now + 1);
      });
    };
    const mouse = (e: Event) => {
      if (e.target instanceof Element) did({ event: e.type as 'click', target: e.target });
    };
    const key = (e: KeyboardEvent) => did({ event: 'keys', keys: { key: e.key.length === 1 ? e.key.toLowerCase() : e.key, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey } });
    const typed = (e: Event) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) did({ event: 'typed', text: e.target.value, target: e.target });
    };
    const events = ['click', 'dblclick', 'contextmenu'];
    for (const name of events) window.addEventListener(name, mouse, true);
    window.addEventListener('keydown', key, true);
    window.addEventListener('input', typed);
    const stop = store.subscribe(() => goTo(at.current));
    const timer = window.setInterval(() => {
      const step = steps[at.current];
      if (!step || !store.el) return;
      if (isReady(step, store.el, document)) {
        misses.current = 0;
        setLost(false);
        return;
      }
      misses.current += 1;
      if (misses.current < LOST_AFTER) return;
      const back = stepBack(steps, at.current, store.el, document);
      const useful = back !== null && skipDone(steps, back, store.get()) !== at.current;
      if (back !== null && useful) goTo(back);
      else setLost(true);
    }, LOOK_EVERY);
    return () => {
      for (const name of events) window.removeEventListener(name, mouse, true);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('input', typed);
      window.clearInterval(timer);
      stop();
    };
  }, [active, goTo, steps, store]);

  return {
    index,
    lost,
    putBack: () => store.set(stepStart.current),
    restart: () => {
      at.current = -1;
      goTo(0);
    },
  };
}
