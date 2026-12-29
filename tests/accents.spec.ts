import { expect, test, type Page } from '@playwright/test';
import { act, openTask } from './play.ts';

test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium can play a dead key.');

/** Two keys for one letter, as on many keyboards: first the accent, then the letter. */
async function typeWithDeadKey(page: Page): Promise<void> {
  const keyboard = await page.context().newCDPSession(page);
  await page.keyboard.type('Caf');
  await keyboard.send('Input.imeSetComposition', { text: '´', selectionStart: 1, selectionEnd: 1 });
  await keyboard.send('Input.insertText', { text: 'é' });
  await page.keyboard.type(' ok');
}

const textOf = (page: Page) => page.evaluate(() => JSON.stringify((window as unknown as { practicePc: () => unknown }).practicePc()));

for (const [place, task, target] of [
  ['a document', 'letter.practice', 'line:2'],
  ['a spreadsheet', 'sum.practice', 'cell:F3'],
  ['a note', 'side-by-side.practice', 'notepad-text'],
] as const) {
  test(`an accent typed with two keys arrives in ${place}, and he can type on`, async ({ page }) => {
    await openTask(page, task, 'alone');
    await act(page, { do: 'click', t: target });
    await page.keyboard.press('End');
    await typeWithDeadKey(page);
    if (target.startsWith('cell:')) await page.keyboard.press('Enter');
    await expect.poll(() => textOf(page)).toContain('Café ok');
  });
}

test('an accent in a table does not land in the text of the document', async ({ page }) => {
  await openTask(page, 'pdf.practice', 'alone');
  const accents = async () => (await textOf(page)).split('é').length;
  const before = await accents();
  await act(page, { do: 'click', t: 'line:3' });
  await act(page, { do: 'click', t: 'tab-Insert' });
  await act(page, { do: 'click', t: 'table' });
  await act(page, { do: 'click', t: 'grid:2x3' });
  await act(page, { do: 'click', t: 'td:A1' });
  await typeWithDeadKey(page);
  await expect(page.locator('[data-t="td:A1"]')).toHaveValue('Café ok');
  expect(await accents()).toBe(before + 1);
});
