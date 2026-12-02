# Site Interactive Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a pixel-swarm logo band, a dotted-map trajectory timeline, and a poster carousel to the personal site, plus the hero/contact/cleanup edits.

**Architecture:** Static single page (`index.html`, `style.css`, classic `script.js`). New behavior lives in focused ES modules under `js/` (pure logic exported for tests, plus one `mount*` DOM function each), wired by `js/init.js` loaded as `type="module"`. The map is pre-generated once by a Node script in `tools/` into static dot SVGs used as CSS masks; route and stops are an inline SVG overlay.

**Tech Stack:** HTML, CSS, vanilla JS (ES modules, Canvas 2D), Node 26 built-in test runner (`node --test`), Natural Earth 50m land GeoJSON (public domain) at build time only.

**Spec:** `docs/superpowers/specs/2026-12-01-site-interactive-features-design.md`

## Global Constraints

- GitHub Pages, no build step, no runtime dependencies or third-party JS.
- No code or assets copied from paxtonfitzpatrick.me or guscooney.com.
- Use existing tokens in `style.css` (`--bg --surface --card --ink --ink-2 --ink-3 --line --accent --radius --ease-out --mono`); both themes (`prefers-color-scheme` and `[data-theme]`) must work.
- Respect `prefers-reduced-motion: reduce` everywhere (no autoplay, no swarm animation, route fully drawn).
- Nothing hidden without JS: every new component has a no-JS rendering.
- Page text must not contain "Hanover" (tidiness only; CV PDF out of scope).
- Each repeatable item keeps a copyable block with an HTML comment.
- Every commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push.
- Test command for everything: `node --test tests/` (from repo root).
- Visual check: `python3 -m http.server 8000` from repo root, then open `http://localhost:8000` (modules do not run from `file://`).

## Review Focus

1. **Phone touch on the swarm** — a vertical swipe across the band must scroll the page, not get swallowed. Pinned in Task 3 (CSS `touch-action: pan-y` asserted; no `preventDefault` in pointer handlers).
2. **Owner adds or removes posters** (1, 2, or many) — carousel must not break or show duplicates. Pinned in Task 2 (`slotOf` tests for n = 1, 2, 4).
3. **Broken local paths after copy-paste edits** — every local `src`/`href` in the page must exist on disk. Pinned in Task 1 (`local references exist` test, re-run by every later task).
4. **Theme toggled while the swarm runs** — particles recolor immediately. Pinned in Task 3 (manual check step).
5. **Resize / phone rotation** — swarm re-fits the logo without stretching (pure `fitRect` test, Task 3); carousel stays centered (manual check, Task 2).

---

### Task 1: Content edits, logo chips, page tests

**Files:**
- Create: `tests/page.test.mjs`
- Create: `imgs/web/logo-dartmouth.png`, `imgs/web/logo-scraplab.jpg` (resized copies)
- Modify: `index.html` (hero, research intro, projects comment-out, contact, footer)
- Modify: `style.css` (logo chips)

**Interfaces:**
- Produces: `tests/page.test.mjs` exports nothing; helpers `readPage()` (raw HTML) and `stripComments(html)` live inside it and are reused by later tasks' assertions added to the same file.

- [ ] **Step 1: Write the failing tests** in `tests/page.test.mjs` (`node:test`, `node:assert/strict`, `node:fs`). Read `index.html`; `live = stripComments(raw)` removes `<!-- … -->`.

