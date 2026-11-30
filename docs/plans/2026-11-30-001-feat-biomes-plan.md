---
title: "feat: Biomy, przeplatane mechaniki i mapa biomów"
type: feat
status: completed
date: 2026-11-30
origin: docs/dev-brainstorms/2026-11-30-biomes-requirements.md
---

# feat: Biomy, przeplatane mechaniki i mapa biomów

## Przegląd

60 poziomów w 7 paczkach „jedna mechanika na paczkę” zamieniamy na 7 biomów po 10 poziomów (razem 70).
Każdy biom wprowadza swoją mechanikę, ma własną paletę, dekoracje, pogodę, muzykę i dźwięk mechaniki.
Poziomy w biomie idą schematem wprowadzenie → sama nowa mechanika → oddech → połączenie → finał.
Nawigacja: „Graj” → mapa biomów → poziomy biomu → gra. Wszystko przed wydaniem 1.0.

## Ujęcie problemu

Gracz przez 8 poziomów z rzędu gra jedną mechaniką, która potem znika do ostatniej paczki, a wszystkie plansze
wyglądają tak samo. Biomy dają poczucie podróży, a przeplatanie mechanik daje różnorodność
(zob. źródło: docs/dev-brainstorms/2026-11-30-biomes-requirements.md).

## Śledzenie wymagań

| Wymaganie | Unit |
|---|---|
| R1–R3 biomy, mechaniki, bez nowych zasad | U1, U5 |
| R4–R6 70 poziomów, schemat, solver | U1 |
| R7–R9 odblokowywanie, tryb dev | U2 |
| R10–R16 nawigacja, ekran startowy | U3 |
| R17 paleta, R18 wygląd mechanik | U4, U5 |
| R19 dekoracje, R20 pogoda | U6 |
| R21 muzyka i dźwięk mechaniki | U7 |
| R22 animacja odblokowania, R23 skórka biomu | U8 |
| R24 PL/EN | U1, U3, U8 (każdy dodaje swoje teksty) |
| R25 teksty sklepowe, zrzuty | U9 |
| Kryteria sukcesu | testy w U1, U2; e2e w U3, U9; pomiar na urządzeniu w U6 |

## Granice scope'u

- Bez nowych zasad gry i mechanik tylko dla biomu. Logika w `src/game/` się nie zmienia.
- Starsze mechaniki w późniejszych biomach dostają tylko kolory i materiał biomu, bez osobnego kształtu (R18).
- Bez monetyzacji, chmury, edytora poziomów, migracji postępu z wydanej wersji (zob. źródło).

## Kontekst i research

### Relevantny kod i wzorce

- Dane poziomów: `src/levels/levels.ts` (`BundledLevel`, `introduces`, `LEVEL_PACKS`), `src/levels/index.ts`
  (`LEVELS`, `PACK_SECTIONS`). Kolejność gry = kolejność w `LEVEL_SOURCES`.
- Testy poziomów: `src/levels/__tests__/levels.test.ts`. Pilnują solvera, `minMoves`, mechanik przed wprowadzeniem
  (wyrażenia na znakach ASCII) i rosnącej trudności w paczce. Ten ostatni test stoi w sprzeczności z R5 („oddech”).
- Odblokowanie: `isUnlocked`, `countStars` w `src/store/progressStore.ts`. Postęp jest zapisywany po `level.id`
  (persist `version: 4`, `partialize`, `migrate`).
- Nawigacja: `Screen` i akcje `show*`/`openLevel` w `src/store/gameStore.ts`; przełącznik ekranów i Android „wstecz”
  w `App.tsx`; „Dalej” w `src/ui/WinOverlay.tsx`.
- Mapa poziomów: `src/ui/LevelSelectScreen.tsx` (zygzak `ZIGZAG`, `LevelNode`, `Appear`, `Avatar`, `PACK_COLORS`).
  To wzorzec dla mapy biomów.
- Ekran startowy: `src/ui/HomeScreen.tsx`, scena `src/scene/HomeScene.tsx` (`Sky`, `Island`, `DRIFTERS`).
- Paleta: stała `COLORS` w `src/scene/theme.ts`, używana bezpośrednio w `Board`, `Lights`, `GameCanvas`, `Goal`,
  `Crumbles`/`Director`, `Coins`, `Teleports`, `ShiftingTiles`, `Buttons`, `Platforms`, `HintArrow`, `HomeScene`, `SkinPreview`.
