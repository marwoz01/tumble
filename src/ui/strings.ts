/** All user-facing text in one place (ready for translations later). */
export const STRINGS = {
  appTitle: 'Tumble',
  level: (n: number) => `Poziom ${n}`,
  moves: 'Ruchy',
  best: 'Minimum',
  restart: 'Od nowa',
  levels: 'Poziomy',
  coins: (collected: number, total: number) => `● ${collected}/${total}`,
  winTitle: 'Udało się!',
  winPerfect: 'Idealnie',
  winMoves: (moves: number, min: number) => `Ruchy: ${moves}  ·  minimum: ${min}`,
  next: 'Dalej',
  again: 'Jeszcze raz',
  allDone: 'To był ostatni poziom',
} as const;