```js
test("hero heading is the name", () => assert.match(live, /<h1[^>]*>Gabriel Fajardo<\/h1>/));
test("old greeting gone", () => assert.doesNotMatch(live, /Hi, I'm Gabriel/));
test("no Hanover in page text", () => {
  for (const f of ["index.html", "style.css", "script.js"]) assert.doesNotMatch(stripComments(read(f)), /Hanover/i);
});
test("ongoing projects commented out, not deleted", () => {
  assert.doesNotMatch(live, /Ongoing projects/);
  assert.match(raw, /Ongoing projects/);
});
test("contact order", () => {
  const block = live.match(/<ul class="contact-list">([\s\S]*?)<\/ul>/)[1];
  const labels = [...block.matchAll(/<a [^>]*><span>([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(labels, ["Email", "GitHub", "Google Scholar", "Bluesky", "X / Twitter", "LinkedIn"]);
});
test("contact heading and phrase", () => {
  const sec = live.match(/<section[^>]*id="contact"[\s\S]*?<\/section>/)[0];
  assert.match(sec, /<h2>Contact<\/h2>/);
  assert.match(sec, /get in touch/i);
});
test("logo chips present", () => {
  assert.match(live, /src="imgs\/web\/logo-dartmouth\.png"/);
  assert.match(live, /src="imgs\/web\/logo-scraplab\.jpg"/);
});
test("local references exist", () => {
  const refs = [...live.matchAll(/(?:src|href|data-full|data-src)="([^"#:]+)"/g)].map((m) => m[1]);
  for (const r of refs) assert.ok(fs.existsSync(decodeURI(r)), `missing: ${r}`);
});
```

- [ ] **Step 2: Run** `node --test tests/` — Expected: FAIL (heading, Hanover, contact order/heading, projects, logos).

- [ ] **Step 3: Make logo web copies**
  `sips -s format png -Z 160 imgs/logos/D-Pine_CMYK.png --out imgs/web/logo-dartmouth.png` and `sips -s format jpeg -s formatOptions 85 -Z 160 imgs/logos/scraplablogo.png --out imgs/web/logo-scraplab.jpg`. Originals untouched.

- [ ] **Step 4: Edit `index.html`**
  - Hero: `<h1 data-enter>Gabriel Fajardo</h1>`; delete the "Based in / Hanover, NH" `<div>` from `.hero-meta`.
  - After `.hero-meta`, add `<div class="hero-logos" data-enter>` with two `<a class="logo-chip">` linking to `https://home.dartmouth.edu/` (aria-label "Dartmouth College") and `http://scraplab.org/` (aria-label "SCRAP Lab"), each containing its `<img>` (`alt=""`, explicit `width`/`height` from the resized files).
  - Research `.section-sub` → "What's published and where I've presented it."
  - Wrap the "Ongoing projects" `h3` and `.project-grid` in one HTML comment, preceded by `<!-- To restore: remove the comment markers around this block. -->`.
  - Contact: `<h2>Contact</h2>`; `.section-sub` → "Want to talk research, collaborate, or ask about grad school? Get in touch — email is best."; reorder `<li>`s to Email, GitHub, Google Scholar, Bluesky, X / Twitter, LinkedIn.
  - Footer: delete the `Hanover, NH` span (keep the © line).

- [ ] **Step 5: Style chips in `style.css`** — `.hero-logos` flex row, gap 12px, margin-top 20px; `.logo-chip` height 44px, padding 6px 10px, background `#fff` (both themes), border 1px `var(--line)`, border-radius 10px, image height 32px width auto; hover border `var(--ink-3)`; `:active` scale .97.

- [ ] **Step 6: Run** `node --test tests/` — Expected: PASS.

- [ ] **Step 7: Look** at `http://localhost:8000` at 1440 and 390 wide, light and dark: chips aligned under Lab/Advisor, white chips readable in dark mode.

- [ ] **Step 8: Commit** `git add index.html style.css tests/page.test.mjs imgs/web/logo-* imgs/logos docs/superpowers` — message "Update hero, contact, and logos; hide ongoing projects" (also commits the approved spec and this plan).

---

### Task 2: Poster carousel

**Files:**
- Create: `js/carousel.js`, `js/init.js`, `tests/carousel.test.mjs`
- Modify: `index.html` (Presentations markup, module script tag), `style.css` (carousel), `script.js` (lightbox opens from an event)

