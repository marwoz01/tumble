import type { LevelSource } from '../game/parser';

/**
 * Every bundled board, by the group it was made for. Which levels are played, in which biome and order,
 * is decided in biomes.ts; boards no biome uses stay here as spares.
 *
 * Legend: '.' empty, '#' floor, 'S' start, 'G' goal, 'x' crumbling tile, 'c' coin,
 * 'T' teleport pair, 'a'/'b' rhythm tiles (solid on even/odd turns), 'O' button, '+'/'=' bridges (start solid/open),
 * 'P' platform at one end of its '-' track.
 * Most levels were made with the generator (`npm run generate`) and picked by hand.
 * minMoves is the solver's optimum; src/levels/__tests__/levels.test.ts keeps it honest.
 * Levels 1-3 teach the rules without text: roll, turn, keep aligned on a bridge.
 */
const BASICS: readonly LevelSource[] = [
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
const CRUMBLES_AND_COINS: readonly LevelSource[] = [
  {
    id: 'l11',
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
const TELEPORTS: readonly LevelSource[] = [
  {
    id: 'l21',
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
const RHYTHM: readonly LevelSource[] = [
  {
    id: 'l29',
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
const SWITCHES: readonly LevelSource[] = [
  {
    id: 'l37',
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
const PLATFORMS: readonly LevelSource[] = [
  {
    id: 'l53',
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
const MIXED: readonly LevelSource[] = [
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

/** Made with the generator for the biomes: introductions, rests and levels that mix mechanics. */
const BIOME_ADDITIONS: readonly LevelSource[] = [
  // Winter: crumbling ice, second introduction
  {
    id: 'l61',
    minMoves: 6,
    rows: [
      '..xxG',
      '..###x',
      '##S###',
      '######',
    ],
  },
  // Winter: crumbles alone
  {
    id: 'l62',
    minMoves: 13,
    rows: [
      'S.#.#',
      '##x.##',
      '#.######',
      '#G#####x',
      'x#x####',
    ],
  },
  // Winter: a rest with the basics
  {
    id: 'l63',
    minMoves: 12,
    rows: [
      '.....G',
      '#.####',
      '######',
      '####.#',
      '.#####',
      '..###S',
    ],
  },
  // Winter: a rest with the basics
  {
    id: 'l64',
    minMoves: 14,
    rows: [
      '.....##',
      '..##.##',
      '####.#G',
      '.#######',
      '#####S#',
      '.##',
    ],
  },
  // Winter: more ice
  {
    id: 'l65',
    minMoves: 16,
    rows: [
      '..x#.##G#',
      '.##x###',
      '###x####',
      '##x#.###',
      '###.##S',
      '.####',
      'x##',
    ],
  },
  // Winter: more ice
  {
    id: 'l66',
    minMoves: 19,
    rows: [
      '..#x#.##S',
      '...######',
      '####..G#',
      'xx#...#x#',
      '#########',
      '....x####',
      '....##..x',
    ],
  },
  // Winter: more ice
  {
    id: 'l67',
    minMoves: 22,
    rows: [
      '.x#..#',
      '###..x.##',
      '#.x#.#.##',
      '##S#x####',
      '#G#.x###x',
      '##..#.##',
      '########',
    ],
  },
  // Winter finale
  {
    id: 'l68',
    minMoves: 28,
    rows: [
      '##x#.####',
      'S########',
      '.G#.#.###',
      'x##.##',
      '..xx###',
      '.#####x',
      '.x##x',
    ],
  },
  // Desert: coins, second introduction
  {
    id: 'l69',
    minMoves: 6,
    rows: [
      'G#c',
      '###c',
      'S##',
      '###',
    ],
  },
  // Desert: coins alone
  {
    id: 'l70',
    minMoves: 12,
    rows: [
      'c',
      '##...#',
      '#####c',
      'G#####',
      '..##S#',
    ],
  },
  // Desert: a rest with crumbles
  {
    id: 'l71',
    minMoves: 14,
    rows: [
      '.##',
      'x######',
      '###x.G##',
      '.#x#S###',
      '.....#x',
    ],
  },
  // Desert: a rest with crumbles
  {
    id: 'l72',
    minMoves: 18,
    rows: [
      'x#...x###',
      '#x...##.#',
      '##x####GS',
      '#######',
      '.....##',
      '..x####',
    ],
  },
  // Jungle: buttons and bridges, first introduction
  {
    id: 'l73',
    minMoves: 5,
    rows: [
      '..####',
      '..#O#=',
      '##S#=G',
      '..##',
    ],
  },
  // Jungle: bridges and crumbles
  {
    id: 'l74',
    minMoves: 21,
    rows: [
      '####+.x##',
      '#SO##.###',
      '.##+#####',
      '....##.##',
      '...x#=###',
      '...G#x#',
      '....###',
    ],
  },
  // Jungle: bridges and coins
  {
    id: 'l75',
    minMoves: 24,
    rows: [
      '#...#c#',
      '###.+##',
      '#+S.#G#',
      '.####.c',
      '.O#=##',
      '.###',
    ],
  },
  // Jungle: bridges, crumbles and coins
  {
    id: 'l76',
    minMoves: 27,
    rows: [
      '.=Oc+##',
      '.##xx##',
      '########',
      '#=#.G#S',
      '#x.####',
      '#..##.#',
      'c##...###',
    ],
  },
  // Lagoon: platforms, second introduction
  {
    id: 'l77',
    minMoves: 6,
    rows: [
      '#####',
      '##P--G',
      '##S###',
      '...###',
    ],
  },
  // Lagoon: a platform and bridges
  {
    id: 'l78',
    minMoves: 25,
    rows: [
      '##....#',
      '#+..##G+',
      '###.####',
      '###=#.S##',
      '..###..O',
      '..###P--',
      '###.####',
    ],
  },
  // Lagoon finale
  {
    id: 'l79',
    minMoves: 32,
    rows: [
      'c##..##P',
      '.#=#=##-#',
      '...####-##',
      '....OG#-##',
      '.=####.c##',
      '#####..##',
      '.S#P----',
    ],
  },
  // Volcano: rhythm, first introduction
  {
    id: 'l80',
    minMoves: 5,
    rows: [
      'aa#G',
      '####b',
      '###',
      'S##',
    ],
  },
  // Volcano: rhythm and a platform
  {
    id: 'l81',
    minMoves: 28,
    rows: [
      '.###.a##',
      '.a###S#b#',
      '.###.####',
      '...#P##',
      '####-#',
      'b###-##G',
      '##...###',
    ],
  },
  // Volcano: rhythm and coins
  {
    id: 'l82',
    minMoves: 31,
    rows: [
      '#c...#b',
      '###..c###',
      '..##.##b#',
      '.###.###b',
      '.####.a#',
      '.##S####',
      '...##.G',
    ],
  },
  // Space: teleports, second introduction
  {
    id: 'l83',
    minMoves: 6,
    rows: [
      '.#S#T',
      '#G###T#',
      '...###',
    ],
  },
];

/**
 * Bigger boards for the last levels of each biome from winter on, so the boards grow a little from biome to biome
 * (generator with --min-tiles; the levels they replaced stay above as spares).
 */
const BIGGER_BOARDS: readonly LevelSource[] = [
  // Winter: combo, 44 tiles
  {
    id: 'l84',
    minMoves: 19,
    rows: [
      '..##.Gx',
      '#.#####',
      '#Sx###',
      '###.##',
      '.#xx##.#',
      '.########',
      '..x#..###',
      '..#...###',
    ],
  },
  // Winter: combo (hard), 45 tiles
  {
    id: 'l85',
    minMoves: 22,
    rows: [
      '.#.##S###',
      '.#x######',
      '.#x.x.x.#',
      '..#xG...#',
      '####x.###',
      '#########',
      '......#',
      '......###',
    ],
  },
  // Winter: combo, 47 tiles
  {
    id: 'l86',
    minMoves: 25,
    rows: [
      '..######',
      '...##.##x',
      'x#####',
      '..##x##.#',
      '.###.##x#',
      '.#.#x####',
      '.#.#.####',
      '.S#G..x',
    ],
  },
  // Winter: finale, 52 tiles
  {
    id: 'l87',
    minMoves: 32,
    rows: [
      '####.Gx.#',
      '##########',
      '##xx.x#.#',
      '#.#..#x###',
      '###x####',
      '###...###',
      '#.S....##',
      '#x#',
    ],
  },
  // Desert: combo, 47 tiles
  {
    id: 'l88',
    minMoves: 23,
    rows: [
      '...S...##',
      '..x##..##c',
      '#G####.###',
      '#####.###',
      '...######',
      '######.#x',
      '...###x#',
      '...##',
    ],
  },
  // Desert: combo (hard), 49 tiles
  {
    id: 'l89',
    minMoves: 25,
    rows: [
      '..#####',
      '.S##x####',
      '..##G#####',
      'c##.###x',
      '...#####',
      'x#######',
      '##.c#',
      '.x.###',
    ],
  },
  // Desert: combo, 51 tiles
  {
    id: 'l90',
    minMoves: 27,
    rows: [
      '..######S',
      '.....###',
      '.G#.###',
      '#######',
      '####.####x',
      'xx#####.c#',
      '..##x.####',
      '.##x#',
    ],
  },
  // Desert: finale, 53 tiles
  {
    id: 'l91',
    minMoves: 31,
    rows: [
      '..##..#',
      '.x#c..c',
      '.###x#x.#',
      '#S##..###',
      '####.#####',
      '.######.#x',
      '.#....#.#G',
      '...######',
      '....###xx',
    ],
  },
  // Jungle: combo, 51 tiles
  {
    id: 'l92',
    minMoves: 24,
    rows: [
      '#+#..####',
      '##x#...##',
      '#####..##',
      '#x#x#.###',
      '#..######',
      'O+####.#',
      '#S##.=.#',
      '.....G##',
    ],
  },
  // Jungle: combo (hard), 54 tiles
  {
    id: 'l93',
    minMoves: 27,
    rows: [
      '..##+...#',
      '..####.##',
      '...c.####',
      '..######',
      '....#####',
      '..####=##',
      '#G##+#.c#',
      '#..#O##.#',
      '#.###S##',
    ],
  },
  // Jungle: combo, 55 tiles
  {
    id: 'l94',
    minMoves: 30,
    rows: [
      '#####c..#x',
      '.##.##x.##',
      '.##c.=#.#',
      '##.#.##.##',
      '+#G####.#x',
      '####O+###S',
      '##..###',
      '##..#',
    ],
  },
  // Jungle: finale, 57 tiles
  {
    id: 'l95',
    minMoves: 32,
    rows: [
      '###O..###=#',
      '.S######G##',
      '.###.....##',
      '..###....=#',
      '...##.#..c#',
      '###.####',
      '#####c##',
      '#####..=',
      '..##',
    ],
  },
  // Lagoon: combo, 59 tiles
  {
    id: 'l96',
    minMoves: 25,
    rows: [
      '.P####',
      '.-######',
      '.-##.#x#',
      '########',
      '#####.###',
      'P----#.##',
      '..###S#x##',
      '..#######',
      '......#G',
    ],
  },
  // Lagoon: combo (hard), 57 tiles
  {
    id: 'l97',
    minMoves: 28,
    rows: [
      '.....####+',
      '.#P#=######',
      '.#-#..S####',
      '.#-#...##',
      '.#-#...#',
      '.#-#...####',
      '###....####',
      '##=#.....O#',
      '####G',
    ],
  },
  // Lagoon: combo, 61 tiles
  {
    id: 'l98',
    minMoves: 29,
    rows: [
      '...##.#',
      '.P#G#S###',
      '.-..###',
      '.-..###x#',
      '.-##...P--',
      '.####.##c##',
      '..###.#####',
      '#####.####',
      '#x#.#####',
    ],
  },
  // Lagoon: finale, 64 tiles
  {
    id: 'l99',
    minMoves: 36,
    rows: [
      '.##.###Pc#',
      '.####..-.+',
      '.#P--..-.#',
      '.+##O##-.#',
      '..########',
      '#.#.##.###',
      '#c=##...###',
      'G####....##',
      '..##S#...##',
    ],
  },
  // Volcano: combo, 59 tiles
  {
    id: 'l100',
    minMoves: 27,
    rows: [
      '.##G',
      '.#.##..###',
      '.###b####',
      '###b.#.#x##',
      '########S##',
      '#..####.a##',
      'a.##..###',
      '#x##....#',
      '#.##',
    ],
  },
  // Volcano: combo (hard), 61 tiles
  {
    id: 'l101',
    minMoves: 30,
    rows: [
      '..###',
      '.#########',
      'b##P----#S',
      '.a#b..####',
      '...###a###',
      '...#.###',
      '..##.###..#',
      '..#########',
      '...G..#####',
    ],
  },
  // Volcano: combo, 63 tiles
  {
    id: 'l102',
    minMoves: 34,
    rows: [
      '....######',
      '...##a####',
      '...###.####',
      '.bb#.##.###',
      'G##.#####',
      '###..c##b##',
      '########.c',
      '##S#..#..#',
      '##.#',
    ],
  },
  // Volcano: finale, 66 tiles
  {
    id: 'l103',
    minMoves: 37,
    rows: [
      '.#.######',
      '.##########',
      '.######=#',
      '#####bb#',
      '####.#.G',
      '.....####.O',
      '...###S.###',
      '....######a',
      '.....###',
      '.....#.#b#+',
    ],
  },
  // Space: combo, 63 tiles
  {
    id: 'l104',
    minMoves: 25,
    rows: [
      '..###..#',
      'O##...#####',
      '####..#=##',
      '#####.####',
      '..#####T=#',
      '#.#.##.##',
      'ST#....##',
      '###..#G##',
      '##..######',
    ],
  },
  // Space: combo (hard), 65 tiles
  {
    id: 'l105',
    minMoves: 29,
    rows: [
      '##T#######',
      '##T...####',
      '.#####..###',
      '##a###....#',
      '##..#..G#a#',
      '#a.###.####',
      '..####...##',
      '.#######..#',
      '...S..##',
    ],
  },
  // Space: combo, 67 tiles
  {
    id: 'l106',
    minMoves: 33,
    rows: [
      '.##..##..##',
      '.S##.#x#.##',
      '..####..##T',
      '..####...#',
      '#.##.T##.c',
      '#.##x#..###',
      '####....###',
      '####....#x',
      'G########',
      '....####',
    ],
  },
  // Space: finale, 69 tiles
  {
    id: 'l107',
    minMoves: 44,
    rows: [
      '..a#######b',
      '.#T##.####a',
      '.##c..#.##',
      '####...####',
      '..#.#####.#',
      '.c##a######a',
      '..#....S..##',
      '.##T##G##..#',
      '.###..###',
    ],
  },
];

/** Every board by id, the spares included. */
export const BOARDS: ReadonlyMap<string, LevelSource> = new Map(
  [...BASICS, ...CRUMBLES_AND_COINS, ...TELEPORTS, ...RHYTHM, ...SWITCHES, ...PLATFORMS, ...MIXED, ...BIOME_ADDITIONS, ...BIGGER_BOARDS].map(
    (board) => [board.id, board] as const,
  ),
);