- Proceduralne tekstury: `src/scene/patterns.ts` (`PatternId`, `PAINTERS`, malowanie pikseli do tekstur, działa
  natywnie bez DOM). To wzorzec dla skórek biomów i gradientu tła.
- Cząsteczki: `src/scene/Particles.tsx` (`burst`), tryby cząsteczek skórek w `SkinLook.tsx`.
- Skórki: `src/scene/skins.ts` (`Skin`, `secretCode`, `visibleSkins`, `isSkinOwned`), ekonomia w `src/store/rewards.ts`.
- Dźwięk: synteza w `scripts/make-sounds.mjs` (`sfx`, `music()`, `MUSIC_RATE = 32000`), odtwarzanie w
  `src/audio/audio.ts` (pule odtwarzaczy, jeden `music` w pętli). Rytm nie ma dziś żadnego dźwięku.
- Generator: `npm run generate` (`src/game/generator.ts`) z flagami mechanik.
- Skalowanie tabletów: nowe style przez `scaledStyles`, długości w kodzie przez `sc` (`src/ui/scale.ts`).
- Teksty: `src/ui/strings.ts` (PL/EN), `Localized` + `localize` w `src/i18n/language.ts`.
- e2e: `e2e/helpers.ts` (`openMap`, `levelButton`, `?e2e` → `window.tumble`), `e2e/menus.spec.ts` zakłada, że
  „Graj” otwiera poziom. `e2e/levels.spec.ts` wygrywa każdy poziom z `LEVELS`.
- Zrzuty: `scripts/store-screenshots.mjs` wstawia postęp do localStorage.

### Wiedza instytucjonalna

- Nie ma `docs/solutions/`. Z `AGENTS.md`: żadnej logiki gry w komponentach, R3F tylko przez `src/scene/r3f.ts`,
  scena tylko animuje kolejkę `RollEvent`, każdy poziom musi być rozwiązywalny, nie używać `any`.

### Referencje zewnętrzne

- Nie były potrzebne. Wszystkie elementy mają w repo wzorce (proceduralna grafika i dźwięk, generator z solverem).

## Kluczowe decyzje techniczne

- **Biom jest danymi, nie kodem:** `src/levels/biomes.ts` (czyste TS) opisuje biom: id, nazwę `Localized`, mechanikę,
  poziomy z rolami. Wygląd biomu siedzi osobno w `src/scene/biomeThemes.ts`, żeby `src/levels` i generator nie
  importowały three.
- **Role poziomów zamiast `introduces`:** każdy poziom w biomie ma rolę `intro | solo | breather | combo | finale`.
  Testy wymuszają schemat R5 na podstawie ról i mechanik wykrytych z planszy. Zastępuje to test „trudność nie maleje
  w paczce”. Pole `introduces` jest zbędne, bo mechanika biomu plus rola `intro` mówi to samo.
- **Wykrywanie mechanik poziomu jako funkcja w `src/levels`:** dziś to wyrażenia w teście. Przenosimy je do kodu
  (`mechanicsOf`), z którego korzystają testy, przydział poziomów i ewentualnie generator.
- **Odblokowanie jako czyste funkcje:** `isBiomeUnlocked` (7 z 10 w poprzednim) i `isLevelOpen` (poziom j otwarty,
  gdy przed nim w biomie są co najwyżej 2 nieukończone, czyli otwarte do 3 nieukończonych). Zastępują `isUnlocked`.
  `UNLOCK_ALL_LEVELS` dalej omija oba sprawdzenia.
- **Motyw sceny przez kontekst React wewnątrz `<Canvas>`:** `BiomeThemeProvider` renderowany w środku każdego Canvas
  (`GameCanvas`, `HomeScene`, `SkinPreview`). Komponenty biorą kolory z `useBiomeTheme()` zamiast `COLORS`.
  Kontekst powstaje w drzewie Canvas, więc nie zależy od mostkowania kontekstów R3F.
  `COLORS` zostaje jako motyw Łąki.
- **Tło gry:** gradient nieba jako mała tekstura generowana pikselami (wzorzec `patterns.ts`) ustawiona jako tło
  sceny zamiast płaskiego koloru. Działa przy kamerze ortograficznej.
