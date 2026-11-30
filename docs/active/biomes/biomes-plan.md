# Biomy – plan

Branch: `feature/biomes` (od `release-prep`)
Ostatnia aktualizacja: 2026-11-30

## Podsumowanie

7 biomów po 10 poziomów (razem 70) zamiast 7 paczek „jedna mechanika na paczkę”. Każdy biom wprowadza swoją mechanikę
w swoim stylu, ma własną paletę, dekoracje, pogodę, muzykę i dźwięk mechaniki. Poziomy w biomie idą schematem
wprowadzenie → sama nowa mechanika → oddech → połączenie → finał. Nawigacja: „Graj” → mapa biomów → poziomy biomu → gra.
Kolejny biom otwiera się po 7 z 10, a w biomie mogą być otwarte do 3 nieukończonych poziomów. Komplet 10/10 daje skórkę biomu.
Wszystko przed wydaniem 1.0, więc bez migracji postępu.

| # | Biom | Mechanika | Wygląd mechaniki |
|---|---|---|---|
| 1 | Łąka | podstawy | – |
| 2 | Zima | kruche pola | pękający lód |
| 3 | Pustynia | monety | złoto otwierające grobowiec |
| 4 | Dżungla | przyciski i mosty | dźwignie, mosty linowe |
| 5 | Laguna | platformy | tratwy |
| 6 | Wulkan | pola w rytmie | kamienie z lawy |
| 7 | Kosmos | teleporty | portale |

## Obecny stan

- 60 poziomów w `LEVEL_PACKS` (`src/levels/levels.ts`) z polem `introduces`. Test wymusza rosnącą trudność w paczce,
  co kłóci się z „oddechem”.
- Odblokowanie ściśle po kolei (`isUnlocked` w `progressStore.ts`).
- Ekrany: `home | levels | game | skins`. „Graj” otwiera następny poziom.
- Jedna paleta `COLORS` importowana bezpośrednio w kilkunastu komponentach sceny.
- Jedna pętla muzyki (`music.wav`, 3,1 MB, 32 kHz), rytm bez dźwięku.

## Stan docelowy

- `src/levels/biomes.ts`: biomy z rolami poziomów (`intro | solo | breather | combo | finale`), schemat pilnowany testami.
- Czyste funkcje odblokowania (`isBiomeUnlocked`, `isLevelOpen`).
- Ekrany `home | biomes | levels | game | skins`, nowy `BiomeMapScreen`.
- Motyw biomu w scenie przez kontekst wewnątrz `<Canvas>` (`useBiomeTheme`), z gradientem nieba, dekoracjami i pogodą.
- 7 pętli muzycznych (22 050 Hz, około 24 s, jedna naraz), 6 dźwięków mechanik biomów.
- 7 skórek biomów (nie do kupienia) i animacja odblokowania biomu.

## Fazy

### Faza A – dane i zasady (gra działa na starej mapie)
- **U1 Model biomów i 70 poziomów** (XL): biomy, role, `mechanicsOf`, przydział 60 poziomów i około 10–15 nowych z generatora, testy schematu.
- **U2 Odblokowywanie** (M): 7 z 10, maks. 3 otwarte nieukończone, tryb dev.

### Faza B – nawigacja
- **U3 Mapa biomów i przepływ** (L): `BiomeMapScreen`, poziomy jednego biomu, „Graj” na mapę, bez „Poziomy” na starcie,
  „wstecz” i „Dalej” według R13–R14, e2e.

### Faza C – oprawa
- **U4 Motyw biomu w scenie** (L): paleta, gradient tła, światło, ekran startowy w najdalszym biomie.
- **U5 Wygląd mechanik** (L): pełny styl mechaniki w jej biomie, kolory biomu dla pozostałych.
- **U6 Dekoracje i pogoda** (L): instancjonowane, deterministyczne, poza polami planszy, z budżetem.

### Faza D – dźwięk, nagrody, treść
- **U7 Muzyka i dźwięki** (M): 7 pętli, 6 efektów, podmiana odtwarzacza przy zmianie biomu.
- **U8 Skórki biomów i animacja** (L): 7 wzorów, nagroda za 10/10, persist `version: 5`, animacja na mapie.
- **U9 Materiały i dokumentacja** (S): teksty sklepowe, zrzuty, `AGENTS.md`, `ROADMAP.md`, pełne e2e 70 poziomów.

Kryteria akceptacji każdego unitu są w `biomes-zadania.md` (checkboxy `Test:` i `Weryfikacja:`).

## Ryzyka i mitygacja

| Ryzyko | Mitygacja |
|---|---|
| Wydajność słabego Androida (3 Canvasy, cienie, dekoracje, pogoda) | Instancing, twarde limity, pomiar na buildzie preview w U6, w ostateczności przełącznik efektów |
| Generator słabo radzi sobie z poziomami 3+ mechanik | Finał może łączyć 2 mechaniki, wybór ręczny |
| Rozmiar aplikacji przez muzykę | 22 050 Hz mono, pętle około 24 s (razem około 8 MB lub mniej), w razie potrzeby krótsze |
| Duży zakres w 14-dniowym oknie testów Play | Fazy A i B najpierw (grywalna struktura), oprawa partiami w kolejnych buildach |
| e2e na CPU obciąża laptopa | Jeden worker, nie równolegle ze zrzutami |

## Mierniki sukcesu

- Na zrzucie widać biom bez czytania nazwy.
- Żadna mechanika nie znika na dłużej niż jeden biom (test).
- Utknięcie na jednym poziomie nie blokuje gry (testy odblokowania).
- 70/70 poziomów wygranych w minimum ruchów (solver i e2e).
- Płynna gra na słabszym Androidzie.

## Zasoby i zależności

- Generator (`npm run generate`) do brakujących poziomów, ręczny wybór.
- Build preview EAS na prawdziwym Androidzie i iPhonie do oceny wydajności i dźwięku (U6, U7).
- Bez nowych bibliotek.

## Szacunki

| Faza | Unity | Nakład |
|---|---|---|
| A | U1, U2 | XL + M (U1 to głównie treść: przydział i generowanie poziomów) |
| B | U3 | L |
| C | U4, U5, U6 | 3 × L |
| D | U7, U8, U9 | M + L + S |

## Źródła

- Requirements doc: [docs/dev-brainstorms/2026-11-30-biomes-requirements.md](../../dev-brainstorms/2026-11-30-biomes-requirements.md)
- Plan techniczny: [docs/plans/2026-11-30-001-feat-biomes-plan.md](../../plans/2026-11-30-001-feat-biomes-plan.md)