**Interfaces:**
- Produces (from `js/carousel.js`):
  - `wrapIndex(i: number, n: number): number` — always in `[0, n)`, handles negatives.
  - `slotOf(i: number, active: number, n: number): -1 | 0 | 1 | null` — 0 for active; 1 for next, -1 for previous (wrapping); `null` for everything else. n = 1 → only 0. n = 2 → the other slide is `1`.
  - `mountCarousel(root: HTMLElement, opts?: { interval?: number }): { goTo(i: number): void, destroy(): void }` — default interval 6000 ms.
  - DOM event: center poster click dispatches `new CustomEvent("poster:open", { bubbles: true, detail: { src: string, label: string } })`.
- Produces `js/init.js` (module): imports and mounts each component if its root exists. Later tasks add one import + one mount line each.

- [ ] **Step 1: Write failing tests** `tests/carousel.test.mjs`:

```js
test("wrapIndex", () => { assert.equal(wrapIndex(-1, 4), 3); assert.equal(wrapIndex(4, 4), 0); assert.equal(wrapIndex(9, 4), 1); });
test("slotOf n=4", () => {
  assert.equal(slotOf(0, 0, 4), 0); assert.equal(slotOf(1, 0, 4), 1);
  assert.equal(slotOf(3, 0, 4), -1); assert.equal(slotOf(2, 0, 4), null);
});
test("slotOf n=2", () => { assert.equal(slotOf(1, 0, 2), 1); assert.equal(slotOf(0, 1, 2), 1); });
test("slotOf n=1", () => assert.equal(slotOf(0, 0, 1), 0));
```

- [ ] **Step 2: Run** `node --test tests/` — Expected: FAIL (module not found).

- [ ] **Step 3: Implement `wrapIndex`, `slotOf`, `mountCarousel` in `js/carousel.js`.**
  Behavior `mountCarousel` must have:
  - Adds `is-live` to root; sets `data-slot` (`-1|0|1|none`) on each `.slide`; generates dots (buttons, `aria-label="Show poster n"`, `aria-current` on active).
  - Prev/next buttons (`.carousel-prev/.carousel-next`), ←/→ keys while focus is inside root, swipe via pointer events (horizontal delta > 40px; vertical movement is left to the page).
  - Clicking a side slide's `.poster` → `goTo` that slide; clicking the active one → dispatch `poster:open` with its `data-full` and the button's aria-label minus "Open poster: ".
  - Autoplay every `interval`; paused while hovered, while focus is inside, while offscreen (IntersectionObserver), while `document.hidden`, and when the user toggles the play/pause button (`.carousel-toggle`, `aria-pressed`, label "Pause slideshow"/"Play slideshow"). With reduced motion it starts paused.
  - User-driven changes update a visually hidden `aria-live="polite"` status ("Poster 2 of 4: <title>"); autoplay changes do not.
  - Root `aria-roledescription="carousel"`, slides `role="group" aria-roledescription="slide" aria-label="n of N"`.

- [ ] **Step 4: Markup in `index.html`** — replace the `.posters` list with:
  `div.carousel[data-carousel][aria-label="Presentations"]` › `ul.carousel-track` › `li.slide` (one per poster, same content as today: `button.poster[data-full]` with thumb, `.poster-title`, `.poster-meta`, `.poster-authors`), then `div.carousel-controls` (prev, dots container `.carousel-dots`, next, toggle) and `p.carousel-status.visually-hidden[aria-live="polite"]`. Keep the "copy a `<li class="slide">`" comment. Add `<script type="module" src="js/init.js"></script>` in `<head>`.

