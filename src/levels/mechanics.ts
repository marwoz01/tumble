/** Mechanics a level can use on top of the basics (rolling, the goal, falling off). */
export type Mechanic = 'crumble' | 'coin' | 'teleport' | 'rhythm' | 'switch' | 'platform';

export const MECHANICS: readonly Mechanic[] = ['crumble', 'coin', 'teleport', 'rhythm', 'switch', 'platform'];

/** The board characters that mean a mechanic is on the board (see the legend in levels.ts). */
const MARKERS: Readonly<Record<Mechanic, RegExp>> = {
  crumble: /x/,
  coin: /c/,
  teleport: /T/,
  rhythm: /[ab]/,
  switch: /[O=+]/,
  platform: /[P-]/,
};

/** The mechanics a board uses, read from its ASCII rows. */
export function mechanicsOf(rows: readonly string[]): ReadonlySet<Mechanic> {
  const board = rows.join('');
  return new Set(MECHANICS.filter((mechanic) => MARKERS[mechanic].test(board)));
}
