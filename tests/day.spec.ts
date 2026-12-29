import { FIRST_LOOK, fold, linesOf, skillById, skillsOf, type Step } from '@lumen/content';
import { expect, test, type Page } from '@playwright/test';
import { act, doStep, textOf } from './play.ts';
import { putProgress } from './progress.ts';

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

test('a task that he left goes on, and a finished one begins again', async ({ page }) => {
  const { practice, id } = skillsOf(1).find((s) => s.id === 'name-files') ?? {};
  if (!practice) throw new Error('This skill is not there any more.');
  const [first, second] = practice.guide.map((s) => s.say);
  const now = () => textOf(page.locator('[aria-current=step]'));
  await page.goto(`/learn/${id}/help`);
  await expect.poll(now).toContain(first);
  await doStep(page, practice.guide[0] as Step);
  await expect.poll(now).toContain(second);
  await page.getByRole('button', { name: 'Stop here' }).click();
  await expect(page).toHaveURL('/');

  await page.goBack();
  await expect.poll(now).toContain(second);
  await play(page, 'Do it with help', practice.guide.slice(1));
  // Whatever he still does after the end belongs to no task.
  await act(page, { do: 'click', t: 'task:settings' });
  await page.waitForTimeout(700);

  await page.goto(`/learn/${id}/help`);
  await expect.poll(now).toContain(first);
  await expect(page.locator('[data-app=settings]')).toHaveCount(0);
});

test('a pause in the middle does not spoil the replay', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  const task = skillById('move-files')?.alone;
  if (!task) throw new Error('This skill is not there any more.');
  await putProgress(page);
  await page.goto('/learn/move-files/alone');
  await play(page, 'Do it alone', task.guide.slice(0, 5));
  // The first half is saved a moment after his last click.
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Stop here' }).click();
  await expect(page).toHaveURL('/');
  await page.goBack();
  await play(page, 'Do it alone', task.guide.slice(5));
  await page.locator('[data-check]').click();
  await expect(page.locator('[data-next]')).toBeVisible();
  const done = await page.locator('[data-app=explorer]').innerText();

  await next(page);
  await page.goto('/day/1/end');
  await page.getByRole('button', { name: 'Watch what you did' }).click();
  await expect.poll(() => page.locator('[data-app=explorer]').innerText().catch(() => ''), { timeout: 15_000 }).toBe(done);
  expect(problems).toEqual([]);
});