- [ ] **Step 5: Styles in `style.css`.**
  - Without `.is-live`: the existing 4/2/1-column grid (rename selectors from `.posters` to `.carousel-track`); controls hidden.
  - With `.is-live`: track `position: relative`, height from featured width (featured slide `width: min(560px, 78%)`, poster frame `aspect-ratio: 4/3`, image `object-fit: contain` on `#fff`); slides absolutely centered; transforms by `data-slot`: `0` → `none`; `1`/`-1` → `translateX(±62%) scale(.72)`, opacity .45, `cursor: pointer`; `none` → opacity 0, `pointer-events: none`, `visibility: hidden`. Info text visible only on slot 0. Transition 500ms `var(--ease-out)`. ≤760px: side translate ±78%, scale .8, featured width 86%.
  - Controls row centered; dots 8px, active dot 24px wide pill in `var(--ink)`; 44px tap targets.
  - Add `.visually-hidden` utility.

- [ ] **Step 6: `script.js`** — remove the per-`.poster` click handlers; add `document.addEventListener("poster:open", (e) => …)` that sets the lightbox `img.src`/`alt` from `e.detail` and calls `showModal()`; keep close and focus-return behavior (return focus to `e.target`).

- [ ] **Step 7: Run** `node --test tests/` — Expected: PASS (page tests too).

- [ ] **Step 8: Look** at 1440 and 390, light/dark: center poster large, neighbors at sides; arrows, dots, ←/→, swipe, side-click recenters, center-click opens lightbox, Esc closes and focus returns; pauses on hover; pause button works; resize the window mid-show → still centered; with JS disabled → grid. DevTools "Emulate prefers-reduced-motion" → starts paused.

- [ ] **Step 9: Commit** — "Add poster carousel with autoplay and manual controls".

---

### Task 3: Pixel swarm band

**Files:**
- Create: `js/swarm.js`, `tests/swarm.test.mjs`, `imgs/web/logo-heads.png`
- Modify: `index.html` (new band after hero), `style.css`, `js/init.js`, `tests/page.test.mjs`

**Interfaces:**
- Produces (from `js/swarm.js`):
  - `fitRect(srcW, srcH, boxW, boxH, pad = 0): { x, y, w, h }` — largest aspect-preserving rect centered in the padded box.
  - `samplePoints(alpha: Uint8ClampedArray, w: number, h: number, gap: number, threshold = 128): Array<[number, number]>` — `alpha` is RGBA data (`alpha[(y*w+x)*4+3]`); returns pixel coords on a `gap` grid where alpha > threshold.
  - `createParticles(points, scatter?: { w, h, rand }): Float32Array` — stride 6: `x, y, vx, vy, hx, hy`; with `scatter`, start positions are random in `[0,w)×[0,h)`, else at home.
  - `stepParticles(p: Float32Array, pointer: { x, y, active }, params): boolean` — returns true while anything is still moving.
  - `burst(p: Float32Array, x: number, y: number, radius: number, impulse: number): void`.
  - `mountSwarm(root: HTMLElement): { destroy(): void }`.
- Params (defaults): `spring 0.06`, `damping 0.82`, `radius 90` (CSS px), `force 6`; burst `radius 220`, `impulse 18`; `gap = width < 600 ? 3 : 4`; particle square 2px (1.6px under 600px); every 9th particle uses `--accent`, the rest `--ink`; DPR capped at 2.
- Rest rule: `stepParticles` returns false when total |v| < 0.01 × count and pointer inactive; the loop then stops until the next pointer event.

- [ ] **Step 1: Write failing tests** `tests/swarm.test.mjs`:

