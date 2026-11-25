import { Box3, BoxGeometry, Matrix4, Vector3 } from 'three';

import { roll } from '../../game/block';
import { DIRECTIONS, type BlockState } from '../../game/types';
import { createPose, restPose, rollMotion, rollPose, type Pose } from '../blockPose';

const geometry = new BoxGeometry(1, 2, 1);

/** World-space bounding box of the block mesh at a pose. */
function bounds(pose: Pose): Box3 {
  const matrix = new Matrix4().compose(pose.position, pose.quaternion, new Vector3(1, 1, 1));
  const box = new Box3();
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    box.expandByPoint(new Vector3().fromBufferAttribute(positions, i).applyMatrix4(matrix));
  }
  return box;
}

const starts: BlockState[] = [
  { x: 3, z: 3, orientation: 'standing' },
  { x: 3, z: 3, orientation: 'lyingX' },
  { x: 3, z: 3, orientation: 'lyingZ' },
];

describe('restPose', () => {
  it.each(starts)('covers exactly the occupied cells and rests on the floor (%o)', (block) => {
    const box = bounds(restPose(block));
    expect(box.min.y).toBeCloseTo(0);
    const footprint = { standing: [1, 1], lyingX: [2, 1], lyingZ: [1, 2] }[block.orientation];
    expect(box.max.x - box.min.x).toBeCloseTo(footprint[0] ?? 0);
    expect(box.max.z - box.min.z).toBeCloseTo(footprint[1] ?? 0);
    expect(box.min.x).toBeCloseTo(block.x - 0.5);
    expect(box.min.z).toBeCloseTo(block.z - 0.5);
  });
});

describe('rollPose', () => {
  for (const from of starts) {
    for (const direction of DIRECTIONS) {
      it(`${from.orientation} rolled ${direction} lands on the logical result`, () => {
        const start = restPose(from);
        const motion = rollMotion(from, direction);
        const landed = bounds(rollPose(start, motion, 1, createPose()));
        const expected = bounds(restPose(roll(from, direction)));
        expect(landed.min.distanceTo(expected.min)).toBeLessThan(1e-6);
        expect(landed.max.distanceTo(expected.max)).toBeLessThan(1e-6);
      });

      it(`${from.orientation} rolled ${direction} never dips into the floor`, () => {
        const start = restPose(from);
        const motion = rollMotion(from, direction);
        for (let i = 0; i <= 20; i++) {
          expect(bounds(rollPose(start, motion, i / 20, createPose())).min.y).toBeGreaterThan(-1e-6);
        }
      });
    }
  }
});
