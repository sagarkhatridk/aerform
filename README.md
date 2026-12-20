# AERFORM: concept footwear brand experience

AERFORM is a fictional premium footwear brand, built by ActoElevate as a showcase. Nothing is for sale, and all prices are illustrative.

- Planned URL: https://aerform.actoelevate.com. **Not deployed:** deploy only after Sagar approves.
- Status and phases: see `../actoelevate-playbook/projects.md`.
- Design decisions: `DESIGN.md`.
- Licences, and the required 3D model credit: `CREDITS.md`.

## Run

```bash
npm install
npm run dev          # http://localhost:5173 (any port)
npm run build        # production build to dist/
```

## 3D model and product renders

```bash
npm run model                                   # rebuild public/models/aerform-01.glb from assets-src/
node scripts/render-products.mjs http://localhost:5173 [cw,cw] [angle,angle]
```

- **Rendering:** the second command needs the dev server running. It renders `public/images/renders/<colourway>-<angle>[-sm].webp` through `tools/render.html`, using the same material code as the site.
- **Colourways:** `chalk`, `graphite`, `silver`, `electric`, `sandstone`, `forest`.
- **Angles:** `hero`, `side`, `medial`, `heel`, `top`, `sole`, `float`, `knit`, `heelMacro`, `laceMacro`, `soleMacro`, `exploded`.
- **Existing renders are never overwritten:** the script skips any file that already exists. `FORCE=1` re-renders. `RENDER_OUT=<dir>` writes to another folder, so you can check the pipeline against the committed renders without touching them. Phase 6.0 did that: chalk-medial and graphite-sole came back pixel-identical.
- **Coverage:** since Phase 6.0, `medial` and `sole` exist for all six editions. `exploded` exists for chalk only and is held back.

## QA

```bash
node scripts/shoot.mjs http://localhost:5173/ <outPrefix> 1440 900 [scrollShots]
node scripts/qa-3d.mjs http://localhost:4173 <outDir> desktop|tablet|mobile [gpu]
node scripts/qa-handover.mjs http://localhost:4173 <outDir> [modelDelayMs] [desktop|mobile] [gpu]
node scripts/perf-3d.mjs http://localhost:4173 [runs] [gpu]
node scripts/check-framing.mjs http://localhost:4173 vertical|desktop [gpu]
node scripts/qa-home.mjs http://localhost:4173/ [gpu]
node scripts/shoot-phase4.mjs http://localhost:4173/ docs/phase4 [gpu]
node scripts/qa-product.mjs http://localhost:4173 [gpu]
node scripts/shoot-phase5.mjs http://localhost:4173
node scripts/shoot-phase51.mjs before|after http://localhost:4173
node scripts/shoot-phase52.mjs http://localhost:4173
node scripts/qa-foundation.mjs http://localhost:4173 [shotsDir]
node scripts/qa-shop.mjs http://localhost:4173 [shotsDir] [gpu]
node scripts/shoot-home-diff.mjs shoot <dir> [origin]
node scripts/shoot-home-diff.mjs diff <dirA> <dirB> <outDir>
node scripts/qa-pages.mjs http://localhost:4173 <shotsDir> [gpu] [collections,innovation,story]
node scripts/qa-site.mjs http://localhost:4173 <outDir> [gpu]
```

- **`qa-product.mjs`:** the product page; the exit code fails on any problem. It checks:
  - all six editions, including the picker;
  - every Studio region and option, read back from the live 3D materials;
  - reset;
  - rotate, zoom and keyboard;
  - one canvas, with no frames off screen;
  - size validation, quantity and the bag (lines, merging, drawer);
  - persistence, including corrupt storage;
  - keyboard;
  - reduced motion;
  - the WebGL fallback;
  - four widths;
  - homepage integration.
