import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createSettings } from "../lib/settings.mjs";
import { PRESETS } from "../lib/mood.mjs";

const tempFile = () => join(mkdtempSync(join(tmpdir(), "moodlamp-set-")), "settings.json");
const defaults = () => ({ preset: "cool-to-warm", colors: [...PRESETS["cool-to-warm"].colors], lights: ["lamp-1"] });

test("starts with defaults when there's no file", () => {
  const s = createSettings({ file: tempFile(), defaults: defaults() });
  assert.deepEqual(s.get(), defaults());
});

test("choosing a preset applies its colors and is saved", () => {
  const file = tempFile();
  createSettings({ file, defaults: defaults() }).update({ preset: "ocean" });
  const reloaded = createSettings({ file, defaults: defaults() });
  assert.equal(reloaded.get().preset, "ocean");
  assert.deepEqual(reloaded.get().colors, PRESETS.ocean.colors);
});

test("editing a color switches to custom", () => {
  const s = createSettings({ file: tempFile(), defaults: defaults() });
  const colors = [...PRESETS["cool-to-warm"].colors];
  colors[0] = "#00FF00";
  const next = s.update({ colors });
  assert.equal(next.preset, "custom");
  assert.equal(next.colors[0], "#00ff00");
});

test("colors that match a preset are recognized as that preset", () => {
  const s = createSettings({ file: tempFile(), defaults: defaults() });
  assert.equal(s.update({ colors: [...PRESETS.sunset.colors] }).preset, "sunset");
});

test("bad colors are rejected and nothing changes", () => {
  const s = createSettings({ file: tempFile(), defaults: defaults() });
  assert.throws(() => s.update({ colors: ["#123456"] }), /four colors/);
  assert.throws(() => s.update({ colors: ["red", "#000000", "#000000", "#000000"] }), /four colors/);
  assert.deepEqual(s.get(), defaults());
});

test("unknown preset is rejected", () => {
  const s = createSettings({ file: tempFile(), defaults: defaults() });
  assert.throws(() => s.update({ preset: "disco" }), /palette/);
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

test("a saved preset picks up that preset's latest colors", () => {
  const file = tempFile();
  writeFileSync(file, JSON.stringify({ preset: "cool-to-warm", colors: ["#111111", "#222222", "#333333", "#444444"], lights: ["lamp-1"] }));
  const s = createSettings({ file, defaults: defaults() });
  assert.equal(s.get().preset, "cool-to-warm");
  assert.deepEqual(s.get().colors, PRESETS["cool-to-warm"].colors);
});

test("saved custom colors stay exactly as they were", () => {
  const file = tempFile();
  const mine = ["#111111", "#222222", "#333333", "#444444"];
  writeFileSync(file, JSON.stringify({ preset: "custom", colors: mine, lights: ["lamp-1"] }));
  const s = createSettings({ file, defaults: defaults() });
  assert.equal(s.get().preset, "custom");
  assert.deepEqual(s.get().colors, mine);
});

test("every preset has four valid colors", () => {
  for (const [key, p] of Object.entries(PRESETS)) {
    assert.equal(p.colors.length, 4, key);
    for (const c of p.colors) assert.match(c, /^#[0-9a-f]{6}$/, key);
  }
});
