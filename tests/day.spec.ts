import { FIRST_LOOK, fold, linesOf, skillById, skillsOf, type Step } from '@lumen/content';
import { expect, test, type Page } from '@playwright/test';
import { doStep } from './play.ts';

/** He works on the pages of the course and clicks the yellow button each time. */
const next = (page: Page) => page.locator('[data-next]').first().click();
const play = async (page: Page, mode: string, steps: Step[]) => {
  await expect(page.getByText(mode)).toBeVisible();
  await expect(page.locator('[data-screen]')).toBeVisible();
  for (const step of steps) if (!(await page.locator('[data-next]').count())) await doStep(page, step);
};

test('from the first look to the first ticked line', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto('/');
  await next(page);

  // The first look: he can do the first job, and the others not yet.
  await expect(page.getByRole('heading', { name: 'First look' })).toBeVisible();
  await next(page);
  const known = skillById(FIRST_LOOK[0] ?? '');
  await play(page, 'job 1 of', known?.alone.guide ?? []);
  await page.locator('[data-check]').click();
  await next(page);
  for (let job = 2; job <= FIRST_LOOK.length; job += 1) {
    await expect(page.getByText(`job ${job} of ${FIRST_LOOK.length}`)).toBeVisible();
    await page.locator('[data-skip]').click();
  }
  await expect(page.getByText(known?.title ?? '')).toBeVisible();
  await next(page);

  // The first skill, from the lesson to its questions.
  const skill = skillsOf(1).find((s) => s.id !== known?.id);
  if (!skill) throw new Error('Day 1 has only one skill.');
  await next(page);
  for (let i = 0; i < skill.lesson.length; i += 1) await next(page);
  await page.locator('[data-enough]').click();
  await play(page, 'Do it with help', skill.practice.guide);
  await next(page);
  await play(page, 'Do it alone', skill.alone.guide);
  await page.locator('[data-check]').click();
  await next(page);
  for (const _ of skill.questions) {
    await page.locator('[data-option=other]').first().click();
    await page.locator('[data-option=right]').click();
    await next(page);
  }

  const lines = linesOf(1, fold([]), '', false).filter((l) => !l.extra).length;
  await expect(page.getByText(`3 of ${lines} lines done`)).toBeVisible();
  expect(problems).toEqual([]);
});
