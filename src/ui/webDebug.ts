import { Platform } from 'react-native';

import type { Direction } from '../game/types';
import { LEVELS } from '../levels';
import { timeline } from '../scene/timeline';
import { useGameStore } from '../store/gameStore';
import { useProgressStore } from '../store/progressStore';

/** What `?e2e` exposes to end-to-end tests: the live stores, to wait for animations and read state. */
export interface TumbleTestHook {
  readonly game: typeof useGameStore;
  readonly progress: typeof useProgressStore;
}

declare global {
  interface Window {
    tumble?: TumbleTestHook;
  }
}

const LETTERS: Readonly<Record<string, Direction>> = { n: 'north', s: 'south', e: 'east', w: 'west' };

/**
 * Web preview only: `?level=3&moves=eesw` opens level 3 and plays those moves without animation;
 * add `&instant` to skip the intro (for single-frame screenshots), or `&play` to play the moves
 * with their animations after the intro (for real-time captures).
 * `&e2e` exposes the stores as `window.tumble` for the Playwright tests.
 * Used to inspect specific situations in the browser.
 */
export function applyWebDebugParams(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  if (params.has('e2e')) window.tumble = { game: useGameStore, progress: useProgressStore };
  const levelParam = params.get('level');
  if (levelParam === null) return;
  const index = Number(levelParam) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= LEVELS.length) return;
  timeline.instant = params.has('instant');
  const store = useGameStore.getState();
  store.openLevel(index);
  const moves = [...(params.get('moves') ?? '')].flatMap((letter) => LETTERS[letter] ?? []);
  if (params.has('play')) {
    moves.forEach((direction, i) => setTimeout(() => useGameStore.getState().move(direction), 1600 + i * 420));
    return;
  }
  for (const letter of params.get('moves') ?? '') {
    const direction = LETTERS[letter];
    if (!direction) continue;
    useGameStore.getState().move(direction);
    const head = useGameStore.getState().queue[0];
    if (head) useGameStore.getState().rollAnimated(head.id);
  }
}