- **`shoot-phase5.mjs`:** the screenshots in `docs/phase5/screens/`.
- **`shoot-phase51.mjs`:** before and after screenshots and measurements of the mobile Studio and the homepage top, in `docs/phase5-1/`.
- **`qa-pages.mjs`:** Collections, Innovation and Our Story (Phases 6.2–6.4); the exit code fails on any problem. At five sizes per page:
  - no overflow, one h1 and no skipped heading levels;
  - no broken or unlabelled images, no console errors and no failed requests;
  - header tone, 44 px targets, and every reveal visible after scrolling and with reduced motion.

  Then each page's own content against the data. Collections: bands, deep links, compare. Innovation: each of the seven 3D steps (lit parts, camera, pinned viewer). Our Story: principles, editions, photo credits, concept statements, keyboard.
- **`qa-site.mjs`:** site-wide (Phase 6.5). It checks:
  - a full keyboard Tab pass on every page: every tabbable element in main is reached, in order, outlined, and visible after focus;
  - console errors, failed requests and bytes over the wire per route at desktop and phone, against per-page budgets;
  - header navigation by click.
- **`shoot-phase52.mjs`:** the saved-designs panel (desktop, mobile, restored, deleted with undo, empty with unreadable entries), the mobile Studio, and the header and hero, in `docs/phase5-2/`.
- **`qa-foundation.mjs`:** the Phase 6 routes and navigation; the exit code fails on any problem. It checks:
  - every route, the 404s, and the `/cart`, `/studio` and `?for=` redirects;
  - which link is current (`aria-current` and underline) in the header, the mobile menu and the shop's audience switch;
  - that `/collections/<slug>` lands on its band, on a direct visit and on refresh;
  - that `/cart`, the header and the footer open the bag drawer;
  - that every footer link resolves;
  - no overflow at 390, 768, 1024, 1440 and 844×390, and that the desktop nav fits;
  - that the finish lines on the homepage tiles are no wider than the lines they replaced in Phase 6.1 (no new wrapping).
- **`qa-shop.mjs`:** the Shop (Phase 6.1); the exit code fails on any problem. It checks:
  - the approved copy for All, Men and Women, and that every audience lists the same six editions;
  - the collection filter and the sort: results, pressed states, keyboard use, the announced count, state kept across an audience switch and kept out of the URL;
  - the editorial layout at 1440, 1024, 768, 390 and 844×390 (tile sizes, the Design tile, overflow, 44 px targets), with screenshots;
  - the hover side view on desktop only; on touch (390, 768) no side image is rendered or requested; the homepage tiles keep one image and no hover swap;
  - reduced motion, navigation out (tile, back, Design tile → Studio), broken images and console errors.
- **`shoot-home-diff.mjs`:** homepage visual regression. It takes full-page shots at 1440, 768 and 390 (`?3d=0`, reduced motion, every image loaded), then a pixel diff with the changed row bands. Two shots of the same build match exactly.

- **`qa-home.mjs`:** the homepage below the hero, and the exit code fails on any problem. It checks:
  - at 390, 768, 1024 and 1440 px: overflow, console errors, broken images, CLS, and fast scrolling both ways, after which every reveal must be fully visible;
  - Colour Evolution: click, keyboard and swipe;
  - Anatomy: all eight parts, keyboard and Escape;
  - newsletter validation;
  - reduced motion.
- **`shoot-phase4.mjs`:** the screenshots in `docs/phase4/`: full pages, sections, the colourway, Anatomy and newsletter sheets.

- **`shoot.mjs`:** one screenshot per section, plus horizontal overflow and console errors.
- **`qa-3d.mjs`:** the live hero:
  - load policy and time to ready;
  - every colourway chip, a mid-transition frame, drag and return to rest;
  - the `?3d=0` fallback, which must request no 3D files.
- **`qa-handover.mjs`:** compares the still with the live scene at the hand-over pose, and records a slow first visit frame by frame to catch jumps, flicker or blank frames.
- **`perf-3d.mjs`:** cold first visits, each in a fresh browser:
  - main-thread long tasks and time to ready;
  - frames drawn on and off screen;
  - main-thread CPU on and off screen.
