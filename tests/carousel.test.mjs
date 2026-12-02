import { test } from "node:test";
import assert from "node:assert/strict";
import { wrapIndex, slotOf } from "../js/carousel.js";

test("wrapIndex", () => {
  assert.equal(wrapIndex(-1, 4), 3);
  assert.equal(wrapIndex(4, 4), 0);
  assert.equal(wrapIndex(9, 4), 1);
});

test("slotOf n=4", () => {
  assert.equal(slotOf(0, 0, 4), 0);
  assert.equal(slotOf(1, 0, 4), 1);
  assert.equal(slotOf(3, 0, 4), -1);
  assert.equal(slotOf(2, 0, 4), null);
});

test("slotOf n=2", () => {
  assert.equal(slotOf(1, 0, 2), 1);
  assert.equal(slotOf(0, 1, 2), 1);
});

test("slotOf n=1", () => assert.equal(slotOf(0, 0, 1), 0));