```js
test("fitRect keeps aspect", () => assert.deepEqual(fitRect(200, 100, 400, 400), { x: 0, y: 100, w: 400, h: 200 }));
test("samplePoints picks opaque pixels on the grid", () => {
  const w = 4, h = 4, a = new Uint8ClampedArray(w * h * 4);
  a[(0 * w + 0) * 4 + 3] = 255; a[(2 * w + 2) * 4 + 3] = 255; a[(1 * w + 1) * 4 + 3] = 255;
  assert.deepEqual(samplePoints(a, w, h, 2), [[0, 0], [2, 2]]);
});
test("at rest stays at rest", () => {
  const p = createParticles([[10, 10]]);
  assert.equal(stepParticles(p, { x: 0, y: 0, active: false }, DEFAULTS), false);
  assert.deepEqual([p[0], p[1]], [10, 10]);
});
test("displaced particle returns toward home", () => {
  const p = createParticles([[10, 10]]); p[0] = 30;
  stepParticles(p, { x: 0, y: 0, active: false }, DEFAULTS);
  assert.ok(p[0] < 30 && p[0] > 10);
});
test("pointer pushes nearby particle away", () => {
  const p = createParticles([[10, 10]]);
  stepParticles(p, { x: 5, y: 10, active: true }, DEFAULTS);
  assert.ok(p[0] > 10);
});
test("burst pushes outward", () => {
  const p = createParticles([[10, 10]]);
  burst(p, 0, 10, 220, 18);
  assert.ok(p[2] > 0);
});
```
(`DEFAULTS` is exported from `js/swarm.js`.)

- [ ] **Step 2: Run** `node --test tests/` — Expected: FAIL.

- [ ] **Step 3: Implement the pure functions** in `js/swarm.js`. Pointer force: within `radius`, add `force × (1 − d/radius)` along the unit vector away from the pointer; then `v = (v + (home − pos) × spring) × damping; pos += v`.

- [ ] **Step 4: Make the source image** — `sips -s format png -Z 1600 "imgs/gabe logo_transparent_bg.png" --out imgs/web/logo-heads.png` (keeps transparency).

- [ ] **Step 5: Implement `mountSwarm(root)`**
  - Root is `.swarm[data-swarm]` containing `img.swarm-fallback` (src `imgs/web/logo-heads.png`, alt "Two heads facing each other: one holds a brain, the other gears") and `canvas[aria-hidden="true"]`.
  - On mount: load the image, fit it into the canvas with `fitRect(…, pad 16)`, draw to an offscreen canvas at CSS-pixel size, `samplePoints`, `createParticles` with scatter (assemble-in on first view); add `is-live` to root (CSS hides the fallback image only then).
  - Pointer events on the canvas (`pointermove`, `pointerleave`, `pointerdown` → `burst`); never call `preventDefault`.
  - rAF loop runs only while visible (IntersectionObserver), `!document.hidden`, and moving; restart on pointer input.
  - Debounced (150ms) `ResizeObserver` → resample.
  - Colors from `getComputedStyle(document.documentElement)` `--ink`/`--accent`; re-read on `MutationObserver` (`data-theme` attribute) and `matchMedia("(prefers-color-scheme: dark)")` change, then redraw.
  - Reduced motion: no scatter, single static draw, no pointer physics.

- [ ] **Step 6: Markup and styles**
  - `index.html`: after the hero section, `<section class="swarm-band" aria-label="Interactive logo">` › `.wrap` › `.swarm[data-swarm]` (img + canvas) and `<p class="swarm-hint mono">Hover or tap</p>`.
  - `style.css`: `.swarm` `position: relative; height: clamp(260px, 38vw, 460px)`; canvas fills it, `touch-action: pan-y`; fallback image `object-fit: contain`, full size, `filter: invert(1)` in dark theme; `.swarm.is-live .swarm-fallback { display: none }`; hint `color: var(--ink-3)`, centered, 12px. Band keeps the section rhythm (border-top like other sections).
  - `js/init.js`: import and mount `mountSwarm` for each `[data-swarm]`.
  - `tests/page.test.mjs`: add `test("swarm canvas lets the page scroll", () => assert.match(read("style.css"), /\.swarm canvas\s*\{[^}]*touch-action:\s*pan-y/))`.

- [ ] **Step 7: Run** `node --test tests/` — Expected: PASS.