- **`check-framing.mjs`:** renders showcase sequences on a green matte and fails if the shoe gets closer to the edge than the safe margins.
- **`tools/regions.html`:** shows the model's material regions in flat colours.

**Rendering mode:**
- **`gpu`** uses this machine's GPU.
- **Without `gpu`**, Chromium renders with SwiftShader (software, about 1 fps). Use it for errors and layout only, never for timing.

**Desktop browsers only.** All of these run in desktop Chromium; tablet and mobile are viewport emulations. They are not real-device performance results. What was measured where is in `docs/phase3/test-report.md` and `docs/phase4/test-report.md`.

**Known open limitations** (accepted with Phase 6.0, 19 Dec; keep these until they are actually resolved):
1. **Early clicks can still show a loading blank.** Shop, Product and Collections are preloaded once the first page is idle. A click on one of them before that has finished (in practice, within about a second of load on a slow connection) still shows the blank fallback, as before preloading, while that page's JavaScript chunk downloads (for Shop, the Shop chunk). This remains an accepted limitation; no implementation fix is authorised. See `docs/phase6-0/preload-report.md`.
   - **Observed in tests, not guaranteed timings:** on a throttled link (150 ms delay, 1.6 Mbit/s) in desktop Chromium, the blank lasted about 0.85 s for Shop in Phase 6.0 and 0.93–0.96 s in Phase 6.1 (4 runs at each of 1440 and 390), and 1.1–1.4 s for a product.
   - **Cause (investigated 19 Dec):** the delay is download-related, not rendering-related. In the tests the Shop page appeared 20–60 ms after its chunk arrived. During an early click the Shop chunk competes for bandwidth with homepage assets still downloading: the 3D model, the 3D code, a font and the Colour Evolution renders.
   - **Phase 6.1 increase:** the Shop chunk grew by 1.9 KB gzip. Under the tested throttled conditions this is estimated to account for approximately 40–60 ms of extra delay. The estimate comes from a test that padded the chunk by +2.6 KB and +6.6 KB, which added about 80 and 145 ms (roughly 22–30 ms per KB). The remainder was within the test's run-to-run spread. These are estimates for that setup, not timings to expect on real connections. See `docs/phase6-1/report.md`.
2. **`qa-product` Studio colour checks: one unexplained timeout.** Once in 9 runs (19 Dec), a 3D colour transition didn't report "settled" within 8 s (`settle()` in `qa-product.mjs`). It didn't recur in 7 further runs, including 3 with diagnostics. The cause is unknown. **It is not classified as a flaky test**: if it recurs, capture the viewer state (`.qa/qa-product-diag.mjs` logs it) and investigate.
3. **Software rendering (SwiftShader) is unreliable on this machine.** Without `gpu`, `qa-home` stalls intermittently: the page stops responding. This happens with and without the Phase 6.0 changes. The cause is unresolved. GPU runs are the primary QA result here; see `docs/phase6-0/correction-report.md`.

## Phase 6 foundation (6.0)

**Routes.** All live in `src/App.jsx`.
- **`/shop`, `/shop?for=men`, `/shop?for=women`:** `pages/Shop.jsx`, lazy. Any other `for` value is cleaned back to `/shop`.
- **`/collections` and `/collections/studio|night|terrain`:** `pages/Collections.jsx`, lazy (Phase 6.2, below). `/collections/<slug>` opens at that collection's band (`hooks/useSectionScroll.js`), on a direct visit and on refresh. An unknown slug shows the 404.
- **`/innovation`, `/our-story`:** `pages/Innovation.jsx` and `pages/OurStory.jsx`, lazy (Phases 6.3 and 6.4, below).
- **`/cart`:** has no page. It goes home and opens the bag drawer.
- **`/lookbook`, `/contact`:** still resolve to holding pages but are no longer linked.
- **Status:** all Phase 6 pages are built: Shop (6.1), Collections (6.2), Innovation (6.3) and Our Story (6.4). Phase 6.5 was full QA. **Phases 6.2–6.5 were formally closed on 20 Dec**, with all page copy approved (`docs/phase6-5/copy-register.md`). The known open limitations above still apply.

