// Run through scripts/ts-resolve.mjs (see package.json) so the TypeScript game sources can be imported.
/**
 * Store screenshots from the web export, for every store size and language.
 *
 *   npm run screenshots              (builds the web export first)
 *   npm run screenshots -- --only pl/iphone   (any part of `<language>/<device>`)
 *
 * Writes store/screenshots/<language>/<device>/<n>-<name>.png. The player looks a few biomes in:
 * progress, coins and skins are seeded into storage before the app starts.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

import { solve } from '../src/game/solver';
import { LEVELS } from '../src/levels/index';
import { dayNumber } from '../src/store/rewards';

const PORT = 8791;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = join(import.meta.dirname, '..', 'store', 'screenshots');

/** Store sizes: CSS viewport × scale = the pixel size the stores ask for. */
const DEVICES = [
  { id: 'iphone-6.9', width: 440, height: 956, scale: 3 }, // 1320 × 2868
  { id: 'ipad-13', width: 1032, height: 1376, scale: 2 }, // 2064 × 2752
  { id: 'android-phone', width: 360, height: 640, scale: 3 }, // 1080 × 1920
];

const LANGUAGES = [
  { id: 'pl', locale: 'pl-PL', close: 'Zamknij' },
  { id: 'en', locale: 'en-US', close: 'Close' },
];

/**
 * The player is in the volcano: the first four biomes done, the lagoon at 7 of 10.
 * Levels are 1-based, as in `?level=`: lava stones and crumbles in the volcano, a raft level won in the lagoon.
 */
const COMPLETED = 47;
const PLAY_LEVEL = 57;
const WIN_LEVEL = 48;
/** The biome whose level map is shown (index into BIOMES): the volcano. */
const MAP_BIOME = 5;

const LETTER = { north: 'n', south: 's', east: 'e', west: 'w' };

function solution(levelNumber) {
  const level = LEVELS[levelNumber - 1];
  const path = level ? solve(level) : null;
  if (!path) throw new Error(`level ${levelNumber} has no solution`);
  return path.map((d) => LETTER[d]).join('');
}

/** Saved progress of a player some way in. */
function seededProgress() {
  const completed = {};
  for (const level of LEVELS.slice(0, COMPLETED)) completed[level.id] = { bestMoves: level.minMoves };
  const state = {
    completed,
    hints: 4,
    wallet: 1240,
    skin: 'magma',
    ownedSkins: ['mint', 'zebra', 'fire', 'galaxy', 'meadow', 'frost', 'sandstone', 'leafy', 'magma'],
    gift: { lastDay: dayNumber(new Date()) - 1, streak: 3 },
  };
  return JSON.stringify({ state, version: 4 });
}

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('web export server did not start');
}

async function launch() {
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({ channel, args });
    } catch {
      // try the next one
    }
  }
  throw new Error('No Chromium found: install Chrome or run `npx playwright install chromium`.');
}

/** Lets the 3D scene settle (intro, particles) before the picture. */
const settle = (page, ms = 2500) => page.waitForTimeout(ms);

async function capture(browser, language, device) {
  const dir = join(OUT, language.id, device.id);
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    deviceScaleFactor: device.scale,
    locale: language.locale,
    isMobile: device.id !== 'ipad-13',
    hasTouch: true,
  });
  await context.addInitScript((saved) => {
    if (!window.localStorage.getItem('tumble-progress')) window.localStorage.setItem('tumble-progress', saved);
  }, seededProgress());
  const page = await context.newPage();
  const shot = async (name) => {
    await page.screenshot({ path: join(dir, `${name}.png`) });
    console.log(`${language.id}/${device.id}/${name}`);
  };
  const open = async (query) => {
    await page.goto(`${BASE}/?e2e&lang=${language.id}${query ? `&${query}` : ''}`);
    await page.waitForFunction(() => window.tumble !== undefined);
  };

  // A level in progress: half of the solution played.
  const moves = solution(PLAY_LEVEL);
  await open(`level=${PLAY_LEVEL}&moves=${moves.slice(0, Math.floor(moves.length / 2))}&instant`);
  await settle(page);
  await shot('1-play');

  // The home screen with the daily gift waiting, then without it.
  await open('');
  await settle(page);
  await shot('6-daily-gift');
  await page.getByRole('button', { name: language.close }).click();
  await settle(page, 1500);
  await shot('2-home');

  // The world map of biomes.
  await page.evaluate(() => window.tumble?.game.getState().showBiomes());
  await settle(page, 1500);
  await shot('3-world');

  // The levels of the biome the player is in.
  await page.evaluate((biome) => window.tumble?.game.getState().showBiome(biome), MAP_BIOME);
  await settle(page, 1500);
  await shot('4-levels');

  // The skins.
  await page.evaluate(() => window.tumble?.game.getState().showSkins());
  await settle(page);
  await shot('5-skins');

  // A perfect win.
  await open(`level=${WIN_LEVEL}&moves=${solution(WIN_LEVEL)}&instant`);
  await page.waitForFunction(() => window.tumble?.game.getState().winVisible === true, undefined, { timeout: 30_000 });
  await settle(page, 3000);
  await shot('7-win');

  await context.close();
}

const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : undefined;
const server = spawn(process.execPath, [join(import.meta.dirname, 'serve-web.mjs'), 'dist-web', String(PORT)], { stdio: 'ignore' });
try {
  await waitForServer();
  const browser = await launch();
  for (const language of LANGUAGES) {
    for (const device of DEVICES) {
      if (only && !`${language.id}/${device.id}`.includes(only)) continue;
      await capture(browser, language, device);
    }
  }
  await browser.close();
} finally {
  server.kill();
}
