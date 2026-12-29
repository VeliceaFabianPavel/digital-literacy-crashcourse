import AxeBuilder from '@axe-core/playwright';
import { DAYS, REAL_TASKS, skillsOf } from '@lumen/content';
import { expect, test, type Page } from '@playwright/test';
import { progress, putProgress } from './progress.ts';

const WIDTHS = [360, 768, 1280, 1920];
const skill = (day: number) => skillsOf(day)[0]?.id ?? '';

/** Every page of the course, with one example of the pages that exist for each skill or task. */
const PAGES: Record<string, string> = {
  ...Object.fromEntries(DAYS.map((d) => [`day ${d.n}`, `/day/${d.n}`])),
  'end of a day': '/day/1/end',
  ...Object.fromEntries(DAYS.map((d) => [`lesson of day ${d.n}`, `/learn/${skill(d.n)}/lesson`])),
  ...Object.fromEntries(DAYS.map((d) => [`questions of day ${d.n}`, `/learn/${skill(d.n)}/questions`])),
  ...Object.fromEntries(REAL_TASKS.map((r) => [r.id, `/real/${r.id}`])),
  'first look': '/check',
  review: `/review/${skill(1)}`,
  assessment: '/assessment',
  report: '/assessment/report',
  skills: '/skills',
  files: '/files',
  words: '/words',
  settings: '/settings',
  'sign-in': '/join#a-link-for-this-test-only',
  'mentor page': '/mentor',
};
/** A practice PC stands on these pages when the window is wide. They have a test of their own. */
const WITH_PC = ['review'];

const overview = { role: 'mentor', learner: 'Sam', mentor: 'Kim', events: progress(), files: [{ id: 'f1', task: 'real-cv', name: 'My CV.docx', size: 48_000, at: '2027-04-14T18:00:00.000Z' }], note: { from: 'Kim', text: 'Look at Cc and Bcc again.', at: '2027-04-14T18:00:00.000Z' } };

async function open(page: Page, address: string): Promise<void> {
  await page.route('**/api/progress', (route) => route.fulfill({ json: overview }));
  await putProgress(page);
  await page.goto(address);
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
}

const sideways = (page: Page): Promise<string[]> => page.evaluate(() => {
  const root = document.documentElement;
  if (root.scrollWidth <= root.clientWidth) return [];
  return [...document.querySelectorAll<HTMLElement>('main *')].filter((el) => el.getBoundingClientRect().right > root.clientWidth + 1).slice(0, 3).map((el) => el.outerHTML.slice(0, 120));
});
const accessible = async (page: Page): Promise<string[]> => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)}`));
};

for (const [name, address] of Object.entries(PAGES)) {
  test(`${name}: axe, four widths and large text`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(e.message));
    await page.setViewportSize({ width: 360, height: 760 });
    await open(page, address);
    for (const width of WIDTHS) {
      if (width > 768 && WITH_PC.includes(name)) break;
      await page.setViewportSize({ width, height: 760 });
      expect(await sideways(page), `sideways at ${width}`).toEqual([]);
      if (width !== 768) expect(await accessible(page), `axe at ${width}`).toEqual([]);
    }
    await page.setViewportSize({ width: 1280, height: 760 });
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    if (!WITH_PC.includes(name)) expect(await sideways(page), 'sideways with text at 200%').toEqual([]);
    expect(problems).toEqual([]);
  });
}

test('the way through a lesson and its questions works with the keyboard alone', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto(`/learn/${skill(1)}/lesson`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const press = async (find: () => Promise<boolean>) => {
    for (let i = 0; i < 60; i += 1) {
      await page.keyboard.press('Tab');
      if (await find()) return page.keyboard.press('Enter');
    }
    throw new Error('The Tab key does not reach it.');
  };
  const onNext = () => page.evaluate(() => document.activeElement?.matches('[data-next]') ?? false);
  while (!page.url().includes('questions')) {
    const before = await page.locator('main').innerText();
    await press(onNext);
    await expect.poll(() => page.locator('main').innerText()).not.toBe(before);
  }
  await press(() => page.evaluate(() => document.activeElement?.closest('ul[class*=options]') !== null));
  await expect(page.locator('[data-picked]')).toBeVisible();
});
