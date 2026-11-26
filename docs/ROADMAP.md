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

## Etap 4 – skórki klocków ✅ (pierwsza wersja)

- ✅ 8 skórek (kolor i materiał), ekran „Skórki” z listy poziomów, odblokowanie za gwiazdki (D3).

- Skórki klocka (kolor, materiał, wzór); zmiana w ustawieniach.
- Waluta do odblokowania: gwiazdki za przejście w minimum ruchów albo monety z poziomów.
- Paleta sceny jest już w jednym miejscu (`src/scene/theme.ts`), więc skórki planszy też są możliwe.

## Jakość

- ✅ Testy jednostkowe (Jest): logika, solver, generator, store'y, każdy poziom rozwiązywalny.
- ✅ Testy end-to-end (Playwright, `npm run e2e`): menu, postęp i zapis, skórki, klawiatura i przeciągnięcie,
  upadek, restart, podpowiedzi, każda mechanika oraz przejście każdego poziomu w minimum ruchów w prawdziwej aplikacji.
- ✅ ESLint (`npm run lint`).

## Etap 5 – monetyzacja

| Element | Pomysł |
|---|---|
| **Życia** | 5 żyć, jedno życie za spadek, odnawianie co ~20 min; reklama z nagrodą daje życie. |
| **Reklamy pełnoekranowe** | Dopiero gdy gracz się wciągnie (np. od poziomu 10–15), potem co kilka poziomów, z rosnącą częstotliwością. W tym reklamy grywalne – to format sieci reklamowej, nie musimy ich budować. |
| **Reklamy z nagrodą** | Dobrowolne: życie, podpowiedź, skórka. |
| **Zakup „bez reklam”** | Jednorazowy zakup w aplikacji, wyłącza reklamy pełnoekranowe. |

Wymagania techniczne (dlatego to ostatni etap):
- Reklamy i zakupy wymagają natywnych bibliotek, których **nie ma w Expo Go** – potrzebny development build
  (EAS Build, darmowe konto Expo wystarczy na start).
- Konta: AdMob (lub inna sieć), Google Play Console (jednorazowo 25 USD), Apple Developer (99 USD/rok).
- Zgody: ekran zgody RODO/UMP dla UE, na iOS zgoda na śledzenie (ATT), polityka prywatności.
- Nowe zależności (do akceptacji): np. `react-native-google-mobile-ads`, zakupy przez `expo-iap` albo RevenueCat.

## Decyzje do podjęcia

- ~~D1 – pola otwierane w czasie czy w ruchach?~~ Ustalone: w ruchach.
- **D2 – życia a spadki.** Spadek jest w tej grze głównym sposobem uczenia się planszy, więc odbieranie życia
  za każdy spadek może frustrować. Do ustalenia przed etapem 5.
- ~~D3 – waluta skórek~~ Na razie: gwiazdki za przejście w minimum ruchów (do zmiany, jeśli wolisz inaczej).
