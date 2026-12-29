import { taskById } from '@lumen/content';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { act } from './play.ts';
import { courseServer, PEOPLE } from './servers.ts';

let server: Awaited<ReturnType<typeof courseServer>>;
test.beforeEach(async () => {
  server = await courseServer();
});
test.afterEach(() => server.end());

const learnerEvents = () => server.store.eventsAfter(0).events;

async function join_(page: Page, role: keyof typeof PEOPLE, pin: string = PEOPLE[role].pin): Promise<void> {
  await page.goto(`${server.url}/join#${PEOPLE[role].key}`);
  await page.getByLabel('The PIN from your mentor').fill(pin);
  await page.getByRole('button', { name: 'Go to the course' }).click();
}
async function device(browser: Browser, role: keyof typeof PEOPLE): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await join_(page, role);
  await expect(page.getByLabel('The PIN from your mentor')).toHaveCount(0);
  return page;
}
const settled = (page: Page) => page.evaluate(async () => {
  await navigator.serviceWorker.ready;
  return Boolean(navigator.serviceWorker.controller);
});

test('a wrong PIN says how many tries are left, the right one opens the course', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('401') && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  await join_(page, 'learner', '12345');
  await expect(page.getByRole('alert')).toContainText('You typed 5');
  await join_(page, 'learner', '000000');
  await expect(page.getByRole('alert')).toContainText('4 more times');
  await page.getByLabel('The PIN from your mentor').fill(PEOPLE.learner.pin);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page).toHaveURL(`${server.url}/`);
  await page.goto(`${server.url}/settings`);
  await expect(page.getByText('Everything is saved on the server too.')).toBeVisible();
  expect(problems).toEqual([]);
});

test('without a connection he goes on working, and later everything arrives', async ({ browser }) => {
  test.setTimeout(90_000);
  const page = await device(browser, 'learner');
  await expect.poll(() => settled(page)).toBe(true);
  await server.stop();

  await page.goto(`${server.url}/learn/zip/lesson`);
  while (await page.getByRole('button', { name: 'Next page' }).isVisible()) await page.locator('[data-next]').click();
  await page.locator('[data-next]').click();
  await expect(page.locator('[data-screen]')).toBeVisible();
  await page.goto(`${server.url}/learn/zip/alone`);
  await expect(page.locator('[data-screen]')).toBeVisible();
  for (const step of taskById('zip.alone')?.guide ?? []) await act(page, step.act);
  await page.locator('[data-check]').click();
  await page.locator('[data-next]').click();
  await page.goto(`${server.url}/settings`);
  await expect(page.getByText('2 steps wait here')).toBeVisible();
  const saved = page.waitForEvent('download');
  await page.goto(`${server.url}/files`);
  await page.getByRole('link', { name: 'messy-folder.zip' }).click();
  expect((await saved).suggestedFilename()).toBe('messy-folder.zip');
  expect(learnerEvents()).toHaveLength(0);

  await server.start();
  await page.goto(`${server.url}/settings`);
  await expect(page.getByText('Everything is saved on the server too.')).toBeVisible();
  expect(learnerEvents().map((e) => e.kind).sort()).toEqual(['step', 'task']);

  const phone = await device(browser, 'learner');
  await phone.goto(`${server.url}/day/1`);
  await expect(phone.getByRole('link', { name: 'Pack and unpack a zip file' })).toHaveAttribute('href', '/learn/zip/questions');
});

test('after a restore of the server his browser sends again what is missing', async ({ browser }) => {
  const page = await device(browser, 'learner');
  const copy = join(mkdtempSync(join(tmpdir(), 'lumen-copy-')), 'copy.db');
  server.store.copyTo(copy);
  await page.goto(`${server.url}/learn/zip/questions`);
  await page.locator('ul button').first().click();
  await expect.poll(() => learnerEvents().length).toBe(1);
  await server.restore(copy);
  expect(learnerEvents()).toEqual([]);
  await page.goto(`${server.url}/settings`);
  await expect.poll(() => learnerEvents().length).toBe(1);
});

test('the mentor sees where he is, writes a note and gets only the file that he sends', async ({ browser }) => {
  const learner = await device(browser, 'learner');
  const letter = join(import.meta.dirname, '../apps/web/public/materials/letter-with-mistakes.docx');
  await learner.goto(`${server.url}/real/real-letter`);
  await learner.getByLabel('Drop your finished file here, or choose it:').setInputFiles(letter);
  await expect(learner.getByText('things are left')).toBeVisible();
  expect(server.store.files()).toEqual([]);
  await learner.getByRole('button', { name: 'Send this file to my mentor' }).click();
  await expect(learner.getByText('Sent. Your mentor can open it now.')).toBeVisible();

  const mentor = await device(browser, 'mentor');
  await expect(mentor.getByRole('heading', { name: 'The course of Sam' })).toBeVisible();
  const file = mentor.waitForEvent('download');
  await mentor.getByRole('link', { name: 'letter-with-mistakes.docx' }).click();
  expect(readFileSync(await (await file).path())).toEqual(readFileSync(letter));
  await mentor.getByRole('textbox', { name: 'Note for Sam' }).fill('Look at the date again.\nThe rest is good.');
  await mentor.getByRole('button', { name: 'Save the note' }).click();
  await expect(mentor.getByText('Saved. Sam sees it')).toBeVisible();

  await learner.goto(server.url);
  await expect(learner.getByText('Note from Kim')).toBeVisible();
  await expect(learner.getByText('Look at the date again.')).toBeVisible();
  await learner.goto(`${server.url}/mentor`);
  await expect(learner.getByRole('heading', { name: 'What Kim sees' })).toBeVisible();
  await learner.getByRole('button', { name: 'Take it back' }).click();
  await expect(learner.getByText('No files yet.')).toBeVisible();
});

test('he can take all his data with him and delete it on every device', async ({ browser }) => {
  const first = await device(browser, 'learner');
  await first.goto(`${server.url}/learn/zip/questions`);
  await first.locator('[data-next], ul button').first().click();
  await expect.poll(() => learnerEvents().length).toBeGreaterThan(0);
  const second = await device(browser, 'learner');
  await second.goto(`${server.url}/settings`);

  const zip = first.waitForEvent('download');
  await first.goto(`${server.url}/settings`);
  await first.getByRole('button', { name: 'Download all my data' }).click();
  expect((await zip).suggestedFilename()).toBe('My course data.zip');
  await first.getByRole('button', { name: 'Delete all my data' }).click();
  await first.getByRole('button', { name: 'Yes, delete everything' }).click();
  await expect(first.getByText('Everything is deleted.')).toBeVisible();
  expect(learnerEvents()).toEqual([]);

  await second.reload();
  await expect(second.getByText('Everything is saved on the server too.')).toBeVisible();
  const left = await second.evaluate(() => new Promise<number>((resolve) => {
    const open = indexedDB.open('lumen-course');
    open.onsuccess = () => {
      const all = open.result.transaction('events').objectStore('events').count();
      all.onsuccess = () => resolve(all.result);
    };
  }));
  expect(left).toBe(0);
});
