import { BIOME_SECTIONS, LEVELS } from '../../levels';
import { setFeedback } from '../feedback';
import { MAX_PENDING_ROLLS, backTarget, nextLevelAfterWin, selectShownState, useGameStore } from '../gameStore';
import { initialState, step } from '../../game/rules';
import { nextMove } from '../../game/solver';
import { DIRECTIONS, type Direction, type GameState } from '../../game/types';
import { FULL_LIVES, LIVES_REFILL_PRICE, MAX_LIVES, livesAt } from '../lives';
import { countStars, useProgressStore, type LevelProgress } from '../progressStore';
import { DAILY_GIFTS, FIRST_WIN_COINS, HINT_PRICE, PERFECT_BONUS_COINS, REPLAY_COINS } from '../rewards';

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

  describe('lives', () => {
    const lives = () => livesAt(useProgressStore.getState().lives, Date.now()).count;
    const fall = () => {
      store().move('west');
      finishAnimations();
    };

    it('a fall costs a life; a restart or a win does not', () => {
      fall();
      expect(lives()).toBe(MAX_LIVES - 1);
      store().restart();
      store().move('east');
      store().move('east');
      expect(lives()).toBe(MAX_LIVES - 1);
    });

    it('losing the last life brings up the "out of lives" sheet and stops play', () => {
      for (let i = 0; i < MAX_LIVES; i++) fall();
      expect(lives()).toBe(0);
      expect(store().livesPrompt).toBe(true);
      const moves = store().session.moves;
      store().move('east');
      expect(store().session.moves).toBe(moves);
      store().closeLivesPrompt();
      expect(store().screen).toBe('levels');
    });

    it('without lives a level does not open; once a life is back it opens', () => {
      useProgressStore.setState({ lives: { count: 0, since: Date.now() } });
      store().showLevels();
      store().openLevel(1);
      expect(store().screen).toBe('levels');
      expect(store().livesPrompt).toBe(true);
      useProgressStore.getState().addLife();
      store().continueWithLives();
      expect(store().screen).toBe('game');
      expect(store().levelIndex).toBe(1);
      expect(lives()).toBe(1);
    });

    it('a full refill costs coins, and only when lives are missing', () => {
      useProgressStore.setState({ wallet: LIVES_REFILL_PRICE + 1 });
      expect(useProgressStore.getState().buyLives()).toBe(false);
      fall();
      expect(useProgressStore.getState().buyLives()).toBe(true);
      expect(useProgressStore.getState()).toMatchObject({ wallet: 1, lives: FULL_LIVES });
      fall();
      expect(useProgressStore.getState().buyLives()).toBe(false);
    });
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

    it('the first perfect win pays coins and a hint, a replay only a little', () => {
      const before = useProgressStore.getState();
      store().move('east');
      store().move('east');
      expect(store().lastReward).toMatchObject({ coins: FIRST_WIN_COINS + PERFECT_BONUS_COINS, hints: 1 });
      expect(useProgressStore.getState().hints).toBe(before.hints + 1);
      expect(useProgressStore.getState().wallet).toBe(before.wallet + FIRST_WIN_COINS + PERFECT_BONUS_COINS);
      store().openLevel(0);
      store().move('east');
      store().move('east');
      expect(store().lastReward).toMatchObject({ coins: REPLAY_COINS, hints: 0 });
    });

    it('without hints left, a hint is bought with coins', () => {
      while (useProgressStore.getState().spendHint()) {
        // use them all up
      }
      useProgressStore.setState({ wallet: HINT_PRICE + 5 });
      store().requestHint();
      expect(store().hint).toEqual({ kind: 'move', direction: 'east' });
      expect(useProgressStore.getState().wallet).toBe(5);
      expect(useProgressStore.getState().hints).toBe(0);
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

    it('a later perfect run still earns its bonus once', () => {
      const [first] = LEVELS;
      if (!first) throw new Error('levels missing');
      const win = (moves: number) => useProgressStore.getState().recordWin(first.id, moves, first.minMoves);
      expect(win(first.minMoves + 2)).toMatchObject({ firstWin: true, firstPerfect: false, hints: 0 });
      expect(win(first.minMoves)).toMatchObject({ firstWin: false, firstPerfect: true, hints: 1 });
      expect(win(first.minMoves)).toMatchObject({ firstPerfect: false, coins: REPLAY_COINS });
    });

    it('buys skins with coins, only when the wallet allows', () => {
      store().showSkins();
      expect(store().screen).toBe('skins');
      useProgressStore.setState({ wallet: 150 });
      expect(useProgressStore.getState().buySkin('zebra', 200)).toBe(false);
      expect(useProgressStore.getState().buySkin('mint', 100)).toBe(true);
      expect(useProgressStore.getState()).toMatchObject({ wallet: 50, skin: 'mint', ownedSkins: ['mint'] });
      expect(useProgressStore.getState().buySkin('mint', 100)).toBe(true); // already owned: free
      expect(useProgressStore.getState().wallet).toBe(50);
    });

    it('claims the daily gift once a day', () => {
      const today = 20_000;
      const before = useProgressStore.getState().wallet;
      expect(useProgressStore.getState().claimDailyGift(today)).toEqual(DAILY_GIFTS[0]);
      expect(useProgressStore.getState().claimDailyGift(today)).toBeNull();
      expect(useProgressStore.getState().wallet).toBe(before + (DAILY_GIFTS[0]?.coins ?? 0));
      expect(useProgressStore.getState().claimDailyGift(today + 1)).toEqual(DAILY_GIFTS[1]);
    });
  });
});

