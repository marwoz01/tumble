import { create } from 'zustand';

import { applyMove, createSession, restart, type Session } from '../game/session';
import { nextMove } from '../game/solver';
import type { BlockState, Direction, GameState, StepOutcome } from '../game/types';
import { BIOME_SECTIONS, LEVELS, biomeIndexOfLevel } from '../levels';
import { adDue, adShown, countWinForAds, startAdPacing, type AdPacing } from './adPacing';
import { ads } from './ads';
import { feedback } from './feedback';
import { furthestOpenBiome, isLevelOpen, useProgressStore, type LevelProgress } from './progressStore';
import type { WinReward } from './rewards';

/** One roll for the scene to animate. The logical state has already changed when it is queued. */
export interface RollEvent {
  readonly id: number;
  readonly from: GameState;
  readonly to: GameState;
  readonly direction: Direction;
  readonly outcome: StepOutcome;
  /** Where the roll itself ended, before a teleport or platform moved the block on. */
  readonly rolled: BlockState;
  readonly teleported: boolean;
  readonly carried: boolean;
}

/**
 * The board as the player should currently see it: while rolls are still animating, the state
 * before the roll being played; otherwise the logical state. Animation catches up, logic never waits.
 */
export function selectShownState(state: { readonly queue: readonly RollEvent[]; readonly session: Session }): GameState {
  return state.queue[0]?.from ?? state.session.state;
}

/**
 * The state the board is heading to: the end of the roll being animated, or the logical state.
 * Tiles that come and go (rhythm tiles, bridges) move towards it while the block is still rolling.
 */
export function selectTargetState(state: { readonly queue: readonly RollEvent[]; readonly session: Session }): GameState {
  return state.queue[0]?.to ?? state.session.state;
}

/** The roll being animated plus at most one waiting roll. Extra swipes are ignored. */
export const MAX_PENDING_ROLLS = 2;

export type Screen = 'home' | 'biomes' | 'levels' | 'game' | 'skins';

/** Where "back" leads from each screen (null: leave the app). */
const BACK: Readonly<Record<Screen, Screen | null>> = {
  home: null,
  biomes: 'home',
  levels: 'biomes',
  game: 'levels',
  skins: 'home',
};

export function backTarget(screen: Screen): Screen | null {
  return BACK[screen];
}

/**
 * The level "Next" opens after a win: the following level of the same biome, if it is open.
 * Null after the last level of a biome or when the next one is still closed: back to the biome map then.
 */
export function nextLevelAfterWin(levelIndex: number, completed: Readonly<Record<string, LevelProgress>>): number | null {
  const section = BIOME_SECTIONS[biomeIndexOfLevel(levelIndex)];
  const position = section?.levelIndices.indexOf(levelIndex) ?? -1;
  const next = position >= 0 ? section?.levelIndices[position + 1] : undefined;
  if (next === undefined) return null;
  return isLevelOpen(next, completed) ? next : null;
}

/** A hint on screen: the next good move, or the news that this attempt can no longer win. */
export type Hint = { readonly kind: 'move'; readonly direction: Direction } | { readonly kind: 'stuck' };

interface GameStoreState {
  readonly screen: Screen;
  /** The biome whose levels the level map shows (follows the level being played). */
  readonly biomeIndex: number;
  readonly levelIndex: number;
  readonly session: Session;
  /** Rolls waiting to be animated; the head is the one playing. */
  readonly queue: readonly RollEvent[];
  /** Bumped whenever the block must jump without animation (load, restart). */
  readonly epoch: number;
  /** Bumped when a level is opened, so the scene plays its full intro. */
  readonly introSerial: number;
  readonly winVisible: boolean;
  readonly nextEventId: number;
  /** Cleared by the next move or restart. */
  readonly hint: Hint | null;
  /** What the last win paid (shown on the win card). */
  readonly lastReward: WinReward | null;
  /** When ads may come next (see adPacing); not saved, every app start begins ad-free. */
  readonly adPacing: AdPacing;
  /** "Next" on the win card was pressed and an ad may be playing: further presses wait. */
  readonly leavingWin: boolean;

  /** "Play" on the home screen: the level map of the biome the player is climbing. */
  readonly play: () => void;
  readonly openLevel: (index: number) => void;
  /** "Next" on the win card: the next level (or the biome map), after an ad when one is due. */
  readonly continueAfterWin: () => Promise<void>;
  readonly showHome: () => void;
  readonly showBiomes: () => void;
  /** The level map of one biome. */
  readonly showBiome: (index: number) => void;
  /** The level map of the current biome. */
  readonly showLevels: () => void;
  /** One step back (see backTarget); false on the home screen, where back leaves the app. */
  readonly goBack: () => boolean;
  readonly showSkins: () => void;
  /** Shows the next good move (costs a hint, or coins when out of hints), or that the level must be restarted (free). */
  readonly requestHint: () => void;
  readonly move: (direction: Direction) => void;
  readonly restart: () => void;
  /** Called by the scene when it finished animating a roll. */
  readonly rollAnimated: (eventId: number) => void;
}

