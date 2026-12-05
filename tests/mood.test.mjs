import { test } from "node:test";
import assert from "node:assert/strict";
import { colorFor, createSmoother, STOPS, stopsFrom, THRESHOLDS } from "../lib/mood.mjs";

// Fixed colors so these tests check the blending math, not whichever palette is current.
const S = stopsFrom(["#5b8def", "#ffb38a", "#ff8c1a", "#d7261e"]);

test("stopsFrom pairs colors with the fixed thresholds", () => {
  const stops = stopsFrom(["#000000", "#111111", "#222222", "#333333"]);
  assert.deepEqual(stops.map((s) => s.at), THRESHOLDS);
  assert.equal(colorFor(40, stops), "#333333");
});

test("at or below resting is the calm color", () => {
  assert.equal(colorFor(0, S), "#5b8def");
  assert.equal(colorFor(-10, S), "#5b8def");
});

test("exact stops return their color", () => {
  assert.equal(colorFor(12, S), "#ffb38a");
  assert.equal(colorFor(25, S), "#ff8c1a");
  assert.equal(colorFor(40, S), "#d7261e");
});

test("far above the top stop stays the top color", () => {
  assert.equal(colorFor(80, S), "#d7261e");
});

test("halfway between two stops blends evenly", () => {
  assert.equal(colorFor(6, S), "#ada0bd");
});

test("default stops are in ascending order", () => {
  for (let i = 1; i < STOPS.length; i++) assert.ok(STOPS[i].at > STOPS[i - 1].at);
});

test("smoother seeds with the first reading", () => {
  const s = createSmoother({ timeConstantMs: 1000 });
  assert.equal(s.update(60, 0), 60);
});

test("smoother moves about 63% of the way after one time constant", () => {
  const s = createSmoother({ timeConstantMs: 1000 });
  s.update(60, 0);
  const v = s.update(100, 1000);
  assert.ok(Math.abs(v - (60 + 40 * (1 - Math.exp(-1)))) < 0.001);
});

test("smoother ignores a reading with no time passed", () => {
  const s = createSmoother({ timeConstantMs: 1000 });
  s.update(60, 0);
  assert.equal(s.update(100, 0), 60);
});
