import { LEVELS } from '../src/levels';
import { solve } from '../src/game/solver';
import { expect, levelButton, openApp, play, test, waitForBoard } from './helpers';

function solution(index: number) {
  const level = LEVELS[index];
  const path = level ? solve(level) : null;
  if (!path) throw new Error(`level ${index + 1} has no solution`);
  return path;
}

test('the level list shows every pack, the first level open and the rest locked', async ({ page }) => {
  await openApp(page);
  await expect(page.getByText('Tumble', { exact: true })).toBeVisible();
  for (const pack of ['Pierwsze kroki', 'Kruche pola i monety', 'Teleporty', 'Rytm', 'Przyciski i mosty', 'Platformy', 'Wszystko naraz']) {
    await expect(page.getByText(pack, { exact: true })).toBeVisible();
  }
  await expect(levelButton(page, 1)).toBeEnabled();
  await expect(levelButton(page, 2)).toBeDisabled();
  await expect(levelButton(page, LEVELS.length)).toBeDisabled();
  await expect(page.getByText('★ 0', { exact: true })).toBeVisible();
});

test('winning unlocks the next level, earns a star and survives a reload', async ({ page }) => {
  await openApp(page);
  await levelButton(page, 1).click();
  await waitForBoard(page);
  await play(page, solution(0));
  await expect(page.getByText('Udało się!')).toBeVisible();
  await expect(page.getByText('★ Idealnie')).toBeVisible();
  await expect(page.getByText('+1 podpowiedź')).toBeVisible();

  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByText('Poziom 2', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Poziomy' }).click();
  await expect(levelButton(page, 2)).toBeEnabled();
  await expect(page.getByText('★ 1', { exact: true })).toBeVisible();

  await page.reload();
  await expect(levelButton(page, 2)).toBeEnabled();
  await expect(levelButton(page, 3)).toBeDisabled();
  await expect(page.getByText('★ 1', { exact: true })).toBeVisible();
});

test('skins unlock with stars and the choice is kept', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Skórki' }).click();
  await expect(page.getByRole('button', { name: 'Klasyczny' })).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Morski' })).toBeDisabled();
  await page.getByRole('button', { name: 'Wróć' }).click();

  // Three perfect levels = three stars = the first paid skin.
  for (const index of [0, 1, 2]) {
    await levelButton(page, index + 1).click();
    await waitForBoard(page);
    await play(page, solution(index));
    await expect(page.getByText('★ Idealnie')).toBeVisible();
    await page.getByRole('button', { name: 'Poziomy' }).click();
  }
  await expect(page.getByText('★ 3', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Skórki' }).click();
  await page.getByRole('button', { name: 'Morski' }).click();
  await expect(page.getByRole('button', { name: 'Morski' })).toContainText('✓');
  await expect(page.getByRole('button', { name: 'Klasyczny' })).not.toContainText('✓');
  await expect(page.getByRole('button', { name: 'Śliwkowy' })).toBeDisabled();

  await page.reload();
  expect(await page.evaluate(() => window.tumble?.progress.getState().skin)).toBe('ocean');
});
