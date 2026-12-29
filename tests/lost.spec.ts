import { ALL_TASKS } from '@lumen/content';
import { expect, test } from '@playwright/test';
import { act, openTask } from './play.ts';

test('he closes the note, and the guided task still brings him to the goal', async ({ page }) => {
  const steps = ALL_TASKS.find((task) => task.id === 'ai-answer.practice')?.guide ?? [];
  const now = page.locator('[aria-current=step]');
  await openTask(page, 'ai-answer.practice', 'help');
  for (const step of steps.slice(0, 3)) await act(page, step.act);
  await act(page, { do: 'click', t: 'task:notepad' });
  await act(page, { do: 'click', t: 'close@notepad' });
  await act(page, { do: 'click', t: 'task:notepad' });

  // From here he does only what the panel says.
  await expect(async () => {
    const back = page.getByRole('button', { name: 'Take me back to this step' });
    if (await back.isVisible()) await back.click();
    const said = (await now.textContent()) ?? '';
    const step = steps.find((s) => said.startsWith(s.say));
    if (step) await act(page, step.act);
    await expect(page.locator('[data-next]')).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 35_000 });
});
