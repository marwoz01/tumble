# Biomy – kontekst

Branch: `feature/biomes` (od `release-prep`)
Ostatnia aktualizacja: 2026-11-30 (po fazie D)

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

## Stan po fazie A (U1, U2)

- `src/levels/mechanics.ts`: `Mechanic`, `MECHANICS`, `mechanicsOf(rows)`.
- `src/levels/biomes.ts`: `BIOMES` (id, nazwa, mechanika, 10 id poziomów), `ROLE_PATTERN` (rola z pozycji),
  `LEVELS_TO_UNLOCK_NEXT_BIOME = 7`, `MAX_OPEN_UNFINISHED = 3`.
- `src/levels/levels.ts`: zwykłe tablice plansz (bez `introduces` i paczek) plus `BIOME_ADDITIONS` (l61–l83),
  eksport `BOARDS` (mapa id → plansza, z zapasowymi).
- `src/levels/index.ts`: `LEVEL_SOURCES`/`LEVELS` w kolejności biomów, `BIOME_SECTIONS`, `biomeIndexOfLevel`.
- `progressStore.ts`: `biomeProgress`, `isBiomeUnlocked`, `levelsMissingToUnlock`, `isLevelOpen` (stare `isUnlocked` usunięte).
- Mapa poziomów pokazuje 7 stref biomów (do czasu U3). „Dalej” pokazuje „Poziomy”, gdy następny poziom jest zamknięty.
- **Mapy wspinają się od dołu** (wymóg użytkownika, powtórzony): pierwszy biom i poziom 1 na dole, ekran otwiera się
  przewinięty do bieżącego poziomu. Dotyczy też mapy biomów w U3.
- `src/ui/biomeLook.ts`: `BIOME_LOOKS` – kolor banera, tło strefy i obrazki (emoji) każdego biomu w menu.
  Mapa poziomów ma strefy o stałej wysokości (`sectionHeight`), więc pozycja bieżącego poziomu jest liczona bez pomiarów.

### Przydział poziomów (kolejność = role intro, intro, solo, solo, breather, breather, combo ×3, finale)

| Biom | Poziomy |
|---|---|
| Łąka | l01 l02 · l03 l04 · l05 l06 · l07 l08 l09 · l10 |
| Zima | l11 l61 · l12 l62 · l63 l64 · l65 l66 l67 · l68 |
| Pustynia | l13 l69 · l70 l14 · l71 l72 · l17 l18 l19 · l20 |
| Dżungla | l73 l37 · l38 l39 · l15 l16 · l74 l75 l76 · l48 |
| Laguna | l53 l77 · l54 l55 · l40 l41 · l59 l78 l60 · l79 |
| Wulkan | l80 l29 · l30 l31 · l56 l57 · l46 l81 l82 · l50 |
| Kosmos | l21 l83 · l22 l23 · l32 l33 · l45 l47 l49 · l52 |

- **23 nowe poziomy zamiast 10–15:** schemat potrzebuje 2 wprowadzeń na biom (było 1 na mechanikę) i 3 poziomów łączonych,
  których prawie nie było. Zima nie ma starszych mechanik, więc wszystkie jej poziomy z lodem trzeba było wygenerować (8).
- **13 zapasowych plansz** (w `BOARDS`, poza biomami, dalej sprawdzanych solverem): l24 l25 l26 l27 l28 l51 (teleporty),
  l34 l35 l36 (rytm), l42 l43 l44 (przyciski), l58 (platformy). Do wykorzystania w przyszłym biomie lub aktualizacji.
- Odblokowanie jest liczone z `completed` po id, bez zmian w zapisie (persist dalej `version: 4`).

## Stan po fazie B (U3)

- `gameStore.ts`: `Screen` = `home | biomes | levels | game | skins`, `biomeIndex` (ustawiany też przez `openLevel`),
  `showBiomes`, `showBiome(i)`, `showLevels` (bieżący biom), `goBack()`. Czyste funkcje `backTarget(screen)`
  i `nextLevelAfterWin(levelIndex, completed, unlockAll)`.
- `App.tsx`: ekran `biomes`, Android „wstecz” = `goBack()` (na starcie zamyka aplikację).
- `src/ui/BiomeMapScreen.tsx`: mapa świata, 7 kafli biomów na ścieżce od dołu, klocek gracza na najdalszym otwartym,
  ✓ przy komplecie, notka „Jeszcze N poziomów: X” tylko przy najbliższym zamkniętym.
- `src/ui/LevelSelectScreen.tsx`: poziomy jednego biomu (`biomeIndex`), tytuł = nazwa biomu, „←” na mapę świata,
  krótka ścieżka stoi przy dole ekranu.
- `src/ui/mapParts.tsx`: `Appear`, `Avatar({ width })`.
- Ekran startowy: „▶ Graj” → mapa świata, bez przycisku „Poziomy”.
- Karta wygranej: „Dalej” → następny otwarty poziom biomu, w przeciwnym razie mapa świata.
- e2e: `openWorld`, `openMap(page, biom)`, `biomeButton`, `seedProgress` w `e2e/helpers.ts`; nowy `e2e/biomes.spec.ts`.

