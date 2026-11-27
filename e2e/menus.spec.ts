import { LEVELS } from '../src/levels';
import { solve } from '../src/game/solver';
import { SKINS } from '../src/scene/skins';
import { DAILY_GIFTS, FIRST_WIN_COINS, PERFECT_BONUS_COINS } from '../src/store/rewards';
import { closeGift, expect, levelButton, openApp, play, test, waitForBoard } from './helpers';

function solution(index: number) {
  const level = LEVELS[index];
  const path = level ? solve(level) : null;
  if (!path) throw new Error(`level ${index + 1} has no solution`);
  return path;
}

const PERFECT_FIRST_WIN = FIRST_WIN_COINS + PERFECT_BONUS_COINS;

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
  await expect(page.getByTestId('wallet')).toHaveText('0');
});

test('winning pays coins that fly into the wallet, unlocks the next level and survives a reload', async ({ page }) => {
  await openApp(page);
  await levelButton(page, 1).click();
  await waitForBoard(page);
  await play(page, solution(0));
  await expect(page.getByText('Udało się!')).toBeVisible();
  await expect(page.getByText('★ Idealnie')).toBeVisible();
  await expect(page.getByText(`+${PERFECT_FIRST_WIN}`, { exact: true })).toBeVisible();
  await expect(page.getByText('+1 podpowiedź')).toBeVisible();
  // The wallet in the corner counts up as the coins land.
  await expect(page.getByTestId('wallet')).toHaveText(String(PERFECT_FIRST_WIN));

  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByText('Poziom 2', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Poziomy' }).click();
  await expect(levelButton(page, 2)).toBeEnabled();
  await expect(page.getByText('★ 1', { exact: true })).toBeVisible();

  await page.reload();
  await closeGift(page);
  await expect(levelButton(page, 2)).toBeEnabled();
  await expect(levelButton(page, 3)).toBeDisabled();
  await expect(page.getByText('★ 1', { exact: true })).toBeVisible();
  await expect(page.getByTestId('wallet')).toHaveText(String(PERFECT_FIRST_WIN));
});

test('the daily gift pops up once, pays out and waits for tomorrow', async ({ page }) => {
  await openApp(page, '', { keepGift: true });
  await expect(page.getByText('🎁 Prezent dnia')).toBeVisible();
  await expect(page.getByTestId('gift-day-7')).toBeVisible();
  await page.getByRole('button', { name: 'Odbierz' }).click();
  const first = DAILY_GIFTS[0];
  await expect(page.getByText(`+${first?.coins ?? 0} ●`, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Wróć jutro' })).toBeDisabled();
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.getByTestId('wallet')).toHaveText(String(first?.coins ?? 0));

  // Claimed: it does not pop up again, but can still be opened from its button.
  await page.reload();
  await expect(page.getByText('Tumble', { exact: true })).toBeVisible();
  await expect(page.getByText('🎁 Prezent dnia')).toHaveCount(0);
  await page.getByRole('button', { name: '🎁' }).click();
  await expect(page.getByRole('button', { name: 'Wróć jutro' })).toBeDisabled();
});

test('skins are previewed, bought with coins and the choice is kept', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Skórki' }).click();
  await page.getByRole('button', { name: 'Miętowy' }).click();
  await expect(page.getByTestId('preview-name')).toHaveText('Miętowy');
  await expect(page.getByRole('button', { name: /Brakuje/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Wróć' }).click();

  // Three perfect first wins pay for the first skin.
  for (const index of [0, 1, 2]) {
    await levelButton(page, index + 1).click();
    await waitForBoard(page);
    await play(page, solution(index));
    await expect(page.getByText('★ Idealnie')).toBeVisible();
    await page.getByRole('button', { name: 'Poziomy' }).click();
  }
  await expect(page.getByTestId('wallet')).toHaveText(String(3 * PERFECT_FIRST_WIN));
  await page.getByRole('button', { name: 'Skórki' }).click();
  await page.getByRole('button', { name: 'Miętowy' }).click();
  await page.getByRole('button', { name: 'Kup za 100 ●' }).click();
  await expect(page.getByRole('button', { name: 'Założona' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Miętowy' })).toContainText('✓');
  await expect(page.getByTestId('wallet')).toHaveText(String(3 * PERFECT_FIRST_WIN - 100));

  // Owned skins can be swapped back and forth for free.
  await page.getByRole('button', { name: 'Klasyczny' }).click();
  await page.getByRole('button', { name: 'Załóż' }).click();
  await page.getByRole('button', { name: 'Miętowy' }).click();
  await page.getByRole('button', { name: 'Załóż' }).click();

  await page.reload();
  expect(await page.evaluate(() => window.tumble?.progress.getState().skin)).toBe('mint');
});

test('the secret code unlocks the leopard skin', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Skórki' }).click();
  await expect(page.getByRole('button', { name: 'Panterka' })).toHaveCount(0);
  const title = page.getByText('Skórki', { exact: true });
  for (let i = 0; i < 5; i++) await title.click();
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

test('every skin can be worn in a level without errors', async ({ page }) => {
  await openApp(page, 'level=4');
  await waitForBoard(page);
  const ids = SKINS.map((skin) => skin.id);
  for (const id of ids) {
    await page.evaluate((skin) => window.tumble?.progress.getState().setSkin(skin), id);
    await play(page, ['east', 'west']);
  }
  await expect(page.getByTestId('moves')).toHaveText(String(ids.length * 2));
});
