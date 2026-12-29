import { ALL_TASKS } from '@lumen/content';
import { expect, test } from '@playwright/test';
import { act, doStep, openTask, textOf } from './play.ts';

const only = new RegExp(process.env.TASK ?? '');
const tasks = ALL_TASKS.filter((task) => only.test(task.id));

for (const task of tasks) {
  test(`${task.id}: the way of the demonstration`, async ({ page }) => {
    await openTask(page, task.id, 'alone');
    await page.locator('[data-check]').click();
    await expect(page.getByText('Not ready yet')).toBeVisible();
    for (const step of task.guide) await doStep(page, step);
    await page.locator('[data-check]').click();
    await expect(page.locator('[data-next]')).toBeVisible();
  });

  if (task.other) {
    test(`${task.id}: a second correct way`, async ({ page }) => {
      await openTask(page, task.id, 'alone');
      for (const action of task.other ?? []) await act(page, action);
      await page.locator('[data-check]').click();
      await expect(page.locator('[data-next]')).toBeVisible();
    });
  }

  test(`${task.id}: a wrong result is explained`, async ({ page }) => {
    await openTask(page, task.id, 'alone');
    for (const action of task.wrong.act) await act(page, action);
    const stay = page.getByRole('button', { name: 'I see. Continue' });
    if (await stay.isVisible()) await stay.click();
    await page.locator('[data-check]').click();
    await expect.poll(() => textOf(page.locator('aside [role=status]').first())).toContain(task.wrong.expect);
  });

  if (task.id.endsWith('.practice')) {
    test(`${task.id}: guided, one instruction at a time`, async ({ page }) => {
      await openTask(page, task.id, 'help');
      for (const step of task.guide) {
        await expect.poll(() => textOf(page.locator('[aria-current=step]'))).toContain(step.say);
        // An instruction that is done already would disappear before he has read it.
        await page.waitForTimeout(step === task.guide[0] ? 600 : 150);
        expect(await textOf(page.locator('[aria-current=step]'))).toContain(step.say);
        await act(page, step.act);
      }
      await expect(page.locator('[data-next]')).toBeVisible();
    });
  }

  test(`${task.id}: the demonstration arrives at the goal`, async ({ page }) => {
    await page.addInitScript(() => {
      const wait = window.setTimeout.bind(window);
      window.setTimeout = ((run: () => void, ms = 0) => wait(run, Math.min(ms, ms / 25))) as typeof window.setTimeout;
    });
    await openTask(page, task.id, 'see');
    await expect(page.locator('[data-goal=reached]')).toBeAttached({ timeout: 40_000 });
  });
}
