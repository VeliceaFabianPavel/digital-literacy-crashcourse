import { findTarget } from '@lumen/content/target';
import type { Action, Step } from '@lumen/content/types';
import type { Pc } from '@lumen/sim';
import { expect, type ElementHandle, type Locator, type Page } from '@playwright/test';

const KEYS: Record<string, string> = { Left: 'ArrowLeft', Right: 'ArrowRight', Up: 'ArrowUp', Down: 'ArrowDown', Esc: 'Escape', Win: 'Meta', Ctrl: 'Control' };
const keysOf = (keys: string) => keys.split('+').map((k) => KEYS[k] ?? (k.length === 1 ? k.toLowerCase() : k)).join('+');

/** Finds a target on the practice PC or on the desk beside it, exactly as the course does. */
async function find(page: Page, name: string): Promise<ElementHandle<HTMLElement>> {
  const inDesk = name.startsWith('desk:') || name.startsWith('phone:');
  let found: ElementHandle<HTMLElement> | null = null;
  await expect
    .poll(
      async () => {
        const handle = await page.evaluateHandle(
          ([source, target, desk]) => {
            const search = new Function(`return (${source})`)() as (n: string, root: ParentNode) => HTMLElement | null;
            const root = desk === 'yes' ? document : document.querySelector('[data-screen]');
            return root && search(target as string, root);
          },
          [findTarget.toString(), name, inDesk ? 'yes' : 'no'],
        );
        found = handle.asElement() as ElementHandle<HTMLElement> | null;
        return found !== null;
      },
      { message: `"${name}" is on the screen`, timeout: 5000 },
    )
    .toBe(true);
  if (!found) throw new Error(`"${name}" was not found.`);
  return found;
}

async function centre(page: Page, name: string): Promise<{ x: number; y: number; el: ElementHandle<HTMLElement> }> {
  const el = await find(page, name);
  await el.evaluate((node) => node.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  const box = await el.boundingBox();
  if (!box) throw new Error(`"${name}" has no size.`);
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const covered = await el.evaluate((node, { x, y }) => {
    const top = document.elementFromPoint(x, y);
    return top && (node.contains(top) || top.contains(node)) ? null : (top?.outerHTML.slice(0, 160) ?? 'nothing');
  }, at);
  expect(covered, `"${name}" is covered`).toBeNull();
  return { ...at, el };
}

const inFirefox = (page: Page): boolean => page.context().browser()?.browserType().name() === 'firefox';

/** Types a text. In Firefox, Playwright puts letters such as é into the page without the events of a keyboard, so these are sent by hand. */
async function type(page: Page, text: string): Promise<void> {
  if (!inFirefox(page)) return page.keyboard.type(text);
  for (const part of text.split(/([^\x20-\x7e]+)/)) {
    if (/^[\x20-\x7e]*$/.test(part)) await page.keyboard.type(part);
    else {
      await page.evaluate((letters) => {
        const el = document.activeElement;
        if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
          const { value, selectionStart, selectionEnd } = el;
          const before = value.slice(0, selectionStart ?? value.length) + letters;
          Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set?.call(el, before + value.slice(selectionEnd ?? value.length));
          el.setSelectionRange(before.length, before.length);
          el.dispatchEvent(new InputEvent('input', { bubbles: true, data: letters, inputType: 'insertText' }));
        } else el?.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, data: letters, inputType: 'insertText' }));
      }, part);
    }
  }
}

