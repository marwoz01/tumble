import { parseLevel } from '../../game/parser';
import { initialState, step } from '../../game/rules';
import { analyze } from '../../game/solver';
import { LEVEL_PACKS, LEVEL_SOURCES, type Mechanic } from '../levels';

describe('bundled levels', () => {
  it('have unique ids', () => {
    expect(new Set(LEVEL_SOURCES.map((l) => l.id)).size).toBe(LEVEL_SOURCES.length);
  });

  describe.each(LEVEL_SOURCES.map((source) => [source.id, source] as const))('%s', (_id, source) => {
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

  it.each(LEVEL_PACKS.map((pack) => [pack.id, pack] as const))(
    'difficulty never decreases within pack %s, except where a new mechanic is introduced',
    (_id, pack) => {
      pack.levels.forEach((level, i) => {
        const previous = pack.levels[i - 1];
        if (previous && !level.introduces) expect(level.minMoves).toBeGreaterThanOrEqual(previous.minMoves);
      });
    },
  );

  it('tutorial levels are short: the first three and every introduction', () => {
    const tutorials = [...LEVEL_SOURCES.slice(0, 3), ...LEVEL_SOURCES.filter((l) => l.introduces)];
    for (const level of tutorials) expect(level.minMoves).toBeLessThanOrEqual(6);
  });

  it('no mechanic appears before the level that introduces it', () => {
    const markers: Readonly<Record<Mechanic, RegExp>> = {
      crumble: /x/,
      coin: /c/,
      teleport: /T/,
      rhythm: /[ab]/,
      switch: /[O=+]/,
      platform: /[P-]/,
    };
    const uses = (rows: readonly string[]): Mechanic[] =>
      (Object.keys(markers) as Mechanic[]).filter((mechanic) => markers[mechanic].test(rows.join('')));
    const introduced = new Set<Mechanic>();
    for (const level of LEVEL_SOURCES) {
      if (level.introduces) introduced.add(level.introduces);
      for (const mechanic of uses(level.rows)) expect(introduced).toContain(mechanic);
    }
  });
});