- **Muzyka:** 7 pętli po około 24 s, mono, 22 050 Hz (około 1 MB każda, około 7–8 MB razem zamiast około 22 MB).
  Zostajemy przy WAV, bo AAC i MP3 psują ciągłość pętli. Ładowana jest tylko muzyka bieżącego biomu, a przy zmianie
  biomu odtwarzacz jest podmieniany. Dzisiejszy `music.wav` znika (Łąka dostaje nowy utwór).
- **Dźwięk mechaniki biomu:** 6 nowych efektów (pęknięcie lodu, brzęk złota, drewniana dźwignia, plusk tratwy,
  bulgot lawy, warp portalu). Grają tylko dla mechaniki biomu w jej biomie, poza nim gra dźwięk ogólny.
  Rytm dostaje dźwięk tylko w Wulkanie, bo dziś nie ma żadnego.
- **Ekrany:** `Screen` = `home | biomes | levels | game | skins`. Store trzyma `biomeIndex` przeglądanego biomu,
  a `openLevel` ustawia go z poziomu. „Wstecz”: game → levels → biomes → home, skins → home.
- **„Dalej” po wygranej (R14):** następny poziom w biomie, jeśli jest otwarty. Jeśli nie jest otwarty albo to był
  ostatni poziom biomu, wraca do mapy biomów.
- **Skórki biomów:** 7 nowych wpisów w `SKINS` z polem `biome` zamiast ceny. Nie da się ich kupić, a na ekranie skórek
  widać je jako zamknięte z opisem „Ukończ biom X”. 7 nowych wzorów w `patterns.ts`, różnych od istniejących
  (np. Kosmos nie może powielać `galaxy`).
- **Nagroda za biom:** liczona w `rewards.ts` (czysto) przy `recordWin`, gdy biom staje się kompletny. Karta wygranej
  pokazuje skórkę i premię monet.
- **Animacja odblokowania:** progressStore zapisuje, które odblokowania biomów gracz już widział (persist `version: 5`).
  Mapa biomów animuje te jeszcze niewidziane.
- **Wydajność:** dekoracje przez instancing (jedna siatka na rodzaj), pogoda jako jedna instancjonowana siatka z limitem
  cząsteczek. Budżet do potwierdzenia na urządzeniu (zob. Ryzyka).

## Otwarte pytania

### Rozwiązane podczas planowania

- Przydział 60 poziomów do biomów (z źródła): robimy w U1 na podstawie `mechanicsOf` i `minMoves`. Brakujące role
  uzupełnia generator. Dokładny przydział to praca wykonawcza, nie decyzja planu.
- Format muzyki (z źródła): WAV 22 050 Hz mono, pętle około 24 s, jedna załadowana naraz.
- Styl biomu w komponentach mechanik (z źródła): kontekst motywu wewnątrz Canvas. Motyw ma paletę oraz, dla mechaniki
  biomu, wariant wyglądu.
- Model zapisu (z źródła): postęp dalej po id poziomu, odblokowanie liczone z biomów. Plus pole „widziane odblokowania”.
- Ekrany i „wstecz” (z źródła): jak w Kluczowych decyzjach.
- e2e „Graj otwiera poziom” (z źródła): przepisane w U3.
- Otwarte 3 nieukończone od startu biomu: wynika wprost z R8. Gracz może zacząć od poziomu 3, ale wprowadzenia
  są pierwsze na ścieżce i podświetlone jako bieżące.

### Odroczone do implementacji

- Dokładne kształty dekoracji, wzory skórek, palety i melodie: decyzje artystyczne, iterowane na zrzutach.
- Dokładny budżet dekoracji i cząsteczek: zależy od pomiaru na słabym Androidzie.
- Czy generator da radę z poziomami łączącymi 3+ mechaniki w rozsądnym rozmiarze: okaże się przy generowaniu.
  W razie problemów finał biomu może łączyć 2 mechaniki.
- Czy `SkinPreview` i ekran skórek mają mieć motyw biomu, czy zostają w Łące: do oceny wizualnej.

## Implementation Units

### Faza A – dane i zasady

- [x] **Unit 1: Model biomów i 70 poziomów**

**Cel:** zamienić paczki na 7 biomów po 10 poziomów z rolami, z testami pilnującymi schematu R5.

**Wymagania:** R1–R6, R24 (nazwy biomów), kryterium „mechanika nie znika na więcej niż jeden biom”.

