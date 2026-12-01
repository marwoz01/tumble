import { parseLevel, type LevelSource } from '../../game/parser';
import { initialState, step } from '../../game/rules';
import { analyze } from '../../game/solver';
import { BIOMES, ROLE_PATTERN, levelDifficulty, type Biome, type LevelRole } from '../biomes';
import { BIOME_SECTIONS, LEVELS, LEVEL_SOURCES, biomeIndexOfLevel } from '../index';
import { BOARDS } from '../levels';
import { mechanicsOf, type Mechanic } from '../mechanics';

const board = (id: string): LevelSource => {
  const source = BOARDS.get(id);
  if (!source) throw new Error(`unknown level ${id}`);
  return source;
};

/** The biome's levels with their roles. */
const roled = (biome: Biome) =>
  biome.levelIds.map((id, i) => ({ source: board(id), role: ROLE_PATTERN[i] as LevelRole }));

/** Mechanics introduced by biomes before `index`. */
const olderMechanics = (index: number): Set<Mechanic> =>
  new Set(BIOMES.slice(0, index).flatMap((biome) => (biome.mechanic ? [biome.mechanic] : [])));

describe('every board', () => {
  it('has a unique id', () => {
    const all = [...BOARDS.values()];
    expect(new Set(all.map((l) => l.id)).size).toBe(all.length);
  });

  describe.each([...BOARDS.values()].map((source) => [source.id, source] as const))('%s', (_id, source) => {
    const parsed = parseLevel(source);

    it('parses without errors', () => {
      expect(parsed.ok ? [] : parsed.errors).toEqual([]);
    });

    it('is solvable and minMoves matches the solver', () => {
      if (!parsed.ok) throw new Error('level does not parse');
      const { path } = analyze(parsed.level);
      expect(path).not.toBeNull();
      expect(path?.length).toBe(source.minMoves);
    });

    it('the solution replays to a win without falling', () => {
      if (!parsed.ok) throw new Error('level does not parse');
      const level = parsed.level;
      let state = initialState(level);
      const outcomes = (analyze(level).path ?? []).map((direction) => {
        const result = step(level, state, direction);
        state = result.state;
        return result.outcome;
      });
      expect(outcomes.at(-1)).toBe('won');
      expect(outcomes.filter((o) => o === 'fell')).toHaveLength(0);
    });
  });
});

