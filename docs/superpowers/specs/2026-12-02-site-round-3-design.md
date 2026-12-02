# Site round 3 — eleven refinements (short design)

**Why:** owner review of the redesign. Tighter hero, a calmer and smaller swarm, a map whose order can be read, and room for a figure per paper. Same constraints as before: static GitHub Pages, no build step, vanilla JS, keep the current look.

## Approaches

- **Route direction (#10).** Considered numbered stops with arrows, arrowheads only, a travelling dot, and a faint-to-bold line. **Owner picked arrowheads only.** A travelling dot only reads through motion. A gradient is too subtle to notice. Numbers were offered as the most explicit option and declined.
- **Paper figures (#8).** Considered a thumbnail beside each paper, a full-width figure below the text, and a card grid. **Owner picked the thumbnail beside each paper.** This keeps the list compact. The full-width figure makes the list long, and the card grid drops the list style.

## What changes

1. **Hero CV button.** It reads "View CV" with no download icon, and still opens the PDF in a new tab.
2. **Hero buttons.** The order is View CV · Google Scholar · GitHub (`https://github.com/fajardgb`, outline style) · Get in touch.
3. **Contact icons.** Each contact row gets a leading monochrome icon in the text colour: mail, GitHub, Google Scholar, Bluesky, X, LinkedIn. The icons are inline SVG, so no extra requests.
4. **Logos.**
   - The logos are about twice their current size (chips about 96px tall).
   - The info row and the logos share one width. Dartmouth starts at the left edge, SCRAP Lab ends where "Mark Thornton" ends, and the space between them stretches.
   - New web copies of the logos are cut from `imgs/logos/` so they stay sharp on retina screens.
5. **Info row.** It reads `University` Dartmouth · `Lab` SCRAP Lab · `Advisor` Mark Thornton: label on top, value under it, as the current label/value pairs. Each value links as before. The owner chose "University" over "School".
6. **Swarm size.** The band is half its height, `clamp(120px, 20vw, 250px)`. Dot spacing follows the drawn logo's size rather than the band width, so the smaller logo stays dense. The cursor's push radius shrinks to match.
7. **Swarm motion.** The spring is softer and the damping looser, so dots drift back more slowly and stay scattered longer. Pass criteria:
   - A dot pushed 40px is still more than 20px out after 200ms (12 frames). Today it returns sooner.
   - The swarm still comes fully to rest; the existing settle test stays green.
8. **Paper figures.**
   - Each paper gets a figure thumbnail between the year and the text: a white 4:3 frame about 200px wide, with the figure scaled to fit.
   - Clicking it opens the figure full size in the same viewer as the posters, and the viewer's alt text names it as a figure.
   - On phones the figure stacks above the text.
   - Web copies go to `imgs/web/` (thumbnail about 480px wide, full size about 2000px). The uploaded originals stay in `imgs/` and are not committed, to keep the repo small.
   - The copy-me comment covers the figure.
9. **Map size.** The map is about 0.75× its current size. The label size in viewBox units goes up so on-screen labels stay at least about 12px.
10. **Route arrows.**
    - A small chevron sits at the midpoint of each leg, pointing forward: Lima→NJ on the main map, and NJ→BC, BC→Columbia and Columbia→Dartmouth on the inset.
    - Midpoints and angles are computed from each curve by a tested helper in `tools/geo.mjs` and written into the markup, so the arrows show without JavaScript.
    - The arrows fade in after the route draws, and are simply visible under reduced motion.
11. **Map flags.** Small Peru and US flags sit beside the Lima and New Jersey dots on the map. They are drawn as SVG, matching the flags in the stops list, because Windows shows flag emoji as letters.

## Left to the builder

Exact spacing and sizes within these bounds, and the icon artwork. Tests cover each item: page markup checks, a swarm timing test and a geo helper test. Each item is checked by eye at 1440 and 390 widths in light and dark themes.