**Zależności:** brak.

**Pliki:**
- Stwórz: `src/levels/biomes.ts` (biomy: id, nazwa `Localized`, mechanika, poziomy z rolami), `src/levels/mechanics.ts` (`mechanicsOf`)
- Modyfikuj: `src/levels/levels.ts` (plansze bez `LEVEL_PACKS`, nowe poziomy), `src/levels/index.ts` (`LEVELS` w kolejności biomów,
  `BIOME_SECTIONS` zamiast `PACK_SECTIONS`, mapowanie poziom → biom), `src/ui/LevelSelectScreen.tsx` (tymczasowo na `BIOME_SECTIONS`)
- Test (unit): `src/levels/__tests__/levels.test.ts`, `src/levels/__tests__/mechanics.test.ts`

**Podejście:**
- `mechanicsOf(source)` rozpoznaje mechaniki z planszy ASCII (te same znaki co dziś w teście).
- Wynik: 47 obecnych + 23 nowe (l61–l83), 13 zapasowych (zob. docs/active/biomes/biomes-kontekst.md).
- Przydział: obecne poziomy idą do biomów według mechanik. Poziomy z teleportami mogą trafić tylko do Kosmosu,
  z rytmem do Wulkanu lub Kosmosu itd. Braki (oddechy bez nowej mechaniki, połączenia, finały) uzupełnia
  `npm run generate` z odpowiednimi flagami, a poziomy wybiera się ręcznie.
- Id poziomów zostają, nowe dostają kolejne numery.

**Wzorce do naśladowania:** `LEVEL_PACKS`/`PACK_SECTIONS`, obecne testy markerów mechanik.

**Scenariusze testowe:**
- [Unit] 7 biomów w kolejności Łąka, Zima, Pustynia, Dżungla, Laguna, Wulkan, Kosmos, każdy z 10 poziomami. Razem 70, id unikalne.
- [Unit] Każdy poziom: parsuje się, solver go rozwiązuje, `minMoves` równe solverowi, rozwiązanie wygrywa bez spadku (jak dziś).
- [Unit] Mechanika nie występuje przed biomem, który ją wprowadza.
- [Unit] Role w każdym biomie (od Zimy): 1–2 `intro` (zawierają mechanikę biomu, ≤ 6 ruchów), 3–4 `solo` (tylko mechanika biomu
  plus podstawy), 5–6 `breather` (bez mechaniki biomu), 7–9 `combo` (mechanika biomu i co najmniej jedna starsza; w Zimie
  dopuszczalne same kruche pola), 10 `finale` (najwięcej ruchów w biomie).
- [Unit] W obrębie tej samej roli kolejne poziomy nie mają mniej ruchów.
- [Unit] Każda wprowadzona mechanika pojawia się w każdej parze kolejnych późniejszych biomów (nie znika na dłużej niż jeden biom).
- [Unit] `mechanicsOf` rozpoznaje każdą mechanikę i zwraca pusty zbiór dla planszy z samymi podstawami.

**Weryfikacja:** testy poziomów przechodzą, a obecna mapa poziomów (jeszcze bez zmian UI) pokazuje 7 sekcji biomów.

- [x] **Unit 2: Odblokowywanie biomów i poziomów**

**Cel:** reguła „7 z 10” dla biomów i „do 3 otwartych nieukończonych” w biomie, z trybem dev.

**Wymagania:** R7, R8, R9.

**Zależności:** U1.

**Pliki:**
- Modyfikuj: `src/store/progressStore.ts` (`isBiomeUnlocked`, `isLevelOpen`, `biomeProgress` zamiast `isUnlocked`),
  `src/ui/LevelSelectScreen.tsx`, `src/ui/HomeScreen.tsx` (wybór bieżącego poziomu i biomu)
- Test (unit): `src/store/__tests__/progress.test.ts` (nowy)

**Podejście:** czyste funkcje na `completed` i strukturze biomów. „Bieżący biom” = najdalszy otwarty. `UNLOCK_ALL_LEVELS` omija oba sprawdzenia.

**Wzorce do naśladowania:** `isUnlocked`, `countStars`.