**Router transitions are off.** `src/main.jsx` passes `useTransitions={false}` to `BrowserRouter`. With React Router 7's default, a location change is committed inside `React.startTransition`, so for a few frames after navigating the URL is new but the old page is still rendered; input in that window went to the old page (on the product page, a Studio change made right after switching edition landed on the previous edition and was then reset). Keep it off unless that case is retested; see `docs/phase6-0/correction-report.md`.

**Lazy pages are preloaded.** Without transitions, opening a lazy page whose code hasn't arrived blanks the content area (React holds that for about 300 ms). So Shop, Product and Collections are declared with `lazyPage()` (`src/utils/lazyPage.jsx`). `preloadPages()` in `App.jsx` fetches them on link hover, touch or focus, and one at a time once the first page is idle. Once loaded, a page renders without suspending. Add a new lazy route the same way if it is a likely destination. An entry can be `[prefix, preload, { idle: false }]` to fetch on intent only, never in the idle queue: Innovation uses it, because it is the 3D page reached least often from the homepage. Our Story is last in the idle queue. See `docs/phase6-0/preload-report.md`.

**Current link.** `components/navigation/active.js` decides which link is the current page. The header, the mobile menu and the shop's audience switch all use it, so they can't disagree. Shop links compare the `?for=` audience as well as the path.

**Shared components** (`src/components/sections/`):
- **`PageIntro`:** an inner page's opening (eyebrow, h1, lede, actions).
- **`SectionHeader`:** numbered eyebrow, display title and actions. It was extracted from the homepage editions section, which now uses it, pixel-identical (`docs/phase6-0/home-diff`).
- **`EditionGrid`:** a grid of `EditionTile`s. `layout="regular"` (default) is an even grid; `layout="editorial"` (Shop) alternates large and small tiles, and extra children fill a full row at the end.
- **`CollectionBand`:** one collection as a band. It is the `/collections/<slug>` scroll target.
- **`FilterSortBar`:** the All, Men and Women switch (links), an edition count (announced to screen readers when it changes), a native sort select (Edition order, price low to high, price high to low), and, when given `collections`, the Collection filter buttons. `sortEditions()` does the sorting.

**Preview.** `/dev/foundation` shows them all with catalogue data. It exists in `npm run dev` only and is not in the production build.

## Shop (6.1)

`pages/Shop.jsx`. See `docs/phase6-1/report.md` and the Shop section of `DESIGN.md`.
- **One catalogue.** All, Men and Women list the same six editions, offered to everyone, in one size run (EU 36–46). Only the title and lede change.
- **State.** The audience is in the URL (`?for=`). The collection filter and the sort are page state: they survive an audience switch but not a reload, and never appear in the URL.
- **Layout.** `EditionGrid layout="editorial"`: rows alternate large and small tiles on desktop (`editorialSize()`), two even columns on tablet and landscape phones, one column on phones. The "Design your own" tile (to the Studio) always ends the list, filtered or not. The list fades in (`.list-fade`, opacity only) when the filter or sort changes; it does not use the scroll reveals.
- **Tiles.** `EditionTile` has two opt-in props, both off by default so the homepage tiles are unchanged:
  - `hoverAngle`: a second render (Shop uses `side`) that fades in on hover. Shop passes it only when `(hover: hover) and (pointer: fine)` matches, so touch devices never load the side images.
  - `detail="full"`: shows `finishFull` (at most two lines) in place of the short `finish` line.
- **Copy.** The finish lines in `data/products.js` (`finish` short, `finishFull` long) describe visual appearance only. Prices are illustrative, and the page says so.

