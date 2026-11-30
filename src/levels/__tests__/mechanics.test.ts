import { MECHANICS, mechanicsOf } from '../mechanics';

describe('mechanicsOf', () => {
  it('finds nothing on a board with only floor, start and goal', () => {
    expect(mechanicsOf(['S##', '.#G']).size).toBe(0);
  });

  it.each([
    ['crumble', ['S#x', '##G']],
    ['coin', ['S#c', '##G']],
    ['teleport', ['S#T', 'T#G']],
    ['rhythm', ['Sab', '##G']],
    ['switch', ['SO=', '#+G']],
    ['platform', ['SP-', '##G']],
  ] as const)('recognises %s', (mechanic, rows) => {
    expect([...mechanicsOf(rows)]).toEqual([mechanic]);
  });

  it('finds every mechanic on a board that mixes them, in a fixed order', () => {
    expect([...mechanicsOf(['SxcT', 'TaO=', 'P-#G'])]).toEqual(MECHANICS);
  });
});
