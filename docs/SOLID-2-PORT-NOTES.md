# Solid 2.0 + Cloudflare Workers port — evaluation notes

Date: Sun 13 Dec 2026 (NZDT). Branch: `feat/solid-2-cloudflare-workers`, based on `origin/main` at `e94f0bc`.

Goal: port the UI layer of Molecular Viewer from React 19 + Zustand 5 to **Solid 2.0**, and set up **Cloudflare Workers (static assets)** as the hosting target, as a deliberate evaluation. The Three.js WebGL2 engine, PDB/mmCIF parsers, RCSB fetching and Web Worker were kept as they were.

## Summary

- The port builds, typechecks, lints and passes all tests. Lint now works; on `main` it failed before linting anything.
- A headless-browser comparison ran the same 41 checks against the Solid build (served by `wrangler dev`) and the original React build. Both passed 40 of 41, with no console errors. The one failure is a problem with the test script: double-click measurement failed identically on React.
- The production bundle went from 803.8 KB to 677.3 KB raw (−126.6 KB, −16%), and from 221.3 KB to 182.7 KB gzipped (−38.5 KB, −17%). Almost all of that is the framework: React + ReactDOM + Zustand is 60.7 KB gzipped, and Solid is 23.5 KB gzipped.
- Nothing was deployed to Cloudflare, and no Cloudflare settings were changed.

## 1. Deliberate choices

### State management: Zustand → one Solid store

