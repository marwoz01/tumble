This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## This project: Tumble

A 3D rolling-block puzzle. Screens switch through `screen` in `src/store/gameStore.ts`; there is no Expo Router.

- `src/game/` — pure TypeScript game logic (types, roll geometry, rules, session, BFS solver, ASCII parser). No React or three imports.
- `src/levels/` — bundled boards as ASCII (`levels.ts`, by id) and the 7 biomes (`biomes.ts`): each biome lists its 10 level ids,
  introduces one mechanic and follows the role pattern intro, intro, solo, solo, breather, breather, combo ×3, finale.
  Tests enforce the roles (`mechanicsOf` reads a board's mechanics) and that `minMoves` equals the solver's result.
  Boards no biome uses stay in `levels.ts` as spares. A biome opens only when every level of the previous one is finished;
  at most 3 unfinished levels are open at a time (`isBiomeUnlocked`, `isLevelOpen` in `src/store/progressStore.ts`).
  "Play" on the home screen opens the level map of the biome being climbed (`play` in `gameStore`).
  Boards grow: the last four levels of each biome are bigger on average than the previous biome's (tested).
  Difficulty marks (`levelDifficulty` in `biomes.ts`): positions 4 and 8 are hard, the finale super hard (meadow: only a
  hard finale); hard levels need more moves than the level before, pay ×2/×3 coins and show a warning banner.
- No lives in 1.0: a fall only starts the level over (the removed lives system is in git history, commit 767d415).
- Ads (Google AdMob, `react-native-google-mobile-ads`): only full-screen ads between levels, when "Next" is pressed on
  the win card. When, is decided by `src/store/adPacing.ts` (pure, tested): never before the first biome is finished,
  at most one per 3 wins and 4 minutes, never after the win that finishes a biome; not saved, each app start is ad-free.
  The store calls the `AdsPort` (`src/store/ads.ts`); `src/ads/adNetwork.ts` is the native side (Google's consent
  form, SDK, interstitial, music paused while an ad plays), `adNetwork.web.ts` a no-op. Ads and the consent form start
  at the first app start after the first biome. Development builds show Google's test ads; release builds show none
  until our ad unit ids are set in `adNetwork.ts` (and our AdMob app ids replace Google's sample ones in `app.json`).
  The library is native: Expo Go and development builds made before it simply run without ads.
- `npm run generate -- --moves 14-20 --teleport` — level generator (`src/game/generator.ts`, run by `scripts/generate-levels.ts` through Node type stripping); prints candidates to pick by hand. `--min-tiles N` asks for bigger boards.
- `src/scene/` — React Three Fiber scene. Import R3F only through `src/scene/r3f.ts` (native) / `r3f.web.ts` (web preview).
  Colours come from the biome theme (`useBiomeTheme()`, `src/scene/biomeThemes.ts`), provided inside each Canvas; never import
  `COLORS` in a scene component. Decorations and weather per biome: `scenery.ts`, `decorationLayout.ts` (stays off the board,
  tall ones never in front of it, within the width the camera shows).
- Maps climb from the bottom: the first biome and level 1 sit at the bottom, the screen opens at the player's spot.
- Biome pictures of the menus (each biome's floating island on the world map and at the foot of its level map, its
  decorations beside the level path) are rendered from the game's own models: `npm run art` (scenes in
  `scripts/biomeArt.ts`, three.js in a local Chromium) writes `assets/biomes/*.png` and `frames.json` (sizes and anchors,
  read by `src/ui/biomeArt.ts`). Never edit the PNGs by hand; re-run it after changing scenery, palettes or the island plans
  (a test checks `frames.json` is current). Island maps are rectangles of land, like level boards.
- Sounds and music are synthesized by `node scripts/make-sounds.mjs` (one loop per biome, 22 kHz); each biome's mechanic has
  its own sound (`mechanicSound`), the music follows the biome on screen (`musicBiomeFor`).
- `src/ui/` — screens and overlays. `src/store/` — Zustand stores; the logical state changes instantly, the scene only animates queued `RollEvent`s.
- `src/polyfills.ts` must stay the first import in `index.ts` (three >= 0.186 calls `process.emitWarning`, which React Native lacks).
- Rules: no `any`, no game logic in components, every level must stay solvable (`npm test`).
- Web preview: `npx expo start --web`; `?level=3&moves=eesw` opens a level and replays moves.
- End-to-end tests: `npm run e2e` (Playwright, local Chrome, WebGL on SwiftShader). It builds the web export and serves it on port 8790;
  `?e2e` exposes the stores as `window.tumble` so tests wait for animations instead of sleeping. `e2e/levels.spec.ts` wins every level.
- Lint: `npm run lint` (ESLint flat config, `eslint-config-expo`).
- Languages: Polish and English, picked from the device language (`src/i18n/language.ts`; web preview: `?lang=en`).
  Every user-facing text goes into both `PL` and `EN` in `src/ui/strings.ts`; biome and skin names are `Localized` records.
- Tablets: UI lengths scale with `UI_SCALE` (`src/ui/scale.ts`, exactly 1 on phones). Create UI styles with
  `scaledStyles(...)` instead of `StyleSheet.create`, and wrap lengths computed in code with `sc(...)`.
- Store assets: `npm run icons` redraws the icon, splash and Play feature graphic (`scripts/make-icons.mjs`);
  `npm run screenshots` writes store screenshots to `store/screenshots/` (heavy: WebGL on the CPU). Listing texts and
  privacy policy: `store/listing.md`, `store/privacy-policy.md`.
- e2e without a local Chrome: `PW_CHANNEL=msedge npm run e2e -- --workers=1` (each worker renders WebGL on the CPU).
  A running `expo start` shares Metro's cache with the web export and slows both down: stop it before long e2e runs.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
