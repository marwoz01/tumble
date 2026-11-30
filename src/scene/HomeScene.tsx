import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { BackSide, Color, Float32BufferAttribute, Quaternion, SphereGeometry, type Group, type Mesh } from 'three';

import type { BlockState, Direction } from '../game/types';
import { furthestOpenBiome, useProgressStore } from '../store/progressStore';
import { BiomeThemeProvider, useBiomeTheme } from './BiomeTheme';
import { themeOfBiome } from './biomeThemes';
import { createPose, easeRoll, restPose, rollMotion, rollPose } from './blockPose';
import { seedOf, squareFootprint } from './decorationLayout';
import { Decorations } from './Decorations';
import { Particles, burst, clearParticles } from './Particles';
import { Canvas, useFrame, useThree } from './r3f';
import { SkinLook } from './SkinLook';
import { skinById } from './skins';
import { Weather } from './Weather';
import { roll } from '../game/block';

/** The block's lap around the island: two rolls along each side of a 4 × 4 square. */
const LAP: readonly Direction[] = ['east', 'east', 'south', 'south', 'west', 'west', 'north', 'north'];
const ROLL_SECONDS = 0.45;
const PAUSE_SECONDS = 0.35;
const ISLAND = 4;
/** The island's decorations: always the same layout, in the biome's style. */
const ISLAND_FOOTPRINT = squareFootprint(ISLAND, seedOf('home'));
const WEATHER_BOX = { x0: -5, x1: 9, y0: -3, y1: 6, z0: -5, z1: 9 };
/** A few loose tiles floating around the island. */
const DRIFTERS = [
  { x: -2.2, y: -0.8, z: 1.2, phase: 0 },
  { x: 5.4, y: -0.4, z: 0.3, phase: 1.7 },
  { x: 4.6, y: -1.3, z: 4.6, phase: 3.1 },
  { x: -1.4, y: -1.6, z: 4.2, phase: 4.4 },
  { x: 1.2, y: 0.9, z: -2.3, phase: 2.3 },
];

/** A big inside-out sphere painted from the biome's sky down to its horizon, a little darker below. */
function Sky() {
  const { sky, palette } = useBiomeTheme();
  const [skyTop, skyHorizon] = sky;
  const ground = palette.groundLight;
  const geometry = useMemo(() => {
    const sphere = new SphereGeometry(60, 24, 16);
    const top = new Color(skyTop);
    const horizon = new Color(skyHorizon);
    const bottom = horizon.clone().lerp(new Color(ground), 0.45);
    const position = sphere.getAttribute('position');
    const colors: number[] = [];
    const color = new Color();
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i) / 60;
      if (y > 0) color.copy(horizon).lerp(top, Math.min(1, y * 1.6));
      else color.copy(horizon).lerp(bottom, Math.min(1, -y * 2));
      colors.push(color.r, color.g, color.b);
    }
    sphere.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return sphere;
  }, [skyTop, skyHorizon, ground]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial vertexColors side={BackSide} depthWrite={false} />
    </mesh>
  );
}