- **One store, slices kept.** Zustand's five slices (`molecule`, `viewer`, `selection`, `library`, `tour`) became one `createStore<AppState>` from `solid-js`. `createStore` moved into core in 2.0; `solid-js/store` no longer exists. Each slice file still owns its initial state and its action functions. Actions are composed in `src/store/index.ts`, and each slice's actions only get a setter typed to that slice's fields (`src/store/types.ts`).
- **Draft-first writes.** Every action is `set(s => { s.x = … })`. A multi-slice operation such as loading a structure is a series of synchronous draft writes that land together in one microtask flush.
- **Context instead of a module singleton.** The store is created in `src/main.tsx` and provided with `<AppStoreContext value={createAppStore()}>`. The context is the default-less 2.0 form, so using it outside the provider throws. This follows the Solid 2 guidance that module-scope state is for constants. Components call `const [state, actions] = useAppStore()`. Zustand's selector hooks (`useStore(s => s.x)`) aren't needed: Solid tracks each `state.x` property read.
- **`markRaw` for Three.js data.** Solid stores wrap plain objects and arrays in reactive proxies. `MoleculeData` holds thousands of atoms that Three.js walks every rebuild, and proxy access would add cost and change object identity. So `data`, `selectedAtom`, `pendingMeasureAtom`, measurements and saved tour states are stored with `markRaw(...)`, and the store hands back the original object. A new test asserts `state.data === minimalData`. These values were only ever replaced, never mutated in place, in the Zustand version too, so nothing is lost by not proxying them.
- **`Set` replacement.** `visibleChains` is a `Set`, which Solid stores treat as a leaf (it isn't wrapped). `toggleChainVisibility` builds a new `Set`, as the Zustand code did.
- **Reads lag writes.** Solid 2 setters don't update reads until the microtask flush, or `flush()`. `exitTour()` returns the saved state, so it now reads it **through the draft** inside the setter. Reading the committed store could return a stale value if a tour was started earlier in the same tick. A regression test covers this.
- **Hooks.** `useStructureLoader` no longer needs `useCallback`, because Solid component functions run once and the returned functions are stable. `useEmbedBoot` uses `onSettled` (the 2.0 replacement for mount effects) for the one-time URL boot. A `createMemo` decides when the embed tour is ready, so the start-tour effect doesn't re-fire on unrelated writes.

### UI layer

- React effects in `ViewerCanvas` became Solid split effects: `createEffect(compute, apply)`. Inputs are read in the compute phase and Three.js is only touched in the apply phase. Effects run in creation order, which matches the old React effect order (load, then bond refresh, then display settings).
- The viewer instance is held in a **signal**, not a ref, so every bridge effect re-runs once the viewer exists. That replaces React's `requestAnimationFrame` retry for "data arrived before the viewer".
- `App` passes the viewer to `ControlsPanel`/`TourSelector` as a plain `viewer` prop instead of a ref object.
- React's `useTransition` around representation and tour-step changes was removed. Solid updates are fine-grained, so there is no whole-tree re-render to defer. The `.pending` style classes are simply never applied now; the CSS is unchanged.
- `className` → `class`, `htmlFor` → `for`, and conditional classes use Solid's object/array `class` form. Text inputs use `onInput`. Inputs that transform text (uppercase accession) also write the result back to the element, as the Solid 2 input guidance recommends.
- **Shared JSX can't be reused.** React element descriptions can be rendered in two places; Solid JSX creates real DOM nodes. `App`'s `viewerContent` value became a local `ViewerArea` component.

### Build and tooling

| Package | Before | After | Why |
|---|---|---|---|
| `react`, `react-dom`, `zustand` | 19.x / 5.x | removed | |
| `solid-js`, `@solidjs/web` | – | 2.0.5 | 2.0 stable (`latest` on npm) |
| Solid Vite plugin | `@vitejs/plugin-react` 4 | `@solidjs/vite-plugin` 3.0.1 | Solid 2 compiler plugin. `vite-plugin-solid` `latest` (2.11.17) still targets Solid 1.x |
| `vite` | 6 | 8.4.2 | `@solidjs/vite-plugin` 3.0.1 requires Vite `^8 \|\| ^9` |
| `vitest` | 2.1 | 5.1.2 | to match Vite 8 |
| `vite-plugin-pwa` | 0.21.2 | 2.0.0 | 0.21's peer range stops at Vite 6 |
| `@solidjs/testing-library` | – | 1.0.0-rc.2 | the Solid 2 line; `latest` (0.8.10) is Solid 1 |
| `eslint-plugin-react` (missing), `eslint-plugin-react-hooks` | – | `eslint-plugin-solid` 0.20.1 | |
| `@solidjs/diagnostics` | – | 2.0.5 | test-time diagnostics assertions |
| `wrangler` | – | 4.173.1 | |

- The bundler change (Vite 6/Rollup → Vite 8/Rolldown) is **forced by the Solid 2 plugin**, not chosen. To keep the metrics honest, a control build of the React app on Vite 8 is included in section 5.
- `tsconfig.json`: `"jsx": "preserve"`, `"jsxImportSource": "@solidjs/web"`. The 2.0 skill says `solid-js` no longer owns the JSX runtime.
- `vitest.config.ts`: the import gained the `.ts` extension, which silences Vite 8's `configLoader: 'native'` warning.
- PWA: the `VitePWA` options are unchanged. The service worker is still generated, precaches 7 entries, and registers in the browser (checked in the E2E run).
- Not used: `@cloudflare/vite-plugin`. It targets Workers with server code, and this app is static client assets only.

### Cloudflare Workers

`wrangler.jsonc`:

```jsonc
{
  "name": "molecular-viewer",
  "compatibility_date": "2026-12-13",
  "assets": { "directory": "./dist", "not_found_handling": "single-page-application" },
  "observability": { "enabled": true }
}
```

- **Assets-only Worker:** there is no `main` script, so requests are served straight from static assets with no Worker invocation. The app has no backend, so this is the simplest and cheapest shape.
- **SPA fallback:** the app reads query params (`?embed=true&tour=…`) on `/`, but unknown paths fall back to `index.html` as well, which is harmless for a client-only app.
- **SPA fallback nuance:** with `single-page-application`, a request for a missing hashed file such as `/assets/missing.js` also returns `200` with `index.html`, not 404. Checked with `wrangler dev`. This only matters if a stale client asks for a chunk that no longer exists; it would then get HTML where it expects JS. If that becomes a problem, serve `/assets/*` without the fallback, which needs a small Worker script with `run_worker_first`.
- `public/_headers` sets `Cache-Control: public, max-age=31536000, immutable` on `/assets/*` (content-hashed files). `sw.js`, `index.html` and `registerSW.js` keep Cloudflare's default `max-age=0, must-revalidate`, so updates are picked up. `_headers` itself is not served.
- `.nvmrc` = `24`. Workers Builds now defaults to Node 24. `.gitignore` adds `.wrangler`.
- Scripts: `npm run preview:worker` (build + `wrangler dev`) and `npm run deploy:dry-run` (build + `wrangler deploy --dry-run`).

Verified locally:

- `wrangler deploy --dry-run`: "Read 12 files from the assets directory", then exits without uploading.
- `wrangler dev` on 127.0.0.1: `/` → 200 HTML; `/some/deep/route` → 200 with the app's `index.html`; `/assets/index-*.js` → `immutable` caching; `sw.js` → `must-revalidate`; `manifest.json` → `application/json`; `/_headers` → served as the SPA fallback, not as the file; missing `/assets/missing.js` → 200 HTML (see above).
- The E2E suite ran against `wrangler dev`.

**Setup steps for Michael (Cloudflare dashboard):**

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Import a repository** (Workers Builds), and connect GitHub `mikeonthemike/molecular-viewer`.
2. Build command: `npm run build`. Deploy command: `npx wrangler deploy` (default). Non-production branch previews use `npx wrangler preview` (default). Root directory: `/`.
3. Node version: default Node 24 is fine, and `.nvmrc` pins 24.
4. The Worker name comes from `wrangler.jsonc` (`molecular-viewer`). After the first deploy it is reachable at `molecular-viewer.<account>.workers.dev`; add a custom domain in the Worker's settings if wanted.
5. If the site is currently hosted elsewhere (for example a static host serving `dist`), switch DNS only after checking the `workers.dev` URL.

## 2. Linting and diagnostics

### ESLint

- `eslint.config.js` now uses `eslint-plugin-solid/configs/v2-strict` on top of the existing JS and TypeScript recommended configs. The React plugins are gone, and `npm run lint` is now just `eslint .`.
- **Before:** `npm run lint` on `main` crashed with `Cannot find package 'eslint-plugin-react'` (listed under Known issues in AGENTS.md). With that package installed temporarily, `main` reported 1 warning (`react-hooks/exhaustive-deps` in `ViewerCanvas`).
- **After:** `npm run lint` is clean, with 0 errors and 0 warnings.
- `v2-strict` adds `no-module-scope-reactive-primitive`, `prefer-onSettled-for-side-effects`, `no-restated-default-options` and errors for `no-unused-signal`/`prefer-structured-class`. It reported nothing on the ported code.
- **What helped:** `solid/no-boolean-enumerated-attribute` caught `spellcheck={false}`. In Solid 2 a boolean `false` removes the attribute, which leaves the inherited state instead of "false". It was fixed as `spellcheck="false"`. The lint rules for the 1.x → 2.0 traps (`removed-api`, `no-single-arg-create-effect`, `no-destructure`, `no-accessor-as-prop`) were useful as a guard rail, though none fired.

### TypeScript as a diagnostic

- TypeScript caught `aria-selected={boolean}` on the library category tabs. Solid 2 types `aria-selected` as an enumerated string, so it must be `'true'`/`'false'`. Passing a boolean `false` would drop the attribute and lose the ARIA state. Fixed with ternaries, and the E2E run checks the attribute values.

### Solid 2.0 dev diagnostics

- Dev builds of Solid 2 report coded diagnostics. `STRICT_READ_UNTRACKED` is on by default in the dev runtime; there is no separate flag to enable, so it is active under `vite dev` and Vitest.
- **In tests:** `tests/setup.ts` imports `@solidjs/diagnostics/vitest`, which adds the `toHaveNoDiagnostics` / `toHaveDiagnostic` matchers. `ViewerCanvas.test.tsx` captures diagnostics during mount and unmount and asserts there are none.
- **Negative control:** a throwaway test rendered a component that reads `props.n` at the top of its body. `captureArtifact` reported `STRICT_READ_UNTRACKED`, so the check does catch real problems. The file was deleted afterwards.
- **Dev server:** no Solid diagnostic codes appeared in the browser console during the E2E run.
- Not added: the optional `@solidjs/vite-plugin` `diagnostics` endpoint (`/__solid/diagnostics`) for out-of-process capture. The in-process test capture was enough for this port.

### Shipped skills

`node_modules/solid-js/skills/` contains three skills, and they were read before porting:

- `solid-2.0/SKILL.md` (about 10 KB): the agent primer. **Very useful.** The "three rules" (read props via `props.x`; `createEffect(compute, apply)`; store writes through the draft), the 1.x → 2.0 correction table, the note on reads lagging writes, and the input guidance all applied directly.
- `solid-2.0-cheatsheet/SKILL.md` (about 33 KB, same text as `CHEATSHEET.md`): the full reference. Useful for `onSettled`, context, `<For>`/`<Show>` callback shapes, and class forms.
- `reactivity-diagnostics/SKILL.md` (about 63 KB): one section per diagnostic code with its repair. Read for `STRICT_READ_UNTRACKED`, `REACTIVE_WRITE_IN_OWNED_SCOPE`, `EFFECT_RELAY_TEAR` and `IMMUTABLE_UPDATE_IN_STORE`. It shaped the store design and the effect style (derive in memos rather than sync with effects).

What was missing or awkward:

- **`markRaw` is not in the primer or cheatsheet.** It was found in the type declarations (`@solidjs/signals` store types). For a Three.js app it is one of the most important store decisions.
- `@solidjs/web/skills/` only ships `server-components`, which doesn't apply to a client-only app.
- The cheatsheet says a deliberate snapshot "must never update: wrap in `untrack`", while the primer warns agents never to use `untrack` to silence warnings. Both are defensible, but the wording conflicts.
- The evidence-loop skill mentioned by the primer (`node_modules/@solidjs/diagnostics/skills/agent-loops/`) was not inspected in detail.

## 3. Tests and verification

### Vitest

- The repo has **15 Vitest test files**, not 17 (`ls tests/*.test.*`). `main` ran 41 tests across those 15 files.
- Only two files touch the framework: `tests/store.test.ts` and `tests/ViewerCanvas.test.tsx`. The other 13 test parsers, engine and utilities and needed no changes.
- `store.test.ts`: Zustand's global `useStore.setState` reset became a fresh `createAppStore()` per test inside `createRoot` (Solid primitives need an owner), disposed in `afterEach`. `flush()` is called after actions and before assertions, because reads lag writes. Two tests were added: raw identity of `data`, and `exitTour` in the same tick as `startTour`.
- `ViewerCanvas.test.tsx`: `@testing-library/react` → `@solidjs/testing-library`, with `render(() => <ViewerCanvas />, { wrapper: StoreProvider })` and the same `MoleculeViewer` mock. It now also waits a microtask for `onSettled`, asserts `dispose()` ran exactly once on unmount, and asserts zero Solid diagnostics.
- Result: **15 files, 43 tests, all passing**, with nothing skipped or deleted.
- **Friction:** needing `flush()` before assertions is a new habit. `render` takes a function rather than an element. `JSX` is not exported from `solid-js`, so the wrapper's type uses `ParentComponent`.

### End-to-end (headless Chromium)

A Playwright script drove Google Chrome 157 headless with SwiftShader software WebGL2. It ran the same flow against:

- the Solid build served by `wrangler dev` (Workers static assets), and
- the original React `main` build served by `vite preview`.

| Check group | React (baseline) | Solid (`wrangler dev`) |
|---|---|---|
| Library renders, cards, subtitle | pass | pass |
| Category tab filter and `aria-selected` true/false | pass | pass |
| Search filter, RCSB fallback button | pass | pass |
| Accession input uppercases, maxlength 4, button enabled | pass | pass |
| Load 1HHO from library, canvas mounts, overlay clears, header shows 1HHO | pass | pass |
| WebGL2 available (SwiftShader) | yes | yes |
| Chain checkboxes (≥ 2) | pass | pass |
| Representation buttons, colour select, hydrogen toggle, chain toggle | pass | pass |
| Click selects an atom; details shown | pass (same atom: OE2, GLU 27, chain A) | pass (same atom) |
| Double-click pair adds measurement | **fail** (script) | **fail** (script) |
| Tour starts, toolbar, ←/→/Next/Esc, progress width 40% | pass | pass |
| Browse library / back to viewer remounts canvas | pass | pass |
| Service worker registered | pass | pass |
| Embed `?embed=true&tour=lysozyme-catalysis`: auto-start, no header, no exit, Esc ignored | pass | pass |
| **Total** | **40 / 41** | **40 / 41** |
| Console warnings/errors | 0 | 0 |

- **Honesty:** this was headless Chrome on software WebGL2 (ANGLE SwiftShader), not a real GPU and not a visible browser. Screenshots were taken at each stage and looked the same between the two builds, but pixel-level comparison wasn't done.
- The measurement failure happened on both builds with the same scripted double-click sequence, so it is a limitation of the automated input, not a regression. The measurement logic itself is covered by the store tests (`addMeasurementPair`).
- File upload/drag-and-drop and the screenshot download weren't exercised by the script.

## 4. Where Solid 2.0 and its ecosystem lack

- **Package naming is confusing.** `vite-plugin-solid` `latest` (2.11.x) is still Solid 1. The Solid 2 plugin is `@solidjs/vite-plugin` 3.x. `@solidjs/testing-library` `latest` is 0.8.10 (Solid 1), and the Solid 2 version is the `next` tag at `1.0.0-rc.2`, still a release candidate.
- **Forced toolchain jump.** The Solid 2 Vite plugin requires Vite 8, which pulled Vitest to 5 and `vite-plugin-pwa` to 2.0. For an existing Vite 6 project that is extra migration surface unrelated to Solid itself.
- **JSX types moved.** `JSX` is no longer exported from `solid-js`; component types such as `ParentComponent` are the way to type wrappers.
- **Timing model.** Reads lag writes until the microtask flush. This is easy to miss in imperative code that reads state right after writing it (`exitTour`), and in tests.
- **Attribute semantics.** Boolean values on enumerated attributes (`aria-selected`, `spellcheck`) behave differently from React. TypeScript and the lint plugin caught it here, but it would be silent otherwise.
- **No `useTransition` equivalent is needed,** but the "pending" UI affordance built on it has no direct replacement. It was dropped.
- **JSX node reuse.** A JSX value can't be placed in two branches; it has to become a component.
- **Agent habits.** The main risks were React habits (destructuring props, one-argument effects, `useEffect` dependency arrays) and Solid 1 habits (`solid-js/web`, `solid-js/store`, `onMount`, `classList`). The shipped skill's correction table covers these well.

## 5. Before vs after metrics

Method: production `vite build` output, with byte sizes measured on disk; gzip level 9. Timings are wall-clock medians of 3 clean runs on the same box. The analysis build splits `node_modules` into framework, Three.js and other, so the framework delta is visible.

### Default build output

| File | Before: React, Vite 6 (raw / gzip) | After: Solid 2, Vite 8 (raw / gzip) |
|---|---|---|
| Main app chunk `assets/index-*.js` | 751,146 / 205,386 | 625,012 / 167,141 |
| `assets/OrbitControls-*.js` | 18,941 / 4,256 | 18,848 / 4,181 |
| Worker `assets/moleculeWorker-*.js` | 3,847 / 1,836 | 3,553 / 1,666 |
| CSS `assets/index-*.css` | 12,042 / 2,891 | 11,973 / 2,847 |
| Service worker + Workbox + registerSW | 16,442 / 6,061 | 16,442 / 6,066 |
| **Whole `dist`** | **803,844 / 221,253** | **677,254 / 182,726** |

### Split build (framework vs Three.js vs app)

| Chunk | React, Vite 6 | React, Vite 8 (control) | Solid 2, Vite 8 |
|---|---|---|---|
| Framework (react+react-dom+scheduler+zustand / solid-js+@solidjs) | 194,442 / 60,666 | 189,511 / 58,937 | 61,393 / 23,470 |
| Three.js (`three` + OrbitControls) | 508,970 / 126,295 | 518,451 / 126,806 | 518,606 / 126,859 |
| App code | 63,920 / 21,779 | 62,807 / 20,570 | 64,121 / 21,189 |
| Whole `dist` | 801,316 / 220,425 | 805,314 / 218,270 | 677,741 / 182,986 |

The control shows the drop comes from Solid, not from the Vite 8 bundler change: React on Vite 8 is still about 218 KB gzipped in total, while Solid is about 183 KB. Three.js is unchanged in practice (about 126–127 KB gzipped) and is now roughly 70% of the gzipped JS.

### Timings

| Command | Before (median) | After (median) |
|---|---|---|
| `vite build` | 2.89 s | 1.65 s (React on Vite 8: 1.50 s) |
| `npm run build` (tsc + vite build) | 4.73 s | 2.86 s |
| `npx vitest run` | 2.17 s | 1.74 s |
| `npx tsc --noEmit` | 1.97 s | 1.51 s |
| `npm run lint` | crashed (missing plugin) | about 1.4 s, clean |

Build time roughly halved, but most of that is Vite 8/Rolldown, not Solid: React on Vite 8 builds in 1.50 s. Test durations include live RCSB fetches in `validateTour`, so they vary slightly between runs.
