# Biomy – kontekst

Branch: `feature/biomes` (od `release-prep`)
Ostatnia aktualizacja: 2026-11-30

## Kluczowe pliki

**Poziomy i dane**
- `src/levels/levels.ts`: plansze ASCII, dziś `LEVEL_PACKS` i `introduces`. Legenda znaków na górze pliku.
- `src/levels/index.ts`: `LEVELS` (kolejność gry), `PACK_SECTIONS` → `BIOME_SECTIONS`.
- `src/levels/__tests__/levels.test.ts`: solver, `minMoves`, markery mechanik (regexy znaków), trudność w paczce
  (ten test zastępują testy ról).
- `src/game/generator.ts` i `scripts/generate-levels.ts`: `npm run generate -- --moves A-B --crumbles N --coins N --teleport --rhythm N --bridges N --platforms N`.
- Nowe: `src/levels/biomes.ts`, `src/levels/mechanics.ts`.

**Stan i zasady**
- `src/store/progressStore.ts`: `completed` po id, `isUnlocked`, `countStars`, persist `version: 4` z `migrate`.
- `src/store/gameStore.ts`: `Screen`, `openLevel`, `show*`.
- `src/store/rewards.ts`: `winReward`, `claimGift`, ceny.
- `src/ui/devFlags.ts`: `UNLOCK_ALL_LEVELS = __DEV__`.

**UI**
- `App.tsx`: przełącznik ekranów, Android „wstecz”, ErrorBoundary.
- `src/ui/LevelSelectScreen.tsx`: zygzak, `LevelNode`, `Appear`, `Avatar`. Wzorzec dla mapy biomów.
- `src/ui/HomeScreen.tsx`, `src/ui/WinOverlay.tsx` („Dalej”), `src/ui/Hud.tsx`, `src/ui/SkinsScreen.tsx`.
- `src/ui/strings.ts` (PL/EN), `src/i18n/language.ts` (`Localized`, `localize`).
- `src/ui/scale.ts`: nowe style przez `scaledStyles`, długości w kodzie przez `sc`.
- Nowe: `src/ui/BiomeMapScreen.tsx`.

**Scena**
- `src/scene/theme.ts` (`COLORS`). Używane w `Board`, `Lights`, `GameCanvas`, `Goal`, `Director`, `Coins`, `Crumbles`,
  `Teleports`, `ShiftingTiles`, `Buttons`, `Platforms`, `HintArrow`, `HomeScene`, `SkinPreview`.
- `src/scene/patterns.ts`: proceduralne tekstury pikselowe (działają natywnie), cache.
- `src/scene/HomeScene.tsx`: `Sky` (gradient na sferze), `Island`, `DRIFTERS`.
- `src/scene/Particles.tsx`, `src/scene/SkinLook.tsx`, `src/scene/skins.ts`.
- R3F tylko przez `src/scene/r3f.ts` / `r3f.web.ts`.
- Nowe: `biomeThemes.ts`, `BiomeTheme.tsx`, `skyTexture.ts`, `Decorations.tsx`, `Weather.tsx`, `decorationLayout.ts`.

**Dźwięk**
- `scripts/make-sounds.mjs`: synteza (`sfx`, `music()`, `MUSIC_RATE`), zapis WAV do `assets/sounds/`.
- `src/audio/audio.ts`: pule odtwarzaczy, jeden odtwarzacz muzyki, `syncMusic`.

**Testy i narzędzia**
- `e2e/helpers.ts` (`openApp`, `openMap`, `levelButton`, `window.tumble`), `e2e/menus.spec.ts`, `e2e/play.spec.ts`, `e2e/levels.spec.ts`.
- `scripts/store-screenshots.mjs`: wstawia postęp do localStorage (`tumble-progress`, `version`).
- e2e bez Chrome: `PW_CHANNEL=msedge npm run e2e -- --workers=1`.

## Decyzje techniczne

- Biom to dane w `src/levels/biomes.ts` (czyste TS, bez three). Wygląd w `src/scene/biomeThemes.ts`.
- Role poziomów `intro | solo | breather | combo | finale` zastępują `introduces` i test „trudność nie maleje w paczce”.
- `mechanicsOf(source)` w kodzie (z markerów testu), używane przez testy i przydział.
- Odblokowanie: biom po 7/10 poprzedniego, a poziom j otwarty, gdy przed nim w biomie są maks. 2 nieukończone. Tryb dev omija.
- Motyw: provider wewnątrz każdego `<Canvas>`, komponenty używają `useBiomeTheme()` zamiast `COLORS`. `COLORS` = motyw Łąki.
- Tło gry: gradient jako tekstura pikselowa w tle sceny.
- Mechanika sygnatury: pełny wygląd tylko w swoim biomie, w innych kolory biomu, kształty i animacje bez zmian.
- Dekoracje: deterministyczne (ziarno = id poziomu), w pierścieniu poza polami, instancing, limity. Kamera kadruje tylko planszę.
- Muzyka: WAV 22 050 Hz mono, około 24 s, jedna załadowana naraz, podmiana przy zmianie biomu, bez `music.wav`.
- Dźwięk sygnatury tylko w biomie mechaniki. Rytm dostaje dźwięk w Wulkanie.
- Ekrany: `home | biomes | levels | game | skins`, `biomeIndex` w store. „Wstecz”: game → levels → biomes → home.
- „Dalej”: następny otwarty poziom w biomie, w przeciwnym razie mapa biomów.
- Skórki biomów: pole `biome` zamiast ceny, nie do kupienia, wzory różne od istniejących (Kosmos ≠ `galaxy`).
- Nagroda za 10/10 w `rewards.ts`, przyznawana w `recordWin`. Widziane odblokowania w progressStore (persist `version: 5`).

## Zależności

- U2 ← U1. U3 ← U1, U2. U4 ← U1, U3. U5, U6 ← U4. U7 ← U3. U8 ← U2, U3. U9 ← wszystkie.
- Zasady z `AGENTS.md`: bez `any`, bez logiki gry w komponentach, każdy poziom rozwiązywalny, lint i typecheck przed końcem.
- Ciężkie zadania (e2e, zrzuty) uruchamiać pojedynczo, e2e z jednym workerem.

## Źródła

- Requirements doc: [docs/dev-brainstorms/2026-11-30-biomes-requirements.md](../../dev-brainstorms/2026-11-30-biomes-requirements.md)
- Plan techniczny: [docs/plans/2026-11-30-001-feat-biomes-plan.md](../../plans/2026-11-30-001-feat-biomes-plan.md)