function levelAt(index: number) {
  const level = LEVELS[index];
  if (!level) throw new Error(`No level at index ${index}`);
  return level;
}

export const useGameStore = create<GameStoreState>()((set, get) => ({
  screen: 'home',
  biomeIndex: 0,
  levelIndex: 0,
  session: createSession(levelAt(0)),
  queue: [],
  epoch: 0,
  introSerial: 0,
  winVisible: false,
  nextEventId: 1,
  hint: null,
  lastReward: null,
  adPacing: startAdPacing(Date.now()),
  leavingWin: false,

  play: () => get().showBiome(furthestOpenBiome(useProgressStore.getState().completed)),

  openLevel: (index) =>
    set((state) => ({
      screen: 'game',
      biomeIndex: biomeIndexOfLevel(index),
      levelIndex: index,
      session: createSession(levelAt(index)),
      queue: [],
      epoch: state.epoch + 1,
      introSerial: state.introSerial + 1,
      winVisible: false,
      hint: null,
      lastReward: null,
      leavingWin: false,
    })),

  continueAfterWin: async () => {
    const { levelIndex, lastReward, adPacing, leavingWin, winVisible } = get();
    if (leavingWin || !winVisible) return;
    const { completed } = useProgressStore.getState();
    // The celebration of a finished biome (its skin, the next biome opening) is never cut by an ad.
    const finishedBiome = lastReward?.biomeSkin != null;
    if (!finishedBiome && adDue(adPacing, Object.keys(completed).length, Date.now())) {
      set({ leavingWin: true });
      const shown = await ads()
        .showBetweenLevels()
        .catch(() => false);
      if (shown) set({ adPacing: adShown(Date.now()) });
      set({ leavingWin: false });
      // The player may have left the win card while the ad was loading or playing.
      if (!get().winVisible) return;
    }
    const next = nextLevelAfterWin(levelIndex, useProgressStore.getState().completed);
    if (next !== null) get().openLevel(next);
    else get().showBiomes();
  },

  showHome: () => set({ screen: 'home', queue: [], winVisible: false, hint: null }),
  showBiomes: () => set({ screen: 'biomes', queue: [], winVisible: false, hint: null }),
  showBiome: (index) => set({ screen: 'levels', biomeIndex: index, queue: [], winVisible: false, hint: null }),
  showLevels: () => set({ screen: 'levels', queue: [], winVisible: false, hint: null }),
  goBack: () => {
    const target = backTarget(get().screen);
    if (!target) return false;
    set({ screen: target, queue: [], winVisible: false, hint: null });
    return true;
  },
  showSkins: () => set({ screen: 'skins', queue: [], winVisible: false, hint: null }),

  requestHint: () => {
    const { session, hint } = get();
    if (session.status !== 'playing' || hint !== null) return;
    const direction = nextMove(session.level, session.state);
    if (direction === null) {
      set({ hint: { kind: 'stuck' } });
      return;
    }
    const progress = useProgressStore.getState();
    // Out of hints: buy one with wallet coins if possible.
    if (!progress.spendHint() && !(progress.buyHint() && useProgressStore.getState().spendHint())) return;
    set({ hint: { kind: 'move', direction } });
  },

  move: (direction) => {
    const state = get();
    if (state.queue.length >= MAX_PENDING_ROLLS) return;
    const { session, outcome, step } = applyMove(state.session, direction);
    if (outcome === null || step === null) return;
    const event: RollEvent = {
      id: state.nextEventId,
      from: state.session.state,
      to: session.state,
      direction,
      outcome,
      rolled: step.rolled,
      teleported: step.teleported,
      carried: step.carried,
    };
    const won = outcome === 'won';
    const lastReward = won ? useProgressStore.getState().recordWin(session.level.id, session.moves, session.level.minMoves) : null;
    set({
      session,
      queue: [...state.queue, event],
      nextEventId: state.nextEventId + 1,
      hint: null,
      lastReward,
      adPacing: won ? countWinForAds(state.adPacing) : state.adPacing,
    });
  },

  restart: () =>
    set((state) => ({
      session: restart(state.session),
      queue: [],
      epoch: state.epoch + 1,
      winVisible: false,
      hint: null,
      lastReward: null,
    })),

  rollAnimated: (eventId) => {
    const state = get();
    const [head, ...rest] = state.queue;
    if (!head || head.id !== eventId) return;
    switch (head.outcome) {
      case 'moved':
        feedback().roll();
        set({ queue: rest });
        return;
      case 'fell':
        // The fall has been shown: the level starts over.
        set({ session: restart(state.session), queue: [], epoch: state.epoch + 1, hint: null });
        return;
      case 'won':
        feedback().win();
        set({ queue: rest, winVisible: true });
        return;
    }
  },
}));
