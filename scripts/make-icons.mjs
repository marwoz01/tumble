// Draws the app icon and its variants from one tiny isometric scene, renders them with a local Chromium.
//   node scripts/make-icons.mjs
// Writes assets/icon.png, splash-icon.png, favicon.png, android-icon-*.png and store/feature-graphic.png.
// Deterministic: the same script always writes the same pictures.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = join(import.meta.dirname, '..');
const ASSETS = join(ROOT, 'assets');
const STORE = join(ROOT, 'store');

// Game palette (src/scene/theme.ts, src/ui/theme.ts).
const C = {
  tileLight: '#ddd0b9',
  tileDark: '#d2c4ab',
  rock: '#b49a7c',
  goal: '#2e2723',
  block: '#d4573c',
  ink: '#2e2723',
  skyTop: '#7fd0c4',
  skyBottom: '#3f9e93',
};

// ---------- a tiny isometric renderer (z up, camera looking from +x +y +z) ----------

const norm = ([x, y, z]) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const VIEW = norm([1, 1, 1.05]);
const RIGHT = norm([-1, 1, 0]);
const UP = norm(cross(RIGHT, VIEW).map((v) => -v));
const TO_LIGHT = norm([-0.15, 0.5, 1]);

const project = (p) => [dot(p, RIGHT), -dot(p, UP)];

function shade(hex, n) {
  const k = 0.58 + 0.5 * Math.max(0, dot(n, TO_LIGHT));
  const v = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.round(Math.min(255, ((v >> s) & 255) * k));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/** Visible faces of a polyhedron given as quads/triangles (counter-clockwise seen from outside). */
function faces(polys, color) {
  const out = [];
  for (const pts of polys) {
    const n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    if (dot(n, VIEW) <= 1e-6) continue;
    out.push({ pts, fill: shade(color, n) });
  }
  return out;
}

/** Axis-aligned box corners, optionally transformed. */
function box([x0, y0, z0], [x1, y1, z1], transform = (p) => p) {
  const c = (x, y, z) => transform([x, y, z]);
  const p = [c(x0, y0, z0), c(x1, y0, z0), c(x1, y1, z0), c(x0, y1, z0), c(x0, y0, z1), c(x1, y0, z1), c(x1, y1, z1), c(x0, y1, z1)];
  return {
    corners: p,
    polys: [
      [p[4], p[5], p[6], p[7]], // top
      [p[3], p[2], p[1], p[0]], // bottom
      [p[1], p[2], p[6], p[5]], // +x
      [p[0], p[4], p[7], p[3]], // -x
      [p[2], p[3], p[7], p[6]], // +y
      [p[0], p[1], p[5], p[4]], // -y
    ],
  };
}

function hull(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const p of list) {
      while (h.length >= 2 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
      h.push(p);
    }
    h.pop();
    return h;
  };
  return [...half(pts), ...half([...pts].reverse())];
}

// ---------- the scene: a floating 3×3 island, the goal, the block mid-tumble ----------

const TILT = (20 * Math.PI) / 180;
/** The block stood on the middle tile and is tipping over its +x bottom edge. */
const tumble = ([x, y, z]) => {
  const qx = x - 1.5;
  return [1.5 + qx * Math.cos(TILT) + z * Math.sin(TILT), y, -qx * Math.sin(TILT) + z * Math.cos(TILT)];
};

function scene() {
  const layers = [];
  // Rocky underside: an upside-down square pyramid.
  const apex = [1, 1, -2.1];
  const b = [[-0.45, -0.45, -0.3], [2.45, -0.45, -0.3], [2.45, 2.45, -0.3], [-0.45, 2.45, -0.3]];
  layers.push(...faces([[b[1], b[0], apex], [b[2], b[1], apex], [b[3], b[2], apex], [b[0], b[3], apex]], C.rock));

  const tiles = [];
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) tiles.push([x, y]);
  tiles.sort((a, b2) => a[0] + a[1] - (b2[0] + b2[1]));
  for (const [x, y] of tiles) {
    const color = (x + y) % 2 === 0 ? C.tileLight : C.tileDark;
    layers.push(...faces(box([x - 0.47, y - 0.47, -0.3], [x + 0.47, y + 0.47, 0]).polys, color));
    if (x === 2 && y === 0) {
      const g = 0.34;
      layers.push({ pts: [[x - g, y - g, 0], [x + g, y - g, 0], [x + g, y + g, 0], [x - g, y + g, 0]], fill: C.goal, kind: 'hole' });
    }
  }

  const block = box([0.5, 0.5, 0], [1.5, 1.5, 2], tumble);
  // Shadow of the block on the island top, cast along the light.
  const L = TO_LIGHT;
  const flat = block.corners.map(([x, y, z]) => [x - (L[0] / L[2]) * z, y - (L[1] / L[2]) * z]);
  const shadow = hull(flat).map(([x, y]) => [Math.max(-0.47, Math.min(2.47, x)), Math.max(-0.47, Math.min(2.47, y)), 0]);
  layers.push({ pts: shadow, fill: 'rgba(46,39,35,0.28)', kind: 'shadow' });
  layers.push(...faces(block.polys, C.block));
  return layers;
}

