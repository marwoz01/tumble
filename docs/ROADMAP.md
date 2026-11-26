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
| 2e | **Platformy przenoszące** | Platforma jeździ po torze o jedno pole na każdy ruch gracza i wiezie klocek, który na niej stoi. | do zrobienia |
| 2f | **Przyciski i mosty** | Każde wciśnięcie przycisku przełącza wszystkie mosty: otwarte się zamykają, zamknięte otwierają. | ✅ zrobione |

Do każdej mechaniki: wygląd w scenie, animacja, testy logiki, poziomy wprowadzające.

## Etap 3 – więcej poziomów

- Paczki poziomów (np. po 15) z mechanikami z etapu 2, rosnąca trudność.
- ✅ Generator poziomów (`npm run generate`): wyżarzanie na planszach ASCII, solver ocenia każdą wersję.
  Szuka planszy z najdłuższym minimum w zadanym zakresie, która używa wymaganych mechanik i jest zwarta.
  Narzędzie dla nas – wyniki przeglądamy i wybieramy ręcznie.
- Podpowiedź: solver zna najkrótszą drogę z bieżącej pozycji, więc pokazuje strzałką następny dobry ruch.
  Ograniczona liczba podpowiedzi, kolejne np. za reklamę z nagrodą.

## Etap 4 – skórki klocków

- Skórki klocka (kolor, materiał, wzór); zmiana w ustawieniach.
- Waluta do odblokowania: gwiazdki za przejście w minimum ruchów albo monety z poziomów.
- Paleta sceny jest już w jednym miejscu (`src/scene/theme.ts`), więc skórki planszy też są możliwe.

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
- **D3 – co jest walutą skórek** (gwiazdki za minimum ruchów vs monety). Do ustalenia przed etapem 4.