- [ ] **Step 8: Look** at 1440 and 390: particles assemble into the two heads; hover scatters, click bursts, all settle back; toggling the theme recolors immediately (Review Focus 4); resizing re-fits without stretching; on a phone (DevTools touch) a vertical swipe over the band scrolls the page; DevTools Performance shows no rAF frames when scrolled away; reduced motion → static dots; JS disabled → logo image.

- [ ] **Step 9: Commit** — "Add interactive pixel swarm of the logo".

---

### Task 4: Trajectory map and stops

**Files:**
- Create: `tools/geo.mjs`, `tools/make-map.mjs`, `tests/geo.test.mjs`, `js/journey.js`, `imgs/web/map-americas.svg`, `imgs/web/map-northeast.svg`
- Modify: `index.html` (replace `.timeline` in About), `style.css` (remove `.timeline`, add `.journey`), `js/init.js`, `.gitignore` (`tools/.cache/`)

**Interfaces:**
- Produces (from `tools/geo.mjs`):
  - `makeProjection(box: { lonMin, lonMax, latMin, latMax }, width: number): { height: number, project(lon: number, lat: number): [number, number] }` — equirectangular scaled by cos(mid-latitude): `height = width × latSpan / (lonSpan × cos(midLat))`; `(lonMin, latMax) → [0, 0]`, `(lonMax, latMin) → [width, height]`.
  - `pointInGeometry(lon: number, lat: number, geometry: GeoJSON Polygon | MultiPolygon): boolean` — even-odd ray casting; holes excluded.
- Produces (from `js/journey.js`): `mountJourney(root: HTMLElement): void`.
- Map constants (in `make-map.mjs`): main box `lon −100…−30, lat −25…50`, width 600, grid step 1.25°; inset box `lon −76.5…−69.5, lat 39…45`, width 360, step 0.12°; dot radius = 0.32 × grid spacing in px.
- Stops (key, lon, lat): `lima −77.04 −12.05`, `nj −74.5 40.3`, `bc −71.17 42.34`, `columbia −73.96 40.81`, `dartmouth −72.29 43.70`.

- [ ] **Step 1: Write failing tests** `tests/geo.test.mjs`:

```js
const box = { lonMin: 0, lonMax: 10, latMin: 0, latMax: 10 };
test("projection corners", () => {
  const { project, height } = makeProjection(box, 100);
  assert.deepEqual(project(0, 10), [0, 0]);
  const [x, y] = project(10, 0);
  assert.equal(x, 100); assert.ok(Math.abs(y - height) < 1e-9);
});
const square = { type: "Polygon", coordinates: [[[0,0],[4,0],[4,4],[0,4],[0,0]], [[1,1],[3,1],[3,3],[1,3],[1,1]]] };
test("inside ring, outside hole", () => assert.equal(pointInGeometry(0.5, 0.5, square), true));
test("inside hole is outside", () => assert.equal(pointInGeometry(2, 2, square), false));
test("multipolygon", () => assert.equal(pointInGeometry(6, 6, { type: "MultiPolygon", coordinates: [square.coordinates, [[[5,5],[7,5],[7,7],[5,7],[5,5]]]] }), true));
```

- [ ] **Step 2: Run** `node --test tests/` — Expected: FAIL.

- [ ] **Step 3: Implement `tools/geo.mjs`.**

- [ ] **Step 4: Implement `tools/make-map.mjs`** — downloads `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson` once into `tools/.cache/`; for each box, walks the grid, keeps land points (`pointInGeometry` against any feature, bbox-prefiltered), writes an SVG of `<circle>`s (fill `#000`) with `viewBox="0 0 width height"` to `imgs/web/map-americas.svg` / `imgs/web/map-northeast.svg`; prints JSON with each map's `width`, `height`, projected stop coordinates, and the inset box rectangle on the main map. Run `node tools/make-map.mjs`; check both SVGs are < 150 KB.

