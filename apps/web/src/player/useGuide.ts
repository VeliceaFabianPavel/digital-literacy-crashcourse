import type { Step } from '@lumen/content/types';
import type { Pc } from '@lumen/sim';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PcStore } from '../pc/store.ts';
import { isReady, keysArrive, matches, skipDone, stepBack, type Did } from './tracker.ts';

const LOOK_EVERY = 250;
const LOST_AFTER = 4;
/** He did a step twice. When the result is not there after this time, it does not come any more. Copying takes 3.6 seconds. */
const NO_RESULT = 4000;
const UNTRIED = { times: 0, since: 0 };

interface Guide {
  index: number;
  /** This step cannot work now: its thing is not on the screen, or he did it twice and nothing came of it. */
  lost: boolean;
  putBack: () => void;
  restart: () => void;
}

/** The files that are open in a window. */
const documents = (pc: Pc): string[] => pc.windows.flatMap((w) => ('file' in w.data && w.data.file !== null ? [w.data.file] : []));

/** Follows him through the steps of a task. It looks at results first and at clicks only when a step has no result. */
export function useGuide(store: PcStore, steps: Step[], active: boolean): Guide {
  const [index, setIndex] = useState(() => skipDone(steps, 0, store.get()));
  const [lost, setLost] = useState(false);
  const at = useRef(index);
  const stepStart = useRef<Pc>(store.get());
  const misses = useRef(0);
  /** Could this step be done at any moment since it began? */
  const wasReady = useRef(false);
  /** The practice PC as it was when he came to each step for the first time. */
  const firsts = useRef(new Map([[index, store.get()]]));
  const furthest = useRef(index);
  const returns = useRef(0);
  const tried = useRef(UNTRIED);
  /** From which step he was already sent back, and to which one. The next time he goes further back, so that he never walks in a circle. */
  const sentBack = useRef(new Map<number, number>());

  const goTo = useCallback(
    (to: number) => {
      const next = skipDone(steps, to, store.get());
      if (next === at.current) return;
      misses.current = 0;
      wasReady.current = false;
      tried.current = UNTRIED;
      setLost(false);
      at.current = next;
      stepStart.current = store.get();
      if (!firsts.current.has(next)) firsts.current.set(next, store.get());
      if (next > furthest.current) {
        furthest.current = next;
        returns.current = 0;
        sentBack.current.clear();
      }
      setIndex(next);
    },
    [steps, store],
  );

  useEffect(() => {
    if (!active) return;
    const did = (what: Did) => {
      const now = at.current;
      const step = steps[now];
      if (!step || !store.el || !matches(step, what, store.el, document)) return;
      if (step.until) {
        const { times, since } = tried.current;
        if (what.event !== 'typed' && times < 2 && Date.now() - since > LOOK_EVERY * 2) tried.current = { times: times + 1, since: Date.now() };
        return;
      }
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
    const goBack = (el: HTMLElement) => {
      const back = stepBack(steps, at.current, sentBack.current.get(at.current) ?? at.current, el, document, store.get());
      if (!back) {
        setLost(true);
        return;
      }
      sentBack.current.set(at.current, back.via);
      goTo(back.to);
    };
    const timer = window.setInterval(() => {
      const step = steps[at.current];
      if (!step || !store.el) return;
      if (tried.current.times > 1 && Date.now() - tried.current.since > NO_RESULT) {
        goBack(store.el);
        return;
      }
      if (isReady(step, store.el, document) && keysArrive(step, stepStart.current, store.get())) {
        misses.current = 0;
        wasReady.current = true;
        setLost(false);
        return;
      }
      misses.current += 1;
      if (misses.current >= LOST_AFTER) goBack(store.el);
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
    // The mistake can be older than this step: then this step was never ready, or going back to it did not help. So each new try goes further back: 0, 1, 3, 7 steps. A document that he closed is there again at once.
    putBack: () => {
      if (!wasReady.current) returns.current = Math.max(returns.current, 1);
      const known = [...firsts.current.keys()].filter((i) => i <= at.current).sort((a, b) => b - a);
      const closed = documents(firsts.current.get(Math.min(...known)) ?? stepStart.current).filter((file) => !documents(stepStart.current).includes(file));
      const whole = known.findIndex((i) => closed.every((file) => documents(firsts.current.get(i) ?? stepStart.current).includes(file)));
      const to = known[Math.min(Math.max(2 ** returns.current - 1, whole), known.length - 1)] ?? 0;
      const pc = returns.current === 0 && closed.length === 0 ? stepStart.current : (firsts.current.get(to) ?? stepStart.current);
      returns.current += 1;
      at.current = to;
      wasReady.current = false;
      stepStart.current = pc;
      tried.current = UNTRIED;
      sentBack.current.clear();
      setLost(false);
      setIndex(to);
      store.set(pc);
    },
    restart: () => {
      firsts.current.clear();
      furthest.current = -1;
      returns.current = 0;
      at.current = -1;
      goTo(0);
    },
  };
}
