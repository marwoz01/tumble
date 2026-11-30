import { useRef } from 'react';

import { selectShownState, useGameStore } from '../store/gameStore';
import { introDuration } from './motion';
import { mechanicSound, playSound, vary } from '../audio/audio';
import { burst, clearParticles } from './Particles';
import { useFrame } from './r3f';
import { useBiomeTheme } from './BiomeTheme';
import { timeline } from './timeline';


function eachBit(bits: number, visit: (index: number) => void): void {
  for (let i = 0; bits >> i !== 0; i++) if ((bits >> i) & 1) visit(i);
}

/**
 * Turns store changes into scene events (intro, drop-in, sparkles, debris, confetti).
 * Must be the first child of the Canvas so its frame callback runs before the pieces read `timeline`.
 */
export function Director() {
  const { palette, signature } = useBiomeTheme();
  const soundOf = (mechanic: Parameters<typeof mechanicSound>[0]) => mechanicSound(mechanic, signature);
  const confetti = [palette.block, palette.coin, '#5aa6d6', '#7cc07a', '#fff4e0', '#c77dd8'];
  const seen = useRef({ intro: -1, epoch: -1, win: false, coins: 0, broken: 0, switched: 0, tick: 0 });

  useFrame(({ clock }) => {
    const now = clock.getElapsedTime();
    const store = useGameStore.getState();
    const level = store.session.level;
    const shown = selectShownState(store);
    const last = seen.current;
    const sync = () => {
      last.coins = shown.coins;
      last.tick = shown.tick;
      last.broken = shown.broken;
      last.switched = shown.switched;
      last.win = store.winVisible;
    };

    if (store.introSerial !== last.intro) {
      last.intro = store.introSerial;
      last.epoch = store.epoch;
      // The R3F clock restarts with every Canvas, so reset every mark, not just the intro.
      const skip = timeline.instant ? 100 : 0;
      timeline.introAt = now - skip;
      timeline.dropAt = now - skip + introDuration(level) * 0.55;
      timeline.resetAt = -Infinity;
      timeline.winAt = -Infinity;
      timeline.landedAt = -Infinity;
      clearParticles();
      sync();
      return;
    }
    if (store.epoch !== last.epoch) {
      last.epoch = store.epoch;
      timeline.dropAt = now;
      timeline.resetAt = now;
      timeline.winAt = -Infinity;
      sync();
      return;
    }

    eachBit(shown.coins & ~last.coins, (i) => {
      const coin = level.coins[i];
      if (!coin) return;
      const coinSound = soundOf('coin');
      if (coinSound) playSound(coinSound, { rate: vary(0.04) });
      burst({
        x: coin.x, y: 0.6, z: coin.z, count: 16, colors: [palette.coin, '#fff2b0'],
        speed: [1.2, 2.6], lift: [1.5, 3.5], size: [0.05, 0.09], life: 0.6, gravity: 6,
      });
    });
    eachBit(shown.broken & ~last.broken, (i) => {
      const cell = level.crumbles[i];
      if (!cell) return;
      const crumbleSound = soundOf('crumble');
      if (crumbleSound) playSound(crumbleSound, { rate: vary() });
      burst({
        x: cell.x, y: -0.05, z: cell.z, count: 12, colors: [palette.crumble, palette.crumbleDark, '#e4d8c3'],
        speed: [0.4, 1.4], lift: [0.5, 1.8], size: [0.05, 0.11], life: 0.7, gravity: 9, spread: 0.6,
      });
    });
    if (shown.switched !== last.switched) {
      const switchSound = soundOf('switch');
      if (switchSound) playSound(switchSound);
      for (const cell of level.buttons) {
        burst({
          x: cell.x, y: 0.1, z: cell.z, count: 10, colors: [palette.switch, palette.switchLight, '#ffffff'],
          speed: [1, 2.2], lift: [0.6, 1.6], size: [0.04, 0.08], life: 0.45, gravity: 5,
        });
      }
      for (const cell of level.bridges) {
        burst({
          x: cell.x, y: 0, z: cell.z, count: 3, colors: [palette.switchLight, '#ffffff'],
          speed: [0.2, 0.6], lift: [0.8, 1.6], size: [0.03, 0.06], life: 0.4, gravity: 2, spread: 0.7,
        });
      }
    }
    if (level.rhythm && shown.tick !== last.tick) {
      const rhythmSound = soundOf('rhythm');
      if (rhythmSound) playSound(rhythmSound, { rate: vary(0.06) });
    }
    if (store.winVisible && !last.win) {
      timeline.winAt = now;
      playSound('win');
      const { x, z } = level.goal;
      burst({
        x, y: 0.2, z, count: 90, colors: confetti, flat: true,
        speed: [1.5, 4.2], lift: [5, 9], size: [0.09, 0.15], life: 1.9, gravity: 9, spread: 0.4,
      });
    }
    sync();
  });

  return null;
}
