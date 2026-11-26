import { solve } from '../src/game/solver';
import { LEVELS } from '../src/levels';
import { expect, openApp, play, test, waitForBoard } from './helpers';

/** Every bundled level can be finished in its minimum number of moves with the keyboard, in the real app. */
LEVELS.forEach((level, index) => {
  test(`level ${index + 1} (${level.id}) is won in ${level.minMoves} moves`, async ({ page }) => {
    const path = solve(level);
    expect(path?.length).toBe(level.minMoves);
    await openApp(page, `level=${index + 1}`);
    await waitForBoard(page);
    await play(page, path ?? []);
    await expect(page.getByText('Udało się!')).toBeVisible();
    await expect(page.getByText('★ Idealnie')).toBeVisible();
    expect(await page.evaluate(() => window.tumble?.game.getState().session.status)).toBe('won');
  });
});