describe('biomes', () => {
  it('are the seven biomes in order, ten levels each, seventy levels in all', () => {
    expect(BIOMES.map((b) => b.id)).toEqual(['meadow', 'winter', 'desert', 'jungle', 'lagoon', 'volcano', 'space']);
    expect(BIOMES.map((b) => b.mechanic)).toEqual([null, 'crumble', 'coin', 'switch', 'platform', 'rhythm', 'teleport']);
    for (const biome of BIOMES) expect(biome.levelIds).toHaveLength(ROLE_PATTERN.length);
    expect(LEVELS).toHaveLength(70);
    expect(new Set(LEVEL_SOURCES.map((l) => l.id)).size).toBe(70);
  });

  it('have names in Polish and English', () => {
    for (const biome of BIOMES) {
      expect(biome.name.pl.length).toBeGreaterThan(0);
      expect(biome.name.en.length).toBeGreaterThan(0);
    }
  });

  it('map every level to its biome', () => {
    expect(BIOME_SECTIONS.map((s) => s.levelIndices.length)).toEqual(BIOMES.map(() => 10));
    expect(biomeIndexOfLevel(0)).toBe(0);
    expect(biomeIndexOfLevel(10)).toBe(1);
    expect(biomeIndexOfLevel(69)).toBe(6);
  });

  it('no mechanic appears before the biome that introduces it', () => {
    BIOMES.forEach((biome, index) => {
      const allowed = olderMechanics(index + 1);
      for (const id of biome.levelIds) {
        for (const mechanic of mechanicsOf(board(id).rows)) expect([id, allowed.has(mechanic)]).toEqual([id, true]);
      }
    });
  });

  it('every mechanic keeps coming back: it is missing from no two biomes in a row after its introduction', () => {
    BIOMES.forEach((biome, index) => {
      const mechanic = biome.mechanic;
      if (!mechanic) return;
      const uses = BIOMES.map((b) => b.levelIds.some((id) => mechanicsOf(board(id).rows).has(mechanic)));
      for (let later = index + 1; later + 1 < BIOMES.length; later++) {
        expect([mechanic, later, uses[later] || uses[later + 1]]).toEqual([mechanic, later, true]);
      }
    });
  });

  describe.each(BIOMES.map((biome, index) => [biome.id, biome, index] as const))('%s', (_id, biome, index) => {
    const levels = roled(biome);
    const own = biome.mechanic;
    const older = olderMechanics(index);

    it('introductions are short and teach the biome mechanic', () => {
      for (const { source } of levels.filter((l) => l.role === 'intro')) {
        expect([source.id, source.minMoves <= 6]).toEqual([source.id, true]);
        if (own) expect([source.id, mechanicsOf(source.rows).has(own)]).toEqual([source.id, true]);
      }
    });

    it('solo levels use the biome mechanic and nothing older', () => {
      for (const { source } of levels.filter((l) => l.role === 'solo')) {
        const used = [...mechanicsOf(source.rows)];
        expect([source.id, used]).toEqual([source.id, own ? [own] : []]);
      }
    });

    it('breathers leave the biome mechanic out', () => {
      for (const { source } of levels.filter((l) => l.role === 'breather')) {
        if (own) expect([source.id, mechanicsOf(source.rows).has(own)]).toEqual([source.id, false]);
      }
    });

    it('combos mix the biome mechanic with an older one (when there is one)', () => {
      for (const { source } of levels.filter((l) => l.role === 'combo')) {
        const used = mechanicsOf(source.rows);
        if (own) expect([source.id, used.has(own)]).toEqual([source.id, true]);
        if (older.size > 0) expect([source.id, [...used].some((m) => older.has(m))]).toEqual([source.id, true]);
      }
    });

    it('the finale is the hardest level and uses the biome mechanic', () => {
      const finale = levels.at(-1);
      if (!finale) throw new Error('empty biome');
      expect(finale.role).toBe('finale');
      for (const { source } of levels.slice(0, -1)) expect(source.minMoves).toBeLessThan(finale.source.minMoves);
      if (own) expect(mechanicsOf(finale.source.rows).has(own)).toBe(true);
    });

    it('levels of the same role never get easier', () => {
      levels.forEach(({ source, role }, i) => {
        const previous = levels[i - 1];
        if (previous && previous.role === role) {
          expect([source.id, source.minMoves >= previous.source.minMoves]).toEqual([source.id, true]);
        }
      });
    });
  });
});

describe('the climb', () => {
  const tiles = (id: string) => board(id).rows.join('').replace(/\./g, '').length;
  const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

  it('boards grow: the last four levels of each biome are bigger on average than those of the biome before', () => {
    const late = BIOMES.map((biome) => mean(biome.levelIds.slice(-4).map(tiles)));
    late.forEach((size, i) => {
      const previous = late[i - 1];
      if (previous !== undefined) expect([BIOMES[i]?.id, size > previous]).toEqual([BIOMES[i]?.id, true]);
    });
  });

  it('every biome has hard levels and a super hard finale (the first biome: only a hard finale)', () => {
    BIOMES.forEach((biome, b) => {
      const marks = biome.levelIds.map((_, position) => levelDifficulty(b, position));
      expect(marks.at(-1)).toBe(b === 0 ? 'hard' : 'superHard');
      if (b > 0) expect(marks.filter((mark) => mark === 'hard').length).toBeGreaterThanOrEqual(2);
    });
  });

  it('a hard or super hard level is a step up from the level before it', () => {
    BIOMES.forEach((biome, b) => {
      biome.levelIds.forEach((id, position) => {
        const before = biome.levelIds[position - 1];
        if (levelDifficulty(b, position) === 'normal' || before === undefined) return;
        expect([id, board(id).minMoves > board(before).minMoves]).toEqual([id, true]);
      });
    });
  });
});
