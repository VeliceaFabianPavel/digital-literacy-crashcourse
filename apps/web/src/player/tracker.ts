import { findTarget, isReachable } from '@lumen/content/target';
import type { Step } from '@lumen/content/types';
import type { Pc } from '@lumen/sim';
import { readKeys, type Keys } from './dom.ts';

export const isDesk = (t: string): boolean => t.startsWith('desk:') || t.startsWith('phone:');

export const targetOf = (step: Step): string | undefined => ('t' in step.act ? step.act.t : undefined);

export function visibleTarget(step: Step, screen: ParentNode, desk: ParentNode): HTMLElement | null {
  const t = targetOf(step);
  if (!t) return null;
  const el = findTarget(t, isDesk(t) ? desk : screen);
  return el && isReachable(el) ? el : null;
}

const ready = (step: Step, screen: ParentNode, desk: ParentNode): boolean => targetOf(step) === undefined || visibleTarget(step, screen, desk) !== null;

/** Skips steps whose result is already there, for example because he used a shortcut. */
export function skipDone(steps: Step[], from: number, pc: Pc): number {
  let at = from;
  while (steps[at]?.until?.(pc)) at += 1;
  return at;
}

/**
 * Where to continue when the thing for this step is not on the screen: the nearest step before it that can be done now.
 * A step whose result is still there is only useful again when its target is on the screen.
 */
export function stepBack(steps: Step[], from: number, screen: ParentNode, desk: ParentNode): number | null {
  for (let i = from - 1; i >= 0; i -= 1) {
    const step = steps[i];
    if (step && step.act.do !== 'press' && ready(step, screen, desk)) return i;
  }
  return null;
}

export const isReady = ready;

type Did =
  | { event: 'click' | 'dblclick' | 'contextmenu'; target: Element }
  | { event: 'keys'; keys: Keys }
  | { event: 'typed'; text: string; target: Element };

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim();

/** Did he just do what this step asks? Only used for steps that have no result to look at. */
export function matches(step: Step, did: Did, screen: ParentNode, desk: ParentNode): boolean {
  const { act } = step;
  if (act.do === 'press') {
    if (did.event !== 'keys') return false;
    const want = readKeys(act.keys);
    return (Object.keys(want) as (keyof Keys)[]).every((k) => want[k] === did.keys[k]);
  }
  const t = targetOf(step);
  const el = t ? findTarget(t, isDesk(t) ? desk : screen) : null;
  // He pulls a slider only roughly to the place. The task checks the result later.
  if (act.do === 'slide') return did.event === 'typed' && Math.abs(Number(did.text) - act.value) <= act.value * 0.1 && (el?.contains(did.target) ?? false);
  if (act.do === 'type') return did.event === 'typed' && !act.enter && plain(did.text).includes(plain(act.text)) && (el?.contains(did.target) ?? false);
  if (did.event === 'keys' || did.event === 'typed') return false;
  const event = { click: 'click', double: 'dblclick', right: 'contextmenu' } as Partial<Record<typeof act.do, Did['event']>>;
  return event[act.do] === did.event && (el?.contains(did.target) ?? false);
}
export type { Did };
