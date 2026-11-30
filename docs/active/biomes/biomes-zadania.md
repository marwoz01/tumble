# Biomy – zadania

Branch: `feature/biomes` (od `release-prep`)
Ostatnia aktualizacja: 2026-11-30

Nakład: S < M < L < XL. Każdy unit kończy się zielonym lintem, typecheckiem i testami jednostkowymi.

## Faza A – dane i zasady

### U1 Model biomów i 70 poziomów (XL) – zależy od: –

- [ ] `src/levels/mechanics.ts`: `mechanicsOf(source)` (markery z obecnego testu)
- [ ] `src/levels/biomes.ts`: 7 biomów (id, nazwa `Localized` PL/EN, mechanika, poziomy z rolami)
- [ ] Przydział obecnych 60 poziomów do biomów według mechanik i `minMoves`
- [ ] Brakujące poziomy (około 10–15) z `npm run generate`, wybrane ręcznie, dopisane do `src/levels/levels.ts`
- [ ] `src/levels/index.ts`: `LEVELS` w kolejności biomów, `BIOME_SECTIONS`, mapowanie poziom → biom
- [ ] Usunięcie `LEVEL_PACKS` i `introduces`, `LevelSelectScreen` tymczasowo na `BIOME_SECTIONS`
- [ ] Test: 7 biomów w kolejności Łąka, Zima, Pustynia, Dżungla, Laguna, Wulkan, Kosmos, każdy 10 poziomów, razem 70, id unikalne
- [ ] Test: każdy poziom parsuje się, solver go rozwiązuje, `minMoves` równe solverowi, rozwiązanie wygrywa bez spadku
- [ ] Test: mechanika nie występuje przed biomem, który ją wprowadza
- [ ] Test: role w biomie (od Zimy): 1–2 `intro` (z mechaniką biomu, ≤ 6 ruchów), 3–4 `solo` (tylko mechanika biomu i podstawy), 5–6 `breather` (bez mechaniki biomu), 7–9 `combo` (mechanika biomu i co najmniej jedna starsza, w Zimie wyjątek), 10 `finale` (najwięcej ruchów)
- [ ] Test: w obrębie tej samej roli kolejne poziomy nie mają mniej ruchów
- [ ] Test: każda wprowadzona mechanika pojawia się w każdej parze kolejnych późniejszych biomów
- [ ] Test: `mechanicsOf` rozpoznaje każdą mechanikę i zwraca pusty zbiór dla samych podstaw
- [ ] Weryfikacja: testy poziomów przechodzą, mapa poziomów pokazuje 7 sekcji biomów

### U2 Odblokowywanie biomów i poziomów (M) – zależy od: U1

- [ ] `progressStore.ts`: `isBiomeUnlocked`, `isLevelOpen`, `biomeProgress` zamiast `isUnlocked`
- [ ] `LevelSelectScreen.tsx`, `HomeScreen.tsx`: nowe reguły i wybór bieżącego biomu i poziomu
- [ ] `UNLOCK_ALL_LEVELS` omija oba sprawdzenia
- [ ] Test: nowa gra – otwarta tylko Łąka i jej poziomy 1–3
- [ ] Test: ukończony poziom 1 otwiera 4, utknięcie na 5 przy ukończonych 1–4 daje otwarte 5, 6, 7
- [ ] Test: 6/10 w Łące – Zima zamknięta, 7/10 – Zima otwarta, a w niej poziomy liczone od nowa
- [ ] Test: ukończenia nie po kolei (np. 1, 2, 4) liczą się poprawnie do 7 z 10
- [ ] Test: tryb dev otwiera wszystko
- [ ] Weryfikacja: mapa poziomów stosuje nowe reguły, testy przechodzą

## Faza B – nawigacja

### U3 Mapa biomów, poziomy biomu, nowy przepływ (L) – zależy od: U1, U2

