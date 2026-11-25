import { useRef } from 'react';
import type { Group, Mesh } from 'three';

import { occupiedCells } from '../game/block';
import type { BlockState } from '../game/types';
import { useGameStore, type RollEvent } from '../store/gameStore';
import { createPose, easeRoll, restPose, rollMotion, rollPose, type RollMotion } from './blockPose';
import { dropOffset, squash } from './motion';
import { burst } from './Particles';
import { useFrame } from './r3f';
import { COLORS } from './theme';
import { timeline } from './timeline';

/** Seconds. */
const ROLL_DURATION = 0.18;
/** Faster when another roll is already waiting, so the block keeps up with quick swipes. */
const ROLL_DURATION_HURRIED = 0.13;
const FALL_DURATION = 0.75;
const SINK_DURATION = 0.6;
const GRAVITY = 18;
const DUST = ['#efe5d4', '#e2d6c1', '#d6c8ae'];

interface Playing {
  readonly event: RollEvent;
  readonly epoch: number;
  readonly motion: RollMotion;
  elapsed: number;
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
  const squashGroup = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const playing = useRef<Playing | null>(null);
  const start = useRef(createPose());
  const pose = useRef(createPose());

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
    if (!playing.current) {
      const next = state.queue[0];
      if (next) {
        playing.current = { event: next, epoch: state.epoch, motion: rollMotion(next.from.block, next.direction), elapsed: 0 };
        restPose(next.from.block, start.current);
      }
    }

    const current = playing.current;
    if (!current) {
      // At rest. After a win the block has dropped into the goal and stays hidden.
      restPose(state.session.state.block, pose.current);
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
      }
      return;
    }

    node.visible = true;
    current.elapsed += Math.min(delta, 1 / 20);
    const rollDuration = state.queue.length > 1 ? ROLL_DURATION_HURRIED : ROLL_DURATION;
    const { outcome } = current.event;
    const afterDuration = outcome === 'fell' ? FALL_DURATION : outcome === 'won' ? SINK_DURATION : 0;

    rollPose(start.current, current.motion, easeRoll(current.elapsed / rollDuration), pose.current);
    node.scale.setScalar(1);

    const after = Math.max(0, current.elapsed - rollDuration);
    if (after > 0 && outcome === 'fell') {
      // keep tipping over the edge while dropping
      rollPose(start.current, current.motion, 1 + after * 2.2, pose.current);
      pose.current.position.y -= 0.5 * GRAVITY * after * after;
    } else if (after > 0 && outcome === 'won') {
      // swirl down into the hole
      const t = Math.min(1, after / SINK_DURATION);
      pose.current.position.y -= 2.4 * t * t;
      node.scale.set(1 - 0.25 * t, 1, 1 - 0.25 * t);
    }

    node.position.copy(pose.current.position);
    node.quaternion.copy(pose.current.quaternion);
    place();
    if (after > 0 && outcome === 'won') {
      const t = Math.min(1, after / SINK_DURATION);
      node.rotateY(t * t * Math.PI * 3);
    }

    if (current.elapsed >= rollDuration + afterDuration) {
      playing.current = null;
      if (outcome === 'won') node.visible = false;
      if (outcome === 'moved') {
        timeline.landedAt = now;
        landingDust(current.event.to.block);
      }
      state.rollAnimated(current.event.id);
    }
  });

  return (
    <group ref={squashGroup}>
      <mesh ref={mesh} castShadow receiveShadow>
        <boxGeometry args={[1, 2, 1]} />
        <meshStandardMaterial color={COLORS.block} roughness={0.55} metalness={0.05} />
      </mesh>
    </group>
  );
}
