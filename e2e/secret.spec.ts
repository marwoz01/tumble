import { solve } from '../src/game/solver';
import { LEVELS } from '../src/levels';
import { expect, openApp, play, test, waitForBoard } from './helpers';

function solution(index: number) {
  const level = LEVELS[index];
  const path = level ? solve(level) : null;
  if (!path) throw new Error(`level ${index + 1} has no solution`);
  return path;
}

// Recording a trace snapshots every action; with WebGL on the CPU that can stretch five taps past the
// 2.5 s the secret allows. The game is fine for a player; only the recording is too slow, so this file records none.
test.use({ trace: 'off' });

test('the secret code unlocks the leopard skin', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Skórki' }).click();
  await expect(page.getByRole('button', { name: 'Panterka' })).toHaveCount(0);
  // Five quick taps, as a player would: plain mouse clicks, without the per-click checks of locator.click(),
  // which on a busy machine can stretch five taps past the 2.5 s the secret allows.
  const title = await page.getByRole('heading').getByText('Skórki', { exact: true }).boundingBox();
  if (!title) throw new Error('no title');
  for (let i = 0; i < 5; i++) await page.mouse.click(title.x + title.width / 2, title.y + title.height / 2);
  const field = page.getByLabel('Szyfr');
  await field.fill('kot');
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByText('Nieprawidłowy szyfr')).toBeVisible();
  await field.fill('panterka');
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(page.getByText('Odblokowano: Panterka!')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Panterka' })).toContainText('✓');
  await expect(page.getByTestId('preview-name')).toHaveText('Panterka');
  await page.reload();
  expect(await page.evaluate(() => window.tumble?.progress.getState().skin)).toBe('leopard');

  // The block wears it in a level.
  await openApp(page, 'level=1');
  await waitForBoard(page);
  await play(page, solution(0));
  await expect(page.getByText('★ Idealnie')).toBeVisible();
});
