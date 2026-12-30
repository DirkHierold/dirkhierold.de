<system_context>
Dirk Hierold's website and all his apps and games in ONE repo: a single Vite + React single-page app that is one PWA, deployed to GitHub Pages. The home page lists the apps; every app lives under its own path (e.g. /balancly). One package.json and one vite.config.ts keep the tech stack from drifting apart; one shared Tailwind/shadcn theme keeps the design consistent.
</system_context>

<critical_notes>
## MISSION CRITICAL RULES

1. **ALWAYS USE LATEST DEPENDENCIES** - **NEVER DOWNGRADE DEPENDENCIES**. Always use the latest stable versions and proper tooling to check versions. Never guess or assume versions.

2. **macOS commands only** - Development happens on a Mac (zsh). Every command in the docs must work with the tools macOS ships (BSD, not GNU): edit in place with `sed -i '' 's/old/new/' <file>` or `perl -pi -e 's/old/new/' <file>`, open pages with `open <url>`.

3. **ALWAYS test locally in the browser** - After every change to the site, build it, start `npm run preview` as a background task, check the change in a real browser (phone and desktop width, no console errors), then stop the server again. Do this before reporting a change as done and before every commit. Never start a server in the foreground: it does not exit.

</critical_notes>

<paved_path>
## ARCHITECTURE (PAVED PATH)

### Tech Stack (one version of everything, in the root package.json)
- **Vite 8** + **React 19** + **TypeScript 7** (strict, no `any`)
- **React Router 8** (data mode, `createBrowserRouter`), apps are lazy-loaded routes
- **Tailwind CSS 4** + **shadcn/ui** (style `radix-vega`, see `components.json`), icons from `lucide-react`
- **vite-plugin-pwa**: ONE manifest and ONE service worker for the whole site (scope `/`)
- **GitHub Pages** via `.github/workflows/deploy.yml` (push to `main` deploys)

### Adding an App (convention, no registration needed)
1. Create `src/apps/<slug>/index.tsx` with a **default export** component (the whole app).
2. Create `src/apps/<slug>/meta.ts` exporting `meta: AppMeta` (title, description, order, `thumbnail`) and add `src/apps/<slug>/thumbnail.png`: a square screenshot of the running app, 192 x 192 px, without language-dependent text.
3. Done: `src/apps/index.ts` picks it up via `import.meta.glob`, the router serves it at `/<slug>/*`,
   the home page shows a tile, and `vite.config.ts` emits `dist/<slug>/index.html` for GitHub Pages.

