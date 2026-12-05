import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createSettings } from "../lib/settings.mjs";
import { DEFAULT_COLORS } from "../lib/mood.mjs";

const tempFile = () => join(mkdtempSync(join(tmpdir(), "moodlamp-set-")), "settings.json");
const defaults = () => ({ colors: [...DEFAULT_COLORS], lights: ["lamp-1"] });

test("starts with defaults when there's no file", () => {
  const s = createSettings({ file: tempFile(), defaults: defaults() });
  assert.deepEqual(s.get(), defaults());
});

test("changed colors are saved, lowercased, and reload", () => {
  const file = tempFile();
  const mine = ["#00FF00", "#111111", "#222222", "#333333"];
  createSettings({ file, defaults: defaults() }).update({ colors: mine });
  const reloaded = createSettings({ file, defaults: defaults() });
  assert.deepEqual(reloaded.get().colors, ["#00ff00", "#111111", "#222222", "#333333"]);
});

test("bad colors are rejected and nothing changes", () => {
  const s = createSettings({ file: tempFile(), defaults: defaults() });
  assert.throws(() => s.update({ colors: ["#123456"] }), /four colors/);
  assert.throws(() => s.update({ colors: ["red", "#000000", "#000000", "#000000"] }), /four colors/);
  assert.deepEqual(s.get(), defaults());
});

test("lights can change but never be empty", () => {
  const s = createSettings({ file: tempFile(), defaults: defaults() });
  assert.deepEqual(s.update({ lights: ["lamp-1", "candle-1"] }).lights, ["lamp-1", "candle-1"]);
  assert.throws(() => s.update({ lights: [] }), /at least one/);
});

test("get returns a copy, so callers can't change saved settings by accident", () => {
  const s = createSettings({ file: tempFile(), defaults: defaults() });
  s.get().lights.push("sneaky");
  assert.deepEqual(s.get().lights, ["lamp-1"]);
});

test("an old file that chose a palette moves to the default colors and keeps its lamps", () => {
  const file = tempFile();
  writeFileSync(file, JSON.stringify({ preset: "cool-to-warm", colors: ["#5b8def", "#ffb38a", "#ff8c1a", "#d7261e"], lights: ["lamp-1", "candle-4"] }));
  const s = createSettings({ file, defaults: defaults() });
  assert.deepEqual(s.get(), { colors: DEFAULT_COLORS, lights: ["lamp-1", "candle-4"] });
});

test("an old file with custom colors keeps them", () => {
  const file = tempFile();
  const mine = ["#111111", "#222222", "#333333", "#444444"];
  writeFileSync(file, JSON.stringify({ preset: "custom", colors: mine, lights: ["lamp-1"] }));
  assert.deepEqual(createSettings({ file, defaults: defaults() }).get().colors, mine);
});

test("default colors are four valid hex colors", () => {
  assert.equal(DEFAULT_COLORS.length, 4);
  for (const c of DEFAULT_COLORS) assert.match(c, /^#[0-9a-f]{6}$/);
});
