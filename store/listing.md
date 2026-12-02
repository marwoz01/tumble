# Tumble – store listing

Limits: App Store name 30, subtitle 30, keywords 100, promotional text 170, description 4000.
Google Play name 30, short description 80, full description 4000.

## English

**Name:** Tumble: Block Puzzle
**Subtitle (App Store):** Roll the block into the hole
**Short description (Play):** Roll a block through 7 worlds and drop it into the hole. 70 puzzle levels.

**Promotional text (App Store):**
Roll a tall block from a flowery meadow through snow, desert, jungle, lagoon and volcano up to space. Easy to learn, tricky to master.

**Keywords (App Store):** puzzle,block,roll,brain,logic,3d,maze,cube,tile,relaxing,offline,worlds,teaser,moves

**Description:**
Tumble is a calm 3D puzzle about a tall block that rolls end over end.
Swipe to tip it, roll it and turn it until it stands upright over the hole in the floor.
Hang it over the edge and it falls. Climb the world map from a flowery meadow all the way up to space.

• 7 worlds, 70 hand-picked levels: Meadow, Winter, Desert, Jungle, Lagoon, Volcano and Space.
• Every world brings its own idea: cracking ice, gold that opens a tomb, levers and rope bridges, rafts, lava stones, portals. Each is taught without a word of text, then mixed with the ones before.
• Every world looks and sounds its own: colours, scenery, weather and music.
• Every level is checked by a solver: you always see the minimum number of moves. Can you match it?
• Stuck? A hint arrow shows the next move of the shortest solution, and one hard level never blocks you: play the next ones and come back to it.
• Collect coins for skins, and earn a special skin for finishing each world.
• A daily gift every day you come back.
• No lives, no waiting: fall off as often as it takes. Plays offline, no account.

## Polski

**Nazwa:** Tumble: Block Puzzle
**Podtytuł (App Store):** Wtocz klocek do dziury
**Krótki opis (Play):** Przetocz klocek przez 7 światów i wtocz go do dziury. 70 poziomów.

**Tekst promocyjny (App Store):**
Przetocz wysoki klocek z łąki przez zimę, pustynię, dżunglę, lagunę i wulkan aż do kosmosu. Łatwo zacząć, trudno o wynik idealny.

**Słowa kluczowe (App Store):** łamigłówka,klocek,logiczna,puzzle,3d,labirynt,kostka,zagadka,offline,światy,ruchy,mózg

**Opis:**
Tumble to spokojna łamigłówka 3D o wysokim klocku, który przewraca się z boku na bok.
Przesuń palcem, żeby go przechylić, przetoczyć i obrócić, aż stanie pionowo nad dziurą w podłodze.
Wysunięty za krawędź – spada. Wspinaj się po mapie świata od kwiecistej łąki aż do kosmosu.

• 7 światów, 70 starannie wybranych poziomów: Łąka, Zima, Pustynia, Dżungla, Laguna, Wulkan i Kosmos.
• Każdy świat ma swój pomysł: pękający lód, złoto otwierające grobowiec, dźwignie i mosty linowe, tratwy, kamienie z lawy, portale. Gra uczy go bez słowa tekstu, a potem miesza z poprzednimi.
• Każdy świat wygląda i brzmi inaczej: kolory, krajobraz, pogoda i muzyka.
• Każdy poziom sprawdza solver: zawsze widzisz minimalną liczbę ruchów. Dasz radę ją wyrównać?
• Utknąłeś? Strzałka podpowiedzi pokaże następny ruch najkrótszego rozwiązania, a jeden trudny poziom cię nie zatrzyma: zagraj w kolejne i wróć do niego.
• Zbieraj monety na skórki, a za ukończenie każdego świata zdobądź wyjątkową skórkę.
• Prezent za każdy dzień powrotu.
• Bez żyć i czekania: spadaj, ile trzeba. Działa offline, bez konta.

## Store forms

- **Category:** Games → Puzzle (both stores).
- **Ads:** "Yes, my app contains ads" (Play Console). Ads are limited to PG content (`maxAdContentRating` in
  `src/ads/adNetwork.ts`); check that the age rating chosen below fits that, or lower it to G.
- **Age rating:** no violence, no gambling, no user content, no purchases, contains ads → PEGI 3 / Everyone (Play), 4+ (Apple).
- **App Privacy (Apple) and Data safety (Play):** the game collects nothing itself, but the Google Mobile Ads SDK does
  (device/advertising identifiers, approximate location from the IP address, ad interactions, diagnostics) for
  advertising. Fill both forms from Google's own guidance for the Google Mobile Ads SDK, which lists the exact answers.
- **Target audience (Play):** 13+. Choosing ages under 13 brings in the Families policy and its stricter ad rules.
- **Privacy policy URL:** host `store/privacy-policy.md` (e.g. GitHub Pages or a Notion page) and paste its link in both stores.
- **Screenshots:** `npm run screenshots` → `store/screenshots/<language>/<device>/`.
- **Feature graphic (Play):** `store/feature-graphic.png` (1024 × 500), made by `npm run icons`.
