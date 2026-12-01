import { expect, test as base, type Page } from '@playwright/test';

import { DIRECTIONS, type Direction } from '../src/game/types';
import type { TumbleTestHook } from '../src/ui/webDebug';

// Type-only: makes `window.tumble` (set by the app with `?e2e`) known inside page.evaluate.
export type { TumbleTestHook };

const KEYS: Readonly<Record<Direction, string>> = {
  north: 'ArrowUp',
  south: 'ArrowDown',
  west: 'ArrowLeft',
  east: 'ArrowRight',
};

/** Every test fails on an uncaught page error. */
export const test = base.extend<{ errors: Error[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: Error[] = [];
      page.on('pageerror', (error) => errors.push(error));
      await use(errors);
      expect(errors.map((error) => error.message)).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * Opens the app with the test hook; `query` may open a level directly (`level=3`).
 * On the home screen the daily gift pops up first; it is closed unless `keepGift` is set.
 */
export async function openApp(page: Page, query = '', options: { keepGift?: boolean } = {}): Promise<void> {
  await page.goto(`/?e2e${query ? `&${query}` : ''}`);
  await page.waitForFunction(() => window.tumble !== undefined);
  if (!query && !options.keepGift) await closeGift(page);
}

/**
 * "Play" on the home screen: the level map of the biome the player is climbing.
 * The play button pulses forever, so it is clicked without waiting for it to settle.
 */
export async function pressPlay(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Graj' }).click({ force: true });
  await expect(page.getByText('Świat', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Wróć' })).toBeVisible();
}

/** From the home screen to the world map: "Play", then back from the level map. */
export async function openWorld(page: Page): Promise<void> {
  await pressPlay(page);
  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(page.getByText('Świat', { exact: true })).toBeVisible();
}

export const biomeButton = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** From the home screen to the level map of a biome (the first one by default). */
export async function openMap(page: Page, biome = 'Łąka'): Promise<void> {
  await openWorld(page);
  await biomeButton(page, biome).click();
  await expect(page.getByText('Świat', { exact: true })).toHaveCount(0);
}

/**
 * Saved progress before the app starts: these levels count as finished perfectly.
 * Without `seenBiomes` it is saved as an older version, so the player has already seen every open biome.
 */
export async function seedProgress(
  page: Page,
  levels: readonly { id: string; minMoves: number }[],
  options: { seenBiomes?: number } = {},
): Promise<void> {
  const completed = Object.fromEntries(levels.map((level) => [level.id, { bestMoves: level.minMoves }]));
  const state = { completed, hints: 3, wallet: 0, skin: 'classic', ownedSkins: [], gift: { lastDay: null, streak: 0 } };
  const saved = JSON.stringify(
    options.seenBiomes === undefined ? { state, version: 4 } : { state: { ...state, seenBiomes: options.seenBiomes }, version: 5 },
  );
  await page.addInitScript((value) => {
    if (!window.localStorage.getItem('tumble-progress')) window.localStorage.setItem('tumble-progress', value);
  }, saved);
}

/** Closes the daily gift pop-up (it appears on the home screen while a gift is waiting). */
export async function closeGift(page: Page): Promise<void> {
  const close = page.getByRole('button', { name: 'Zamknij' });
  await close.waitFor({ timeout: 10_000 });
  await close.click();
}

/** Waits until the game is on screen and its intro has had time to start. */
export async function waitForBoard(page: Page): Promise<void> {
  await expect(page.locator('canvas').first()).toBeVisible();
  await expect(page.getByTestId('moves')).toBeVisible();
}

/** Waits until every queued roll has been animated (the scene drives this, so it proves rendering runs). */
export async function waitForIdle(page: Page): Promise<void> {
  await page.waitForFunction(() => window.tumble?.game.getState().queue.length === 0, undefined, { timeout: 30_000 });
}

/** Plays moves with the arrow keys, one roll at a time, as a player would. */
export async function play(page: Page, moves: readonly Direction[]): Promise<void> {
  for (const move of moves) {
    await page.keyboard.press(KEYS[move]);
    await waitForIdle(page);
  }
}

export async function movesShown(page: Page): Promise<string> {
  return (await page.getByTestId('moves').textContent()) ?? '';
}

export const levelButton = (page: Page, n: number) => page.getByRole('button', { name: `Poziom ${n}`, exact: true });

export { DIRECTIONS };
