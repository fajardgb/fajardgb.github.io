// Content checks for index.html. Run from the repo root: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execSync } from "node:child_process";

const read = (f) => fs.readFileSync(f, "utf8");
const stripComments = (html) => html.replace(/<!--[\s\S]*?-->/g, "");
const raw = read("index.html");
const live = stripComments(raw);

test("hero heading is the name", () => assert.match(live, /<h1[^>]*>Gabriel Fajardo<\/h1>/));

test("old greeting gone", () => assert.doesNotMatch(live, /Hi, I'm Gabriel/));

test("no Hanover in page text", () => {
  for (const f of ["index.html", "style.css", "script.js"]) {
    assert.doesNotMatch(stripComments(read(f)), /Hanover/i, f);
  }
});

test("ongoing projects commented out, not deleted", () => {
  assert.doesNotMatch(live, /Ongoing projects/);
  assert.match(raw, /Ongoing projects/);
});

test("contact order", () => {
  const block = live.match(/<ul class="contact-list">([\s\S]*?)<\/ul>/)[1];
  const labels = [...block.matchAll(/<a [^>]*>(?:<svg class="ci"[\s\S]*?<\/svg>)?<span>([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(labels, ["Email", "GitHub", "Google Scholar", "Bluesky", "Twitter", "LinkedIn"]);
});

test("contact heading and phrase", () => {
  const sec = live.match(/<section[^>]*id="contact"[\s\S]*?<\/section>/)[0];
  assert.match(sec, /<h2[^>]*>Contact<\/h2>/);
  assert.match(sec, /get in touch/i);
});

test("logo chips present", () => {
  assert.match(live, /src="imgs\/web\/logo-dartmouth\.png"/);
  assert.match(live, /src="imgs\/web\/logo-scraplab\.jpg"/);
});

// GitHub Pages is case-sensitive and only serves committed files, so compare against `git ls-files` exactly.
const tracked = new Set(execSync("git ls-files", { encoding: "utf8" }).split("\n"));
const findMissing = (refs, files = tracked) => refs.filter((r) => !files.has(decodeURI(r)));

test("findMissing catches wrong letter case", () =>
  assert.deepEqual(findMissing(["IMGS/web/headshot.jpg", "imgs/web/headshot.jpg"], new Set(["imgs/web/headshot.jpg"])), ["IMGS/web/headshot.jpg"]));

test("local references exist in git with exact case", () => {
  const refs = [
    ...[...live.matchAll(/(?:src|href|data-full|data-src)="([^"#:]+)"/g)].map((m) => m[1]),
    ...[...live.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(",").map((c) => c.trim().split(/\s+/)[0])),
    ...[...read("style.css").matchAll(/url\("?([^")#:]+)"?\)/g)].map((m) => m[1]),
    ...fs.readdirSync("js").flatMap((f) => [...read(`js/${f}`).matchAll(/from "\.\/([^"]+)"/g)].map((m) => `js/${m[1]}`)),
  ];
  assert.ok(refs.length > 30, `only ${refs.length} refs found`);
  assert.deepEqual(findMissing(refs), []);
});

export { read, stripComments };

test("swarm canvas lets the page scroll", () =>
  assert.match(read("style.css"), /\.swarm canvas\s*\{[^}]*touch-action:\s*pan-y/));

test("hero entrance does not wait for JavaScript", () => {
  const css = read("style.css");
  assert.doesNotMatch(css, /\.js \[data-enter\]\s*\{[^}]*opacity:\s*0/);
  assert.match(css, /\[data-enter\]\s*\{[^}]*animation:/);
});

test("carousel slides are not list items (role=group needs a neutral element)", () => {
  assert.doesNotMatch(live, /<ul class="carousel-track">/);
  assert.doesNotMatch(live, /<li class="slide">/);
});

test("headshot offers smaller sizes for small screens", () =>
  assert.match(live, /<img src="imgs\/web\/headshot\.jpg"[^>]*srcset="[^"]*headshot-240\.jpg 240w/));

test("below-the-fold swarm logo loads lazily", () =>
  assert.match(live, /<img class="swarm-fallback"[^>]*loading="lazy"/));

// ---- Round 3 ----
const text = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const css = read("style.css");
const rule = (sel) => (css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`)) || [])[1] ?? "";

test("hero buttons: View CV, Scholar, GitHub, Get in touch", () => {
  const block = live.match(/<div class="hero-actions"[^>]*>([\s\S]*?)<\/div>/)[1];
  const links = [...block.matchAll(/<a [^>]*>([\s\S]*?)<\/a>/g)];
  assert.deepEqual(links.map((m) => text(m[1])), ["View CV", "Google Scholar", "GitHub", "Get in touch"]);
  assert.doesNotMatch(links[0][1], /<svg/);
});

test("hero info row: University, Department, Lab, Advisor", () => {
  const block = live.match(/<dl class="hero-meta"[^>]*>([\s\S]*?)<\/dl>/)[1];
  assert.deepEqual([...block.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]), ["University", "Department", "Lab", "Advisor"]);
  const dds = [...block.matchAll(/<dd>([\s\S]*?)<\/dd>/g)].map((m) => m[1]);
  assert.match(text(dds[0]), /Dartmouth/);
  assert.match(dds[1], /<a href="https:\/\/pbs\.dartmouth\.edu\/"[^>]*>Psychological and Brain Sciences<\/a>/);
  assert.equal(text(dds[2]), "SCRAP Lab");
});

test("logos share the info row width", () => {
  assert.match(rule(".hero-affil"), /width:\s*(fit|max)-content/);
  assert.match(rule(".hero-logos"), /justify-content:\s*space-between/);
});

test("contact rows lead with an icon", () => {
  const block = live.match(/<ul class="contact-list">([\s\S]*?)<\/ul>/)[1];
  const anchors = [...block.matchAll(/<a [^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1]);
  assert.equal(anchors.length, 6);
  for (const a of anchors) assert.match(a, /^<svg class="ci"[^>]*aria-hidden="true"/);
});

test("About holds the bio, then the map with its list, then the swarm last", () => {
  assert.doesNotMatch(live, /class="swarm-band"/);
  const about = live.match(/<section[^>]*id="about"[\s\S]*?<\/section>/)[0];
  const grid = about.match(/<div class="wrap about-grid">([\s\S]*)<\/div>\s*<\/section>/);
  assert.ok(grid, "one grid holds the whole section");
  assert.match(grid[1], /<h2[^>]*>About<\/h2>[\s\S]*class="prose"[\s\S]*data-journey[\s\S]*journey-maps[\s\S]*journey-stops[\s\S]*data-swarm/);
});

test("swarm has no hint caption", () => {
  assert.doesNotMatch(live, /swarm-hint|Hover or tap/);
  assert.doesNotMatch(css, /swarm-hint/);
});

// Space Geist leaves to the left of each first letter at weight 600, in em (measured in the browser).
const LSB = { A: "0.02", C: "0.042", G: "0.043", R: "0.08", S: "0.054" };

test("large headings cancel their first letter's built-in left space", () => {
  const heads = [...live.matchAll(/<h([12])([^>]*)>([^<]+)<\/h\1>/g)];
  assert.ok(heads.length >= 6);
  for (const [, , attrs, text] of heads) {
    const want = LSB[text.trim()[0]];
    assert.ok(want, `measure the left space of "${text.trim()[0]}" and add it to LSB`);
    assert.ok(attrs.includes(`style="--lsb: ${want}"`), `${text}: expected --lsb: ${want}`);
  }
});

test("each paper has a figure button that opens full size", () => {
  const pubs = [...live.matchAll(/<li class="pub">([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.ok(pubs.length >= 2);
  for (const p of pubs) {
    const btn = p.match(/<button class="pub-fig"[^>]*data-full="imgs\/web\/fig-[\w-]+-full\.jpg"[^>]*>([\s\S]*?)<\/button>/);
    assert.ok(btn, "missing figure button");
    assert.match(btn[1], /<img [^>]*loading="lazy"/);
    assert.match(btn[1], /<img [^>]*width="\d+" height="\d+"/);
  }
});

test("viewer alt text names the kind of image", () => assert.match(read("script.js"), /e\.detail\.kind/));

const mapSvg = (cls) => live.match(new RegExp(`<div class="journey-map ${cls}">([\\s\\S]*?)<\\/svg>\\s*<\\/div>`))[1];
test("one direction arrow per route leg", () => {
  const arrow = /<path class="map-arrow"[^>]*transform="translate\([\d.-]+ [\d.-]+\) rotate\([\d.-]+\)"/g;
  assert.equal((mapSvg("is-main").match(arrow) || []).length, 1);
  assert.equal((mapSvg("is-inset").match(arrow) || []).length, 3);
});

test("every map stop is a logo marker using the same image as its list row", () => {
  const list = live.match(/<ol class="journey-stops"[^>]*>([\s\S]*?)<\/ol>/)[1];
  const stops = [...live.matchAll(/<g class="map-stop" data-stop="(\w+)" transform="translate\([\d.-]+ [\d.-]+\)">([\s\S]*?)<\/g>\s*<text/g)];
  assert.equal(stops.length, 5);
  for (const [, key, mk] of stops) {
    const img = list.match(new RegExp(`<li data-stop="${key}"[\\s\\S]*?src="([^"]+)"`))[1];
    assert.match(mk, new RegExp(`<g class="mk">[\\s\\S]*<image href="${img.replace(/[.]/g, "\\.")}"`), key);
  }
  assert.doesNotMatch(live, /class="map-flag"/);
});

test("map is about 0.75x as wide, with a floor", () => assert.match(rule(".journey-grid"), /grid-template-columns:\s*minmax\(400px,\s*0\.65fr\)\s+minmax\(0,\s*1fr\)/));

// ---- Round 4 ----
import { legArrow } from "../tools/geo.mjs";
const nums = (s) => s.match(/-?[\d.]+/g).map(Number);
// Quadratic legs of a route "M x y Q cx cy x y Q ..." as [p0, c, p1].
const legsOf = (d) => {
  const [m, ...qs] = d.split("Q");
  let p0 = nums(m.slice(1));
  return qs.map((q) => { const [cx, cy, x, y] = nums(q); const leg = [p0, [cx, cy], [x, y]]; p0 = [x, y]; return leg; });
};

test("each direction arrow sits on its route leg", () => {
  for (const cls of ["is-main", "is-inset"]) {
    const svg = mapSvg(cls);
    const legs = legsOf(svg.match(/class="map-route"[^>]* d="([^"]+)"/)[1]);
    const arrows = [...svg.matchAll(/class="map-arrow"[^>]*transform="translate\(([\d.-]+) ([\d.-]+)\) rotate\(([\d.-]+)\)"/g)].map((m) => m.slice(1).map(Number));
    assert.deepEqual(arrows, legs.map((l) => { const a = legArrow(...l); return [a.x, a.y, a.angle]; }), cls);
  }
});

test("New Jersey -> Boston College leg stays clear of the Columbia marker", () => {
  const svg = mapSvg("is-inset");
  const [nj2bc] = legsOf(svg.match(/class="map-route"[^>]* d="([^"]+)"/)[1]);
  const col = nums(svg.match(/data-stop="columbia" transform="translate\(([\d.]+) ([\d.]+)\)"/).slice(1).join(" "));
  let min = Infinity;
  for (let i = 0; i <= 200; i++) {
    const t = i / 200, u = 1 - t, [p0, c, p1] = nj2bc;
    const x = u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], y = u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1];
    min = Math.min(min, Math.hypot(x - col[0], y - col[1]));
  }
  assert.ok(min >= 24, `passes ${min.toFixed(1)} units from Columbia`);
});

test("path stops use school logos, not emoji", () => {
  const list = live.match(/<ol class="journey-stops"[^>]*>([\s\S]*?)<\/ol>/)[1];
  assert.doesNotMatch(list, /🌲|🗽|🎓/u);
  for (const [stop, file] of [["dartmouth", "logo-dartmouth.png"], ["columbia", "stop-columbia.png"], ["bc", "stop-bc.png"], ["nj", "stop-nj.png"], ["lima", "stop-peru.png"]]) {
    const li = list.match(new RegExp(`<li data-stop="${stop}"[\\s\\S]*?<\\/li>`))[0];
    assert.match(li, new RegExp(`<img class="stop-logo[^"]*" src="imgs/web/${file}"[^>]*alt=""`), stop);
  }
});

test("path stops show year ranges, newest first", () => {
  const list = live.match(/<ol class="journey-stops"[^>]*>([\s\S]*?)<\/ol>/)[1];
  const when = [...list.matchAll(/<span class="stop-when mono">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(when, ["2025–Now", "2023–2025", "2019–2023"]);
});

test("presentations: talks list first, then the poster carousel", () => {
  const sec = live.match(/<h3 class="sub">Presentations<\/h3>([\s\S]*?)<\/section>/)[1];
  assert.deepEqual([...sec.matchAll(/<h4 class="sub-2">([^<]+)<\/h4>/g)].map((m) => m[1]), ["Talks", "Posters"]);
  assert.match(sec, />Talks<[\s\S]*<ol class="pubs">[\s\S]*<\/ol>[\s\S]*>Posters<[\s\S]*data-carousel[^>]*aria-label="Posters"/);
});

test("each talk has a year, title, authors and venue, newest first", () => {
  const talks = [...live.matchAll(/<li class="pub talk">([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.ok(talks.length >= 2);
  const years = talks.map((t) => Number(t.match(/class="pub-year mono">(\d{4})</)[1]));
  assert.deepEqual(years, [...years].sort((a, b) => b - a));
  for (const t of talks) {
    assert.match(t, /class="pub-title"[^>]*>[^<]+</);
    assert.match(t, /class="pub-authors">[\s\S]*<strong>Fajardo, G\.<\/strong>/);
    assert.match(t, /class="pub-venue">[^<]+ · [^<]+ · [^<]+</);
    assert.doesNotMatch(t, /href="(#|)"/, "no placeholder links");
  }
});

test("only linked titles react to hover", () => {
  assert.ok(rule("a.pub-title:hover"));
  assert.equal(rule(".pub-title:hover"), "");
});

test("side projects include the jsPsych plugin", () => {
  const sec = live.match(/<section[^>]*id="projects"[\s\S]*?<\/section>/)[0];
  assert.match(sec, /<a class="side" href="https:\/\/github\.com\/jspsych\/jspsych-contrib\/tree\/main\/packages\/plugin-video-text-response"[^>]*>\s*<img class="side-icon" src="imgs\/web\/jspsych\.jpg"/);
});

test("the fantasy football project links to both the extension and the code", () => {
  const sec = live.match(/<section[^>]*id="projects"[\s\S]*?<\/section>/)[0];
  const card = sec.match(/<div class="side">([\s\S]*?)<\/div>\s*<\/div>/);
  assert.ok(card, "two-link card is a div, so its links are not nested in another link");
  const links = [...card[1].matchAll(/<a class="side-link mono" href="([^"]+)"[^>]*>([^<]+?)\s*</g)].map((m) => [m[2], m[1]]);
  assert.deepEqual(links, [
    ["Chrome extension", "https://chromewebstore.google.com/detail/fantasy-schedule-luck/aafakedchiniicgoplifmjhenajdkpfe"],
    ["GitHub", "https://github.com/fajardgb/espn-fantasy-football-schedule-permutations"],
  ]);
});

test("the path has no visible heading, but the list still has a name for screen readers", () => {
  assert.doesNotMatch(live, /<h\d[^>]*>Path so far</);
  assert.match(live, /<ol class="journey-stops" aria-label="Path so far">/);
});

test("the americas map reaches Cape Horn and its overlay uses the same canvas", () => {
  const box = read("imgs/web/map-americas.svg").match(/viewBox="([^"]+)"/)[1];
  assert.equal(box, "0 0 600 930.6");
  assert.ok(mapSvg("is-main").includes(`viewBox="${box}"`));
});

// A busy browser can deliver "off screen, on screen" in one batch; the last entry is the current state.
test("visibility observers read the newest entry, not the first", () => {
  for (const f of ["js/swarm.js", "js/carousel.js", "js/journey.js"]) {
    assert.doesNotMatch(read(f), /IntersectionObserver\(\s*\(\[entry\]\)/, f);
  }
});

test("resources: heading, then the two link groups side by side, no subtitle", () => {
  const sec = live.match(/<section[^>]*id="resources"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(sec, /section-sub|class="wrap split"/);
  assert.match(sec, /<h2[^>]*>Resources<\/h2>\s*<div class="link-groups">/);
  assert.match(rule(".link-groups"), /grid-template-columns:\s*repeat\(2,/);
});

test("the NSF GRFP mention links to the program", () =>
  assert.match(live, /<a href="https:\/\/www\.nsf\.gov\/funding\/initiatives\/grfp"[^>]*>NSF Graduate Research Fellowship Program \(GRFP\)<\/a>/));