- [ ] `gameStore.ts`: ekran `biomes`, `biomeIndex`, `showBiomes`, `showBiome(index)`, cele „wstecz” i „Dalej” w store
- [ ] `src/ui/BiomeMapScreen.tsx`: zygzak kafli biomów (kolor, nazwa, `x/10`, gwiazdki, zamknięty: „jeszcze N poziomów w {poprzedni}”)
- [ ] `LevelSelectScreen.tsx`: jeden biom, nagłówek z nazwą, powrót do mapy
- [ ] `HomeScreen.tsx`: „Graj” na mapę biomów, bez przycisku „Poziomy”
- [ ] `WinOverlay.tsx`: „Dalej” według R14. `Hud.tsx`: powrót do poziomów biomu
- [ ] `App.tsx`: nowe ekrany, Android „wstecz”: game → levels → biomes → home, skins → home
- [ ] `strings.ts`: nowe teksty PL/EN
- [ ] `e2e/helpers.ts`, `e2e/menus.spec.ts`: przepisane pod nowy przepływ
- [ ] Test: `showBiome` ustawia ekran i biom, `openLevel` ustawia biom z poziomu, cele „wstecz” dla każdego ekranu
- [ ] Test: „Dalej” – otwarty następny → gra, zamknięty następny lub ostatni w biomie → mapa biomów
- [ ] Test: [E2E] start → „Graj” → mapa (Łąka otwarta, Zima zamknięta z liczbą brakujących) → Łąka → poziom 1 → wygrana → „Dalej” → poziom 2
- [ ] Test: [E2E] postęp 7/10 w Łące → Zima otwarta, wejście pokazuje jej 10 poziomów
- [ ] Test: [E2E] ostatni poziom biomu → „Dalej” → mapa biomów, powrót z poziomów → mapa → start
- [ ] Test: [E2E] po angielsku nazwy biomów i nowe teksty
- [ ] Weryfikacja: cały przepływ działa w web preview, e2e menu i nowe e2e biomów (`e2e/biomes.spec.ts`) przechodzą

## Faza C – oprawa

### U4 Motyw biomu w scenie (L) – zależy od: U1, U3

- [ ] `src/scene/biomeThemes.ts`: 7 motywów (paleta o kluczach `COLORS`, gradient nieba, kolor UI)
- [ ] `src/scene/BiomeTheme.tsx`: provider i `useBiomeTheme`. `src/scene/skyTexture.ts`: gradient jako tekstura
- [ ] Provider w `GameCanvas`, `HomeScene`, `SkinPreview`. `Board`, `Lights` bez bezpośredniego `COLORS`
- [ ] `theme.ts`: `COLORS` jako motyw Łąki
- [ ] Ekran startowy w najdalszym otwartym biomie. Mapa i poziomy biomu w jego kolorach
- [ ] Test: każdy biom ma pełny motyw (klucze `COLORS`, poprawne hex)
- [ ] Test: wybór motywu – poziom → jego biom, start → najdalszy otwarty
- [ ] Test: [E2E] poziom z Zimy i z Wulkanu mają inne tło i płytki, strona bez błędów
- [ ] Weryfikacja: na zrzutach każdy biom ma wyraźnie inną paletę, wszystkie e2e przechodzą

### U5 Wygląd mechanik w biomach (L) – zależy od: U4

- [ ] Lód (`Crumbles.tsx`), złoto i grobowiec (`Coins.tsx`, `Goal.tsx`), dźwignie i liny (`Buttons.tsx`, mosty w `Board.tsx`),
      tratwy (`Platforms.tsx`), kamienie z lawy (`ShiftingTiles.tsx`), portale (`Teleports.tsx`)
- [ ] Mechaniki poza swoim biomem w kolorach biomu, kształty i animacje bez zmian. `Director.tsx`: kolory efektów
- [ ] Test: każdy motyw ma kolory dla każdej z 6 mechanik
- [ ] Test: [E2E] „każda mechanika przechodzi w przeglądarce” (`e2e/play.spec.ts`) dla poziomów ze wszystkich biomów, bez błędów
- [ ] Weryfikacja: zrzuty wprowadzeń pokazują styl biomu, mechaniki w późniejszych biomach są rozpoznawalne

### U6 Dekoracje i pogoda (L) – zależy od: U4

