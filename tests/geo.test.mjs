import { test } from "node:test";
import assert from "node:assert/strict";
import { makeProjection, pointInGeometry, legArrow } from "../tools/geo.mjs";

const box = { lonMin: 0, lonMax: 10, latMin: 0, latMax: 10 };

test("projection corners", () => {
  const { project, height } = makeProjection(box, 100);
  assert.deepEqual(project(0, 10), [0, 0]);
  const [x, y] = project(10, 0);
  assert.equal(x, 100);
  assert.ok(Math.abs(y - height) < 1e-9);
});

const square = {
  type: "Polygon",
  coordinates: [
    [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]],
    [[1, 1], [3, 1], [3, 3], [1, 3], [1, 1]],
  ],
};

test("inside ring, outside hole", () => assert.equal(pointInGeometry(0.5, 0.5, square), true));

test("inside hole is outside", () => assert.equal(pointInGeometry(2, 2, square), false));

test("multipolygon", () =>
  assert.equal(
    pointInGeometry(6, 6, {
      type: "MultiPolygon",
      coordinates: [square.coordinates, [[[5, 5], [7, 5], [7, 7], [5, 7], [5, 5]]]],
    }),
    true
  ));

test("legArrow on a straight horizontal leg", () =>
  assert.deepEqual(legArrow([0, 0], [50, 0], [100, 0]), { x: 50, y: 0, angle: 0 }));

test("legArrow heading straight down is 90 degrees", () => assert.equal(legArrow([0, 0], [0, 50], [0, 100]).angle, 90));

test("legArrow at the top of an arch points along it", () =>
  assert.deepEqual(legArrow([0, 0], [50, 100], [100, 0]), { x: 50, y: 50, angle: 0 }));

test("a fixed reference latitude keeps the scale when the box grows south", () => {
  const north = { lonMin: -100, lonMax: -30, latMin: -25, latMax: 50 };
  const a = makeProjection(north, 600);
  const b = makeProjection({ ...north, latMin: -56, refLat: 12.5 }, 600);
  const [ax, ay] = a.project(-77.04, -12.05);
  const [bx, by] = b.project(-77.04, -12.05);
  assert.ok(Math.abs(ax - bx) < 1e-9 && Math.abs(ay - by) < 1e-9, "Lima stays where it was");
  assert.ok(b.height > a.height);
});
