import { test } from "node:test";
import assert from "node:assert/strict";
import { colorFor, createSmoother, STOPS, stopsFrom, THRESHOLDS } from "../lib/mood.mjs";

test("stopsFrom pairs colors with the fixed thresholds", () => {
  const stops = stopsFrom(["#000000", "#111111", "#222222", "#333333"]);
  assert.deepEqual(stops.map((s) => s.at), THRESHOLDS);
  assert.equal(colorFor(40, stops), "#333333");
});

test("at or below resting is soft blue", () => {
  assert.equal(colorFor(0), "#5b8def");
  assert.equal(colorFor(-10), "#5b8def");
});

test("exact stops return their color", () => {
  assert.equal(colorFor(12), "#ffb38a");
  assert.equal(colorFor(25), "#ff8c1a");
  assert.equal(colorFor(40), "#d7261e");
});

test("far above the top stop stays ember red", () => {
  assert.equal(colorFor(80), "#d7261e");
});

test("halfway between blue and peach blends evenly", () => {
  assert.equal(colorFor(6), "#ada0bd");
});

test("stops are in ascending order", () => {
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
