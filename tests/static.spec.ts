import { expect, test } from '@playwright/test';
import { pagesServer } from './servers.ts';

let pages: Awaited<ReturnType<typeof pagesServer>>;
test.beforeAll(async () => {
  pages = await pagesServer();
});
test.afterAll(() => {
  pages.server.closeAllConnections();
  pages.server.close();
});

test('the version for GitHub Pages leaves an address without https', async ({ page }) => {
  await page.route('**://course.example/**', async (route) => {
    const { pathname } = new URL(route.request().url());
    const answer = await fetch(new URL(pathname, pages.url));
    await route.fulfill({ status: answer.status, contentType: answer.headers.get('content-type') ?? '', body: Buffer.from(await answer.arrayBuffer()) });
  });
  const { pathname } = new URL(pages.url);
  await page.goto(`http://course.example${pathname}words`);
  await expect(page).toHaveURL(`https://course.example${pathname}words`);
  await expect(page.getByRole('heading', { name: 'Words' })).toBeVisible();
});

test('the version for GitHub Pages opens direct links, keeps progress and works offline', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('request', (r) => new URL(r.url()).pathname.startsWith('/api') && problems.push(r.url()));
  await page.goto(`${pages.url}learn/zip/lesson`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  while (await page.getByRole('button', { name: 'Next page' }).isVisible()) await page.locator('[data-next]').click();
  await page.locator('[data-next]').click();
  await expect(page.locator('[data-screen]')).toBeVisible();
  await page.goto(`${pages.url}settings`);
  await expect(page.getByText('saved in this browser on this PC, and nowhere else')).toBeVisible();
  await expect.poll(() => page.evaluate(async () => Boolean((await navigator.serviceWorker.ready).active && navigator.serviceWorker.controller))).toBe(true);

  pages.server.closeAllConnections();
  await new Promise((done) => pages.server.close(done));
  await page.goto(`${pages.url}learn/zip/see`);
  await expect(page.locator('[data-screen]')).toBeVisible();
  await page.goto(`${pages.url}words`);
  await expect(page.getByRole('heading', { name: 'Words' })).toBeVisible();
  expect(problems).toEqual([]);
});
