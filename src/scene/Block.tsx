import { useRef } from 'react';
import { Quaternion, type Group, type Mesh } from 'three';

import { occupiedCells } from '../game/block';
import type { BlockState } from '../game/types';
import { useGameStore, type RollEvent } from '../store/gameStore';
import { useProgressStore } from '../store/progressStore';
import { createPose, easeRoll, restPose, rollMotion, rollPose, type RollMotion } from './blockPose';
import { dropOffset, easeInQuad, easeOutBack, squash } from './motion';
import { mechanicSound, playSound, vary } from '../audio/audio';
import { burst } from './Particles';
import { SkinLook } from './SkinLook';
import { skinById } from './skins';
import { useFrame } from './r3f';
import { useBiomeTheme } from './BiomeTheme';
import { timeline } from './timeline';

/** Seconds. */
const ROLL_DURATION = 0.18;
/** Faster when another roll is already waiting, so the block keeps up with quick swipes. */
const ROLL_DURATION_HURRIED = 0.13;
const FALL_DURATION = 0.75;
const SINK_DURATION = 0.6;
const GRAVITY = 18;
/** Teleport: the block is drawn into one pad, then springs up out of the other. */
const TELEPORT_OUT = 0.2;
const TELEPORT_IN = 0.28;
/** Platform ride: seconds per track cell, eased at both ends. */
export const CARRY_SECONDS_PER_CELL = 0.13;

const smoothStep = (t: number) => t * t * (3 - 2 * t);

function carrySeconds(event: RollEvent): number {
  const cells = Math.abs(event.to.block.x - event.rolled.x) + Math.abs(event.to.block.z - event.rolled.z);
  return Math.max(0.25, cells * CARRY_SECONDS_PER_CELL);
}
const DUST = ['#efe5d4', '#e2d6c1', '#d6c8ae'];

interface Playing {
  readonly event: RollEvent;
  readonly epoch: number;
  readonly motion: RollMotion;
  /** Where the roll itself ends (before a teleport or a platform moves the block on). */
  readonly landed: BlockState;
  readonly teleported: boolean;
  readonly carried: boolean;
  sparked: boolean;
  elapsed: number;
  /** The block's real rotation once this roll lands. */
  readonly endRotation: Quaternion;
}

function teleportSparks(block: BlockState, colors: readonly string[]): void {
  burst({
    x: block.x, y: 0.3, z: block.z, count: 14, colors,
    speed: [0.3, 1], lift: [1.5, 3.2], size: [0.04, 0.08], life: 0.55, gravity: 2, spread: 0.5,
  });
}

function landingDust(block: BlockState): void {
  for (const cell of occupiedCells(block)) {
    burst({
      x: cell.x, y: 0.03, z: cell.z, count: 5, colors: DUST,
      speed: [0.6, 1.3], lift: [0.2, 0.7], size: [0.05, 0.09], life: 0.35, gravity: 2, spread: 0.7,
    });
  }
}

/**
 * The block follows the store: when rolls are queued it plays them one by one,
 * otherwise it sits at the logical position. Nothing here decides game state.
 */
