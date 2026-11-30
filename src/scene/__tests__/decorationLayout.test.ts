import { LEVELS } from '../../levels';
import { MAX_SMALL, MAX_TALL, layoutDecorations, levelFootprint, seedOf, squareFootprint } from '../decorationLayout';

const KINDS = { tall: 2, small: 2 };

describe('decoration layout', () => {
  it('is the same every time for the same level', () => {
    const level = LEVELS[20];
    if (!level) throw new Error('no level');
    expect(layoutDecorations(levelFootprint(level), KINDS)).toEqual(layoutDecorations(levelFootprint(level), KINDS));
  });

  it('differs between levels', () => {
    const [a, b] = [LEVELS[3], LEVELS[40]];
    if (!a || !b) throw new Error('no level');
    expect(layoutDecorations(levelFootprint(a), KINDS)).not.toEqual(layoutDecorations(levelFootprint(b), KINDS));
  });

  it.each(LEVELS.map((level) => [level.id, level] as const))('never stands on a tile or a track of %s', (_id, level) => {
    const footprint = levelFootprint(level);
    for (const p of layoutDecorations(footprint, KINDS)) {
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) expect(footprint.occupied(p.x + dx, p.z + dz)).toBe(false);
    }
  });

  it('puts tall decorations only where nothing of the board is behind them', () => {
    for (const level of LEVELS) {
      const footprint = levelFootprint(level);
      for (const p of layoutDecorations(footprint, KINDS).filter((d) => d.tall)) {
        for (let a = 0; a <= 3; a++) {
          for (let b = 0; b <= 3; b++) if (a > 0 || b > 0) expect(footprint.occupied(p.x - a, p.z - b)).toBe(false);
        }
      }
    }
  });

  it('stays within the width of the board on screen, so the camera shows it', () => {
    for (const level of LEVELS) {
      const footprint = levelFootprint(level);
      const across: number[] = [];
      for (let z = 0; z < level.depth; z++) for (let x = 0; x < level.width; x++) if (footprint.occupied(x, z)) across.push(x - z);
      for (const p of layoutDecorations(footprint, KINDS)) {
        expect(p.x - p.z).toBeGreaterThanOrEqual(Math.min(...across));
        expect(p.x - p.z).toBeLessThanOrEqual(Math.max(...across));
      }
    }
  });

  it('places some decorations around every level', () => {
    for (const level of LEVELS) expect(layoutDecorations(levelFootprint(level), KINDS).length).toBeGreaterThan(2);
  });

  it('stays within the budget and keeps decorations apart', () => {
    for (const level of LEVELS) {
      const placed = layoutDecorations(levelFootprint(level), KINDS);
      expect(placed.filter((p) => p.tall).length).toBeLessThanOrEqual(MAX_TALL);
      expect(placed.filter((p) => !p.tall).length).toBeLessThanOrEqual(MAX_SMALL);
      placed.forEach((p, i) => {
        for (const q of placed.slice(i + 1)) expect(Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z))).toBeGreaterThanOrEqual(2);
      });
    }
  });

  it('picks variants within the kinds there are', () => {
    for (const p of layoutDecorations(squareFootprint(4, seedOf('home')), { tall: 3, small: 1 })) {
      expect(p.variant).toBeLessThan(p.tall ? 3 : 1);
    }
  });
});