**Scenariusze testowe:**
- [Unit] Nowa gra: otwarta tylko Łąka i jej poziomy 1–3.
- [Unit] Ukończony poziom 1 w biomie otwiera poziom 4. Utknięcie na 5 przy ukończonych 1–4 daje otwarte 5, 6, 7.
- [Unit] 6/10 w Łące: Zima zamknięta. 7/10: Zima otwarta, a poziomy w niej liczone od nowa.
- [Unit] Ukończenia nie po kolei (np. 1, 2, 4) liczą się poprawnie do 7 z 10.
- [Unit] Tryb dev otwiera wszystko.

**Weryfikacja:** mapa poziomów stosuje nowe reguły, testy przechodzą.

### Faza B – nawigacja

- [x] **Unit 3: Mapa biomów, poziomy biomu, nowy przepływ**

**Cel:** ekran mapy biomów, ekran poziomów jednego biomu, „Graj” na mapę, „wstecz” i „Dalej” według R13–R14.

**Wymagania:** R10–R16, R24.

**Zależności:** U1, U2.

**Pliki:**
- Stwórz: `src/ui/BiomeMapScreen.tsx`
- Modyfikuj: `src/store/gameStore.ts` (`Screen` + `biomes`, `biomeIndex`, `showBiomes`, `showBiome(index)`), `App.tsx`
  (ekrany i Android „wstecz”), `src/ui/LevelSelectScreen.tsx` (jeden biom, nagłówek z nazwą biomu, powrót do mapy),
  `src/ui/HomeScreen.tsx` („Graj” na mapę, bez przycisku „Poziomy”), `src/ui/WinOverlay.tsx` (R14), `src/ui/Hud.tsx`
  (przycisk powrotu prowadzi do poziomów biomu), `src/ui/strings.ts`
- Test (unit): `src/store/__tests__/gameStore.test.ts`
- Test (e2e): `e2e/menus.spec.ts`, `e2e/helpers.ts`, nowy `e2e/biomes.spec.ts`

**Podejście:**
- Mapa biomów korzysta z tego samego zygzaka i stylu kafli co mapa poziomów, z większymi kaflami. Kafel ma kolor
  biomu, nazwę, `x/10` i gwiazdki, a zamknięty pokazuje „jeszcze N poziomów w {poprzedni}”.
- Logika nawigacji („Dalej”, cele „wstecz”) jest w store, nie w komponentach.
- Style przez `scaledStyles`, długości przez `sc`.

**Wzorce do naśladowania:** `LevelSelectScreen` (ścieżka, `Appear`, przewijanie do bieżącego), obsługa `BackHandler` w `App.tsx`.

**Scenariusze testowe:**
- [Unit] `showBiome` ustawia ekran i biom. `openLevel` ustawia biom z poziomu. Cele „wstecz” dla każdego ekranu.
- [Unit] „Dalej”: otwarty następny → gra; zamknięty następny lub ostatni w biomie → mapa biomów.
- [E2E] Start → „Graj” → mapa biomów: Łąka otwarta, Zima zamknięta z liczbą brakujących przejść → Łąka → poziom 1 → wygrana → „Dalej” → poziom 2.
- [E2E] Postęp wstawiony z 7/10 w Łące: Zima otwarta, wejście w Zimę pokazuje jej 10 poziomów.
- [E2E] Ostatni poziom biomu → „Dalej” → mapa biomów. Przycisk powrotu z poziomów → mapa → ekran startowy.
- [E2E] Po angielsku: nazwy biomów i nowe teksty.

**Weryfikacja:** cały przepływ działa w web preview, a e2e menu i nowe e2e biomów przechodzą.

### Faza C – oprawa

- [x] **Unit 4: Motyw biomu w scenie (paleta, tło, światło)**

**Cel:** każda scena ma kolory biomu: płytki, tło z gradientem, światło. Ekran startowy w biomie najdalszym (R16),
UI map w kolorach biomu.

**Wymagania:** R16, R17.

**Zależności:** U1 (biomy), U3 (bieżący biom w store).

**Pliki:**
- Stwórz: `src/scene/biomeThemes.ts` (7 motywów: paleta o kluczach zgodnych z `COLORS`, gradient nieba, kolor UI),
  `src/scene/BiomeTheme.tsx` (provider i `useBiomeTheme`), `src/scene/skyTexture.ts` (gradient jako tekstura)
- Modyfikuj: `src/scene/GameCanvas.tsx`, `Board.tsx`, `Lights.tsx`, `HomeScene.tsx`, `SkinPreview.tsx`, `src/scene/theme.ts`
  (`COLORS` jako motyw Łąki), `src/ui/BiomeMapScreen.tsx`, `src/ui/LevelSelectScreen.tsx` (akcenty biomu)