function Island() {
  const { palette } = useBiomeTheme();
  const island = useRef<Group>(null);
  const drifters = useRef<(Mesh | null)[]>([]);
  const block = useRef<Mesh>(null);
  const skin = skinById(useProgressStore((s) => s.skin));
  const getState = useThree((s) => s.get);
  const lap = useRef({ step: 0, elapsed: 0, state: { x: 0, z: 0, orientation: 'standing' } as BlockState });
  const turned = useRef(new Quaternion());
  const scratch = useMemo(() => ({ start: createPose(), pose: createPose() }), []);

  useEffect(() => {
    getState().camera.lookAt(1.5, -0.4, 1.5);
    clearParticles();
  }, [getState]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 20);
    const t = clock.getElapsedTime();
    if (island.current) island.current.position.y = Math.sin(t * 0.8) * 0.08;
    DRIFTERS.forEach((d, i) => {
      const node = drifters.current[i];
      if (!node) return;
      node.position.y = d.y + Math.sin(t * 0.9 + d.phase) * 0.25;
      node.rotation.y = t * 0.2 + d.phase;
    });

    // The block rolls its lap; it keeps its real rotation so patterned skins stay put.
    const node = block.current;
    if (!node) return;
    const current = lap.current;
    current.elapsed += delta;
    const direction = LAP[current.step % LAP.length] ?? 'east';
    restPose(current.state, scratch.start);
    scratch.start.quaternion.copy(turned.current);
    const motion = rollMotion(current.state, direction);
    const k = Math.min(1, current.elapsed / ROLL_SECONDS);
    rollPose(scratch.start, motion, easeRoll(k), scratch.pose);
    node.position.copy(scratch.pose.position);
    node.quaternion.copy(scratch.pose.quaternion);
    if (current.elapsed >= ROLL_SECONDS + PAUSE_SECONDS) {
      turned.current.copy(scratch.pose.quaternion);
      current.state = roll(current.state, direction);
      current.step += 1;
      current.elapsed = 0;
      const { x, z } = current.state;
      burst({
        x, y: 0.05, z, count: 5, colors: ['#efe5d4', '#e2d6c1'],
        speed: [0.5, 1.1], lift: [0.2, 0.6], size: [0.04, 0.08], life: 0.35, gravity: 2, spread: 0.6,
      });
    }
  });

  const tiles = [];
  for (let x = 0; x < ISLAND; x++) {
    for (let z = 0; z < ISLAND; z++) {
      const corner = (x === 0 || x === ISLAND - 1) && (z === 0 || z === ISLAND - 1);
      tiles.push(
        <mesh key={`${x},${z}`} position={[x, -0.15, z]} receiveShadow castShadow={corner}>
          <boxGeometry args={[0.94, 0.3, 0.94]} />
          <meshStandardMaterial color={(x + z) % 2 === 0 ? palette.tileLight : palette.tileDark} roughness={0.9} />
        </mesh>,
      );
    }
  }

  return (
    <>
      <group ref={island}>
        {tiles}
        <Decorations footprint={ISLAND_FOOTPRINT} />
        {/* Rocky underside, so the island floats. */}
        <mesh position={[1.5, -0.9, 1.5]} rotation={[Math.PI, Math.PI / 4, 0]}>
          <coneGeometry args={[2.6, 1.6, 4]} />
          <meshStandardMaterial color={palette.groundLight} roughness={1} flatShading />
        </mesh>
        <mesh key={skin.id} ref={block} castShadow>
          <boxGeometry args={[1, 2, 1]} />
          <SkinLook skin={skin} mesh={block} />
        </mesh>
      </group>
      {DRIFTERS.map((d, i) => (
        <mesh
          key={i}
          ref={(mesh) => {
            drifters.current[i] = mesh;
          }}
          position={[d.x, d.y, d.z]}
        >
          <boxGeometry args={[0.8, 0.24, 0.8]} />
          <meshStandardMaterial color={i % 2 === 0 ? palette.tileLight : palette.crumble} roughness={0.9} />
        </mesh>
      ))}
    </>
  );
}

function HomeLights() {
  const { palette } = useBiomeTheme();
  return (
    <>
      <hemisphereLight args={[palette.skyLight, palette.groundLight, 1.5]} />
      <directionalLight position={[5, 10, 4]} intensity={2.1} color={palette.sun} castShadow shadow-mapSize={[1024, 1024]} />
    </>
  );
}

/**
 * The live backdrop of the home screen: a floating island with the player's block rolling laps on it,
 * dressed as the biome the player has reached.
 */
export function HomeScene() {
  const theme = themeOfBiome(furthestOpenBiome(useProgressStore((s) => s.completed)));
  return (
    <Canvas style={StyleSheet.absoluteFill} shadows camera={{ position: [15, 11.5, 16.5], fov: 30 }}>
      <BiomeThemeProvider theme={theme}>
        <Sky />
        <HomeLights />
        <Island />
        <Weather box={WEATHER_BOX} />
        <Particles />
      </BiomeThemeProvider>
    </Canvas>
  );
}
