import { LEVELS } from '../../levels';
import { setFeedback } from '../feedback';
import { MAX_PENDING_ROLLS, selectShownState, useGameStore } from '../gameStore';
import { initialState, step } from '../../game/rules';
import { nextMove } from '../../game/solver';
import { DIRECTIONS, type Direction, type GameState } from '../../game/types';
import { countStars, useProgressStore } from '../progressStore';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const store = () => useGameStore.getState();
const level1 = LEVELS[0];

/** Animate every queued roll, as the scene would. */
function finishAnimations() {
  for (let guard = 0; guard < 10 && store().queue.length > 0; guard++) {
    const head = store().queue[0];
    if (head) store().rollAnimated(head.id);
  }
}

describe('gameStore', () => {
  const roll = jest.fn();
  const win = jest.fn();

  beforeEach(() => {
    roll.mockClear();
    win.mockClear();
    setFeedback({ roll, win });
    useProgressStore.getState().reset();
    store().openLevel(0);
  });

  it('opens a level on the game screen', () => {
    expect(store().screen).toBe('game');
    expect(store().session.state.block).toEqual(level1?.start);
    expect(store().session.moves).toBe(0);
  });

  it('changes the logical state immediately and queues the animation', () => {
    store().move('east');
    expect(store().session.moves).toBe(1);
    expect(store().session.state.block.orientation).toBe('lyingX');
    expect(store().queue).toHaveLength(1);
  });

  it('accepts at most one waiting roll while one is animating', () => {
    store().move('east'); // animating
    store().move('west'); // waiting
    store().move('east'); // ignored
    expect(store().queue).toHaveLength(MAX_PENDING_ROLLS);
    expect(store().session.moves).toBe(MAX_PENDING_ROLLS);
  });

  it('a finished roll leaves the queue and gives feedback', () => {
    store().move('east');
    finishAnimations();
    expect(store().queue).toHaveLength(0);
    expect(roll).toHaveBeenCalledTimes(1);
  });

  it('a fall restarts the level once its animation is done', () => {
    // Level 1 starts at x=1: lying down westwards needs x=-1 and x=0, and x=-1 is off the board.
    store().move('west');
    expect(store().session.status).toBe('fell');
    const epoch = store().epoch;
    finishAnimations();
    expect(store().session.status).toBe('playing');
    expect(store().session.moves).toBe(0);
    expect(store().session.state.block).toEqual(level1?.start);
    expect(store().epoch).toBe(epoch + 1);
  });

  it('winning records progress at once and shows the win screen after the animation', () => {
    store().move('east');
    store().move('east');
    expect(store().session.status).toBe('won');
    expect(useProgressStore.getState().completed[level1?.id ?? '']).toEqual({ bestMoves: 2 });
    expect(store().winVisible).toBe(false);
    finishAnimations();
    expect(store().winVisible).toBe(true);
    expect(win).toHaveBeenCalledTimes(1);
  });

  it('restart goes back to the start', () => {
    store().move('east');
    store().restart();
    expect(store().session.state.block).toEqual(level1?.start);
    expect(store().session.moves).toBe(0);
  });

  it('the shown board lags behind the logic until the roll is animated', () => {
    const before = store().session.state;
    store().move('east');
    expect(selectShownState(store())).toBe(before);
    finishAnimations();
    expect(selectShownState(store())).toBe(store().session.state);
  });

  it('ignores a stale animation callback', () => {
    store().move('east');
    store().rollAnimated(9999);
    expect(store().queue).toHaveLength(1);
  });

  describe('hints', () => {
    it('shows the next move of a shortest solution and costs one hint', () => {
      const before = useProgressStore.getState().hints;
      store().requestHint();
      expect(store().hint).toEqual({ kind: 'move', direction: 'east' });
      expect(useProgressStore.getState().hints).toBe(before - 1);
      store().requestHint(); // already showing: free
      expect(useProgressStore.getState().hints).toBe(before - 1);
    });

    it('disappears with the next move', () => {
      store().requestHint();
      store().move('east');
      expect(store().hint).toBeNull();
    });

    it('does nothing without hints left', () => {
      while (useProgressStore.getState().spendHint()) {
        // use them all up
      }
      store().requestHint();
      expect(store().hint).toBeNull();
    });

    it('says, for free, when the level can no longer be won', () => {
      const index = LEVELS.findIndex((level) => level.crumbles.length > 0);
      const level = LEVELS[index];
      if (!level) throw new Error('no crumble level');
      // Find a short move sequence after which the goal is out of reach.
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
      store().openLevel(index);
      moves.forEach((direction) => {
        store().move(direction);
        finishAnimations();
      });
      const before = useProgressStore.getState().hints;
      store().requestHint();
      expect(store().hint).toEqual({ kind: 'stuck' });
      expect(useProgressStore.getState().hints).toBe(before);
    });

    it('the first perfect win earns a hint, later ones do not', () => {
      const before = useProgressStore.getState().hints;
      store().move('east');
      store().move('east');
      expect(store().hintEarned).toBe(true);
      expect(useProgressStore.getState().hints).toBe(before + 1);
      store().openLevel(0);
      store().move('east');
      store().move('east');
      expect(store().hintEarned).toBe(false);
      expect(useProgressStore.getState().hints).toBe(before + 1);
    });
  });

  describe('progress', () => {
    it('counts a star for every level finished in the minimum', () => {
      const [first, second] = LEVELS;
      if (!first || !second) throw new Error('levels missing');
      useProgressStore.getState().recordWin(first.id, first.minMoves, first.minMoves);
      useProgressStore.getState().recordWin(second.id, second.minMoves + 3, second.minMoves);
      expect(countStars(LEVELS, useProgressStore.getState().completed)).toBe(1);
    });

    it('a later perfect run still earns its hint once', () => {
      const [first] = LEVELS;
      if (!first) throw new Error('levels missing');
      expect(useProgressStore.getState().recordWin(first.id, first.minMoves + 2, first.minMoves)).toBe(false);
      expect(useProgressStore.getState().recordWin(first.id, first.minMoves, first.minMoves)).toBe(true);
      expect(useProgressStore.getState().recordWin(first.id, first.minMoves, first.minMoves)).toBe(false);
    });

    it('opens the skins screen and remembers the chosen skin', () => {
      store().showSkins();
      expect(store().screen).toBe('skins');
      useProgressStore.getState().setSkin('ocean');
      expect(useProgressStore.getState().skin).toBe('ocean');
    });
  });
});
