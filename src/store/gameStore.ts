import { create } from 'zustand';

import { applyMove, createSession, restart, type Session } from '../game/session';
import type { Direction, GameState, StepOutcome } from '../game/types';
import { LEVELS } from '../levels';
import { feedback } from './feedback';
import { useProgressStore } from './progressStore';

/** One roll for the scene to animate. The logical state has already changed when it is queued. */
export interface RollEvent {
  readonly id: number;
  readonly from: GameState;
  readonly to: GameState;
  readonly direction: Direction;
  readonly outcome: StepOutcome;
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

export type Screen = 'levels' | 'game';

interface GameStoreState {
  readonly screen: Screen;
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

  readonly openLevel: (index: number) => void;
  readonly showLevels: () => void;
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
  screen: 'levels',
  levelIndex: 0,
  session: createSession(levelAt(0)),
  queue: [],
  epoch: 0,
  introSerial: 0,
  winVisible: false,
  nextEventId: 1,

  openLevel: (index) =>
    set((state) => ({
      screen: 'game',
      levelIndex: index,
      session: createSession(levelAt(index)),
      queue: [],
      epoch: state.epoch + 1,
      introSerial: state.introSerial + 1,
      winVisible: false,
    })),

  showLevels: () => set({ screen: 'levels', queue: [], winVisible: false }),

  move: (direction) => {
    const state = get();
    if (state.queue.length >= MAX_PENDING_ROLLS) return;
    const { session, outcome } = applyMove(state.session, direction);
    if (outcome === null) return;
    const event: RollEvent = {
      id: state.nextEventId,
      from: state.session.state,
      to: session.state,
      direction,
      outcome,
    };
    if (outcome === 'won') useProgressStore.getState().recordWin(session.level.id, session.moves);
    set({ session, queue: [...state.queue, event], nextEventId: state.nextEventId + 1 });
  },

  restart: () =>
    set((state) => ({
      session: restart(state.session),
      queue: [],
      epoch: state.epoch + 1,
      winVisible: false,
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
        set({ session: restart(state.session), queue: [], epoch: state.epoch + 1 });
        return;
      case 'won':
        feedback().win();
        set({ queue: rest, winVisible: true });
        return;
    }
  },
}));