- Test (unit): `src/scene/__tests__/biomeThemes.test.ts`

**Podejście:** provider wewnątrz każdego Canvas, motyw wybrany ze store (biom poziomu albo biom najdalszy na ekranie startowym).
Komponenty sceny przestają importować `COLORS` bezpośrednio.

**Wzorce do naśladowania:** `Sky` w `HomeScene.tsx` (gradient), malowanie pikseli w `patterns.ts`.

**Scenariusze testowe:**
- [Unit] Każdy biom ma pełny motyw (te same klucze co `COLORS`, poprawne kolory hex).
- [Unit] Wybór motywu: poziom → jego biom, ekran startowy → najdalszy otwarty biom.
- [E2E] Poziom z Zimy i poziom z Wulkanu: zrzuty pokazują inne tło i płytki. Strona bez błędów.

**Weryfikacja:** na zrzutach każdy biom ma wyraźnie inną paletę, a wszystkie e2e przechodzą.

- [x] **Unit 5: Wygląd mechanik w biomach**

**Cel:** mechanika biomu w pełnym stylu w swoim biomie, a starsze mechaniki w kolorach i materiale biomu.

**Wymagania:** R18, R1 (kolumna „Wygląd”).

**Zależności:** U4.

**Pliki:**
- Modyfikuj: `src/scene/Crumbles.tsx` (lód), `Coins.tsx` i `Goal.tsx` (złoto i grobowiec), `Buttons.tsx` i mosty w `Board.tsx`
  (dźwignie i liny), `Platforms.tsx` (tratwy), `ShiftingTiles.tsx` (kamienie z lawy), `Teleports.tsx` (portale),
  `Director.tsx` (kolory efektów), `src/scene/biomeThemes.ts` (warianty)
- Test (unit): `src/scene/__tests__/biomeThemes.test.ts`

**Podejście:** motyw mówi, która mechanika jest „sygnaturą” biomu. Komponent mechaniki wybiera pełny wariant wyglądu tylko
w swoim biomie, a w pozostałych kolory z palety. Kształty i animacje mechanik się nie zmieniają, więc gracz rozpoznaje mechanikę.
Logika i kolejka `RollEvent` bez zmian.

**Wzorce do naśladowania:** obecne komponenty mechanik, efekty w `Director.tsx`.

**Scenariusze testowe:**
- [Unit] Każdy motyw ma kolory dla każdej z 6 mechanik.
- [E2E] Test „każda mechanika przechodzi w przeglądarce” (`e2e/play.spec.ts`) przechodzi dla poziomów ze wszystkich biomów, strona bez błędów.

**Weryfikacja:** zrzuty poziomów wprowadzających pokazują styl biomu, a mechaniki w późniejszych biomach są rozpoznawalne.

- [x] **Unit 6: Dekoracje i pogoda**

**Cel:** proste proceduralne dekoracje wokół planszy i efekt pogody w każdym biomie, także na ekranie startowym.

**Wymagania:** R19, R20, kryterium płynności.

**Zależności:** U4.

**Pliki:**
- Stwórz: `src/scene/Decorations.tsx`, `src/scene/Weather.tsx`, `src/scene/decorationLayout.ts` (czyste rozmieszczenie)
- Modyfikuj: `src/scene/GameCanvas.tsx`, `src/scene/HomeScene.tsx`, `src/scene/biomeThemes.ts` (rodzaje dekoracji i pogody)
- Test (unit): `src/scene/__tests__/decorationLayout.test.ts`

**Podejście:**
- Rozmieszczenie deterministyczne (ziarno = id poziomu) w pierścieniu poza polami planszy: nigdy na polach,
  nisko lub na krawędziach, żeby nie zasłaniać gry. Jedna instancjonowana siatka na rodzaj dekoracji.
- Pogoda to instancjonowane drobiny w pudełku wokół planszy, z twardym limitem liczby.
- `CameraRig` dalej dopasowuje kadr tylko do planszy.

**Wzorce do naśladowania:** `DRIFTERS` w `HomeScene.tsx`, `src/game/random.ts` (ziarno), `Particles.tsx`.

