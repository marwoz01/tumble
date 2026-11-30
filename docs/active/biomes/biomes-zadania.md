# Biomy – zadania

Branch: `feature/biomes` (od `release-prep`)
Ostatnia aktualizacja: 2026-11-30 (faza D)

Nakład: S < M < L < XL. Każdy unit kończy się zielonym lintem, typecheckiem i testami jednostkowymi.

## Faza A – dane i zasady

### U1 Model biomów i 70 poziomów (XL) – zależy od: –

- [x] `src/levels/mechanics.ts`: `mechanicsOf(source)` (markery z obecnego testu)
- [x] `src/levels/biomes.ts`: 7 biomów (id, nazwa `Localized` PL/EN, mechanika, poziomy z rolami)
- [x] Przydział obecnych 60 poziomów do biomów według mechanik i `minMoves`
- [x] Brakujące poziomy z `npm run generate`, wybrane ręcznie, dopisane do `src/levels/levels.ts` – wyszło 23 (l61–l83), nie 10–15 (zob. kontekst)
- [x] `src/levels/index.ts`: `LEVELS` w kolejności biomów, `BIOME_SECTIONS`, mapowanie poziom → biom
- [x] Usunięcie `LEVEL_PACKS` i `introduces`, `LevelSelectScreen` tymczasowo na `BIOME_SECTIONS`
- [x] Test: 7 biomów w kolejności Łąka, Zima, Pustynia, Dżungla, Laguna, Wulkan, Kosmos, każdy 10 poziomów, razem 70, id unikalne
- [x] Test: każdy poziom parsuje się, solver go rozwiązuje, `minMoves` równe solverowi, rozwiązanie wygrywa bez spadku
- [x] Test: mechanika nie występuje przed biomem, który ją wprowadza
- [x] Test: role w biomie (od Zimy): 1–2 `intro` (z mechaniką biomu, ≤ 6 ruchów), 3–4 `solo` (tylko mechanika biomu i podstawy), 5–6 `breather` (bez mechaniki biomu), 7–9 `combo` (mechanika biomu i co najmniej jedna starsza, w Zimie wyjątek), 10 `finale` (najwięcej ruchów)
- [x] Test: w obrębie tej samej roli kolejne poziomy nie mają mniej ruchów
- [x] Test: każda wprowadzona mechanika pojawia się w każdej parze kolejnych późniejszych biomów
- [x] Test: `mechanicsOf` rozpoznaje każdą mechanikę i zwraca pusty zbiór dla samych podstaw
- [ ] Weryfikacja: testy poziomów przechodzą, mapa poziomów pokazuje 7 sekcji biomów

### U2 Odblokowywanie biomów i poziomów (M) – zależy od: U1

- [x] Odkryte: „Dalej” na karcie wygranej pokazuje „Poziomy”, gdy następny poziom jest zamknięty (np. w zamkniętym biomie)
- [x] Odkryte: e2e (`menus.spec.ts`, `helpers.ts`) przestawione na nazwy biomów i nowe reguły otwarcia
- [x] Prośba użytkownika: mapa poziomów wspina się od dołu (Łąka i poziom 1 na dole), otwiera się na bieżącym poziomie
- [x] Prośba użytkownika: strefy biomów na mapie poziomów – tło w kolorze biomu, baner wejścia na dole strefy, obrazki biomu (emoji) obok ścieżki (`src/ui/biomeLook.ts`)

- [x] `progressStore.ts`: `isBiomeUnlocked`, `isLevelOpen`, `biomeProgress` zamiast `isUnlocked`
- [x] `LevelSelectScreen.tsx`: nowe reguły. `HomeScreen.tsx` bez zmian: pierwszy nieukończony poziom zawsze jest otwarty (wszystkie wcześniejsze biomy są wtedy kompletne)
- [x] `UNLOCK_ALL_LEVELS` omija oba sprawdzenia
- [x] Test: nowa gra – otwarta tylko Łąka i jej poziomy 1–3
- [x] Test: ukończony poziom 1 otwiera 4, utknięcie na 5 przy ukończonych 1–4 daje otwarte 5, 6, 7
- [x] Test: 6/10 w Łące – Zima zamknięta, 7/10 – Zima otwarta, a w niej poziomy liczone od nowa
- [x] Test: ukończenia nie po kolei (np. 1, 2, 4) liczą się poprawnie do 7 z 10
- [x] Test: tryb dev otwiera wszystko – `UNLOCK_ALL_LEVELS` sprawdza UI (mapa, „Dalej”), funkcje odblokowania zostają czyste; `__DEV__` nie da się przełączyć w teście jednostkowym
- [ ] Weryfikacja: mapa poziomów stosuje nowe reguły, testy przechodzą

## Faza B – nawigacja

### U3 Mapa biomów, poziomy biomu, nowy przepływ (L) – zależy od: U1, U2

> Mapa biomów też ma iść od dołu (Łąka na dole) i korzystać z `BIOME_LOOKS` (kolor, tło, obrazki).

