import { test } from "node:test";
import assert from "node:assert/strict";
import { fitRect, samplePoints, createParticles, stepParticles, burst, DEFAULTS } from "../js/swarm.js";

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
