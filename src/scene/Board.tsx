import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Object3D, type InstancedMesh } from 'three';

import { isGoalOpen } from '../game/rules';
import type { Cell, Level } from '../game/types';
import { selectShownState, useGameStore } from '../store/gameStore';
import { Coins } from './Coins';
import { Buttons } from './Buttons';
import { Crumbles } from './Crumbles';
import { Goal } from './Goal';
import { RIPPLE_SECONDS, introDelay, introDuration, popScale, rippleDelay, rippleOffset } from './motion';
import { useFrame } from './r3f';
import { Platforms } from './Platforms';
import { ShiftingTiles } from './ShiftingTiles';
import { Teleports } from './Teleports';
import { useBiomeTheme } from './BiomeTheme';
import { timeline } from './timeline';

const TILE_SIZE = 0.94;
const TILE_HEIGHT = 0.3;

function floorCells(level: Level): Cell[] {
  const cells: Cell[] = [];
  level.tiles.forEach((row, z) =>
    row.forEach((tile, x) => {
      // Teleports and buttons sit on an ordinary stone tile.
      if (tile.kind === 'floor' || tile.kind === 'teleport' || tile.kind === 'button') cells.push({ x, z });
    }),
  );
  return cells;
}

/** All plain floor tiles in one draw call, plus the few special pieces. */
export function Board({ level }: { level: Level }) {
  const { palette } = useBiomeTheme();
  const cells = useMemo(() => floorCells(level), [level]);
  const shown = useGameStore(selectShownState);
  const tiles = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  /** Whether the matrices currently hold the resting layout. */
  const settled = useRef(false);

  useLayoutEffect(() => {
    const mesh = tiles.current;
    if (!mesh) return;
    const light = new Color(palette.tileLight);
    const dark = new Color(palette.tileDark);
    cells.forEach((cell, i) => {
      dummy.position.set(cell.x, -TILE_HEIGHT / 2, cell.z);
      dummy.scale.setScalar(0); // hidden until the intro reaches it
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, (cell.x + cell.z) % 2 === 0 ? light : dark);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    settled.current = false;
  }, [cells, dummy, palette]);

  useFrame(({ clock }) => {
    const mesh = tiles.current;
    if (!mesh) return;
    const now = clock.getElapsedTime();
    const intro = now - timeline.introAt;
    const ripple = now - timeline.winAt;
    const animating = intro < introDuration(level) + 0.1 || ripple < RIPPLE_SECONDS + 1.5;
    if (!animating && settled.current) return;

    cells.forEach((cell, i) => {
      const scale = popScale(intro - introDelay(cell, level));
      const lift = rippleOffset(ripple - rippleDelay(cell, level.goal));
      dummy.position.set(cell.x, -TILE_HEIGHT / 2 + lift, cell.z);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    settled.current = !animating;
  });

  return (
    <group>
      <instancedMesh key={level.id} ref={tiles} args={[undefined, undefined, cells.length]} receiveShadow>
        <boxGeometry args={[TILE_SIZE, TILE_HEIGHT, TILE_SIZE]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <Goal level={level} open={isGoalOpen(level, shown)} />
      <Crumbles level={level} state={shown} />
      <Coins level={level} state={shown} />
      <ShiftingTiles level={level} />
      <Teleports level={level} />
      <Buttons level={level} />
      <Platforms level={level} />
    </group>
  );
}
