// Content checks for index.html. Run from the repo root: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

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
