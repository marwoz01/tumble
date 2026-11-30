import type { LevelSource } from '../game/parser';
import type { Localized } from '../i18n/language';

/** Mechanics a level can introduce; the difficulty curve restarts at an introduction. */
export type Mechanic = 'crumble' | 'coin' | 'teleport' | 'rhythm' | 'switch' | 'platform';

export interface BundledLevel extends LevelSource {
  /** Set on the level that first teaches a mechanic (it should be easy). */
  readonly introduces?: Mechanic;
}

export interface LevelPack {
  readonly id: string;
  readonly name: Localized;
  readonly levels: readonly BundledLevel[];
}

/**
 * Legend: '.' empty, '#' floor, 'S' start, 'G' goal, 'x' crumbling tile, 'c' coin,
 * 'T' teleport pair, 'a'/'b' rhythm tiles (solid on even/odd turns), 'O' button, '+'/'=' bridges (start solid/open),
 * 'P' platform at one end of its '-' track.
 * Levels after the introductions were made with the generator (`npm run generate`) and picked by hand.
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
  {
    id: 'l17',
    minMoves: 20,
    rows: [
      '.#####',
      '.##x####',
      '.##S.G#x',
      '.##...c##',
      '###x..###',
      '####',
      '.###',
    ],
  },
  {
    id: 'l18',
    minMoves: 22,
    rows: [
      '...###',
      '##x#Gx',
      'c.#x###',
      '#######',
      '#.###.x#',
      '#.######',
      'c.###S#',
    ],
  },
  {
    id: 'l19',
    minMoves: 24,
    rows: [
      '..##..###',
      '.x#x.####',
      '##G#.####',
      '.#####.x#',
      '..xS##.c',
      '..x###',
    ],
  },
  {
    id: 'l20',
    minMoves: 27,
    rows: [
      '###..#x',
      '########',
      'x####.xx',
      'c#.G####',
      '##.##.#c',
      '...S##x',
      '...###x',
    ],
  },
];

/** Pack 3: a pair of teleports links parts of the board. */
const TELEPORTS: readonly BundledLevel[] = [
  {
    id: 'l21',
    introduces: 'teleport',
    minMoves: 4,
    rows: [
      '###',
      '#S##T',
      '###',
      '',
      '....T##G#',
      '.....###',
    ],
  },
  {
    id: 'l22',
    minMoves: 10,
    rows: [
      '.....##',
      '#GT..##.#',
      '####.S###',
      '.##..##T#',
      '.###.###',
      '..###',
    ],
  },
  {
    id: 'l23',
    minMoves: 12,
    rows: [
      '.###..##',
      '...######',
      '#ST#.####',
      '#.######T',
      '#####.#',
      '....G',
    ],
  },
  {
    id: 'l24',
    minMoves: 14,
    rows: [
      '.....###',
      '#S#..###',
      '###.##T#',
      '###..G##',
      '.##..##',
      '.#T..#',
    ],
  },
  {
    id: 'l25',
    minMoves: 17,
    rows: [
      '###G...#',
      'T###..##',
      '###...#T',
      '......###',
      '..#...###',
      '..#...###',
      '.S######',
    ],
  },
  {
    id: 'l26',
    minMoves: 19,
    rows: [
      '........#',
      '######x##',
      'x...##T##',
      '#.####.#G',
      '..###..##',
      '...###TS',
    ],
  },
  {
    id: 'l27',
    minMoves: 22,
    rows: [
      '.#...###',
      '###G.###',
      '.#xT.###',
      '.#..####',
      'c#T#####',
      '...##',
      '.#x#S',
    ],
  },
  {
    id: 'l28',
    minMoves: 26,
    rows: [
      'G######',
      '##T####',
      'T#...##',
      '...x###',
      '...######',
      '...cS..#x',
    ],
  },
];

