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
import musicWav from '../../assets/sounds/music.wav';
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
} as const;
const MUSIC_FILE = musicWav;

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
};
/** Players per sound: how many copies can ring at once. */
const POOL_SIZE: Partial<Record<SoundName, number>> = { roll: 3, coinTick: 4, coin: 2, crumble: 3, tap: 2 };
const MUSIC_VOLUME = 0.32;

interface Pool {
  readonly players: AudioPlayer[];
  next: number;
}

let pools: Map<SoundName, Pool> | null = null;
let music: AudioPlayer | null = null;
/** Browsers only allow audio after the first tap or key press. */
let webUnlocked = Platform.OS !== 'web';
let appActive = true;

function syncMusic(): void {
  if (!music) return;
  try {
    const shouldPlay = useSettingsStore.getState().music && appActive && webUnlocked;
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
    music = createAudioPlayer(MUSIC_FILE);
    music.loop = true;
    music.volume = MUSIC_VOLUME;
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