- [x] `gameStore.ts`: ekran `biomes`, `biomeIndex`, `showBiomes`, `showBiome(index)`, cele „wstecz” i „Dalej” w store
- [x] `src/ui/BiomeMapScreen.tsx`: zygzak kafli biomów (kolor, nazwa, `x/10`, gwiazdki, zamknięty: „jeszcze N poziomów w {poprzedni}”)
- [x] `LevelSelectScreen.tsx`: jeden biom, nagłówek z nazwą, powrót do mapy
- [x] `HomeScreen.tsx`: „Graj” na mapę biomów, bez przycisku „Poziomy”
- [x] `WinOverlay.tsx`: „Dalej” według R14. `Hud.tsx`: powrót do poziomów biomu
- [x] `App.tsx`: nowe ekrany, Android „wstecz”: game → levels → biomes → home, skins → home
- [x] `strings.ts`: nowe teksty PL/EN
- [x] `e2e/helpers.ts`, `e2e/menus.spec.ts`: przepisane pod nowy przepływ
- [x] Test: `showBiome` ustawia ekran i biom, `openLevel` ustawia biom z poziomu, cele „wstecz” dla każdego ekranu
- [x] Test: „Dalej” – otwarty następny → gra, zamknięty następny lub ostatni w biomie → mapa biomów
- [x] Test: [E2E] start → „Graj” → mapa (Łąka otwarta, Zima zamknięta z liczbą brakujących) → Łąka → poziom 1 → wygrana → „Dalej” → poziom 2
- [x] Test: [E2E] postęp 7/10 w Łące → Zima otwarta, wejście pokazuje jej 10 poziomów
- [x] Test: [E2E] ostatni poziom biomu → „Dalej” → mapa biomów, powrót z poziomów → mapa → start
- [x] Test: [E2E] po angielsku nazwy biomów i nowe teksty
- [x] Odkryte: `Appear` i `Avatar` przeniesione do `src/ui/mapParts.tsx` (wspólne dla obu map)
- [x] Odkryte: notka „Jeszcze N poziomów: X” tylko przy najbliższym zamkniętym biomie
- [x] Odkryte: `scripts/store-screenshots.mjs` robi zrzut mapy świata (`3-world`) zamiast starej mapy poziomów
- [ ] Weryfikacja: cały przepływ działa w web preview, e2e menu i nowe e2e biomów (`e2e/biomes.spec.ts`) przechodzą

## Faza C – oprawa

### U4 Motyw biomu w scenie (L) – zależy od: U1, U3

- [x] `src/scene/biomeThemes.ts`: 7 motywów (paleta o kluczach `COLORS`, gradient nieba, kolor UI)
- [x] `src/scene/BiomeTheme.tsx`: provider i `useBiomeTheme`. `src/scene/skyTexture.ts`: gradient jako tekstura
- [x] Provider w `GameCanvas`, `HomeScene`, `SkinPreview`. `Board`, `Lights` bez bezpośredniego `COLORS`
- [x] `theme.ts`: `COLORS` jako motyw Łąki
- [x] Ekran startowy w najdalszym otwartym biomie. Mapa i poziomy biomu w jego kolorach
- [x] Test: każdy biom ma pełny motyw (klucze `COLORS`, poprawne hex)
- [x] Test: wybór motywu – poziom → jego biom, start → najdalszy otwarty
- [x] Test: [E2E] poziom z Zimy i z Wulkanu mają inne tło i płytki, strona bez błędów (pełne e2e bez błędów strony + zrzuty)
- [x] Odkryte: ekran startowy w kolorach biomu przez wspólne `furthestOpenBiome()` (też mapa świata)
- [ ] Weryfikacja: na zrzutach każdy biom ma wyraźnie inną paletę, wszystkie e2e przechodzą

### U5 Wygląd mechanik w biomach (L) – zależy od: U4

- [x] Lód (`Crumbles.tsx`), złoto i grobowiec (`Coins.tsx`, `Goal.tsx`), dźwignie i liny (`Buttons.tsx`, mosty w `Board.tsx`),
      tratwy (`Platforms.tsx`), kamienie z lawy (`ShiftingTiles.tsx`), portale (`Teleports.tsx`)
- [x] Mechaniki poza swoim biomem w kolorach biomu, kształty i animacje bez zmian. `Director.tsx`: kolory efektów
- [x] Test: każdy motyw ma kolory dla każdej z 6 mechanik
- [x] Test: [E2E] „każda mechanika przechodzi w przeglądarce” (`e2e/play.spec.ts`) dla poziomów ze wszystkich biomów, bez błędów
- [ ] Weryfikacja: zrzuty wprowadzeń pokazują styl biomu, mechaniki w późniejszych biomach są rozpoznawalne

### U6 Dekoracje i pogoda (L) – zależy od: U4

