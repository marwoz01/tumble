# Tumble – plan rozwoju

Zasada: wszystko wchodzi stopniowo. Każda nowa mechanika dostaje 2–3 poziomy, które uczą jej bez tekstu,
a solver sprawdza, że każdy poziom da się przejść i ile ruchów wynosi minimum.

## Etap 1 – podstawa gry ✅

Przewracanie klocka, spadanie, cel, licznik ruchów z minimum, restart, 10 poziomów,
lista poziomów z zapisem postępu, wibracje, scena 3D z cieniem, animacje (wejście planszy, lądowanie, wygrana).

## Etap 2 – nowe pola i przedmioty

Kolejność od najprostszych dla gracza i silnika:

| # | Mechanika | Jak działa | Status |
|---|---|---|---|
| 2a | **Pola kruszące** | Po zejściu z pola zostaje po nim dziura. Każde pole da się przejść tylko raz. | ✅ zrobione |
| 2b | **Monety otwierające otwór** | Na planszy leżą monety. Otwór jest zamknięty, dopóki nie zbierzesz wszystkich – zamknięty działa jak zwykła podłoga. | ✅ zrobione |
| 2c | **Teleporty** | Para pól: stanięcie pionowo na jednym przenosi klocek na drugie. | ✅ zrobione |
| 2d | **Pola w rytmie** | Dwa kolory pól na zmianę: jedne są po ruchu parzystym, drugie po nieparzystym. Rytm w ruchach (D1). | ✅ zrobione |
| 2e | **Platformy przenoszące** | Prom na torze: klocek stojący pionowo na platformie jedzie na drugi koniec toru; platforma tam czeka. (Wersja „o jedno pole na ruch” odpadła – klocek musi się przewrócić w każdym ruchu, więc nie dałoby się jechać dalej niż o pole.) | ✅ zrobione |
| 2f | **Przyciski i mosty** | Każde wciśnięcie przycisku przełącza wszystkie mosty: otwarte się zamykają, zamknięte otwierają. | ✅ zrobione |

Do każdej mechaniki: wygląd w scenie, animacja, testy logiki, poziomy wprowadzające.

## Etap 3 – więcej poziomów

- Paczki poziomów (np. po 15) z mechanikami z etapu 2, rosnąca trudność.
- ✅ Generator poziomów (`npm run generate`): wyżarzanie na planszach ASCII, solver ocenia każdą wersję.
  Szuka planszy z najdłuższym minimum w zadanym zakresie, która używa wymaganych mechanik i jest zwarta.
  Narzędzie dla nas – wyniki przeglądamy i wybieramy ręcznie.
- ✅ Podpowiedź: strzałka przy klocku pokazuje następny ruch najkrótszego rozwiązania. Na start 3, +1 za pierwsze
  przejście poziomu w minimum ruchów; gdy z pozycji nie da się wygrać, gra mówi to za darmo. Później: podpowiedź za reklamę.

## Etap 4 – skórki, monety, prezent dnia ✅

- ✅ Portfel monet: za pierwsze przejście poziomu, premia za wynik idealny, drobna kwota za powtórki,
  monety wylatują z karty wygranej do licznika.
- ✅ 11 skórek za monety (zebra, marmur, neon, woda, ogień, kosmos, świecący, złoty, tęczowy…):
  wzory generowane w kodzie, świecenie, płynące tekstury, światło i cząsteczki; podgląd 3D na ekranie skórek.
- ✅ Tajna skórka „Panterka” na szyfr (5× stuknięcie w tytuł ekranu skórek).
- ✅ Prezent dnia: 7-dniowa seria (monety i podpowiedzi), przerwa zeruje serię.
- ✅ Podpowiedź można dokupić za monety, gdy się skończą.

## Etap 4b – oprawa ✅

- ✅ Dźwięki (14 efektów) i muzyka w tle, wygenerowane skryptem `scripts/make-sounds.mjs`; ustawienia: dźwięki, muzyka, wibracje.
- ✅ Ekran startowy: żywa scena 3D (unosząca się wyspa, klocek w wybranej skórce), duży przycisk „Graj”, skróty do mapy, skórek i prezentu.
- ✅ Mapa poziomów jako ścieżka: wypukłe płytki zygzakiem, kolor = stan poziomu, klocek gracza na bieżącym poziomie.

## Jakość

- ✅ Testy jednostkowe (Jest): logika, solver, generator, store'y, każdy poziom rozwiązywalny.
- ✅ Testy end-to-end (Playwright, `npm run e2e`): menu, postęp i zapis, skórki, klawiatura i przeciągnięcie,
  upadek, restart, podpowiedzi, każda mechanika oraz przejście każdego poziomu w minimum ruchów w prawdziwej aplikacji.
- ✅ ESLint (`npm run lint`).

## Wydanie 1.0

