// Run through scripts/ts-resolve.mjs (see package.json) so the TypeScript sources can be imported.
/**
 * Renders the biome pictures of the menus with the game's own renderer: three.js, lit like the game,
 * in a local Chromium (WebGL on SwiftShader). The scenes come from scripts/biomeArt.ts.
 *
 *   npm run art                      writes assets/biomes/*.png and their frames, assets/biomes/frames.json
 *   npm run art -- --sheet out.png   also writes every picture side by side on the menu background, to look them over
 *
 * Deterministic: the same scenes always give the same pictures.
 */
import { Buffer } from 'node:buffer';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

import { ISLAND_SHADOW, biomeArt } from './biomeArt';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'assets', 'biomes');
const THREE_BUILD = join(ROOT, 'node_modules', 'three', 'build');
const ORIGIN = 'http://tumble-art.local';
/** Rendered this many times larger, then scaled down: smooth edges. */
const SUPERSAMPLE = 2;

const PAGE = `<!doctype html>
<html>
<head><script type="importmap">{ "imports": { "three": "/three.module.js" } }</script></head>
<body style="margin:0;background:transparent">
<script type="module">
import * as THREE from 'three';

// The game's renderer settings (React Three Fiber's defaults, shadows="percentage").
const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.setPixelRatio(1);
gl.toneMapping = THREE.ACESFilmicToneMapping;
gl.outputColorSpace = THREE.SRGBColorSpace;
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFShadowMap;
gl.setClearColor(0x000000, 0);
const loader = new THREE.ObjectLoader();

function groundShadow(ctx, { x, y, rx, ry, opacity }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  fade.addColorStop(0, 'rgba(70, 52, 34, ' + opacity + ')');
  fade.addColorStop(0.55, 'rgba(70, 52, 34, ' + opacity * 0.55 + ')');
  fade.addColorStop(1, 'rgba(70, 52, 34, 0)');
  ctx.fillStyle = fade;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One picture as a PNG data URL. */
window.renderArt = (job) => {
  const out = document.createElement('canvas');
  out.width = job.width;
  out.height = job.height;
  const ctx = out.getContext('2d');
  if (job.shadow) groundShadow(ctx, job.shadow);
  if (job.model) {
    const scene = new THREE.Scene();
    scene.add(loader.parse(job.model));
    const target = new THREE.Vector3(...job.camera.target);

    // The game's lights (Lights.tsx): sky light plus a sun from the back left, with soft shadows.
    scene.add(new THREE.HemisphereLight(job.light.sky, job.light.ground, 1.6));
    const sun = new THREE.DirectionalLight(job.light.sun, 2.2);
    sun.position.set(target.x - 4, target.y + 12, target.z + 6);
    sun.target.position.copy(target);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = 4;
    const reach = job.light.reach;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 40 });
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun, sun.target);

    const { left, right, top, bottom, direction } = job.camera;
    const camera = new THREE.OrthographicCamera(left, right, top, bottom, 0.1, 100);
    camera.position.copy(target).addScaledVector(new THREE.Vector3(...direction).normalize(), 40);
    camera.lookAt(target);
    camera.updateProjectionMatrix();

    gl.setSize(job.width * ${SUPERSAMPLE}, job.height * ${SUPERSAMPLE}, false);
    gl.render(scene, camera);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(gl.domElement, 0, 0, job.width, job.height);
    scene.traverse((node) => {
      node.geometry?.dispose();
      node.material?.dispose();
    });
  }
  return out.toDataURL('image/png');
};

/** Every picture side by side on the menu background. */
window.contactSheet = async (pictures, columns) => {
  const images = await Promise.all(
    pictures.map((src) => new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.src = src;
    })),
  );
  const cell = 300;
  const rows = Math.ceil(images.length / columns);
  const sheet = document.createElement('canvas');
  sheet.width = columns * cell;
  sheet.height = rows * cell;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#efe7da';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  images.forEach((image, i) => {
    const k = Math.min(1, cell / Math.max(image.width, image.height));
    const w = image.width * k;
    const h = image.height * k;
    ctx.drawImage(image, (i % columns) * cell + (cell - w) / 2, Math.floor(i / columns) * cell + (cell - h) / 2, w, h);
  });
  return sheet.toDataURL('image/png');
};
window.artReady = true;
</script>
</body>
</html>`;

/** Any Chromium will do: the installed Chrome or Edge, else Playwright's own. WebGL runs on the CPU. */
async function launch() {
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch(channel ? { channel, args } : { args });
    } catch {
      // try the next one
    }
  }
  throw new Error('No Chromium found: install Chrome or run `npx playwright install chromium`.');
}

const sheetAt = process.argv.indexOf('--sheet');
const sheetFile = sheetAt >= 0 ? process.argv[sheetAt + 1] : undefined;

const art = biomeArt();
const jobs = [
  ...art.jobs,
  {
    file: ISLAND_SHADOW.file,
    model: null,
    width: ISLAND_SHADOW.width,
    height: ISLAND_SHADOW.height,
    shadow: {
      x: ISLAND_SHADOW.width / 2,
      y: ISLAND_SHADOW.height / 2,
      rx: ISLAND_SHADOW.width / 2 - 4,
      ry: ISLAND_SHADOW.height / 2 - 4,
      opacity: 0.2,
    },
  },
];

mkdirSync(OUT, { recursive: true });
const browser = await launch();
const page = await browser.newPage();
await page.route(`${ORIGIN}/**`, (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path === '/') return route.fulfill({ contentType: 'text/html', body: PAGE });
  if (path === '/three.module.js' || path === '/three.core.js') {
    return route.fulfill({ contentType: 'text/javascript', body: readFileSync(join(THREE_BUILD, path.slice(1))) });
  }
  return route.fulfill({ status: 404, body: '' });
});
page.on('pageerror', (error) => console.error('page error:', error.message));
await page.goto(`${ORIGIN}/`);
await page.waitForFunction(() => window.artReady === true);

const pictures = new Map();
for (const job of jobs) {
  const url = await page.evaluate((j) => window.renderArt(j), job);
  writeFileSync(join(OUT, job.file), Buffer.from(url.split(',')[1], 'base64'));
  pictures.set(job.file, url);
  console.log('wrote', join('assets', 'biomes', job.file), `${job.width}×${job.height}`);
}
// Sizes and anchors of the pictures, for the menus to line them up (src/ui/biomeArt.ts).
const frames = { ...art.frames, shadow: { width: ISLAND_SHADOW.width, height: ISLAND_SHADOW.height } };
writeFileSync(join(OUT, 'frames.json'), `${JSON.stringify(frames, null, 2)}\n`);
console.log('wrote', join('assets', 'biomes', 'frames.json'));
if (sheetFile) {
  // The islands in a row, then each biome's decorations in its column.
  const files = [...pictures.keys()];
  const islands = files.filter((file) => file.endsWith('-island.png'));
  const biomes = islands.map((file) => file.replace('-island.png', ''));
  const props = [0, 1, 2, 3].flatMap((n) => biomes.map((biome) => `${biome}-prop-${n}.png`)).filter((file) => pictures.has(file));
  const list = [...islands, ...props].map((file) => pictures.get(file));
  const url = await page.evaluate(([all]) => window.contactSheet(all, 7), [list]);
  writeFileSync(sheetFile, Buffer.from(url.split(',')[1], 'base64'));
  console.log('wrote', sheetFile);
}
await browser.close();
