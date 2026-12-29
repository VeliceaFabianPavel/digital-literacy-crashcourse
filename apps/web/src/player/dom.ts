import { findTarget } from '@lumen/content/target';
import type { Action } from '@lumen/content/types';
import { setBox } from '../pc/clipboard.ts';

const KEY_NAMES: Record<string, string> = { Left: 'ArrowLeft', Right: 'ArrowRight', Up: 'ArrowUp', Down: 'ArrowDown', Esc: 'Escape', Space: ' ', Win: 'Meta', Ctrl: 'Control' };

export interface Keys { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean }

export function readKeys(text: string): Keys {
  const parts = text.split('+');
  const last = parts.at(-1) ?? '';
  const has = (name: string) => parts.slice(0, -1).includes(name);
  return { key: KEY_NAMES[last] ?? (last.length === 1 ? last.toLowerCase() : last), ctrlKey: has('Ctrl'), shiftKey: has('Shift'), altKey: has('Alt'), metaKey: has('Win') };
}

/** Browsers and Windows keep these for themselves, unless the page is in full screen with the keyboard locked. */
export const isReserved = (keys: string): boolean => /^(Win\b|Alt\+Tab|Alt\+F4|Ctrl\+(W|T|N)$|Ctrl\+Shift\+N|Ctrl\+Shift\+Esc)/.test(keys);

const middle = (el: Element) => {
  const box = el.getBoundingClientRect();
  return { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
};

const pointer = (el: EventTarget, type: string, at: { clientX: number; clientY: number }, extra: PointerEventInit = {}) =>
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, ...at, ...extra }));
const mouse = (el: Element, type: string, at: { clientX: number; clientY: number }, extra: MouseEventInit = {}) =>
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, view: window, ...at, ...extra }));

/** During a demonstration the screen cannot take the real focus, so the last thing that was clicked keeps it here. */
let focused: HTMLElement | null = null;

function focusNear(el: HTMLElement): void {
  focused = el.closest<HTMLElement>('input, textarea, button, [contenteditable="true"], [tabindex]');
  focused?.focus({ preventScroll: true });
}

function clickOn(el: HTMLElement, extra: MouseEventInit): void {
  const at = middle(el);
  pointer(el, 'pointerdown', at, extra);
  mouse(el, 'mousedown', at, extra);
  focusNear(el);
  pointer(el, 'pointerup', at, extra);
  mouse(el, 'mouseup', at, extra);
  mouse(el, 'click', at, { detail: 1, ...extra });
}

export function setValue(el: HTMLElement, value: string): void {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    setBox(el, value);
    return;
  }
  el.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: value }));
}

/** Presses keys on whatever has the focus, as his keyboard would. */
export function pressKeys(text: string, screen: HTMLElement): void {
  const { key, ...mods } = readKeys(text);
  const active = document.activeElement;
  const kept = focused?.isConnected && screen.contains(focused) ? focused : screen;
  const el = active instanceof HTMLElement && screen.contains(active) ? active : kept;
  const init = { bubbles: true, cancelable: true, key, ...mods };
  const unused = el.dispatchEvent(new KeyboardEvent('keydown', init));
  if (unused && key === 'Enter') {
    if (el instanceof HTMLButtonElement) el.click();
    else if (el instanceof HTMLInputElement) el.form?.requestSubmit();
  }
  const still = el.isConnected ? el : screen;
  still.dispatchEvent(new KeyboardEvent('keyup', { ...init }));
  if (mods.altKey) still.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'Alt' }));
}

/** Selects words inside a block of text on the page. */
export function selectWords(block: HTMLElement, words: string): boolean {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const start = block.textContent?.indexOf(words) ?? -1;
  if (start < 0) return false;
  const range = document.createRange();
  let at = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent?.length ?? 0;
    if (start >= at && start < at + length) range.setStart(node, start - at);
    if (start + words.length > at && start + words.length <= at + length) {
      range.setEnd(node, start + words.length - at);
      break;
    }
    at += length;
  }
  focusNear(block);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
  return true;
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Does one action on the practice screen with made-up mouse and keyboard events. `pace` gives the time for each small part. */
export async function perform(action: Action, screen: HTMLElement, desk: ParentNode, pace: number, show: (at: { x: number; y: number }, down: boolean) => void): Promise<void> {
  const find = (t: string) => findTarget(t, t.startsWith('desk:') || t.startsWith('phone:') ? desk : screen);
  if (action.do === 'wait') return sleep(action.ms);
  if (action.do === 'press') {
    if (action.t) {
      const el = find(action.t);
      if (el && !el.contains(document.activeElement)) focusNear(el);
    }
    pressKeys(action.keys, screen);
    return;
  }
  const el = find(action.t);
  if (!el) return;
  switch (action.do) {
    case 'click':
      clickOn(el, { ctrlKey: Boolean(action.ctrl), shiftKey: Boolean(action.shift) });
      return;
    case 'double':
      clickOn(el, {});
      await sleep(pace);
      if (el.isConnected) {
        clickOn(el, {});
        mouse(el, 'dblclick', middle(el), { detail: 2 });
      }
      return;
    case 'right': {
      const at = middle(el);
      pointer(el, 'pointerdown', at, { button: 2, buttons: 2 });
      pointer(el, 'pointerup', at, { button: 2 });
      mouse(el, 'contextmenu', at, { button: 2 });
      return;
    }
    case 'hover':
      pointer(el, 'pointerover', middle(el));
      pointer(el, 'pointermove', middle(el));
      mouse(el, 'mouseover', middle(el));
      return;
    case 'type': {
      clickOn(el, {});
      // A cell of a spreadsheet takes its text in the box that lies over the active cell, a line of a document in the whole page.
      // The cell of a table in a document is a box of its own.
      const page = el instanceof HTMLTextAreaElement ? null : el.closest<HTMLElement>('[contenteditable="true"]');
      const into = 'cell' in el.dataset ? (find('cell-editor') ?? el) : (page ?? el);
      const box = into instanceof HTMLInputElement || into instanceof HTMLTextAreaElement;
      if (!box) pressKeys('End', screen);
      const before = box && action.add ? into.value : '';
      for (let i = 1; i <= action.text.length; i += 1) {
        setValue(into, box ? before + action.text.slice(0, i) : (action.text[i - 1] ?? ''));
        await sleep(pace / 3);
      }
      if (!action.enter) return;
      await sleep(pace * 2);
      pressKeys('Enter', screen);
      return;
    }
    case 'write':
      for (const letter of action.text) {
        setValue(el, letter);
        await sleep(pace / 3);
      }
      return;
    case 'select':
      selectWords(el, action.text);
      return;
    case 'slide':
      setValue(el, String(action.value));
      return;
    case 'drag': {
      const to = find(action.to);
      if (!to) return;
      // The practice screen finds out what lies under the pointer, and the browser does not look inside an inert part.
      const main = screen.closest<HTMLElement>('main[inert]');
      if (main) main.inert = false;
      const a = middle(el);
      const b = middle(to);
      pointer(el, 'pointerdown', a);
      for (let i = 1; i <= 12; i += 1) {
        const at = { clientX: a.clientX + ((b.clientX - a.clientX) * i) / 12, clientY: a.clientY + ((b.clientY - a.clientY) * i) / 12 };
        pointer(window, 'pointermove', at);
        show({ x: at.clientX, y: at.clientY }, true);
        await sleep(pace / 2);
      }
      pointer(window, 'pointerup', b);
      show({ x: b.clientX, y: b.clientY }, false);
      if (main) main.inert = true;
    }
  }
}