/** Pack 4: rhythm tiles, solid every other move – arrive on the right beat. */
const RHYTHM: readonly BundledLevel[] = [
  {
    id: 'l29',
    introduces: 'rhythm',
    minMoves: 6,
    rows: [
      '###b###',
      'S##b##G',
      '###b###',
    ],
  },
  {
    id: 'l30',
    minMoves: 10,
    rows: [
      '.....##',
      '..#.####',
      '..b.a###',
      '.#####.G',
      '..###b',
      '####S#',
      '..#####',
    ],
  },
  {
    id: 'l31',
    minMoves: 12,
    rows: [
      '.....S',
      '....###',
      '#..#####',
      '#....###',
      '###a##b',
      'G#####',
      '.a####b',
    ],
  },
  {
    id: 'l32',
    minMoves: 14,
    rows: [
      '...#.#',
      '...##S#',
      'ab.####a',
      '#######a',
      '#G#',
      'b##',
    ],
  },
  {
    id: 'l33',
    minMoves: 17,
    rows: [
      '...####a',
      '..b#####',
      '...#a##b',
      '...##.##',
      '.b#######',
      '#####G##',
      '.Sb...#',
    ],
  },
  {
    id: 'l34',
    minMoves: 19,
    rows: [
      '...##.#',
      '#bb##.#',
      '#######',
      '#a.####',
      '#G.#a#',
      '###S#aa',
      '###.#a',
    ],
  },
  {
    id: 'l35',
    minMoves: 22,
    rows: [
      '..##G#a',
      '..a#b#a',
      '.....###',
      '###..b#S',
      '####aa##',
      '#######b',
      '...#',
    ],
  },
  {
    id: 'l36',
    minMoves: 26,
    rows: [
      '..G',
      'b##.baa',
      'a#b.##a#',
      '.##.####',
      'S#######',
      '.##a..#b',
      '.###',
    ],
  },
];

/** Pack 5: a button flips every bridge – open ones close, closed ones open. */
const SWITCHES: readonly BundledLevel[] = [
  {
    id: 'l37',
    introduces: 'switch',
    minMoves: 6,
    rows: [
      '##O.###',
      'S##=##G',
      '###.###',
    ],
  },
  {
    id: 'l38',
    minMoves: 10,
    rows: [
      '....###',
      '###.#G#',
      'S##O###',
      '###..+#',
      '.#+',
    ],
  },
  {
    id: 'l39',
    minMoves: 12,
    rows: [
      '##S##',
      '##.##',
      '...##=##',
      '...###G#',
      '.###O##+',
      '...#',
    ],
  },
  {
    id: 'l40',
    minMoves: 14,
    rows: [
      '..S##',
      '...##',
      '...O####',
      '..###+##',
      '###.###',
      '.######',
      '###G==#',
    ],
  },
  {
    id: 'l41',
    minMoves: 17,
    rows: [
      '...#.#',
      '.##=.#',
      '######',
      '###O#..G',
      '###...+#',
      '.##S####',
      '.....#=#',
    ],
  },
  {
    id: 'l42',
    minMoves: 19,
    rows: [
      '.#S=###',
      '=######',
      '###=#O#',
      'G###',
      '=###',
    ],
  },
  {
    id: 'l43',
    minMoves: 22,
    rows: [
      '..+#O##',
      '..#####',
      '..###.#',
      '+#+.#.S#',
      '.##+..##',
      '.##G',
      '..##',
    ],
  },
  {
    id: 'l44',
    minMoves: 26,
    rows: [
      '..+##...#',
      '.###=#G##',
      '+###S#..O',
      '###.=#..#',
      '=##.##..#',
      '....#####',
    ],
  },
];