## Stan po fazie C (U4–U6)

- `src/scene/biomeThemes.ts`: `BIOME_THEMES` (paleta o kluczach `COLORS`, `sky` [góra, dół], `signature`), `themeOfBiome(i)`.
  `COLORS` zostaje bazą (i paletą podglądu skórek).
- `src/scene/BiomeTheme.tsx`: `BiomeThemeProvider` (renderowany WEWNĄTRZ `<Canvas>`), `useBiomeTheme()`, `useSignature(m)`,
  `SkyBackground` (gradient jako `DataTexture` w tle sceny), `gradientPixels`.
- Wszystkie komponenty sceny biorą kolory z `useBiomeTheme().palette` (nie z `COLORS`).
- Mechanika sygnatury: lód (przezroczysty, błyszczący), złoto (metal), drewno (matowe), woda pod tratwą (przezroczysty kanał),
  lawa (świecenie kamieni rytmu), portale (mocniejsze świecenie, metal).
- `src/scene/decorationLayout.ts`: `layoutDecorations(footprint, kinds)` – ziarno z id poziomu, pierścień 2–3 pola od planszy,
  wysokie tylko gdy nic z planszy nie leży „za nimi” (−x/−z), wszystko w pasie szerokości planszy na ekranie (x − z),
  maks. 7 wysokich + 9 niskich, odstęp ≥ 2 pola.
- `src/scene/scenery.ts`: `SCENERY[biom]` – rodzaje dekoracji z prostych brył i opis pogody.
- `src/scene/Decorations.tsx`: każda bryła każdego rodzaju = jedna `instancedMesh`, pojawiają się po planszy.
  Uwaga: przed pierwszą klatką Directora `timeline.introAt` = −∞ – stan „ukryte” jest jawny (`null`), bez arytmetyki na ∞.
- `src/scene/Weather.tsx`: jedna `instancedMesh`, pozycja drobiny = funkcja czasu (bez stanu).
- Do sprawdzenia na urządzeniu (build preview): płynność na słabszym Androidzie z dekoracjami i pogodą.

## Stan po fazie D (U7–U9)

- Muzyka: `scripts/make-sounds.mjs` – `BIOME_MUSIC` (tonacja, tempo, barwa: bell/pluck/marimba, perkusja), 22 050 Hz,
  `assets/sounds/music-<biom>.wav` (~1 MB każda, 7,3 MB razem; stary `music.wav` usunięty).
- Dźwięki mechanik biomów: `ice`, `gold`, `lever`, `splash`, `lava`, `warp`. `mechanicSound(mechanika, sygnatura)` – własny dźwięk
  w swoim biomie, zwykły poza nim; rytm gra tylko w Wulkanie (`Director` śledzi `tick`).
- `setMusicBiome(biom)` ładuje jedną pętlę naraz (stary odtwarzacz `remove()`); `musicBiomeFor(screen, …)` w `src/audio/musicChoice.ts`,
  wołane z `App.tsx` przy każdej zmianie store'ów.
- Skórki biomów: 7 wzorów w `patterns.ts` (flowers, frost, sandstone, leaves, lagoon, magma, aurora), pole `biome` w `Skin`,
  `skinForBiome`, `isSkinOwned` (biom = tylko zdobyta), `buySkin` odmawia.
- Nagroda: `finishedBiome()` w `recordWin` → skórka + `BIOME_COMPLETE_COINS` (150), `WinReward.biomeSkin`.
- Zapis postępu w wersji 5: `seenBiomes` + `markBiomesSeen`; `migrateProgress` (starszy zapis = wszystkie otwarte biomy widziane).
- Mapa świata: `Unlocking` – nowo otwarty biom podskakuje, świeci i ma „Nowy biom!”, po 1,7 s zapisany jako widziany.
- Teksty sklepowe (70 poziomów, 7 światów) i skrypt zrzutów (gracz w Wulkanie, kadry: gra, start, świat, poziomy biomu, skórki,
  prezent, wygrana).
- Uwaga środowiskowa: uruchomione `expo start` dzieli pamięć podręczną Metro z eksportem web (błędy „Unable to deserialize
  cloned data”) i mocno spowalnia e2e.

## Zależności

- U2 ← U1. U3 ← U1, U2. U4 ← U1, U3. U5, U6 ← U4. U7 ← U3. U8 ← U2, U3. U9 ← wszystkie.
- Zasady z `AGENTS.md`: bez `any`, bez logiki gry w komponentach, każdy poziom rozwiązywalny, lint i typecheck przed końcem.
- Ciężkie zadania (e2e, zrzuty) uruchamiać pojedynczo, e2e z jednym workerem.

## Źródła

- Requirements doc: [docs/dev-brainstorms/2026-11-30-biomes-requirements.md](../../dev-brainstorms/2026-11-30-biomes-requirements.md)
- Plan techniczny: [docs/plans/2026-11-30-001-feat-biomes-plan.md](../../plans/2026-11-30-001-feat-biomes-plan.md)
