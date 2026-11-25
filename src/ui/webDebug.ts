import { Platform } from 'react-native';

import type { Direction } from '../game/types';
import { LEVELS } from '../levels';
import { timeline } from '../scene/timeline';
import { useGameStore } from '../store/gameStore';

const LETTERS: Readonly<Record<string, Direction>> = { n: 'north', s: 'south', e: 'east', w: 'west' };

/**
 * Web preview only: `?level=3&moves=eesw` opens level 3 and plays those moves without animation;
 * add `&instant` to skip the intro (for single-frame screenshots), or `&play` to play the moves
 * with their animations after the intro (for real-time captures).
 * Used to inspect specific situations in the browser.
 */
export function applyWebDebugParams(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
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