- [ ] **Step 5: Markup in `index.html`** — replace the `ol.timeline` with `div.journey[data-journey]`:
  - `h3.sub` "Path so far".
  - `.journey-maps`: `.journey-map.is-main` and `.journey-map.is-inset` (inset absolutely positioned top-right of the main map, width 44%, over the Atlantic). Each holds `div.map-dots` (CSS mask of its SVG, colored `var(--ink-3)` at ~45% opacity) and an inline `<svg class="map-overlay" viewBox>` with the printed numbers: route `<path pathLength="1">` (main: quadratic curve Lima → NJ bulging east; inset: polyline NJ → BC → Columbia → Dartmouth), the inset outline rect on the main map, and per stop `<g class="map-stop" data-stop="key">` (circle r≈4 in `--accent`, label text in Geist 12px `--ink`, label "Dartmouth" — never the town).
  - `ol.journey-stops`, newest first, each `li[data-stop][tabindex="0"]` with: marker (inline SVG flag 20×14 for `lima` = Peru, red #D91023 / white / red vertical bands; `nj` = US simplified, 7 red/white stripes + #0A3161 canton; emoji `🎓` bc, `🗽` columbia, `🌲` dartmouth, `aria-hidden="true"`), years (mono: "Now", "2023–25", "–2023", "Age 6", "Born"), place, role ("PhD · SCRAP Lab", "Lab manager · Freeman Lab", "Undergrad · Anzellotti lab", "Grew up in central New Jersey", "Born in Lima, Peru"). Comment: "copy an `<li>` to add a stop; add its map marker too".
- [ ] **Step 6: Implement `mountJourney(root)`** in `js/journey.js`: hovering or focusing an `li[data-stop]` adds `is-active` to it and to every `.map-stop[data-stop=same]` (and the reverse on map-stop hover); IntersectionObserver adds `is-drawn` to root once at 35% visibility. Register in `js/init.js`.

- [ ] **Step 7: Styles** — desktop grid `.journey` `[maps 1.1fr | stops 1fr]`, ≤900px stacked (maps first). Route `stroke: var(--accent)`, `stroke-width 2`, `stroke-dasharray: 1; stroke-dashoffset: 1`, `.is-drawn` → 0 over 1.6s `var(--ease-out)`; reduced motion or no `.js` → offset 0. `.map-stop.is-active circle` r grows (transform scale 1.6), label weight 600; `li.is-active` background `var(--surface)`. Remove old `.timeline` rules.

- [ ] **Step 8: Run** `node --test tests/` — Expected: PASS (page test confirms the new SVG paths exist).

- [ ] **Step 9: Look** at 1440 / 1024 / 768 / 390, light/dark: continents read as dots; Lima bottom, inset shows four Northeast stops without overlap; route draws in on first scroll; hover/focus sync both ways; Tab reaches each stop; flags render (check in a Windows-like font by disabling emoji font is not possible — confirm the flags are SVG, not emoji).

- [ ] **Step 10: Commit** — include `tools/`, generated SVGs, `.gitignore`; message "Add dotted-map trajectory timeline".

---

### Task 5: Finish pass

**Files:** Modify as findings require.

- [ ] **Step 1:** `node --test tests/` — Expected: PASS.
- [ ] **Step 2:** `grep -ri hanover index.html style.css script.js js/` — Expected: no output.
- [ ] **Step 3:** `/Users/f00806k/.claude/skills/impeccable/scripts/impeccable detect --json index.html style.css` — fix mechanical findings (Geist "overused font" stays: owner's chosen look).
- [ ] **Step 4:** `impeccable first-viewport index.html --thesis ".hero" --action ".hero-actions .btn-solid" --capture .impeccable/review`; open both captures; plus full-page dark capture. Fix material issues in one batch, recapture once.
- [ ] **Step 5:** Chrome DevTools Lighthouse on `http://localhost:8000` (mobile): performance and accessibility ≥ 95; console has no errors.
- [ ] **Step 6:** Commit fixes — "Polish interactive features"; report to the owner and ask before pushing.