- [x] `src/scene/decorationLayout.ts`: rozmieszczenie (ziarno = id poziomu, pierścień poza polami i torami)
- [x] `src/scene/Decorations.tsx`: instancjonowane rodzaje na biom (choinki, kaktusy, palmy, pnącza, skały, planety…)
- [x] `src/scene/Weather.tsx`: śnieg, piasek, liście, bryza, żar, gwiazdy – instancjonowane, z limitem
- [x] W `GameCanvas` i `HomeScene`, rodzaje w `biomeThemes.ts`
- [x] Test: rozmieszczenie deterministyczne dla tego samego poziomu
- [x] Test: żadna dekoracja nie stoi na polu planszy ani na torze platformy
- [x] Test: liczba dekoracji i drobin w budżecie
- [x] Test: [E2E] poziom z każdego biomu otwiera się bez błędów, e2e rozgrywki przechodzą
- [x] Odkryte: dekoracje tylko w pasie szerokości planszy na ekranie (kamera kadruje szerokość planszy)
- [x] Odkryte: dekoracje i pogoda także na wyspie ekranu startowego
- [x] Odkryte (błąd poprawiony): kafle rytmu/mostów dostawały nazwę klucza palety zamiast koloru
- [ ] Weryfikacja: dekoracje i pogoda widoczne na zrzutach, płynnie na słabszym Androidzie (build preview), w przeciwnym razie mniejszy budżet

## Faza D – dźwięk, nagrody, treść

### U7 Muzyka biomów i dźwięki mechanik (M) – zależy od: U3

- [x] `make-sounds.mjs`: `music(biome)` ×7 (22 050 Hz, około 24 s) i 6 efektów sygnatur (lód, złoto, dźwignia, tratwa, lawa, portal)
- [x] Usunięcie `assets/sounds/music.wav`
- [x] `audio.ts`: muzyka bieżącego biomu, podmiana odtwarzacza przy zmianie, wariant dźwięku mechaniki. `Director.tsx`: wybór dźwięku
- [x] Test: biom → poprawny plik muzyki, mechanika w swoim biomie → dźwięk sygnatury, poza nim → ogólny
- [x] Test: zmiana biomu nie tworzy drugiego odtwarzacza muzyki
- [x] Test: [E2E] przejście między poziomami dwóch biomów bez błędów strony (e2e biomów i rozgrywki)
- [x] Odkryte: test szyfru Panterki przeniesiony do `e2e/secret.spec.ts` bez nagrywania trace (nagrywanie spowalniało 5 szybkich stuknięć)
- [ ] Weryfikacja: każdy biom brzmi inaczej, muzyka razem ≤ około 8 MB, ustawienia dźwięku i muzyki działają

### U8 Skórki biomów, nagroda, animacja odblokowania (L) – zależy od: U2, U3

- [x] `patterns.ts`: 7 nowych wzorów (różnych od istniejących). `skins.ts`: 7 skórek z polem `biome`
- [x] `rewards.ts`: nagroda za 10/10. `progressStore.ts`: przyznanie w `recordWin`, widziane odblokowania, persist `version: 5` z migracją
- [x] `WinOverlay.tsx`: skórka na karcie wygranej. `SkinsScreen.tsx`: zamknięta z opisem „Ukończ biom X”
- [x] `BiomeMapScreen.tsx`: animacja odblokowania, raz na biom. `strings.ts`: teksty PL/EN
- [x] Test: wygrana domykająca 10/10 daje skórkę i premię, powtórka już nie
- [x] Test: skórki biomu nie da się kupić (`buySkin` odmawia), wzór unikalny
- [x] Test: migracja z `version: 4` zachowuje postęp, brak widzianych odblokowań
- [x] Test: [E2E] 9/10 w Łące, wygrana ostatniego → karta pokazuje skórkę → ekran skórek ma ją jako posiadaną
- [x] Test: [E2E] animacja odblokowania nie wraca po przeładowaniu
- [x] Odkryte: `seedProgress` w e2e może zapisać `seenBiomes` (wersja 5); bez niego zapis w wersji 4 (wszystkie otwarte biomy widziane)
- [ ] Weryfikacja: pętla nagród działa, ekran skórek pokazuje skórki biomów z opisem

### U9 Teksty sklepowe, zrzuty, dokumentacja (S) – zależy od: U1–U8

- [x] `store/listing.md`: 70 poziomów, 7 biomów (PL/EN, limity znaków)
- [x] `scripts/store-screenshots.mjs`: zrzuty z kilku biomów i mapy biomów
- [x] `AGENTS.md`: biomy, role poziomów, `useBiomeTheme` zamiast `COLORS`. `docs/ROADMAP.md`: etap „Biomy”
- [ ] Test: [E2E] każdy z 70 poziomów wygrany w minimum ruchów (`e2e/levels.spec.ts`)
- [ ] Test: [E2E] skrypt zrzutów tworzy komplet PL/EN × 3 urządzenia
- [ ] Weryfikacja: pełne e2e przechodzi, zrzuty pokazują różne biomy

## Źródła

- Requirements doc: [docs/dev-brainstorms/2026-11-30-biomes-requirements.md](../../dev-brainstorms/2026-11-30-biomes-requirements.md)
- Plan techniczny: [docs/plans/2026-11-30-001-feat-biomes-plan.md](../../plans/2026-11-30-001-feat-biomes-plan.md)
