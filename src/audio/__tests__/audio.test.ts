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
    (BIOME_SECTIONS[0]?.levelIndices ?? []).slice(0, 7).flatMap((i) => {
      const level = LEVELS[i];
      return level ? [[level.id, { bestMoves: level.minMoves }]] : [];
    }),
  );

  it('plays the biome of the level in a game', () => {
    expect(musicBiomeFor('game', firstOf(5), 0, {})).toBe('volcano');
  });

  it('plays the biome on screen on the level map', () => {
    expect(musicBiomeFor('levels', 0, 3, {})).toBe('jungle');
  });

  it('plays the biome the player has reached elsewhere', () => {
    expect(musicBiomeFor('home', 0, 0, {})).toBe('meadow');
    expect(musicBiomeFor('biomes', 0, 0, meadowDone)).toBe('winter');
  });
});

describe('biome music', () => {
  it('loads one loop at a time and swaps it when the biome changes', () => {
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
    expect(winter?.removed).toBe(true);
    expect(players.at(-1)?.removed).toBe(false);
    expect(players.filter((p) => p.loop && !p.removed)).toHaveLength(1);
  });
});
