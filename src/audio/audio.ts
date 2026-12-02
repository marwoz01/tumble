import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { AppState, Platform } from 'react-native';

import rollWav from '../../assets/sounds/roll.wav';
import landWav from '../../assets/sounds/land.wav';
import coinWav from '../../assets/sounds/coin.wav';
import coinTickWav from '../../assets/sounds/coinTick.wav';
import crumbleWav from '../../assets/sounds/crumble.wav';
import teleportWav from '../../assets/sounds/teleport.wav';
import switchWav from '../../assets/sounds/switch.wav';
import platformWav from '../../assets/sounds/platform.wav';
import fallWav from '../../assets/sounds/fall.wav';
import winWav from '../../assets/sounds/win.wav';
import tapWav from '../../assets/sounds/tap.wav';
import hintWav from '../../assets/sounds/hint.wav';
import giftWav from '../../assets/sounds/gift.wav';
import purchaseWav from '../../assets/sounds/purchase.wav';
import iceWav from '../../assets/sounds/ice.wav';
import goldWav from '../../assets/sounds/gold.wav';
import leverWav from '../../assets/sounds/lever.wav';
import splashWav from '../../assets/sounds/splash.wav';
import lavaWav from '../../assets/sounds/lava.wav';
import warpWav from '../../assets/sounds/warp.wav';
import musicMeadow from '../../assets/sounds/music-meadow.wav';
import musicWinter from '../../assets/sounds/music-winter.wav';
import musicDesert from '../../assets/sounds/music-desert.wav';
import musicJungle from '../../assets/sounds/music-jungle.wav';
import musicLagoon from '../../assets/sounds/music-lagoon.wav';
import musicVolcano from '../../assets/sounds/music-volcano.wav';
import musicSpace from '../../assets/sounds/music-space.wav';
import type { BiomeId } from '../levels/biomes';
import type { Mechanic } from '../levels/mechanics';
import { useSettingsStore } from '../store/settingsStore';

/**
 * Sound effects and background music. The files are synthesized by scripts/make-sounds.mjs.
 * Every sound has a small pool of players, so quick repeats (rolls, coins) overlap instead of cutting off.
 * Audio problems never break the game: every call is guarded.
 */
const FILES = {
  roll: rollWav,
  land: landWav,
  coin: coinWav,
  coinTick: coinTickWav,
  crumble: crumbleWav,
  teleport: teleportWav,
  switch: switchWav,
  platform: platformWav,
  fall: fallWav,
  win: winWav,
  tap: tapWav,
  hint: hintWav,
  gift: giftWav,
  purchase: purchaseWav,
  ice: iceWav,
  gold: goldWav,
  lever: leverWav,
  splash: splashWav,
  lava: lavaWav,
  warp: warpWav,
} as const;

/** One calm loop per biome; only the one playing is loaded. */
const MUSIC_FILES: Readonly<Record<BiomeId, number>> = {
  meadow: musicMeadow,
  winter: musicWinter,
  desert: musicDesert,
  jungle: musicJungle,
  lagoon: musicLagoon,
  volcano: musicVolcano,
  space: musicSpace,
};

export type SoundName = keyof typeof FILES;

/** Mix: how loud each effect plays (the files are all normalized to similar peaks). */
const VOLUME: Readonly<Record<SoundName, number>> = {
  roll: 0.45,
  land: 0.6,
  coin: 0.7,
  coinTick: 0.5,
  crumble: 0.55,
  teleport: 0.6,
  switch: 0.6,
  platform: 0.5,
  fall: 0.5,
  win: 0.8,
  tap: 0.35,
  hint: 0.6,
  gift: 0.75,
  purchase: 0.7,
  ice: 0.6,
  gold: 0.7,
  lever: 0.6,
  splash: 0.55,
  lava: 0.4,
  warp: 0.6,
};
/** Players per sound: how many copies can ring at once. */
const POOL_SIZE: Partial<Record<SoundName, number>> = { roll: 3, coinTick: 4, coin: 2, crumble: 3, tap: 2 };
const MUSIC_VOLUME = 0.32;
/** A new loop fades in over this long; the old one fades out over FADE_OUT_MS before it is released. */
const FADE_IN_MS = 1800;
const FADE_OUT_MS = 600;
const FADE_STEP_MS = 50;

interface Pool {
  readonly players: AudioPlayer[];
  next: number;
}

let pools: Map<SoundName, Pool> | null = null;
let music: AudioPlayer | null = null;
let musicBiome: BiomeId | null = null;
/** Browsers only allow audio after the first tap or key press. */
let webUnlocked = Platform.OS !== 'web';
let appActive = true;
/** An ad is on screen: the music waits for it to close. */
let held = false;