### Rules for App Code
- **Header**: use `AppHeader` from `@/components/app-header` (back link, title, theme toggle). No own headers; game scores belong in its `center` or `end`, not on the playing field. No restart buttons in any app: a run starts again from the `GameOverlay` card. Only exception: Sortly, a puzzle of levels, has undo (as often as you like) and restart-level icon buttons in its header's `end`. Sub-pages of an app set `back` to their parent path (or a handler that saves first); `start` replaces back link + title, e.g. with a close button.
- **Game screens**: start / win / game-over cards use `GameOverlay` from `@/components/game-overlay`. Start cards name the goal only, no device-specific control hints (no finger / mouse, keys, tilt). Only exception: Balancly's labyrinth board carousel (see 2D games below).
- **Game logic** stays framework-free in plain TS classes (`new Game(...)`, `dispose()`) that report state through callbacks; the React component owns all UI.
- **Theme**: use `useTheme()` from `@/components/theme-provider`; never add a second ThemeProvider.
- **Full-screen apps**: put `game-surface` (games: no touch gestures at all) or `app-surface` (other apps: no page scroll, pinch zoom kept) on the app's root element. NEVER style `html`/`body`/`#root` globally.
- **Language**: the whole site speaks the browser language (German for `de*`, English otherwise), detected once in `src/lib/i18n.ts`; `main.tsx` sets `<html lang>`. NEVER hard-code UI text: shared components and site pages use `t` from `@/lib/messages`, each app has `lib/i18n.ts` with `createTranslator({ de, en })` (both languages, same keys, `{name}` placeholders). This is the ONE translation framework: no own dictionaries or translate functions, no texts in `meta.ts`, game scenes or domain code. `src/lib/i18n.test.ts` checks every app automatically (same keys and placeholders, no untranslated German). Static files (`index.html`, PWA manifest) use English, the fallback. Brand names (app titles) stay untranslated. Music is a looper (chord, melody and rhythm track on a 16th-note grid in 4/4, 3/4 or 6/8; loop rules in `lib/loop.ts`, chords of a key in `lib/theory.ts`, audio in `lib/engine.ts` with one volume channel per track). Its play view holds only record, play, one timeline of all tracks and the instrument: chord pads, for every melody instrument the same keyboard in the key (3 octaves, the key on the big keys, every note once) and 3 × 3 drum pads; mixer, tempo, time signature, length, key, instrument and metronome live in its settings view (`components/settings-view.tsx`); its note names follow the language through `displayNote` (German H, B, Fis, Es); stored ids stay international. Dates go through `locale` / `Intl`.
- **Tab title**: call `useDocumentMeta({ title })` from `@/hooks/use-document-meta` in the app component; it restores the site's title on unmount.
- **Imports inside an app**: use `@/apps/<slug>/...` for the app's own modules and `@/components/...`, `@/lib/...` for shared ones. App-only CSS (no Tailwind) goes into the app folder and is imported by its `index.tsx`.
- **Plain JS domain code** is allowed (`allowJs`), e.g. Mathly's `engine/`.
- **Tests**: Vitest is the one test runner (config in `vite.config.ts`, environment `happy-dom`, setup `src/test/setup.ts` with jest-dom matchers). Put `*.test.{js,ts,tsx}` next to the code or in the app's `test/` folder; use `@testing-library/react` for component tests. Read files with `resolve(import.meta.dirname, ...)`, not `new URL(..., import.meta.url)`.
- **Cleanup on unmount**: the page is not reloaded between apps. Every app must stop its
  `requestAnimationFrame` loops, remove window listeners, close its `AudioContext`, and dispose WebGL
  (`renderer.dispose()` + `renderer.forceContextLoss()`) in the effect cleanup.