- ✅ Identyfikatory (`com.marcelgames.tumble`), iPad (pełny ekran, pion), `eas.json` z profilami i auto-numeracją buildów.
- ✅ Ikona, ikona adaptacyjna i monochromatyczna Androida, splash, grafika do Play – `npm run icons`.
- ✅ Polski i angielski według języka urządzenia (z nazwami paczek i skórek).
- ✅ iPad: interfejs i plansza skalowane na tabletach (`src/ui/scale.ts`), na telefonach bez zmian.
- ✅ ErrorBoundary zamiast białego ekranu; przełącznik wyciszenia iPhone'a wycisza grę.
- ✅ Teksty do sklepów i polityka prywatności (`store/`), zrzuty ekranu – `npm run screenshots`.
- Do zrobienia po stronie kont: `eas init`, polityka prywatności pod publicznym adresem, zamknięte testy w Play
  (12 testerów × 14 dni dla nowego konta osobistego), aktualizacje OTA (`eas update:configure`), raporty awarii (Sentry).
- Do sprawdzenia na prawdziwych urządzeniach: płynność na słabym Androidzie (3 sceny z cieniami), iPad mini i tablety z Androidem.

## Etap 4c – biomy ✅

- ✅ 7 biomów po 10 poziomów (70): Łąka, Zima (kruchy lód), Pustynia (złoto i grobowiec), Dżungla (dźwignie i mosty),
  Laguna (tratwy), Wulkan (kamienie z lawy), Kosmos (portale). W każdym: wprowadzenie, sama nowa mechanika, oddech,
  połączenia ze starszymi, finał. 23 nowe poziomy z generatora, 13 starszych plansz w zapasie.
- ✅ Mapa świata i mapy biomów wspinają się od dołu; kolejny biom po 7 z 10, w biomie do 3 otwartych nieukończonych.
- ✅ Wygląd biomów w 3D: paleta, niebo, mechanika w stylu biomu, dekoracje i pogoda; ekran startowy w biomie gracza.
- ✅ Muzyka każdego biomu i dźwięk jego mechaniki.
- ✅ Skórka biomu i 150 monet za komplet 10/10; animacja odblokowania nowego biomu.
- Do sprawdzenia na urządzeniu: płynność dekoracji i pogody na słabszym Androidzie.

## Etap 5 – monetyzacja

Decyzja 2026-12-02: wersja 1.0 bez żyć, z rzadkimi reklamami pełnoekranowymi między poziomami.

| Element | Stan |
|---|---|
| **Życia** | Odpadły w 1.0: spadek tylko zaczyna poziom od nowa (kod żyć w historii, commit 767d415). |
| **Reklamy pełnoekranowe** | ✅ W kodzie (AdMob): tylko po wygranej, przy „Dalej”; nigdy na Łące, najwyżej co 3 wygrane i co 4 minuty, nigdy po ukończeniu biomu. Zasady: `src/store/adPacing.ts`. |
| **Reklamy z nagrodą** | Później. Dobrowolne: podpowiedź, cofnięcie ruchu po spadku. |
| **Zakup „bez reklam”** | Później. Jednorazowy zakup w aplikacji. |

Do zrobienia przed wydaniem z reklamami:
- Konto AdMob: aplikacje Android i iOS → ich identyfikatory w `app.json` (teraz przykładowe od Google), jednostki
  reklamowe pełnoekranowe → `RELEASE_INTERSTITIAL` w `src/ads/adNetwork.ts` (bez nich wersja sklepowa nie pokazuje reklam).
- AdMob → „Prywatność i wiadomości”: komunikat zgody RODO (formularz zgody pokazuje gra), opcjonalnie komunikat ATT na iOS.
- Nowy development build (`eas build --profile development`) – biblioteka reklam jest natywna; sprawdzić reklamę testową,
  formularz zgody (`debugGeography` EEA) i przycisk „Prywatność reklam” w ustawieniach.
- Polityka prywatności (zaktualizowana) pod publicznym adresem; formularze sklepów (`store/listing.md`).
- Opcjonalnie: `app-ads.txt` na stronie dewelopera, lista `skAdNetworkItems` dla iOS.

Wymagania techniczne (dlatego to ostatni etap):
- Reklamy i zakupy wymagają natywnych bibliotek, których **nie ma w Expo Go** – potrzebny development build
  (EAS Build, darmowe konto Expo wystarczy na start).
- Konta: AdMob (lub inna sieć), Google Play Console (jednorazowo 25 USD), Apple Developer (99 USD/rok).
- Zgody: ekran zgody RODO/UMP dla UE, na iOS zgoda na śledzenie (ATT), polityka prywatności.
- Nowe zależności (do akceptacji): np. `react-native-google-mobile-ads`, zakupy przez `expo-iap` albo RevenueCat.

## Decyzje do podjęcia

- ~~D1 – pola otwierane w czasie czy w ruchach?~~ Ustalone: w ruchach.
- ~~D2 – życia a spadki.~~ Ustalone: w 1.0 bez żyć – spadek jest głównym sposobem uczenia się planszy.
- ~~D3 – waluta skórek~~ Monety (portfel); gwiazdki zostały jako odznaka idealnego przejścia.