## Collections (6.2)

`pages/Collections.jsx`, `components/sections/CollectionBand.jsx`, `Plate.jsx`, `data/photos.js`. See `docs/phase6-2/report.md`.
- **Intro:** "Three collections. Six editions." with in-page links to each band.
- **Bands:** three, Studio (light), Night (dark, mirrored) and Terrain (light). Each has a floating render of one edition, a mood photograph, its two edition tiles and a close-up render.
- **Compare:** all six side by side, then links to the Shop and the Studio.
- **Not shown:** the collection one-liners. They are not approved and stay hidden (decision of 20 Dec); QA checks that they don't appear.
- **`Plate`:** a framed render or photograph, captioned "Render" or "Photo, <photographer>". Photo metadata (size, photographer, alt, caption) lives in `data/photos.js`.

## Innovation (6.3)

`pages/Innovation.jsx`. See `docs/phase6-3/report.md`.
- **Anatomy in 3D:** a pinned `ProductViewer` and seven text steps. Each step turns the camera (`frame(shot)`) and highlights the real parts. One canvas, which draws nothing off screen.
- **Further sections:** close-ups with markers; five finishes generated from the Studio data; "As it is.", the model shown honestly, with its credit.
- **`ProductViewer` options (additive):**
  - `autoTurn` (default true; Innovation passes false);
  - an imperative `frame(shot)`.
- **Header tone:** a viewer whose tone changes in place dispatches `aerform:tone` so the header re-samples.

## Our Story (6.4)

`pages/OurStory.jsx`. See `docs/phase6-4/report.md`. No 3D.
- **Name and vision:** the name ("Air, given form.") and the vision ("Form before decoration.").
- **Principles:** the homepage's four principles, each with a render.
- **Editions and moods:** an editorial strip of the six editions; three mood photographs beside two renders.
- **"Plainly put.":** AERFORM is a concept by ActoElevate, with no founders, factory or history. Nothing is sold. The model is a credited prototype.

**Scroll reveals and the keyboard (fixed in 6.4, applies to every page).**
- Reveals use `opacity`, not `visibility`, so content below the fold stays in the Tab order and the accessibility tree.
- Focus entering a section plays its pending reveals.
- Before this, Tab skipped every link not yet scrolled to.

## Product page (Phase 5)

**Routes and code.**
- `/product/aerform-01-<edition>`: a lazy route, `src/pages/Product.jsx`, with components in `src/components/product/`. The 3D viewer is a further lazy chunk (`ShoeStage` in `mode="product"`).
- `/studio/<slug>` redirects there with the Customisation Studio open.
- **Studio data:** `src/data/customise.js` holds the regions (from `models.js`), the options derived from the editions, look keys and design codes.
- **State:** `src/state/store.js` (a small localStorage store), plus `design.js`, `bag.js` and `wishlist.js`.
- **Bag drawer:** `src/components/bag/MiniBag.jsx`, lazy, mounted on first open.
- **Saved designs:** `src/components/product/SavedDesigns.jsx`, with the data in `state/design.js` (`aerform.designs`).

**Tools.**
- **`tools/render.html?ov=region:edition,…`:** renders a Studio design, used for the option sheets in `docs/phase5/options`.
- **Evidence:** part isolation sheets are in `docs/phase5/parts`; the test report is `docs/phase5/test-report.md`.

**Renders.** The detail views (side, top, heel, heelMacro, laceMacro, soleMacro, knit) now exist for all six editions. Only missing files were rendered; existing renders were not touched.

## Homepage below the hero (Phase 4)

- **Scroll motion:** `src/motion/useScrollMotion.js`, declared with `data-reveal`, `data-stagger` and `data-parallax` attributes.
  - GSAP is loaded on demand. ScrollTrigger is not used, because of its always-on frame loop (see DESIGN.md, Motion).
  - With reduced motion nothing is set up.
