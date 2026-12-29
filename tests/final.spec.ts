import { FINAL_TASKS } from '@lumen/content';
import { expect, test, type Page } from '@playwright/test';
import { act } from './play.ts';

async function begin(page: Page): Promise<void> {
  await page.goto('/assessment');
  await page.locator('[data-next]').click();
  await expect(page.locator('[data-screen]')).toBeVisible();
}
async function finish(page: Page): Promise<void> {
  await page.locator('[data-finish]').click();
  await page.locator('[data-yes]').click();
  await expect(page.getByRole('heading', { name: 'Report of your working morning' })).toBeVisible();
}

test('the whole morning, all requests done', async ({ page }) => {
  test.setTimeout(120_000);
  await begin(page);
  for (const task of FINAL_TASKS) {
    await test.step(task.id, async () => {
      for (const action of task.way) await act(page, action);
    });
  }
  await finish(page);
  await expect(page.getByText(`All ${FINAL_TASKS.length} pieces of work are right.`)).toBeVisible();
  await expect(page.getByText('This is not an official certificate')).toBeVisible();
  const waiting = page.waitForEvent('download');
  await page.locator('[data-folder]').click();
  expect((await waiting).suggestedFilename()).toBe('My digital week.zip');
});

for (const task of FINAL_TASKS) {
  test(`${task.id}: the report explains a wrong result`, async ({ page }) => {
    await begin(page);
    for (const action of task.wrong.act) await act(page, action);
    await finish(page);
    await expect(page.locator(`[data-result="${task.id}"]`)).toContainText(task.wrong.expect);
    await expect(page.locator(`[data-result="${task.id}"]`)).toContainText('Practise again');
  });
}

test('he can stop in the middle and go on at the same place', async ({ page }) => {
  await begin(page);
  await page.locator('[data-request=mails] summary').click();
  await page.getByRole('checkbox', { name: 'I have done this' }).check();
  await act(page, { do: 'click', t: 'task:mail' });
  await page.getByRole('button', { name: 'Stop here' }).click();
  await expect(page).toHaveURL('/');
  await page.goto('/assessment');
  await page.locator('[data-next]').click();
  await expect(page.locator('[data-app=mail]')).toBeVisible();
  await expect(page.getByText('1 of 6 requests ticked')).toBeVisible();
});