**Scenariusze testowe:**
- [Unit] Rozmieszczenie jest deterministyczne dla tego samego poziomu.
- [Unit] Żadna dekoracja nie stoi na polu planszy ani na torze platformy.
- [Unit] Liczba dekoracji i drobin nie przekracza budżetu.
- [E2E] Poziom z każdego biomu otwiera się bez błędów, a e2e rozgrywki przechodzą.

**Weryfikacja:** zrzuty pokazują dekoracje i pogodę. Na prawdziwym słabszym Androidzie (build preview) gra jest płynna.
Jeśli nie, budżet jest zmniejszany.

### Faza D – dźwięk, nagrody, treść

- [x] **Unit 7: Muzyka biomów i dźwięki mechanik**

**Cel:** 7 pętli muzycznych i 6 dźwięków mechanik biomów, ładowanych zależnie od biomu.

**Wymagania:** R21.

**Zależności:** U3 (bieżący biom).

**Pliki:**
- Modyfikuj: `scripts/make-sounds.mjs` (`music(biome)` z różną skalą, tempem i barwą, `MUSIC_RATE` 22 050, nowe efekty),
  `src/audio/audio.ts` (muzyka bieżącego biomu, podmiana odtwarzacza przy zmianie, wariant dźwięku mechaniki),
  `src/scene/Director.tsx` (wybór dźwięku mechaniki według biomu), `assets/sounds/` (nowe pliki, bez `music.wav`)
- Test (unit): `src/audio/__tests__/audio.test.ts` (nowy: wybór utworu i dźwięku mechaniki)

**Podejście:** jeden odtwarzacz muzyki naraz. Przy zmianie biomu stary jest zwalniany, a nowy tworzony. Dźwięk sygnatury
gra tylko w biomie mechaniki. Rytm w Wulkanie dostaje dźwięk wynurzania.

**Wzorce do naśladowania:** `sfx` i `music()` w `make-sounds.mjs`, pule i `syncMusic` w `audio.ts`.

**Scenariusze testowe:**
- [Unit] Biom → poprawny plik muzyki. Mechanika w swoim biomie → dźwięk sygnatury, poza nim → dźwięk ogólny.
- [Unit] Zmiana biomu nie tworzy drugiego odtwarzacza muzyki (atrapa `expo-audio`).
- [E2E] Przejście między poziomami dwóch biomów bez błędów strony.

**Weryfikacja:** każdy biom brzmi inaczej. Muzyka razem ma około 8 MB lub mniej, a ustawienia dźwięku i muzyki działają jak dziś.

- [x] **Unit 8: Skórki biomów, nagroda i animacja odblokowania**

**Cel:** komplet 10/10 daje skórkę biomu i monety, a odblokowanie biomu ma animację na mapie.

**Wymagania:** R22, R23, R24.

**Zależności:** U2, U3.

**Pliki:**
- Modyfikuj: `src/scene/skins.ts` (7 skórek z polem `biome`), `src/scene/patterns.ts` (7 nowych wzorów),
  `src/store/rewards.ts` (nagroda za biom), `src/store/progressStore.ts` (`recordWin` przyznaje skórkę,
  widziane odblokowania, persist `version: 5` z migracją), `src/ui/WinOverlay.tsx` (pokazanie skórki),
  `src/ui/SkinsScreen.tsx` (skórka biomu zamknięta z opisem), `src/ui/BiomeMapScreen.tsx` (animacja), `src/ui/strings.ts`
- Test (unit): `src/store/__tests__/rewards.test.ts`, `src/store/__tests__/progress.test.ts`, `src/scene/__tests__/skins.test.ts`
- Test (e2e): `e2e/biomes.spec.ts`

**Podejście:** nagroda raz na biom, przyznawana przy wygranej, która domyka 10/10. Skórek biomów nie da się kupić.
Animacja odblokowania gra raz na biom.

**Wzorce do naśladowania:** `winReward`, `claimGift`, `unlockSecret`, `migrate` w progressStore, malarze w `patterns.ts`.

**Scenariusze testowe:**
- [Unit] Wygrana domykająca 10/10 daje skórkę i premię. Powtórka już nie daje.
- [Unit] Skórki biomu nie da się kupić (`buySkin` odmawia). Ma unikalny wzór, inny niż istniejące.
- [Unit] Migracja z `version: 4` zachowuje postęp i ustawia brak widzianych odblokowań.
- [E2E] Postęp z 9/10 w Łące, wygrana ostatniego → karta pokazuje skórkę → ekran skórek ma ją jako posiadaną.
- [E2E] Po pierwszym otwarciu mapy z nowo odblokowanym biomem animacja nie wraca po przeładowaniu.