- [ ] `src/scene/decorationLayout.ts`: rozmieszczenie (ziarno = id poziomu, pierścień poza polami i torami)
- [ ] `src/scene/Decorations.tsx`: instancjonowane rodzaje na biom (choinki, kaktusy, palmy, pnącza, skały, planety…)
- [ ] `src/scene/Weather.tsx`: śnieg, piasek, liście, bryza, żar, gwiazdy – instancjonowane, z limitem
- [ ] W `GameCanvas` i `HomeScene`, rodzaje w `biomeThemes.ts`
- [ ] Test: rozmieszczenie deterministyczne dla tego samego poziomu
- [ ] Test: żadna dekoracja nie stoi na polu planszy ani na torze platformy
- [ ] Test: liczba dekoracji i drobin w budżecie
- [ ] Test: [E2E] poziom z każdego biomu otwiera się bez błędów, e2e rozgrywki przechodzą
- [ ] Weryfikacja: dekoracje i pogoda widoczne na zrzutach, płynnie na słabszym Androidzie (build preview), w przeciwnym razie mniejszy budżet

## Faza D – dźwięk, nagrody, treść

### U7 Muzyka biomów i dźwięki mechanik (M) – zależy od: U3

- [ ] `make-sounds.mjs`: `music(biome)` ×7 (22 050 Hz, około 24 s) i 6 efektów sygnatur (lód, złoto, dźwignia, tratwa, lawa, portal)
- [ ] Usunięcie `assets/sounds/music.wav`
- [ ] `audio.ts`: muzyka bieżącego biomu, podmiana odtwarzacza przy zmianie, wariant dźwięku mechaniki. `Director.tsx`: wybór dźwięku
- [ ] Test: biom → poprawny plik muzyki, mechanika w swoim biomie → dźwięk sygnatury, poza nim → ogólny
- [ ] Test: zmiana biomu nie tworzy drugiego odtwarzacza muzyki
- [ ] Test: [E2E] przejście między poziomami dwóch biomów bez błędów strony
- [ ] Weryfikacja: każdy biom brzmi inaczej, muzyka razem ≤ około 8 MB, ustawienia dźwięku i muzyki działają

### U8 Skórki biomów, nagroda, animacja odblokowania (L) – zależy od: U2, U3

- [ ] `patterns.ts`: 7 nowych wzorów (różnych od istniejących). `skins.ts`: 7 skórek z polem `biome`
- [ ] `rewards.ts`: nagroda za 10/10. `progressStore.ts`: przyznanie w `recordWin`, widziane odblokowania, persist `version: 5` z migracją
- [ ] `WinOverlay.tsx`: skórka na karcie wygranej. `SkinsScreen.tsx`: zamknięta z opisem „Ukończ biom X”
- [ ] `BiomeMapScreen.tsx`: animacja odblokowania, raz na biom. `strings.ts`: teksty PL/EN
- [ ] Test: wygrana domykająca 10/10 daje skórkę i premię, powtórka już nie
- [ ] Test: skórki biomu nie da się kupić (`buySkin` odmawia), wzór unikalny
- [ ] Test: migracja z `version: 4` zachowuje postęp, brak widzianych odblokowań
- [ ] Test: [E2E] 9/10 w Łące, wygrana ostatniego → karta pokazuje skórkę → ekran skórek ma ją jako posiadaną
- [ ] Test: [E2E] animacja odblokowania nie wraca po przeładowaniu
- [ ] Weryfikacja: pętla nagród działa, ekran skórek pokazuje skórki biomów z opisem

### U9 Teksty sklepowe, zrzuty, dokumentacja (S) – zależy od: U1–U8

- [ ] `store/listing.md`: 70 poziomów, 7 biomów (PL/EN, limity znaków)
- [ ] `scripts/store-screenshots.mjs`: zrzuty z kilku biomów i mapy biomów
- [ ] `AGENTS.md`: biomy, role poziomów, `useBiomeTheme` zamiast `COLORS`. `docs/ROADMAP.md`: etap „Biomy”
- [ ] Test: [E2E] każdy z 70 poziomów wygrany w minimum ruchów (`e2e/levels.spec.ts`)
- [ ] Test: [E2E] skrypt zrzutów tworzy komplet PL/EN × 3 urządzenia
- [ ] Weryfikacja: pełne e2e przechodzi, zrzuty pokazują różne biomy

## Źródła

- Requirements doc: [docs/dev-brainstorms/2026-11-30-biomes-requirements.md](../../dev-brainstorms/2026-11-30-biomes-requirements.md)
- Plan techniczny: [docs/plans/2026-11-30-001-feat-biomes-plan.md](../../plans/2026-11-30-001-feat-biomes-plan.md)
