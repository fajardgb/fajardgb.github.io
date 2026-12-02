import { test } from "node:test";
import assert from "node:assert/strict";
import { fitRect, samplePoints, createParticles, stepParticles, burst, sizeChanged, tuneFor, DEFAULTS } from "../js/swarm.js";

test("fitRect keeps aspect", () =>
  assert.deepEqual(fitRect(200, 100, 400, 400), { x: 0, y: 100, w: 400, h: 200 }));

test("samplePoints picks opaque pixels on the grid", () => {
  const w = 4, h = 4, a = new Uint8ClampedArray(w * h * 4);
  a[(0 * w + 0) * 4 + 3] = 255;
  a[(2 * w + 2) * 4 + 3] = 255;
  a[(1 * w + 1) * 4 + 3] = 255; // off the gap-2 grid
  assert.deepEqual(samplePoints(a, w, h, 2), [[0, 0], [2, 2]]);
});

test("at rest stays at rest", () => {
  const p = createParticles([[10, 10]]);
  assert.equal(stepParticles(p, { x: 0, y: 0, active: false }, DEFAULTS), false);
  assert.deepEqual([p[0], p[1]], [10, 10]);
});

test("displaced particle returns toward home", () => {
  const p = createParticles([[10, 10]]);
  p[0] = 30;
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

test("released particles settle home before the loop reports rest", () => {
  // Thousands of particles already at home must not hide a few displaced ones.
  const pts = Array.from({ length: 3000 }, (_, i) => [i % 100, Math.floor(i / 100)]);
  const p = createParticles(pts);
  for (let i = 0; i < 40; i++) p[i * 6] += 10;
  let frames = 0;
  while (stepParticles(p, { x: 0, y: 0, active: false }, DEFAULTS) && frames < 2000) frames++;
  let worst = 0;
  for (let o = 0; o < p.length; o += 6) worst = Math.max(worst, Math.hypot(p[o] - p[o + 4], p[o + 1] - p[o + 5]));
  assert.ok(worst < 0.5, `stopped after ${frames} frames with a particle ${worst.toFixed(2)}px from home`);
});

test("sizeChanged ignores same-size observer callbacks", () => {
  assert.equal(sizeChanged({ w: 800, h: 400 }, { w: 800.2, h: 399.8 }), false);
  assert.equal(sizeChanged({ w: 800, h: 400 }, { w: 640, h: 400 }), true);
});

test("dots stay displaced longer, then still come to rest", () => {
  const p = createParticles([[100, 100]]);
  p[0] = 140;
  const off = { x: 0, y: 0, active: false };
  for (let i = 0; i < 12; i++) stepParticles(p, off, DEFAULTS);
  assert.ok(p[0] - 100 > 20, `only ${(p[0] - 100).toFixed(1)}px out after 12 frames`);
  let frames = 12;
  while (stepParticles(p, off, DEFAULTS) && frames < 1000) frames++;
  assert.ok(frames < 240, `still moving after ${frames} frames`);
});

test("tuneFor scales the swarm to the drawn logo", () => {
  const small = tuneFor(218);
  assert.equal(small.gap, 2);
  assert.ok(small.radius >= 40 && small.radius <= 70, `radius ${small.radius}`);
  assert.ok(small.burstRadius < 220);
  assert.equal(tuneFor(470).radius, 90);
});