/** SVG polygons of the scene, fitted into a `size`-wide square centred at (cx, cy). */
function sceneSvg(cx, cy, size, { mono = false } = {}) {
  const layers = scene();
  const all = layers.flatMap((l) => l.pts.map(project));
  const minX = Math.min(...all.map((p) => p[0]));
  const maxX = Math.max(...all.map((p) => p[0]));
  const minY = Math.min(...all.map((p) => p[1]));
  const maxY = Math.max(...all.map((p) => p[1]));
  const k = size / Math.max(maxX - minX, maxY - minY);
  const ox = cx - ((minX + maxX) / 2) * k;
  const oy = cy - ((minY + maxY) / 2) * k;
  return layers
    .filter(({ kind }) => !(mono && kind === 'shadow'))
    .map(({ pts, fill, kind }) => {
      const d = pts.map((p) => project(p).map((v, i) => (v * k + (i === 0 ? ox : oy)).toFixed(2)).join(',')).join(' ');
      // Monochrome: a white silhouette with the edges and the goal cut out.
      if (mono) {
        return `<polygon points="${d}" fill="${kind === 'hole' ? 'black' : 'white'}" stroke="black" stroke-width="${(size / 90).toFixed(2)}" stroke-linejoin="round"/>`;
      }
      return `<polygon points="${d}" fill="${fill}" stroke="${fill}" stroke-width="1" stroke-linejoin="round"/>`;
    })
    .join('');
}

const sky = (w, h) => `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.skyTop}"/><stop offset="1" stop-color="${C.skyBottom}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.42" r="0.55">
      <stop offset="0" stop-color="#fff6ea" stop-opacity="0.55"/><stop offset="1" stop-color="#fff6ea" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>
  <rect width="${w}" height="${h}" fill="url(#glow)"/>`;

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

const PICTURES = [
  // iOS / store icon: opaque, the scene a little above centre.
  { file: join(ASSETS, 'icon.png'), w: 1024, h: 1024, body: sky(1024, 1024) + sceneSvg(512, 520, 760) },
  { file: join(ASSETS, 'favicon.png'), w: 48, h: 48, body: sky(48, 48) + sceneSvg(24, 24.5, 40) },
  // Splash: the scene alone on the app background (set in app.json).
  { file: join(ASSETS, 'splash-icon.png'), w: 1024, h: 1024, transparent: true, body: sceneSvg(512, 512, 960) },
  // Android adaptive icon: the launcher crops to a circle of ~61% of the layer, so the scene stays inside it.
  { file: join(ASSETS, 'android-icon-background.png'), w: 1024, h: 1024, body: sky(1024, 1024) },
  { file: join(ASSETS, 'android-icon-foreground.png'), w: 1024, h: 1024, transparent: true, body: sceneSvg(512, 520, 560) },
  {
    file: join(ASSETS, 'android-icon-monochrome.png'),
    w: 1024,
    h: 1024,
    transparent: true,
    body: `<defs><mask id="m">${sceneSvg(512, 520, 560, { mono: true })}</mask></defs><rect width="1024" height="1024" fill="white" mask="url(#m)"/>`,
  },
  // Google Play feature graphic.
  {
    file: join(STORE, 'feature-graphic.png'),
    w: 1024,
    h: 500,
    body:
      sky(1024, 500) +
      sceneSvg(300, 250, 400) +
      `<text x="740" y="292" text-anchor="middle" font-family="system-ui, 'Segoe UI', sans-serif" font-weight="900" font-size="124" fill="${C.ink}" opacity="0.22" transform="translate(0,8)">Tumble</text>` +
      `<text x="740" y="292" text-anchor="middle" font-family="system-ui, 'Segoe UI', sans-serif" font-weight="900" font-size="124" fill="#fffaf2">Tumble</text>`,
  },
];

mkdirSync(STORE, { recursive: true });
/** Any Chromium will do: the installed Chrome or Edge, else Playwright's own. */
async function launch() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch(channel ? { channel } : {});
    } catch {
      // try the next one
    }
  }
  throw new Error('No Chromium found: install Chrome or run `npx playwright install chromium`.');
}

const browser = await launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const { file, w, h, body, transparent = false } of PICTURES) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg(w, h, body)}</body></html>`);
  await page.screenshot({ path: file, omitBackground: transparent, clip: { x: 0, y: 0, width: w, height: h } });
  console.log('wrote', file);
}
await browser.close();
