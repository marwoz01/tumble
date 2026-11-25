import type { LevelSource } from '../game/parser';

/** Mechanics a level can introduce; the difficulty curve restarts at an introduction. */
export type Mechanic = 'crumble' | 'coin';

export interface BundledLevel extends LevelSource {
  /** Set on the level that first teaches a mechanic (it should be easy). */
  readonly introduces?: Mechanic;
}

export interface LevelPack {
  readonly id: string;
  readonly name: string;
  readonly levels: readonly BundledLevel[];
}

/**
 * Legend: '.' empty, '#' floor, 'S' start, 'G' goal, 'x' crumbling tile, 'c' coin.
 * minMoves is the solver's optimum; src/levels/__tests__/levels.test.ts keeps it honest.
 * Levels 1-3 teach the rules without text: roll, turn, keep aligned on a bridge.
 */
const BASICS: readonly BundledLevel[] = [
  {
    id: 'l01',
    minMoves: 2,
    rows: [
      '#####',
      '#S##G',
      '#####',
    ],
  },
  {
    id: 'l02',
    minMoves: 4,
    rows: [
      'S###',
      '####',
      '..####',
      '..#G##',
    ],
  },
  {
    id: 'l03',
    minMoves: 6,
    rows: [
      '###.....###',
      '#S########G',
      '###.....###',
    ],
  },
  {
    id: 'l04',
    minMoves: 9,
    rows: [
      'S###',
      '####',
      '.##',
      '.######',
      '.######',
      '...###',
      '....#G',
    ],
  },
  {
    id: 'l05',
    minMoves: 12,
    rows: [
      '########',
      '#S#..###',
      '###..#.#',
      '##....##',
      '#.#..###',
      '######G#',
    ],
  },
  {
    id: 'l06',
    minMoves: 15,
    rows: [
      '####',
      '#S########',
      '####....#',
      '........#',
      '..####..G',
      '..#..#####',
      '..####',
    ],
  },
  {
    id: 'l07',
    minMoves: 15,
    rows: [
      '###..####',
      '#S#..#..#',
      '######..##',
      '.#.###...#',
      '.#####...#',
      '.....###G#',
      '.....##',
    ],
  },
  {
    id: 'l08',
    minMoves: 16,
    rows: [
      '.#####',
      '.#S..#',
      '.##.###',
      '..##..#',
      '..#####.##',
      '.....##..#',
      '..##G####',
      '..#.###',
      '..####',
    ],
  },
  {
    id: 'l09',
    minMoves: 22,
    rows: [
      '##.#',
      '#S####',
      '###..#',
      '###.#.##',
      '.#..##.##',
      '.#.#####G',
      '.#####.#',
      '......###',
    ],
  },
  {
    id: 'l10',
    minMoves: 27,
    rows: [
      '..###',
      '...S#.####',
      '..###.##.#',
      '..##..##.#',
      '.####.####',
      '.#.######',
      '.#..##.###',
      '.####',
      '....###G',
    ],
  },
];

/** Pack 2: crumbling tiles (each can be crossed once) and coins that open the goal. */
const CRUMBLES_AND_COINS: readonly BundledLevel[] = [
  {
    id: 'l11',
    introduces: 'crumble',
    minMoves: 5,
    rows: [
      '###',
      '#S#xxx###',
      '###..##G#',
      '......###',
    ],
  },
  {
    id: 'l12',
    minMoves: 9,
    rows: [
      '#####',
      '#Sxx##',
      '##xx##',
      '..##xxG#',
      '..##xx##',
      '....#.##',
    ],
  },
  {
    id: 'l13',
    introduces: 'coin',
    minMoves: 5,
    rows: [
      '######',
      '#S##G#',
      '######',
      '###c##',
    ],
  },
  {
    id: 'l14',
    minMoves: 14,
    rows: [
      'c##',
      '####',
      '.#######',
      '.##S####',
      '.#######',
      '......###',
      '......G#c',
    ],
  },
  {
    id: 'l15',
    minMoves: 14,
    rows: [
      '###..###',
      '#S#xx#c#',
      '###..###',
      '.x....x',
      '.x....x',
      '###..###',
      'G##xx###',
      '###..###',
    ],
  },
  {
    id: 'l16',
    minMoves: 18,
    rows: [
      'c#.....###',
      '##xx#..#c#',
      '.#S#####x',
      '.G##..#x#',
      '...#xx###',
      '...#..###',
      '..###.###',
    ],
  },
];

export const LEVEL_PACKS: readonly LevelPack[] = [
  { id: 'basics', name: 'Pierwsze kroki', levels: BASICS },
  { id: 'crumbles-coins', name: 'Kruche pola i monety', levels: CRUMBLES_AND_COINS },
];

export const LEVEL_SOURCES: readonly BundledLevel[] = LEVEL_PACKS.flatMap((pack) => pack.levels);
