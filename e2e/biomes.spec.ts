import { solve } from '../src/game/solver';
import { BIOME_SECTIONS, LEVELS } from '../src/levels';
import {
  biomeButton,
  expect,
  levelButton,
  openApp,
  openMap,
  openWorld,
  play,
  pressPlay,
  seedProgress,
  test,
  waitForBoard,
} from './helpers';

/** The levels of a biome (by index into BIOME_SECTIONS), first `count` of them. */
function firstLevels(biome: number, count: number) {
  return (BIOME_SECTIONS[biome]?.levelIndices ?? []).slice(0, count).flatMap((index) => LEVELS[index] ?? []);
}

test('9 of 10 levels keep winter closed', async ({ page }) => {
  await seedProgress(page, firstLevels(0, 9));
  await openApp(page);
  await openWorld(page);
  await expect(biomeButton(page, 'Zima')).toBeDisabled();
  await expect(page.getByText('Jeszcze 1 poziom: Łąka', { exact: true })).toBeVisible();
});

test('the whole meadow opens winter; "Play" leads there, and its map starts with its own levels', async ({ page }) => {
  await seedProgress(page, firstLevels(0, 10));
  await openApp(page);
  await pressPlay(page);
  await expect(levelButton(page, 11)).toBeVisible();
  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(biomeButton(page, 'Zima')).toBeEnabled();
  await expect(biomeButton(page, 'Pustynia')).toBeDisabled();
  await expect(page.getByText('Jeszcze 10 poziomów: Zima', { exact: true })).toBeVisible();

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
  // Finishing every level of the meadow earns its skin.
  await expect(page.getByText('Nowa skórka: Łąkowy!')).toBeVisible();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByText('Świat', { exact: true })).toBeVisible();
  await expect(biomeButton(page, 'Zima')).toBeEnabled();
  expect(await page.evaluate(() => window.tumble?.progress.getState().ownedSkins)).toContain('meadow');
});

test('biome skins are earned, not bought', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Skórki' }).click();
  await page.getByRole('tab', { name: 'Nagrody' }).click();
  await page.getByRole('button', { name: 'Szron' }).click();
  await expect(page.getByRole('button', { name: 'Ukończ: Zima' })).toBeDisabled();
});

test('a newly opened biome celebrates once, and not again after a reload', async ({ page }) => {
  await seedProgress(page, firstLevels(0, 10), { seenBiomes: 1 });
  await openApp(page);
  await openWorld(page);
  await expect(page.getByText('Nowy biom!', { exact: true })).toBeVisible();
  await page.waitForFunction(() => window.tumble?.progress.getState().seenBiomes === 2, undefined, { timeout: 10_000 });
  await page.reload();
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await openWorld(page);
  await expect(biomeButton(page, 'Zima')).toBeEnabled();
  await expect(page.getByText('Nowy biom!', { exact: true })).toHaveCount(0);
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
