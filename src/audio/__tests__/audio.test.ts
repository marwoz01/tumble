import { BIOME_SECTIONS, LEVELS } from '../../levels';
import type { LevelProgress } from '../../store/progressStore';
import { initAudio, mechanicSound, setMusicBiome } from '../audio';
import { musicBiomeFor } from '../musicChoice';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

interface FakePlayer {
  source: unknown;
  loop: boolean;
  volume: number;
  playing: boolean;
  removed: boolean;
  play: () => void;
  pause: () => void;
  remove: () => void;
}

const players: FakePlayer[] = [];

jest.mock('expo-audio', () => ({
  setAudioModeAsync: () => Promise.resolve(),
  createAudioPlayer: (source: unknown) => {
    const player: FakePlayer = {
      source,
      loop: false,
      volume: 1,
      playing: false,
      removed: false,
      play() {
        this.playing = true;
      },
      pause() {
        this.playing = false;
      },
      remove() {
        this.removed = true;
      },
    };
    players.push(player);
    return player;
  },
}));

describe('mechanic sounds', () => {
  it('a mechanic sounds like its own biome there, and plain elsewhere', () => {
    expect(mechanicSound('crumble', 'crumble')).toBe('ice');
    expect(mechanicSound('crumble', 'coin')).toBe('crumble');
    expect(mechanicSound('coin', 'coin')).toBe('gold');
    expect(mechanicSound('switch', 'switch')).toBe('lever');
    expect(mechanicSound('platform', 'platform')).toBe('splash');
    expect(mechanicSound('teleport', 'teleport')).toBe('warp');
    expect(mechanicSound('teleport', null)).toBe('teleport');
  });

  it('rhythm tiles only make a sound in the volcano', () => {
    expect(mechanicSound('rhythm', 'rhythm')).toBe('lava');
    expect(mechanicSound('rhythm', 'teleport')).toBeNull();
  });
});

describe('music choice', () => {
  const firstOf = (biome: number) => BIOME_SECTIONS[biome]?.levelIndices[0] ?? 0;
  const meadowDone: Record<string, LevelProgress> = Object.fromEntries(
    (BIOME_SECTIONS[0]?.levelIndices ?? []).flatMap((i) => {
      const level = LEVELS[i];
      return level ? [[level.id, { bestMoves: level.minMoves }]] : [];
    }),
  );

  it('plays the biome of the level in a game', () => {
    expect(musicBiomeFor('game', firstOf(5), 'meadow', {})).toBe('volcano');
  });

  it('keeps whatever is playing in the menus, wherever the player browses', () => {
    for (const screen of ['home', 'biomes', 'levels', 'skins'] as const) {
      expect(musicBiomeFor(screen, firstOf(5), 'desert', meadowDone)).toBe('desert');
    }
  });

  it('starts with the biome the player has reached when nothing plays yet', () => {
    expect(musicBiomeFor('home', 0, null, {})).toBe('meadow');
    expect(musicBiomeFor('biomes', 0, null, meadowDone)).toBe('winter');
  });
});

describe('biome music', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('swaps loops with a fade: the old one goes quiet and is released, the new one comes up', () => {
    initAudio();
    const effects = players.length;
    setMusicBiome('winter');
    expect(players).toHaveLength(effects + 1);
    const winter = players.at(-1);
    expect(winter?.loop).toBe(true);

    setMusicBiome('winter');
    expect(players).toHaveLength(effects + 1);

    setMusicBiome('space');
    expect(players).toHaveLength(effects + 2);
    const space = players.at(-1);
    expect(space?.volume).toBe(0);
    expect(winter?.removed).toBe(false); // still fading out
    jest.advanceTimersByTime(2000);
    expect(winter?.removed).toBe(true);
    expect(winter?.volume).toBeCloseTo(0);
    expect(space?.volume).toBeGreaterThan(0.3);
    expect(players.at(-1)?.removed).toBe(false);
    expect(players.filter((p) => p.loop && !p.removed)).toHaveLength(1);
  });
});
