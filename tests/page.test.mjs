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

test("hero info row: University, Lab, Advisor", () => {
  const block = live.match(/<dl class="hero-meta"[^>]*>([\s\S]*?)<\/dl>/)[1];
  assert.deepEqual([...block.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]), ["University", "Lab", "Advisor"]);
  const dds = [...block.matchAll(/<dd>([\s\S]*?)<\/dd>/g)].map((m) => text(m[1]));
  assert.match(dds[0], /Dartmouth/);
  assert.equal(dds[1], "SCRAP Lab");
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

test("swarm band is half its old height", () => assert.match(rule(".swarm"), /height:\s*clamp\(120px,\s*20vw,\s*250px\)/));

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

test("country flags on the Lima and New Jersey dots", () => {
  for (const stop of ["lima", "nj"]) {
    const g = live.match(new RegExp(`<g class="map-stop" data-stop="${stop}">([\\s\\S]*?)<\\/g>\\s*(?:<g|<\\/svg>)`))[1];
    assert.match(g, /class="map-flag"/, stop);
  }
});

// 0.65fr makes the map ~0.75x as wide; the 400px floor keeps its labels >= ~12px on mid-size screens.
test("map is about 0.75x as wide, with a floor", () => assert.match(rule(".journey-grid"), /grid-template-columns:\s*minmax\(400px,\s*0\.65fr\)\s+minmax\(0,\s*1fr\)/));
