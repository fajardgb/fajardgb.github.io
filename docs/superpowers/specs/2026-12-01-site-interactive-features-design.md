# Site update: pixel swarm, trajectory map, poster carousel, and edits

Date: 2026-12-01 · Branch: `redesign` · Site: fajardgb.github.io (GitHub Pages, static, no build step)

## Intent

The redesign (single page: hero, About, Research, Side projects, Resources, Contact) is in place and the owner likes the clean, minimal "tech" look. They now want the page to feel more alive and personal, drawing inspiration (not code) from paxtonfitzpatrick.me: an interactive pixel graphic built from their old logo, a visual timeline of their path across time and space, a moving poster showcase, and several content edits.

Success: a visitor plays with the swarm, sees at a glance how Gabriel got from Lima to Dartmouth, and browses posters without effort — while the page stays neat, fast, and accessible.

## Goals

1. **Pixel swarm** of the old logo (`imgs/gabe logo_transparent_bg.png`, 4000×2300, two heads facing each other: brain ↔ gears, dashed arc between) that reacts to the cursor.
2. **Trajectory timeline** as a dotted map plus a list of stops, with emoji.
3. **Hero:** remove "Hi, I'm Gabriel."
4. **Ongoing projects:** hide the subsection; keep its markup commented out in `index.html`.
5. **Presentations carousel:** one poster featured, neighbors at the sides, auto-advance plus manual control.
6. **Contact order:** Email, GitHub, Google Scholar, Bluesky, X / Twitter, LinkedIn.
7. **Contact heading** "Contact"; description contains the phrase "get in touch".
8. **Remove every mention of "Hanover, NH"** from the page text (owner: this is tidiness, not privacy — the CV PDF and repo files are out of scope).
9. **Logo slots** in the hero, under Lab / Advisor: Dartmouth logo and SCRAP Lab logo.

## Non-goals

- No new pages, frameworks, build step, or third-party JS libraries.
- No content rewrites beyond the items above.
- No changes to publications, side projects, or resources content.

## Anti-goals (would be failure even if it "works")

- Gimmicky or heavy: swarm or carousel that janks scrolling, drains battery offscreen, or delays first paint.
- Anything that hides content without JS, or traps keyboard/screen-reader users.
- Carousel that moves with no way to pause (WCAG 2.2.2).
- Copying code or assets from paxtonfitzpatrick.me or guscooney.com.

## Constraints

- GitHub Pages (legacy Jekyll build from `main`): plain static files; dotfolders (`.impeccable/`) are not served.
- Existing system: `style.css` tokens (`--bg`, `--ink`, `--accent`, `--line`, …), Geist / Geist Mono, light + dark themes via `prefers-color-scheme` and `[data-theme]`, `script.js` (theme toggle, menu, active nav, hero entrance, poster lightbox `<dialog>`).
- Owner maintains content by copy-paste; every repeating item keeps a copyable block with a comment.
- Respect `prefers-reduced-motion` everywhere.

## Decided by the owner

- **Hero:** headshot stays on the right. Left column: name as the `h1` ("Gabriel Fajardo"), research one-liner, action buttons, Lab / Advisor meta row, then the two logo slots.
- **Swarm placement:** a full-width band directly below the hero, showing the **whole logo**, large enough for particles to read.
- **Timeline form:** tall dot-matrix map of the Americas with the route drawn, stops listed beside it with flag/emoji, place, institution, years; hovering/focusing a stop highlights it on the map; the route draws in when scrolled into view. Lives at the end of About (replaces the current text timeline list).

## Approaches considered

