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

/** Opens the app with the test hook; `query` may open a level directly (`level=3`). */
export async function openApp(page: Page, query = ''): Promise<void> {
  await page.goto(`/?e2e${query ? `&${query}` : ''}`);
  await page.waitForFunction(() => window.tumble !== undefined);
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