- **localStorage**: all apps share one origin; always build keys with `storageKey("<slug>", "<key>")` from `@/lib/storage`.
- **Last page**: opening the site at `/` (browser or home screen icon) continues at the page that was open last (`src/lib/last-page.ts`, wired up in `src/router.tsx`); deep links always win. So every app URL must work when opened directly, and redirect to a parent page when its data is gone.
- **Nested routes** inside an app: render `<Routes>` with relative paths in the app's `index.tsx` (the app is mounted at `/<slug>/*`) and keep absolute links in one `lib/paths.ts` (see `src/apps/chess`). Redirect with `<Navigate>`, never call `navigate()` during render.
- **2D games** draw on a plain canvas, without a game engine. `index.tsx` renders `GameView` and creates the game with `useGame` (both from `@/game/game-view`); `game.ts` holds the `Game` class. Scores go into `GameView`'s `center` (`GameStats` with one `GameStat` per value: icon + number, the i18n text as label; `compact` ones can be stacked), icon buttons into `end`. Bests of today and of all time come from `BestResult` in `src/game/records.ts` (Dash: today's furthest percent; Balancly: times). Build on `src/game/`: `Field` (scaling, high-density screens, shake), `GameLoop`, `DragControl`, `Particles`, `math`, `shapes`. Move everything by `deltaTime`, never per frame (screens run at 60 or 120 Hz). Keep rules that need tests free of canvas and input (see `src/apps/dash/run.ts`). Dash's course is drawn as text in `src/apps/dash/level.ts` (one character per 50 px cell, sections stacked from the floor up); `run.test.ts` solves every section and fails if a jump needs a tighter timing than a double spike (7 frames). Sprites are loaded from `/game-assets/...`; level data lives in the app folder. Only Balancly is 3D (Three.js + Rapier): one scene and one physics world for all its modes (`levels.ts` holds the level data, `rules.ts` the tested rules). Its parcours is one long course (`PARCOURS`, sections from easy to hard like Dash's level, timed: today's and the all-time best time), laid out with `Path` in `levels.ts` (`straight`, `turn`, `ramp` up or down, `goal`), so pieces always join; `rules.test.ts` checks the route for solid ground and free of walls; falling more than 3 m below the route loses. Its labyrinth (`LABYRINTHS`: boards `easy`, `medium`, `hard`, each with its own best times) is drawn as text in `levels.ts` like Dash's level (cells of 0.5 m: `#` wall, `O` hole, `S` start, `1`–`9`/`a`–`z` waypoints, `G` goal); the route from S over the waypoints to G is drawn on the board as a dashed line, and `rules.test.ts` checks it keeps clear of walls and holes. Holes are cut into the floor (its collider is the mesh, a Rapier trimesh); `holeUnder` catches the marble once its centre is over one, so a fast ball never jumps a hole. The labyrinth is the one mode without the `GameOverlay` card: its start, win and game-over screen is the board carousel in `board-picker.tsx` around the field (heading with the mode switch above, arrows on the field, holes, best times and start button below). The 2D camera shows the whole level if it fits and scrolls with the marble otherwise, and its 2D/3D switch only changes the camera (`camera.ts`: top-down orthographic or following perspective); its colours also come from `gamePalette()`. Sortly (pour colours between phials until each holds one) keeps its rules in `rules.ts` (pour, hidden layers anywhere below the top, ice, locks that open when their colour is done (drawn as a cloth that hides all but the bottom layer, with a phial in the colour to sort), keys (drawn as keys) that sit inside a colour layer and open every vault of their colour once that layer is poured out (several per level possible; a vault is an opaque grey cabinet with a padlock in the key's colour, and neighbours on one shelf with the same vault share one cabinet, drawn by `game.ts`), fixed phials in a holder that can only be poured into, done = a tube holding all of one colour, closed with a cork; the board changes at once on a pour, so the next pour can be tapped while one still flows: pours of other phials run alongside, a running pour of the same phial ends at once; a freed key flies to its cabinet and the doors slide open before the phials can be used) and builds its endless levels in `levels.ts`: level 1 is a fixed two-move tutorial with a pointer and a hint text, every later level is generated from a seed of its number (the same on every device) and only kept if `solver.ts` solves it within a small search limit (how many moves it takes does not matter; the game shows the stuck card once no move is left; its button only closes it and leaves the field as it is, the player undoes or restarts in the header); `STEPS` raise colours (up to 10), hidden share and the number of features step by step up to `HARDEST_LEVEL` (120: all features at once; 12 phials on three rows, two on each side of a tall fixed phial in the middle (`Tube.tall`, one colour, its layers stretched); cabinets around two neighbours; no phial starts empty: the room is spread over phials of different heights, at most one can be emptied with the first move, see `emptiableCount`); the field picks the row count that makes the phials largest, and the liquid of a full phial reaches into its shoulders so it looks full; `FEATURE_LEVELS` says where each feature (hidden colours 8, ice 15, small phials 25, lock (cloth) 35, key and cabinet 45, fixed phial 55) is introduced with a `GameOverlay` card that shows it (`components/feature-preview.tsx`, drawn with the game's own `draw.ts`), after that it comes back now and then. `sortly.test.ts` checks the rules and that the levels are solvable and built fast. The reached level is stored; there are no other helpers (no extra phials, no shuffle). Hidden jump: switching the theme 6 times within 3 s jumps to `HARDEST_LEVEL` (levels played after a jump are not saved); from there on the header shows a skull instead of the flag.
- **No sound, no vibration**: games and apps play no sound (no music, no effects, no tones), never vibrate and have no sound switch. Only Music makes sound, and there it is always on (its mixer only mutes single tracks).
- **Game look (one for all games)**: the field lies on the theme's background (white / black) in a thin rounded frame; colours come ONLY from `src/game/palette.ts` (`gamePalette()`: yellow player and target, red enemies and hazards, grey blocks, `surface` for play areas; `liquids` for colours that must be told apart, `ice`, `cork`), never own hex values. Sortly draws richer glass phials (gradients, shine, glow) on that same background; their shades are computed from palette colours. `Field.begin()` paints the background and redraws on a theme change. No dark outlines (they vanish in dark mode).
- **Big binaries** (wasm, audio): they are runtime-cached by the service worker, not precached. Add new file types to `runtimeCaching` in `vite.config.ts`.

### Build Verification Process
```bash
npm test           # vitest run: all src/**/*.test.{js,ts,tsx} (also runs in CI before the build)
npm run build      # tsc + vite build: the check to run after every change
npm run preview    # serves dist/ at http://localhost:4173: run in the background, stop it after the check
open http://localhost:4173   # or drive a headless browser
```

### Dependency Management Workflow
```bash
npm outdated                 # check what needs updating
npm view <package> version   # verify the latest version, never guess
npm install <package>@latest # update; then npm run build, fix issues, never downgrade
```
</paved_path>

<file_map>
## FILE MAP
- `index.html` - the single HTML entry (meta tags, favicons)
- `vite.config.ts` - the single Vite config: PWA, route shells for GitHub Pages, `@` alias
- `src/main.tsx` - entry: ThemeProvider + RouterProvider
- `src/router.tsx` - all routes: site pages + one lazy route per app
- `src/routes/` - site pages (`home.tsx` with one tile per app, `not-found.tsx`) and layouts (`root.tsx` with scroll restoration: the home page always reopens where it was left, and `NavigationProgress`, a thin bar at the top while a lazy app loads; home tiles show a spinner via `NavLink` `isPending`, `site-layout.tsx`)
- `src/apps/index.ts` - app registry by convention (globs `src/apps/*/index.tsx` and `meta.ts`)
- `src/apps/<slug>/` - one folder per app (currently: `balancly`, `mathly`, `chess`, `music`, `poke-zen`, `prototype`, `rescue`, `evade`, `dash`, `left-or-right`, `sortly`); larger apps keep their own `components/`, `hooks/`, `lib/` inside it and may have a spec (e.g. `src/apps/mathly/spec.md`)
- `src/game/` - shared base of the canvas games: `game-view.tsx` (`GameView`, `useGame`, `GameStats`, `GameStat`), `records.ts` (`BestResult`: best of today and of all time in localStorage), `field.ts`, `palette.ts` (the one game palette for light and dark, `onThemeChange`), `loop.ts`, `math.ts`, `shapes.ts` (player, target, enemy, block, spike), `particles.ts` (trails and bursts, in given colours or the characters'), `drag-control.ts`, `tilt.ts` (`TiltReference`: device tilt relative to the position at game start, used by Balancly)
- `src/components/ui/` - shadcn components (add new ones with `npx shadcn@latest add <name>`)
- `src/components/` - shared components: `app-header`, `game-overlay` (start/win/game-over card), `site-header`, `site-footer` (GitHub and email links), `theme-provider`, `theme-toggle`, `github-icon`
- `src/lib/` - `storage.ts` (namespaced localStorage keys), `i18n.ts` (browser language de/en, `createTranslator`), `app-meta.ts`, `last-page.ts` (reopens the last page), `utils.ts` (`cn`)
- `src/hooks/` - `use-document-meta.ts` (per-page title/description), `use-theme-color-meta.ts`
- `src/styles.css` - the one Tailwind theme (shadcn tokens, `success` and `series-1..5` colours, `app-surface`/`game-surface`, safe-area utilities, animations `pop`, `celebrate`, `shake`, `halo`, `progress`)
- `public/` - avatar and the one app icon for light and dark mode: `icon.svg` (full-bleed source of `icon-*.png` and `apple-touch-icon.png`) and `favicon.svg` (rounded, source of `favicon.ico`); `public/game-assets/` (sprites of the games), `public/music-assets/` (Music samples: piano Salamander and guitar nylon CC BY 3.0, kalimba, recorder and drums VCSL CC0; credits in `src/apps/music/lib/instruments.ts`) and `public/poke-zen-assets/` (Pokémon GIFs) are runtime-cached, not precached
</file_map>
