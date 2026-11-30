import { LANGUAGE, type Language } from '../i18n/language';

/** Polish noun forms for a count: 1 poziom, 2–4 poziomy, 5+ poziomów (and 12–14 poziomów). */
function polishCount(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const tens = n % 100;
  const units = n % 10;
  return units >= 2 && units <= 4 && (tens < 12 || tens > 14) ? few : many;
}

/** All user-facing text in one place. Level pack and skin names live with their data (`Localized`). */
const PL = {
  appTitle: 'Tumble',
  level: (n: number) => `Poziom ${n}`,
  moves: 'Ruchy',
  best: 'Minimum',
  restart: 'Od nowa',
  levels: 'Poziomy',
  play: 'Graj',
  coins: (collected: number, total: number) => `● ${collected}/${total}`,
  winTitle: 'Udało się!',
  winPerfect: 'Idealnie',
  winMoves: (moves: number, min: number) => `Ruchy: ${moves}  ·  minimum: ${min}`,
  next: 'Dalej',
  again: 'Jeszcze raz',
  allDone: 'To był ostatni poziom',
  hint: (left: number) => `Podpowiedź · ${left}`,
  buyHint: (price: number) => `Podpowiedź · ${price} ●`,
  stuck: 'Stąd nie da się już dojść do celu',
  hintEarned: '+1 podpowiedź',
  skins: 'Skórki',
  stars: (n: number) => `★ ${n}`,
  skinCost: (n: number) => `● ${n}`,
  buy: (price: number) => `Kup za ${price} ●`,
  wear: 'Załóż',
  wearing: 'Założona',
  tooExpensive: (missing: number) => `Brakuje ${missing} ●`,
  dailyGift: 'Prezent dnia',
  giftDay: (n: number) => `Dzień ${n}`,
  giftClaim: 'Odbierz',
  giftTomorrow: 'Wróć jutro',
  giftReward: (coins: number, hints: number) =>
    [coins > 0 ? `+${coins} ●` : '', hints > 0 ? `+${hints} 💡` : ''].filter(Boolean).join('  '),
  close: 'Zamknij',
  settings: 'Ustawienia',
  soundEffects: 'Dźwięki',
  music: 'Muzyka',
  vibration: 'Wibracje',
  back: 'Wróć',
  codePlaceholder: 'Szyfr',
  codeConfirm: 'OK',
  codeWrong: 'Nieprawidłowy szyfr',
  codeUnlocked: (name: string) => `Odblokowano: ${name}!`,
  world: 'Świat',
  newBiome: 'Nowy biom!',
  biomeSkinLocked: (biome: string) => `Ukończ: ${biome}`,
  biomeSkinEarned: (skin: string) => `Nowa skórka: ${skin}!`,
  biomeLevels: (done: number, total: number) => `${done}/${total}`,
  biomeLocked: (missing: number, previous: string) =>
    `Jeszcze ${missing} ${polishCount(missing, 'poziom', 'poziomy', 'poziomów')}: ${previous}`,
  errorTitle: 'Ups, coś poszło nie tak',
  errorBody: 'Twój postęp jest zapisany. Wróć do menu i graj dalej.',
  errorBack: 'Wróć do menu',
};

export type Strings = typeof PL;

const EN: Strings = {
  appTitle: 'Tumble',
  level: (n) => `Level ${n}`,
  moves: 'Moves',
  best: 'Best',
  restart: 'Restart',
  levels: 'Levels',
  play: 'Play',
  coins: (collected, total) => `● ${collected}/${total}`,
  winTitle: 'Well done!',
  winPerfect: 'Perfect',
  winMoves: (moves, min) => `Moves: ${moves}  ·  best: ${min}`,
  next: 'Next',
  again: 'Play again',
  allDone: 'That was the last level',
  hint: (left) => `Hint · ${left}`,
  buyHint: (price) => `Hint · ${price} ●`,
  stuck: 'The goal can no longer be reached from here',
  hintEarned: '+1 hint',
  skins: 'Skins',
  stars: (n) => `★ ${n}`,
  skinCost: (n) => `● ${n}`,
  buy: (price) => `Buy for ${price} ●`,
  wear: 'Use',
  wearing: 'In use',
  tooExpensive: (missing) => `${missing} ● short`,
  dailyGift: 'Daily gift',
  giftDay: (n) => `Day ${n}`,
  giftClaim: 'Claim',
  giftTomorrow: 'Come back tomorrow',
  giftReward: (coins, hints) =>
    [coins > 0 ? `+${coins} ●` : '', hints > 0 ? `+${hints} 💡` : ''].filter(Boolean).join('  '),
  close: 'Close',
  settings: 'Settings',
  soundEffects: 'Sounds',
  music: 'Music',
  vibration: 'Vibration',
  back: 'Back',
  codePlaceholder: 'Code',
  codeConfirm: 'OK',
  codeWrong: 'Wrong code',
  codeUnlocked: (name) => `Unlocked: ${name}!`,
  world: 'World',
  newBiome: 'New biome!',
  biomeSkinLocked: (biome) => `Finish ${biome}`,
  biomeSkinEarned: (skin) => `New skin: ${skin}!`,
  biomeLevels: (done, total) => `${done}/${total}`,
  biomeLocked: (missing, previous) => `${missing} more ${missing === 1 ? 'level' : 'levels'} in ${previous}`,
  errorTitle: 'Oops, something went wrong',
  errorBody: 'Your progress is saved. Go back to the menu and keep playing.',
  errorBack: 'Back to menu',
};

const TRANSLATIONS: Readonly<Record<Language, Strings>> = { pl: PL, en: EN };

export const STRINGS: Readonly<Strings> = TRANSLATIONS[LANGUAGE];