- **Images:** every image has `srcset`/`sizes`, intrinsic `width`/`height` or a fixed aspect box, and lazy loading.
  - `renderSet()` gives renders at 800 and 1600 px.
  - `photoSet()` gives photographs at 640 and 1200 px.
- **Part highlights and markers:** `node scripts/render-parts.mjs` (needs the dev server).
  - It renders each part group alone, pixel-aligned with the full render (`tools/render.html?only=...`).
  - It writes the Anatomy overlays to `public/images/renders/parts/` and the measured anchors to `src/data/partAnchors.js`.
  - Re-run it after re-rendering `chalk-medial`, `chalk-heel`, `chalk-laceMacro` or `forest-soleMacro`.
- **Lookbook photographs:** five Unsplash photos.
  - Originals are in `assets-src/photos/`; `node scripts/optimise-photos.mjs` writes `public/images/photos/`.
  - Sources, licence and edits are in `CREDITS.md`.

## Live 3D hero (Phase 3)

- **Files:** `src/components/3d/LiveStage.jsx` (when to load, still fallback, reveal) and `ShoeStage.jsx` (the R3F scene, lazy chunk).
- **Shared modules:** `src/three/` (`shots`, `studio`, `rig`, `shoeMaterials`), shared with the render tool and the showcase.
- **Loading:**
  - Desktop (fine pointer, ≥1024 px): the 3D loads straight away.
  - Touch and smaller screens: the 3D loads on the first touch of the hero, or about 2.5 s after the page load event once the browser is idle.
  - Paused while off-screen.
- **Fallback:** no WebGL, Save-Data, a WebGL error or context loss, or `?3d=0` → the still render only. `?3d=1` forces eager loading.
- **Hand-over:** the still is shown first and plays the opening reveal. The live scene warms up out of sight, in separate tasks:
  1. the studio environment;
  2. texture upload;
  3. parallel shader compilation;
  4. two drawn frames.

  It then replaces the still in a single frame at the identical pose. The still and the live shoe share the camera, lighting and contact-shadow code (`src/three/`). After a change to them, re-render the `float` stills.
- **Colourway:** kept in `src/state/look.js` (session storage), so every view of the shoe agrees.

## Showcase / capture mode (for the reel)

`/showcase` is a separate route, outside the site layout and not linked.

**Parameters:**
- `format=desktop|vertical`: 16:9 or 9:16.
- `cw=<colourway>`
- `seq=reveal|turntable|colourways|details`
- `autoplay=1`, `loop=1`
- `ui=clean|brand`: brand adds the wordmark and the edition caption (a dedicated 9:16 layout).
- `controls=1`: operator panel, not part of the frame.
- `capture=1`: manual clock.
- `matte=1`: flat green background, for the framing check only.

**Sequences** are pure functions of time (`src/showcase/sequences.js`), so the same time always gives the same frame.

**`window.__aerform`** exposes `load`, `play`, `pause`, `seek`, `renderFrame(t)`, `setColourway`, `setShot`, `reset`, `setCapture` and `state`.

```bash
node scripts/capture-showcase.mjs http://localhost:4173 <outDir> reveal vertical chalk 30 clean all gpu
ffmpeg -framerate 30 -i <outDir>/%04d.png -c:v libx264 -pix_fmt yuv420p -crf 16 reel.mp4
```

Nothing records video in the page: frames are rendered for exact times and saved as PNGs by the script.

The older `?showcase=1` on the homepage still hides the site chrome.

## Swapping the 3D model

1. Add an entry to `src/config/models.js` with the GLB url and a mesh-to-part map. The parts are listed in `src/config/parts.js`.
2. Colourways, the studio and the renders work unchanged.
3. Parts that the new model doesn't have are simply not offered.

## Deploy (when approved)

- `.github/workflows/deploy.yml` is the playbook template. The steps are in `../actoelevate-playbook/deploy.md`.
- `index.html` is `noindex` while this is a concept.