| Part | Options | Chosen (builder's call, owner handed over the "how") |
|---|---|---|
| Swarm | Canvas 2D, own code · WebGL · SVG circles · particles.js-style library | **Canvas 2D, own vanilla code.** WebGL is overkill for ~2.5k points; SVG at that count is slow; a library adds weight and isn't needed. |
| Map | Runtime map library (d3 + topojson) · hand-drawn SVG · **pre-generated static dot SVG** | **Pre-generate once** with a small Node script from Natural Earth (public domain) land data; ship only the static SVG. No runtime dependency. |
| Carousel | Library (Swiper/Splide) · CSS scroll-snap only · **own vanilla JS** | **Own vanilla JS** with transforms; scroll-snap can't do the featured-center look cleanly; a library is unnecessary weight. |

## Design details

### 1. Pixel swarm band
- New `<section class="swarm-band" aria-label="Interactive logo">` between hero and About; full wrap width, height ~clamp(280px, 38vw, 460px) on desktop, shorter on phones.
- Sample the logo's alpha channel on an offscreen canvas at a step sized so the count lands ~2,000–3,000 points (fewer on small screens); each point gets a home position.
- Physics per frame: spring toward home + damping; cursor repulsion within a radius; click/tap = larger one-shot burst. Particles assemble from a scattered state on first view.
- Color from CSS `--ink` (re-read on theme change); a small share tinted `--accent`.
- Performance: devicePixelRatio capped at 2; `requestAnimationFrame` loop stops when offscreen (IntersectionObserver) or tab hidden, and idles when all particles are at rest; resample on debounced resize.
- Pointer events (mouse + touch). On touch, the page must still scroll (no `preventDefault` on vertical pans).
- Reduced motion: draw the dots once, static; no animation.
- No-JS / canvas failure: show the logo image itself (inverted in dark mode via CSS filter).
- Small hint text near the band, e.g. "Hover or tap" in mono — builder may omit if it clutters.

### 2. Trajectory map + stops (end of About)
- Stops (oldest → newest), with approximate coordinates:
  1. Lima, Peru — born — (−12.05, −77.04)
  2. Central New Jersey — moved at age 6 — (≈40.3, −74.5)
  3. Boston College, Chestnut Hill — undergrad, graduated 2023 — (42.34, −71.17)
  4. Columbia University, New York — lab manager, Freeman Lab, 2023–2025 — (40.81, −73.96)
  5. Dartmouth College — PhD, 2025–now — (43.70, −72.29). **Label "Dartmouth" only; never "Hanover, NH".**
- Map: equirectangular crop of the Americas covering Lima to New England; land as a dot grid (`--line`/`--ink-3` dots), stops as accent dots, route as an SVG path. Because the four Northeast stops sit within ~4° of each other, add a **Northeast inset** (zoomed panel) showing those four stops and their connecting path; the main map shows Lima → Northeast.
- Stops list beside the map (stacked under it on phones): emoji/flag, years (mono), place, role. Hover/focus a stop ↔ its map dot enlarges and its label appears.
- Flags: Peru and USA drawn as small inline SVGs (flag emoji render as letters on Windows); other stops may use emoji (e.g. 🎓, 🗽, 🌲).
- Route stroke animates (`stroke-dashoffset`) once when scrolled into view; reduced motion: fully drawn.
- Generator script `tools/make-map.mjs` (committed for reproducibility; not loaded by the page) writes `imgs/web/americas-dots.svg` (or inlines dot data). Builder decides grid density and exact crop.

### 3. Hero edits
- Delete "Hi, I'm Gabriel."; `h1` becomes "Gabriel Fajardo".
- Remove the "Based in / Hanover, NH" meta item.
- Logo slots: the owner supplied `imgs/logos/D-Pine_CMYK.png` (Dartmouth D-Pine, green on transparent, 1630×1667) and `imgs/logos/scraplablogo.png` (SCRAP Lab brain, 1100×1100, **opaque white background**, 900 KB). Make resized web copies in `imgs/web/` (~160px tall, small file size) and reference those directly; originals stay untouched. Both sit on matching small white rounded "chips" (~40px tall) so the SCRAP logo's white square reads as intentional and both stay visible in dark mode. Each links to its site (dartmouth.edu, scraplab.org) with an accessible name.

### 4. Ongoing projects
- Wrap the whole "Ongoing projects" `h3` + grid in an HTML comment with a one-line note on how to restore it. Research section intro text updated to drop "what I'm working on" if it no longer fits.

### 5. Presentations carousel
- Featured poster centered and large; previous/next posters smaller, dimmed, partially visible at the sides; infinite loop.
- Below: title, venue · year (mono), authors for the featured poster.
- Controls: prev/next buttons, dots, play/pause button; keyboard ← → when focused; swipe on touch.
- Auto-advance every ~6 s; pauses on hover, on focus within, when offscreen, and when the tab is hidden; reduced motion → no autoplay (starts paused).
- Clicking a side poster brings it to center; clicking the featured poster opens the existing full-size lightbox.
- Accessibility: `aria-roledescription="carousel"`, each slide `role="group"` with "n of N" label, polite live region announcing changes only when the user drives it.
- Content stays copy-paste: one `<li>` per poster with `data-full`, thumb, title, meta, authors.

### 6–8. Contact and cleanup
- Contact list order: Email, GitHub, Google Scholar, Bluesky, X / Twitter, LinkedIn.
- Heading "Contact"; description: "Want to talk research, collaborate, or ask about grad school? Get in touch — email is best." (exact wording builder may polish, must contain "get in touch").
- Remove "Hanover, NH" from the hero meta and footer (footer keeps © line only, or adds nothing).

## Left to the builder

Particle count/step, spring constants, repulsion radius; band height; map projection details, dot density, inset placement; carousel transition curve and timing; exact emoji choices; responsive breakpoints; whether to show the swarm hint.

## Git

- First, one **baseline commit** on `redesign` of the existing (uncommitted) redesign work; `.impeccable/` goes in `.gitignore`.
- Then one commit per feature (edits, carousel, swarm, map). Nothing is pushed without asking the owner.

## Content the owner must supply

- Logo files: supplied (see Hero edits).
- Optional: exact year moved to New Jersey and year started at Boston College (otherwise shown as "Age 6" and "–2023").

## Verification

- Serve locally (`python3 -m http.server`) and check 1440 / 1024 / 768 / 390 widths, light + dark.
- Swarm: reacts to mouse and touch; page scrolls normally on phones; stops animating offscreen (no rAF in DevTools Performance); reduced motion shows static dots.
- Map: all five stops placed sensibly; hover/focus sync; no "Hanover" anywhere (`grep -ri hanover index.html script.js style.css` returns nothing).
- Carousel: autoplay, pause button, hover/focus pause, keyboard, swipe, side-click, lightbox on center click.
- Contact order and heading correct; projects section commented out.
- Lighthouse performance/accessibility ≥ 95; no console errors.