/** Ramps a player's volume to `to` over `ms`, then calls `done`. */
function fadeVolume(player: AudioPlayer, to: number, ms: number, done?: () => void): void {
  let from = 0;
  try {
    from = player.volume;
  } catch {
    // never let audio break the game
  }
  const steps = Math.max(1, Math.round(ms / FADE_STEP_MS));
  let step = 0;
  const timer = setInterval(() => {
    step++;
    try {
      player.volume = from + ((to - from) * step) / steps;
    } catch {
      // never let audio break the game
    }
    if (step >= steps) {
      clearInterval(timer);
      done?.();
    }
  }, FADE_STEP_MS);
}

/** Fades a loop out and releases it. */
function retire(player: AudioPlayer): void {
  fadeVolume(player, 0, FADE_OUT_MS, () => {
    try {
      player.pause();
      player.remove();
    } catch {
      // never let audio break the game
    }
  });
}

/** The biome whose loop is loaded (playing, or paused by the settings), or null before the first one. */
export function currentMusicBiome(): BiomeId | null {
  return musicBiome;
}

function syncMusic(): void {
  if (!music) return;
  try {
    const shouldPlay = useSettingsStore.getState().music && appActive && webUnlocked && !held;
    if (shouldPlay && !music.playing) music.play();
    if (!shouldPlay && music.playing) music.pause();
  } catch {
    // never let audio break the game
  }
}

/** Creates the players and starts the music (if enabled). Safe to call more than once. */
export function initAudio(): void {
  if (pools) return;
  try {
    // Like most games: the iPhone silent switch mutes it, and music from other apps keeps playing.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(
      () => undefined,
    );
    pools = new Map();
    for (const name of Object.keys(FILES) as SoundName[]) {
      const players = Array.from({ length: POOL_SIZE[name] ?? 1 }, () => createAudioPlayer(FILES[name]));
      pools.set(name, { players, next: 0 });
    }
  } catch {
    pools = new Map();
    return;
  }

  useSettingsStore.subscribe(syncMusic);
  AppState.addEventListener('change', (state) => {
    appActive = state === 'active';
    syncMusic();
  });
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const unlock = () => {
      webUnlocked = true;
      syncMusic();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }
  syncMusic();
}

/** Pauses the music while an ad plays (it has its own sound) and resumes it afterwards. */
export function setMusicHeld(value: boolean): void {
  held = value;
  syncMusic();
}

/**
 * Plays an effect. `rate` changes speed and pitch together (1 = as recorded), for variety
 * (each roll sounds a little different) or for rising sequences (coins landing one after another).
 */
export function playSound(name: SoundName, options: { rate?: number; volume?: number } = {}): void {
  if (!pools || !webUnlocked || !useSettingsStore.getState().sound) return;
  const pool = pools.get(name);
  const player = pool?.players[pool.next];
  if (!pool || !player) return;
  pool.next = (pool.next + 1) % pool.players.length;
  try {
    player.volume = Math.min(1, VOLUME[name] * (options.volume ?? 1));
    const rate = options.rate ?? 1;
    if (player.playbackRate !== rate) player.setPlaybackRate(rate);
    if (player.currentTime > 0) player.seekTo(0).catch(() => undefined);
    player.play();
  } catch {
    // never let audio break the game
  }
}

/** A little random pitch spread, so repeated sounds do not feel mechanical. */
export function vary(spread = 0.08): number {
  return 1 + (Math.random() * 2 - 1) * spread;
}

/**
 * Plays the music of `biome`: the previous loop fades out and is released, the new one fades in, so at most two
 * overlap for a moment. Asking for the biome already playing does nothing.
 */
export function setMusicBiome(biome: BiomeId): void {
  if (!pools || biome === musicBiome) return;
  const previous = music;
  music = null;
  musicBiome = biome;
  if (previous) retire(previous);
  try {
    music = createAudioPlayer(MUSIC_FILES[biome]);
    music.loop = true;
    // The first loop of a session starts at full volume; a change of biome fades in.
    music.volume = previous ? 0 : MUSIC_VOLUME;
  } catch {
    music = null;
  }
  syncMusic();
  if (music && previous) fadeVolume(music, MUSIC_VOLUME, FADE_IN_MS);
}

/** The sound of a mechanic in a biome: its own sound in the biome it belongs to, the plain one elsewhere. */
const PLAIN_SOUND: Readonly<Record<Mechanic, SoundName | null>> = {
  crumble: 'crumble',
  coin: 'coin',
  switch: 'switch',
  platform: 'platform',
  teleport: 'teleport',
  // Rhythm tiles shift on every move: only the volcano's lava has a sound, elsewhere they stay quiet.
  rhythm: null,
};
const SIGNATURE_SOUND: Readonly<Record<Mechanic, SoundName>> = {
  crumble: 'ice',
  coin: 'gold',
  switch: 'lever',
  platform: 'splash',
  rhythm: 'lava',
  teleport: 'warp',
};

export function mechanicSound(mechanic: Mechanic, signature: Mechanic | null): SoundName | null {
  return mechanic === signature ? SIGNATURE_SOUND[mechanic] : PLAIN_SOUND[mechanic];
}