export function Block() {
  const { palette, signature } = useBiomeTheme();
  const sparks = [palette.teleport, palette.teleportGlow, '#ffffff'];
  const skin = skinById(useProgressStore((s) => s.skin));
  const squashGroup = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const playing = useRef<Playing | null>(null);
  const start = useRef(createPose());
  const pose = useRef(createPose());
  /**
   * How the block is actually turned after all its rolls. The logical state only knows "standing" or
   * "lying", which has several matching rotations; a patterned skin shows which one, so keep the real one.
   */
  const turned = useRef(new Quaternion());
  const turnedEpoch = useRef(-1);

  useFrame(({ clock }, delta) => {
    const node = mesh.current;
    const group = squashGroup.current;
    if (!node || !group) return;
    const now = clock.getElapsedTime();
    const state = useGameStore.getState();

    // Landing squash, scaled from the floor under the block so it stays in place.
    const s = squash(now - timeline.landedAt);
    group.scale.set(1 + (1 - s) * 0.5, s, 1 + (1 - s) * 0.5);
    const place = () => {
      group.position.set(pose.current.position.x, 0, pose.current.position.z);
      node.position.x -= group.position.x;
      node.position.z -= group.position.z;
    };

    if (playing.current && playing.current.epoch !== state.epoch) playing.current = null;
    if (turnedEpoch.current !== state.epoch) {
      // New attempt: the block drops in standing upright again.
      turnedEpoch.current = state.epoch;
      turned.current.identity();
    }
    if (!playing.current) {
      const next = state.queue[0];
      if (next) {
        restPose(next.from.block, start.current);
        start.current.quaternion.copy(turned.current);
        const motion = rollMotion(next.from.block, next.direction);
        playing.current = {
          event: next,
          epoch: state.epoch,
          motion,
          endRotation: rollPose(start.current, motion, 1, createPose()).quaternion,
          landed: next.rolled,
          teleported: next.teleported,
          carried: next.carried,
          sparked: false,
          elapsed: 0,
        };
      }
    }

    const current = playing.current;
    if (!current) {
      // At rest. After a win the block has dropped into the goal and stays hidden.
      restPose(state.session.state.block, pose.current);
      pose.current.quaternion.copy(turned.current);
      const drop = dropOffset(now - timeline.dropAt);
      node.visible = state.session.status !== 'won' && drop !== null;
      node.position.copy(pose.current.position);
      node.position.y += drop ?? 0;
      node.quaternion.copy(pose.current.quaternion);
      node.scale.setScalar(1);
      place();
      if (drop === 0 && timeline.landedAt < timeline.dropAt) {
        timeline.landedAt = now; // the drop-in just touched down
        landingDust(state.session.state.block);
        playSound('land');
      }
      return;
    }

    node.visible = true;
    current.elapsed += Math.min(delta, 1 / 20);
    const rollDuration = state.queue.length > 1 ? ROLL_DURATION_HURRIED : ROLL_DURATION;
    const { outcome } = current.event;
    const afterDuration =
      outcome === 'fell' ? FALL_DURATION
      : outcome === 'won' ? SINK_DURATION
      : current.teleported ? TELEPORT_OUT + TELEPORT_IN
      : current.carried ? carrySeconds(current.event)
      : 0;

    rollPose(start.current, current.motion, easeRoll(current.elapsed / rollDuration), pose.current);
    node.scale.setScalar(1);

    const after = Math.max(0, current.elapsed - rollDuration);
    if (after > 0 && outcome === 'fell' && !current.sparked) {
      current.sparked = true;
      playSound('fall');
    }
    if (after > 0 && outcome === 'fell') {
      // keep tipping over the edge while dropping
      rollPose(start.current, current.motion, 1 + after * 2.2, pose.current);
      pose.current.position.y -= 0.5 * GRAVITY * after * after;
    } else if (after > 0 && outcome === 'won') {
      // drop straight down into the hole
      const t = Math.min(1, after / SINK_DURATION);
      pose.current.position.y -= 2.4 * t * t;
      node.scale.set(1 - 0.12 * t, 1, 1 - 0.12 * t);
    } else if (after > 0 && current.carried) {
      // ride the platform to the other end of its track
      if (timeline.carry.eventId !== current.event.id) {
        timeline.carry = { eventId: current.event.id, at: now - after, seconds: afterDuration };
        const rideSound = mechanicSound('platform', signature);
        if (rideSound) playSound(rideSound);
      }
      const t = smoothStep(Math.min(1, after / afterDuration));
      restPose(current.landed, pose.current);
      pose.current.quaternion.copy(current.endRotation);
      const fromX = pose.current.position.x;
      const fromZ = pose.current.position.z;
      restPose(current.event.to.block, pose.current);
      pose.current.quaternion.copy(current.endRotation);
      pose.current.position.x = fromX + (pose.current.position.x - fromX) * t;
      pose.current.position.z = fromZ + (pose.current.position.z - fromZ) * t;
    } else if (after > 0 && current.teleported) {
      if (!current.sparked) {
        current.sparked = true;
        const warpSound = mechanicSound('teleport', signature);
        if (warpSound) playSound(warpSound);
        teleportSparks(current.landed, sparks);
        teleportSparks(current.event.to.block, sparks);
      }
      if (after < TELEPORT_OUT) {
        const k = easeInQuad(after / TELEPORT_OUT);
        restPose(current.landed, pose.current);
        pose.current.quaternion.copy(current.endRotation);
        node.scale.set(1 - 0.7 * k, Math.max(0.001, 1 - k), 1 - 0.7 * k);
      } else {
        const k = easeOutBack(Math.min(1, (after - TELEPORT_OUT) / TELEPORT_IN));
        restPose(current.event.to.block, pose.current);
        pose.current.quaternion.copy(current.endRotation);
        node.scale.set(0.3 + 0.7 * k, Math.max(0.001, k), 0.3 + 0.7 * k);
      }
      // keep the bottom on the pad while the height changes
      pose.current.position.y = node.scale.y;
    }

    node.position.copy(pose.current.position);
    node.quaternion.copy(pose.current.quaternion);
    place();

    if (current.elapsed >= rollDuration + afterDuration) {
      playing.current = null;
      turned.current.copy(current.endRotation);
      if (outcome === 'won') node.visible = false;
      if (outcome === 'moved') {
        timeline.landedAt = now;
        landingDust(current.event.to.block);
        playSound('roll', { rate: vary() });
      }
      state.rollAnimated(current.event.id);
    }
  });

  return (
    <group ref={squashGroup}>
      <mesh key={skin.id} ref={mesh} castShadow receiveShadow>
        <boxGeometry args={[1, 2, 1]} />
        <SkinLook skin={skin} mesh={mesh} />
      </mesh>
    </group>
  );
}
