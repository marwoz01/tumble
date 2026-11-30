---
date: 2026-11-30
topic: biomes
---

# Biomy, przeplatane mechaniki i mapa biomów

## Problem

Dziś 60 poziomów leży w 7 paczkach i każda paczka to jedna mechanika: 8 poziomów samych teleportów, potem teleporty
znikają aż do ostatniej paczki. Gra ma jedną paletę (beż, terakota), więc wszystkie plansze wyglądają podobnie.
Brakuje poczucia podróży i różnorodności, które trzymają gracza w grze logicznej.

Zmiana: 7 biomów, każdy ze swoim wyglądem i swoją mechaniką, z poziomami, które wprowadzają nowe rzeczy stopniowo,
dają chwilę oddechu i potem łączą nowe ze starym. Wchodzi przed wydaniem 1.0, dopóki nikt nie ma zapisanego postępu.

## Wymagania

**Biomy i mechaniki**

- R1. Gra ma 7 biomów w tej kolejności, każdy wprowadza jedną mechanikę:

  | # | Biom | Wprowadza | Wygląd mechaniki biomu |
  |---|---|---|---|
  | 1 | Łąka | podstawy (toczenie, cel, spadanie) | – |
  | 2 | Zima | kruche pola | pękający lód |
  | 3 | Pustynia | monety otwierające cel | złoto otwierające grobowiec |
  | 4 | Dżungla | przyciski i mosty | dźwignie i mosty linowe |
  | 5 | Laguna | platformy | tratwy / promy |
  | 6 | Wulkan | pola w rytmie | kamienie wynurzające się z lawy |
  | 7 | Kosmos | teleporty | portale |

- R2. Mechanika pojawia się dopiero w biomie, który ją wprowadza, a potem może wracać w każdym następnym biomie.
- R3. Nie dochodzą nowe zasady gry. Biomy używają wyłącznie 6 istniejących mechanik.

**Poziomy**

- R4. Każdy biom ma 10 poziomów, razem 70. Obecne poziomy są przenoszone do biomów, w których pasują do mechaniki,
  a brakujące (około 10–15, głównie łączące mechaniki) dochodzą z generatora i są wybierane ręcznie.
- R5. Kolejność w biomie:
  1–2 wprowadzenie nowej mechaniki (łatwe, uczą bez tekstu);
  3–4 nowa mechanika sama, trudniej;
  5–6 oddech: starsze mechaniki bez nowej;
  7–9 połączenie nowej ze starszymi;
  10 finał biomu, najtrudniejszy.
  Łąka ma tylko podstawy, a w Zimie oddech opiera się na samych podstawach.
- R6. Każdy poziom ma `minMoves` równe wynikowi solvera i da się go przejść (jak dziś, pilnowane testami).

**Odblokowywanie**

- R7. Pierwszy biom jest otwarty od początku. Kolejny biom otwiera się po przejściu 7 z 10 poziomów poprzedniego.
- R8. W biomie poziomy otwierają się po kolei, ale zawsze można mieć otwarte do 3 nieprzejściowych poziomów,
  żeby gracz mógł pominąć dwa trudne i iść dalej.
- R9. Tryb developerski (wszystkie poziomy otwarte w `__DEV__`) obejmuje też biomy.

**Nawigacja**

- R10. Przycisk „Graj” na ekranie startowym otwiera mapę biomów.
- R11. Mapa biomów to ścieżka w stylu obecnej mapy poziomów. Każdy biom ma kafel w swoim stylu z nazwą,
  postępem (przejścia i gwiazdki) i stanem: zamknięty, otwarty, ukończony. Przy zamkniętym widać, ile przejść brakuje.
- R12. Wejście w biom otwiera ścieżkę jego 10 poziomów, w stylu tego biomu.
- R13. Powrót: poziom → poziomy biomu → mapa biomów → ekran startowy (także systemowy „wstecz” na Androidzie).
- R14. „Dalej” po wygranej prowadzi do następnego poziomu w biomie. Po ostatnim poziomie biomu wraca do mapy biomów.
- R15. Osobny przycisk „Poziomy” na ekranie startowym znika, bo „Graj” robi to samo. Zostają „Skórki” i „Prezent dnia”.
- R16. Ekran startowy (wyspa z klockiem, tło) wygląda jak biom, w którym gracz jest najdalej.

**Oprawa (pełna)**

- R17. Każdy biom ma własną paletę: płytki, tło i niebo, światło.
- R18. Mechanika wprowadzana przez biom ma w nim pełny, własny wygląd (kolumna „Wygląd” w R1).
  Starsze mechaniki zachowują swój kształt, ale biorą kolory i materiał biomu, w którym się pojawiają.