/** Does one action with the real mouse and keyboard. */
export async function act(page: Page, action: Action): Promise<void> {
  if (action.do === 'wait') return page.waitForTimeout(action.ms);
  if (action.do === 'press') {
    // A window that is still opening does not hear the keys yet.
    await expect(page.locator('[data-opening]')).toHaveCount(0);
    if (action.t) {
      const { el, x, y } = await centre(page, action.t);
      const inside = await el.evaluate((node) => node.contains(document.activeElement));
      if (!inside && !action.t.startsWith('title-bar') && action.keys !== 'Enter') await page.mouse.click(x, action.t === 'file-area' ? y + 60 : y);
      if (action.t.startsWith('title-bar')) await page.mouse.click(x, y);
    }
    return page.keyboard.press(keysOf(action.keys));
  }
  if (action.do === 'write') return type(page, action.text);
  if (action.do === 'select') {
    const el = await find(page, action.t);
    const ends = await el.evaluate((node, words) => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const start = node.textContent?.indexOf(words) ?? -1;
      const range = document.createRange();
      let at = 0;
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const length = n.textContent?.length ?? 0;
        if (start >= at && start < at + length) range.setStart(n, start - at);
        if (start + words.length > at && start + words.length <= at + length) range.setEnd(n, start + words.length - at);
        at += length;
      }
      const rects = [...range.getClientRects()];
      const [a, b] = [rects[0], rects.at(-1)];
      return a && b ? { from: { x: a.left + 1, y: a.top + a.height / 2 }, to: { x: b.right - 1, y: b.top + b.height / 2 } } : null;
    }, action.text);
    if (!ends) throw new Error(`"${action.text}" is not in "${action.t}".`);
    await page.mouse.move(ends.from.x, ends.from.y);
    await page.mouse.down();
    await page.mouse.move(ends.to.x, ends.to.y, { steps: 6 });
    return page.mouse.up();
  }
  const { x, y, el } = await centre(page, action.t);
  switch (action.do) {
    case 'click': {
      const held = [...(action.ctrl ? ['Control'] : []), ...(action.shift ? ['Shift'] : [])];
      for (const k of held) await page.keyboard.down(k);
      await page.mouse.click(x, y);
      for (const k of held) await page.keyboard.up(k);
      return;
    }
    case 'double':
      await page.mouse.dblclick(x, y);
      // Firefox gets two single clicks from Playwright and never a double-click, also on an empty page. The event is sent by hand there.
      if (inFirefox(page)) await page.evaluate(([left = 0, top = 0]) => document.elementFromPoint(left, top)?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: left, clientY: top })), [x, y]);
      return;
    case 'right':
      return page.mouse.click(x, y, { button: 'right' });
    case 'hover':
      return page.mouse.move(x, y, { steps: 4 });
    case 'type':
      await page.mouse.click(x, y);
      // In a document he writes at the end of the line, in a spreadsheet over the old text of the cell.
      if (action.t.startsWith('line:')) await page.keyboard.press('End');
      else if (!action.t.startsWith('cell:')) await page.keyboard.press(action.add ? 'Control+End' : 'Control+a');
      await type(page, action.text);
      if (action.enter) await page.keyboard.press('Enter');
      return;
    case 'slide':
      return el.fill(String(action.value));
    case 'drag': {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 14, y + 8, { steps: 3 });
      const to = await centre(page, action.to);
      await page.mouse.move(to.x, to.y, { steps: 8 });
      return page.mouse.up();
    }
  }
}

const pcOf = (page: Page): Promise<Pc> => page.evaluate(() => (window as unknown as { practicePc: () => Pc }).practicePc());

/** The words on the page. The page puts a sign without width into codes such as E-27, so that they stay on one line. */
export const textOf = async (place: Locator): Promise<string> => ((await place.textContent()) ?? '').replaceAll('\u2060', '');

/** Does one step of a guide and waits until its result is there. */
export async function doStep(page: Page, step: Step): Promise<void> {
  await act(page, step.act);
  const { until } = step;
  if (until) await expect.poll(async () => until(await pcOf(page)), { message: `"${step.say}" has its result`, timeout: 6000 }).toBe(true);
}

export async function openTask(page: Page, id: string, mode: 'alone' | 'help' | 'see'): Promise<void> {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto(`/dev/task/${id}/${mode}`);
  await expect(page.locator('[data-screen]')).toBeVisible();
  expect(problems).toEqual([]);
}
