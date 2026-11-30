import { solve } from '../src/game/solver';
import { BIOME_SECTIONS, LEVELS } from '../src/levels';
import { biomeButton, expect, levelButton, openApp, openMap, openWorld, play, seedProgress, test, waitForBoard } from './helpers';

/** The levels of a biome (by index into BIOME_SECTIONS), first `count` of them. */
function firstLevels(biome: number, count: number) {
  return (BIOME_SECTIONS[biome]?.levelIndices ?? []).slice(0, count).flatMap((index) => LEVELS[index] ?? []);
}

test('7 of 10 levels in the meadow open winter, whose map starts with its own levels', async ({ page }) => {
  await seedProgress(page, firstLevels(0, 7));
  await openApp(page);
  await openWorld(page);
  await expect(biomeButton(page, 'Zima')).toBeEnabled();
  await expect(biomeButton(page, 'Pustynia')).toBeDisabled();
  await expect(page.getByText('Jeszcze 7 poziomów: Zima', { exact: true })).toBeVisible();

  await biomeButton(page, 'Zima').click();
  await expect(page.getByText('Zima', { exact: true }).first()).toBeVisible();
  for (const n of [11, 12, 13]) await expect(levelButton(page, n)).toBeEnabled();
  await expect(levelButton(page, 14)).toBeDisabled();
  await expect(levelButton(page, 1)).toHaveCount(0);
});

test('"Next" after the last level of a biome leads to the world map', async ({ page }) => {
  await seedProgress(page, firstLevels(0, 9));
  await openApp(page);
  await openMap(page);
  await levelButton(page, 10).click();
  await waitForBoard(page);
  const last = LEVELS[9];
  if (!last) throw new Error('no level 10');
  await play(page, solve(last) ?? []);
  await expect(page.getByText('Udało się!')).toBeVisible();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByText('Świat', { exact: true })).toBeVisible();
  await expect(biomeButton(page, 'Zima')).toBeEnabled();
});

test('back leads from a level to its biome, then to the world map, then home', async ({ page }) => {
  await openApp(page);
  await openMap(page);
  await levelButton(page, 2).click();
  await waitForBoard(page);
  await page.getByRole('button', { name: 'Poziomy', exact: true }).click();
  await expect(levelButton(page, 2)).toBeVisible();
  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(page.getByText('Świat', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(page.getByRole('button', { name: 'Graj' })).toBeVisible();
});