- R19. Wokół planszy stoją proste dekoracje biomu generowane w kodzie, np. choinki i zaspy, kaktusy i kamienie, palmy,
  pnącza, skały wulkaniczne, planety i gwiazdy.
- R20. Każdy biom ma efekt pogody lub cząsteczki: śnieg, piasek, opadające liście, bryzę, żar, migoczące gwiazdy.
- R21. Każdy biom ma własną muzykę w tle i własny dźwięk swojej mechaniki.

**Nagrody**

- R22. Odblokowanie nowego biomu pokazuje krótką animację na mapie biomów.
- R23. Przejście wszystkich 10 poziomów biomu daje skórkę tego biomu (lodową, piaskową, liściastą, lawową, kosmiczną itd.)
  i premię monet. Skórki biomów nie są do kupienia za monety.

**Teksty**

- R24. Nazwy biomów i wszystkie nowe teksty są po polsku i angielsku.
- R25. Teksty do sklepów i zrzuty ekranu są zaktualizowane: 70 poziomów, 7 biomów.

## Kryteria sukcesu

- Na zrzutach ekranu od razu widać, który to biom, bez czytania nazwy.
- Żadna mechanika nie znika na więcej niż jeden biom po wprowadzeniu (wraca w oddechu lub połączeniu).
- Gracz, który utknie na jednym poziomie, może grać dalej (R7, R8).
- Wszystkie 70 poziomów przechodzi solver i test e2e w minimum ruchów.
- Gra zostaje płynna na słabszym Androidzie mimo dekoracji i pogody.

## Granice scope'u

- Bez nowych zasad i mechanik tylko dla biomu (ślizganie po lodzie, piasek, pnącza). Odrzucone jako za drogie przed 1.0.
- Starsze mechaniki nie dostają osobnego wyglądu w każdym biomie, tylko kolory i materiał biomu (R18).
- Bez monetyzacji, żyć, reklam (etap 5 zostaje osobno).
- Bez zapisu w chmurze i bez edytora poziomów.
- Bez migracji zapisanego postępu: zmiana wchodzi przed pierwszym wydaniem.

## Kluczowe decyzje

- **Przed 1.0:** przetasowanie poziomów po wydaniu wymagałoby migracji postępu. Pracę da się zmieścić
  w 14 dniach zamkniętych testów Google Play.
- **Biom wprowadza swoją mechanikę:** motyw tłumaczy mechanikę (lód pęka, w kosmosie są portale),
  a starsze mechaniki wracają, żeby była różnorodność.
- **10 poziomów na biom:** zachowuje większość obecnych poziomów i daje miejsce na schemat z R5.
- **7 z 10 i maks. 3 otwarte:** sama reguła „7 z 10” przy ścisłej kolejności nic nie daje, bo jeden trudny poziom
  blokuje resztę biomu.
- **„Graj” na mapę biomów:** wybór gracza, kosztem dodatkowego kroku przy każdym wejściu.
- **Skórka za komplet:** daje powód, żeby wrócić do pominiętych poziomów, i wpina biomy w istniejącą ekonomię skórek.

## Zależności / Założenia

- Generator poziomów (`npm run generate`) daje radę z poziomami łączącymi mechaniki w rozmiarach podobnych do obecnych.
- Kolejność mechanik się zmienia: teleporty, dziś trzecie, stają się ostatnie, a rytm przesuwa się z czwartego na szóste miejsce.
  Krzywa trudności zostaje ułożona od nowa.

## Otwarte pytania

### Odroczone do planowania

- [R4][Techniczne] Które z 60 obecnych poziomów trafiają do których biomów, a których brakuje. Wymaga przeglądu
  mechanik każdego poziomu i jego `minMoves`.
- [R21][Wymaga researchu] Rozmiar aplikacji: 7 utworów muzycznych w WAV to około 20 MB. Krótsze pętle, niższe
  próbkowanie, czy format bez przerw w pętli?
- [R19, R20][Techniczne] Koszt dekoracji i pogody na słabym Androidzie. Ile obiektów i cząsteczek na biom,
  instancjonowanie, wyłączanie efektów na słabych urządzeniach.
- [R18][Techniczne] Jak przekazać styl biomu do komponentów mechanik w scenie, żeby jeden komponent obsługiwał wszystkie biomy.
- [R7, R8][Techniczne] Model zapisu: postęp po id poziomu zostaje, a odblokowanie liczone z biomów. Do sprawdzenia testy store'ów.
- [R13][Techniczne] Nowe ekrany w `gameStore.screen` i zachowanie systemowego „wstecz”.
- [R10][Techniczne] Testy e2e zakładają, że „Graj” otwiera poziom (`menus.spec.ts`). Do przepisania.

## Następne kroki

→ `/dev-plan` do planowania technicznego implementacji