/** Pack 6: platforms carry a block standing on them to the other end of their track. */
const PLATFORMS: readonly BundledLevel[] = [
  {
    id: 'l53',
    introduces: 'platform',
    minMoves: 5,
    rows: [
      '####....####',
      '#S##P---####',
      '####....##G#',
    ],
  },
  {
    id: 'l54',
    minMoves: 10,
    rows: [
      '.#####',
      '..##G##',
      '#..#P##',
      '#..#-##',
      '####-#',
      '.##S##',
      '...###',
    ],
  },
  {
    id: 'l55',
    minMoves: 12,
    rows: [
      '.###P###',
      '##.#-.##',
      '##.#-###',
      '####-#G##',
      '.S##.###',
      '..#...#',
    ],
  },
  {
    id: 'l56',
    minMoves: 14,
    rows: [
      '......##',
      '##.#####',
      '##S#.##G',
      '##.##P--',
      '########',
      '..######',
      '.#######',
    ],
  },
  {
    id: 'l57',
    minMoves: 17,
    rows: [
      '.....#G',
      '.....####',
      '.##P---#',
      '########',
      '##P--###',
      '....####',
      '....#S#',
    ],
  },
  {
    id: 'l58',
    minMoves: 19,
    rows: [
      '..##',
      '##S#P##',
      '####-#P',
      '####-#-',
      '.##.-#-',
      '.###-#G',
      '.######',
    ],
  },
  {
    id: 'l59',
    minMoves: 22,
    rows: [
      '####P###',
      '##Gx-####',
      '##.#-.x##',
      '###.-####',
      'S###-###',
      '....####',
      '..##P--',
    ],
  },
  {
    id: 'l60',
    minMoves: 26,
    rows: [
      '..x#..#',
      'c####P##',
      '.###.-###',
      '.x###-###',
      '.##.#####',
      '.#..P---#',
      '....G##S#',
    ],
  },
];

/** Pack 7: everything together. */
const MIXED: readonly BundledLevel[] = [
  {
    id: 'l45',
    minMoves: 22,
    rows: [
      '+##..+##',
      '#O###GT',
      '#####',
      '',
      '......##',
      '.T######',
      '....##S#',
    ],
  },
  {
    id: 'l46',
    minMoves: 24,
    rows: [
      'b######',
      '###x####',
      '####..##',
      '.###..#',
      '.a#S.##',
      '##...##bG',
      'a#...x##',
    ],
  },
  {
    id: 'l47',
    minMoves: 26,
    rows: [
      '........GT',
      '.#####..##',
      '#######b#a',
      '###..##..b',
      'S..##T#',
      '.#######',
      '.....###',
    ],
  },
  {
    id: 'l48',
    minMoves: 28,
    rows: [
      '.O###',
      '###.##.c',
      '=#Gc#####',
      '.##.##=#',
      '.#######',
      '####..=',
      '.##',
      '.##S',
    ],
  },
  {
    id: 'l49',
    minMoves: 30,
    rows: [
      '......c#',
      '.##...##',
      '.##..###',
      '.##T.###',
      '#.###x###',
      'G###...##',
      '##x....##',
      '##S....Tx#',
    ],
  },
  {
    id: 'l50',
    minMoves: 33,
    rows: [
      '.#....S###',
      '.#.+###',
      'aO####b',
      '##.#a##b',
      '...##.####',
      '..####.###',
      '..##....##',
      '..=##G',
    ],
  },
  {
    id: 'l51',
    minMoves: 36,
    rows: [
      '......#',
      '##....O',
      '#=#..###',
      '####x##G.#',
      '##.##.#..#',
      '.#..T.#.##',
      '.###x.##S#',
      '.###==T###',
    ],
  },
  {
    id: 'l52',
    minMoves: 40,
    rows: [
      '...####',
      '...###a',
      '#.G#.#S#',
      '#.##..#c',
      '#cb#..##a',
      '.b###aT',
      '..#####',
      '.....#T#',
    ],
  },
];

export const LEVEL_PACKS: readonly LevelPack[] = [
  { id: 'basics', name: { pl: 'Pierwsze kroki', en: 'First steps' }, levels: BASICS },
  { id: 'crumbles-coins', name: { pl: 'Kruche pola i monety', en: 'Crumbles and coins' }, levels: CRUMBLES_AND_COINS },
  { id: 'teleports', name: { pl: 'Teleporty', en: 'Teleports' }, levels: TELEPORTS },
  { id: 'rhythm', name: { pl: 'Rytm', en: 'Rhythm' }, levels: RHYTHM },
  { id: 'switches', name: { pl: 'Przyciski i mosty', en: 'Buttons and bridges' }, levels: SWITCHES },
  { id: 'platforms', name: { pl: 'Platformy', en: 'Platforms' }, levels: PLATFORMS },
  { id: 'mixed', name: { pl: 'Wszystko naraz', en: 'All together' }, levels: MIXED },
];

export const LEVEL_SOURCES: readonly BundledLevel[] = LEVEL_PACKS.flatMap((pack) => pack.levels);
