import type { PointerEvent as ReactPointerEvent } from 'react';
import { dropOn } from '@lumen/sim';
import type { PcStore } from './store.ts';

const START = 5;

/** Follows the pointer from a press to a release, also outside the element where it started. */
export function follow(
  event: ReactPointerEvent,
  store: PcStore,
  on: { move: (dx: number, dy: number, event: PointerEvent) => void; end?: (moved: boolean, event: PointerEvent) => void },
): void {
  if (event.button !== 0) return;
  const from = store.point(event);
  let moved = false;
  const move = (e: PointerEvent) => {
    const at = store.point(e);
    if (!moved && Math.hypot(at.x - from.x, at.y - from.y) < START) return;
    moved = true;
    on.move(at.x - from.x, at.y - from.y, e);
  };
  const end = (e: PointerEvent) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    on.end?.(moved, e);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}

export type DropHandler = (ids: string[]) => void;
/** Places that take files and are not folders, such as a new email. The key is the value of data-drop. */
export const dropHandlers = new Map<string, DropHandler>();

const under = (event: { clientX: number; clientY: number }): HTMLElement | null =>
  document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-drop]') ?? null;

/** A folder in Mail takes messages, not files. */
export const MAIL_DROP = 'mail-folder:';

/** Drags a small label under the pointer and tells where it was let go. Places that accept something have data-drop. */
export function dragLabel(event: ReactPointerEvent, store: PcStore, label: string, drop: (target: string, copy: boolean) => void): void {
  let ghost: HTMLElement | null = null;
  let over: HTMLElement | null = null;
  follow(event, store, {
    move(_dx, _dy, e) {
      const at = store.point(e);
      if (!ghost) {
        ghost = document.createElement('div');
        ghost.dataset.ghost = '';
        ghost.textContent = label;
        store.el?.append(ghost);
      }
      ghost.style.translate = `${at.x + 14}px ${at.y + 10}px`;
      const next = under(e);
      if (next !== over) {
        over?.removeAttribute('data-over');
        next?.setAttribute('data-over', '');
        over = next;
      }
    },
    end(moved, e) {
      ghost?.remove();
      over?.removeAttribute('data-over');
      const target = moved ? under(e)?.dataset.drop : undefined;
      if (target) drop(target, e.ctrlKey);
    },
  });
}

/** Dragging files onto a folder, the desktop, the Recycle Bin, a drive or an email. */
export const dragFiles = (event: ReactPointerEvent, store: PcStore, ids: string[], label: string): void =>
  dragLabel(event, store, ids.length > 1 ? `${ids.length} items` : label, (target, copy) => {
    const handler = dropHandlers.get(target);
    if (handler) handler(ids);
    else if (!target.startsWith(MAIL_DROP)) store.update((pc) => dropOn(pc, ids, target, copy));
  });
