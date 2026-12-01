import { initialState, step } from '../src/game/rules';
import { nextMove, solve } from '../src/game/solver';
import { DIRECTIONS, type Direction, type GameState, type Level } from '../src/game/types';
import { LEVELS } from '../src/levels';
import { expect, movesShown, openApp, play, test, waitForBoard, waitForIdle } from './helpers';

const levelNumber = (predicate: (level: Level) => boolean) => LEVELS.findIndex(predicate) + 1;

test('arrow keys roll the block and count moves; a non-minimal win shows the count', async ({ page }) => {
  await openApp(page, 'level=1');
  await waitForBoard(page);
  await play(page, ['east', 'west']);
  expect(await movesShown(page)).toBe('2');
  await play(page, ['east', 'east']);
  await expect(page.getByText('Udało się!')).toBeVisible();
  await expect(page.getByText('Ruchy: 4  ·  minimum: 2')).toBeVisible();
  await expect(page.getByText('★ Idealnie')).toHaveCount(0);
});

test('falling off the board costs a life and starts the level over', async ({ page }) => {
  await openApp(page, 'level=1');
  await waitForBoard(page);
  await expect(page.getByTestId('lives')).toHaveAccessibleName('Życia: 5');
  await play(page, ['east', 'west']);
  expect(await movesShown(page)).toBe('2');
  await page.keyboard.press('ArrowLeft'); // lies down off the left edge
  await waitForIdle(page);
  await expect(page.getByTestId('moves')).toHaveText('0');
  await expect(page.getByTestId('lives')).toHaveAccessibleName(/^Życia: 4, następne za (29|30):/);
});

test('after the last life the "out of lives" sheet offers waiting, an ad or coins', async ({ page }) => {
  await openApp(page, 'level=1');
  await waitForBoard(page);
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('ArrowLeft');
    await waitForIdle(page);
  }
  await expect(page.getByText('Brak żyć', { exact: true })).toBeVisible();
  await expect(page.getByTestId('next-life')).toHaveText(/^(29|30):\d\d$/);
  await expect(page.getByRole('button', { name: /Uzupełnij życia/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Obejrzyj reklamę' }).click();
  await expect(page.getByText('Brak żyć', { exact: true })).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByTestId('lives')).toHaveAccessibleName(/^Życia: 1,/);
  await play(page, ['east']);
  await expect(page.getByTestId('moves')).toHaveText('1');
});

test('the restart button resets the attempt', async ({ page }) => {
  await openApp(page, 'level=2');
  await waitForBoard(page);
  await play(page, ['east']);
  await page.getByRole('button', { name: /Od nowa/ }).click();
  await expect(page.getByTestId('moves')).toHaveText('0');
});

test('a swipe on the board moves the block', async ({ page }) => {
  await openApp(page, 'level=1');
  await waitForBoard(page);
  const box = await page.locator('canvas').first().boundingBox();
  if (!box) throw new Error('no canvas');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  // East is down-right on screen.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y + 25, { steps: 5 });
  await page.mouse.move(x + 80, y + 50, { steps: 5 });
  await page.mouse.up();
  await waitForIdle(page);
  await expect(page.getByTestId('moves')).toHaveText('1');
  expect(await page.evaluate(() => window.tumble?.game.getState().session.state.block.orientation)).toBe('lyingX');
});

test('a hint shows the next move of a shortest solution and costs one hint', async ({ page }) => {
  const number = 5;
  const level = LEVELS[number - 1];
  if (!level) throw new Error('missing level');
  await openApp(page, `level=${number}`);
  await waitForBoard(page);
  await page.getByRole('button', { name: 'Podpowiedź · 3' }).click();
  await expect(page.getByRole('button', { name: 'Podpowiedź · 2' })).toBeVisible();
  const hinted = await page.evaluate(() => window.tumble?.game.getState().hint);
  expect(hinted).toEqual({ kind: 'move', direction: nextMove(level, initialState(level)) });
  await play(page, [hinted?.kind === 'move' ? hinted.direction : 'east']);
  expect(await page.evaluate(() => window.tumble?.game.getState().hint)).toBeNull();
});

test('when the goal is out of reach the game says so, for free', async ({ page }) => {
  const number = levelNumber((level) => level.crumbles.length > 0);
  const level = LEVELS[number - 1];
  if (!level) throw new Error('missing level');
  const search = (state: GameState, depth: number): Direction[] | null => {
    if (nextMove(level, state) === null) return [];
    if (depth === 0) return null;
    for (const direction of DIRECTIONS) {
      const result = step(level, state, direction);
      if (result.outcome !== 'moved') continue;
      const rest = search(result.state, depth - 1);
      if (rest) return [direction, ...rest];
    }
    return null;
  };
  const moves = search(initialState(level), 6);
  if (!moves) throw new Error('no dead end found');
  await openApp(page, `level=${number}`);
  await waitForBoard(page);
  await play(page, moves);
  await page.getByRole('button', { name: 'Podpowiedź · 3' }).click();
  await expect(page.getByText('Stąd nie da się już dojść do celu')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Podpowiedź · 3' })).toBeVisible();
});

test.describe('each mechanic plays through in the browser', () => {
  const cases: [string, (level: Level) => boolean][] = [
    ['teleport', (level) => level.teleports.length > 0],
    ['rhythm', (level) => level.rhythm],
    ['button', (level) => level.buttons.length > 0],
    ['platform', (level) => level.platforms.length > 0],
    ['coins', (level) => level.coins.length > 0],
  ];
  for (const [name, predicate] of cases) {
    test(name, async ({ page }) => {
      const number = levelNumber(predicate);
      const level = LEVELS[number - 1];
      const path = level ? solve(level) : null;
      if (!path) throw new Error(`no ${name} level`);
      await openApp(page, `level=${number}`);
      await waitForBoard(page);
      await play(page, path);
      await expect(page.getByText('★ Idealnie')).toBeVisible();
    });
  }
});