describe('navigation between biomes', () => {
  /** Level index of (biome, position within the biome). */
  const at = (biome: number, position: number): number => {
    const index = BIOME_SECTIONS[biome]?.levelIndices[position];
    if (index === undefined) throw new Error(`no level ${biome}/${position}`);
    return index;
  };
  const completedUpTo = (biome: number, count: number): Record<string, LevelProgress> => {
    const completed: Record<string, LevelProgress> = {};
    for (let position = 0; position < count; position++) {
      const level = LEVELS[at(biome, position)];
      if (level) completed[level.id] = { bestMoves: level.minMoves };
    }
    return completed;
  };

  it('"Play" opens the level map of the biome the player is climbing', () => {
    useProgressStore.getState().reset();
    useGameStore.getState().play();
    expect(useGameStore.getState()).toMatchObject({ screen: 'levels', biomeIndex: 0 });
    useProgressStore.setState({ completed: { ...completedUpTo(0, 10), ...completedUpTo(1, 4) } });
    useGameStore.getState().play();
    expect(useGameStore.getState()).toMatchObject({ screen: 'levels', biomeIndex: 1 });
  });

  it('showBiome opens the level map of that biome', () => {
    useGameStore.getState().showBiome(3);
    expect(useGameStore.getState().screen).toBe('levels');
    expect(useGameStore.getState().biomeIndex).toBe(3);
  });

  it('opening a level remembers its biome, so "Levels" leads back to it', () => {
    useGameStore.getState().openLevel(at(2, 4));
    expect(useGameStore.getState().biomeIndex).toBe(2);
    useGameStore.getState().showLevels();
    expect(useGameStore.getState().screen).toBe('levels');
    expect(useGameStore.getState().biomeIndex).toBe(2);
  });

  it('back goes level → biome levels → world map → home, skins → home, and home leaves the app', () => {
    expect(backTarget('game')).toBe('levels');
    expect(backTarget('levels')).toBe('biomes');
    expect(backTarget('biomes')).toBe('home');
    expect(backTarget('skins')).toBe('home');
    expect(backTarget('home')).toBeNull();
    useGameStore.getState().openLevel(at(1, 0));
    expect(useGameStore.getState().goBack()).toBe(true);
    expect(useGameStore.getState().screen).toBe('levels');
    useGameStore.getState().showHome();
    expect(useGameStore.getState().goBack()).toBe(false);
    expect(useGameStore.getState().screen).toBe('home');
  });

  it('"Next" opens the following level of the biome when it is open', () => {
    expect(nextLevelAfterWin(at(0, 0), completedUpTo(0, 1))).toBe(at(0, 1));
  });

  it('"Next" leads to the world map when the following level is still closed', () => {
    // Level 4 is open only once three of the first ones are done; with none done it stays closed.
    expect(nextLevelAfterWin(at(0, 2), {})).toBeNull();
  });

  it('"Next" after the last level of a biome leads to the world map', () => {
    expect(nextLevelAfterWin(at(0, 9), completedUpTo(0, 10))).toBeNull();
    expect(nextLevelAfterWin(at(6, 9), completedUpTo(6, 10))).toBeNull();
  });
});