**Weryfikacja:** pętla nagród działa, a ekran skórek pokazuje skórki biomów z opisem.

- [x] **Unit 9: Teksty sklepowe, zrzuty, dokumentacja**

**Cel:** aktualne materiały do sklepów i dokumentacja projektu.

**Wymagania:** R25, kryterium „po zrzucie widać biom”.

**Zależności:** U1–U8.

**Pliki:**
- Modyfikuj: `store/listing.md` (70 poziomów, 7 biomów), `scripts/store-screenshots.mjs` (zrzuty z kilku biomów i mapy biomów),
  `AGENTS.md` (biomy, role poziomów, motyw), `docs/ROADMAP.md`
- Test (e2e): `e2e/levels.spec.ts` (wygrywa wszystkie 70)

**Scenariusze testowe:**
- [E2E] Każdy z 70 poziomów wygrany w minimum ruchów.
- [E2E] Skrypt zrzutów tworzy komplet dla PL/EN × 3 urządzenia.

**Weryfikacja:** pełne e2e przechodzi, a zrzuty pokazują różne biomy.

## Wpływ systemowy

- **Graf interakcji:** `openLevel`, `recordWin`, „Dalej” i Android „wstecz” zmieniają cele. Ekran startowy, mapa, HUD
  i karta wygranej zależą od biomu.
- **Ryzyka cyklu życia stanu:** odtwarzacz muzyki musi być zwalniany przy zmianie biomu. Tekstury nieba, wzorów
  i dekoracji są cache'owane jak w `patterns.ts`, bez wycieków przy przełączaniu poziomów.
- **Parytet:** web preview i natywne buildy używają tego samego motywu. `r3f.web.ts` bez zmian.
- **Pokrycie integracyjne:** pełne e2e (70 poziomów) i e2e biomów. Wydajność dekoracji i pogody tylko na prawdziwym urządzeniu.

## Ryzyka i zależności

- **Wydajność na słabym Androidzie** (3 Canvasy z cieniami plus dekoracje i pogoda): instancing, limity, pomiar na buildzie
  preview w U6. W razie problemu zmniejszamy budżet, a w ostateczności dodajemy przełącznik efektów w ustawieniach.
- **Generator i poziomy łączone:** może dawać za długie lub za proste plansze. Akceptujemy finał z 2 mechanikami,
  a wybór zostaje ręczny.
- **Rozmiar aplikacji:** muzyka około 8 MB. Jeśli to za dużo, skracamy pętle.
- **Zakres pracy jest duży** (9 unitów). Okno 14 dni zamkniętych testów Play jest ciasne. Fazy A i B dają grywalną wersję
  z biomami, a fazy C i D to oprawa, którą można wydawać partiami w kolejnych buildach testowych.
- **e2e na CPU są wolne:** uruchamiać z jednym workerem, nie równolegle ze zrzutami.

## Fazowe dostarczanie

- **Faza A (U1–U2):** 70 poziomów w biomach z nowymi zasadami odblokowania. Gra działa na starej mapie.
- **Faza B (U3):** nowy przepływ nawigacji. Od tego momentu gra ma strukturę biomów.
- **Faza C (U4–U6):** wygląd biomów.
- **Faza D (U7–U9):** dźwięk, nagrody, materiały do sklepu.

## Dokumentacja / Notatki operacyjne

- `AGENTS.md`: biomy, role poziomów, zasada motywu w scenie (`useBiomeTheme` zamiast `COLORS`).
- `docs/ROADMAP.md`: nowy etap „Biomy”.
- `store/listing.md` i zrzuty: U9.

## Źródła i referencje

- **Dokument źródłowy:** [docs/dev-brainstorms/2026-11-30-biomes-requirements.md](../dev-brainstorms/2026-11-30-biomes-requirements.md)
- Kod: `src/levels/`, `src/store/progressStore.ts`, `src/store/gameStore.ts`, `src/ui/LevelSelectScreen.tsx`,
  `src/scene/theme.ts`, `src/scene/patterns.ts`, `scripts/make-sounds.mjs`, `src/audio/audio.ts`
