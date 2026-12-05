// Choices made on the dashboard: palette, its four colors, and which lamps
// show the mood. Saved to data/settings.json so they survive a restart.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PRESETS } from "./mood.mjs";

const HEX = /^#[0-9a-f]{6}$/i;

function matchPreset(colors) {
  for (const [key, p] of Object.entries(PRESETS)) {
    if (p.colors.every((c, i) => c === colors[i])) return key;
  }
  return "custom";
}

function checkColors(colors) {
  if (!Array.isArray(colors) || colors.length !== 4 || !colors.every((c) => HEX.test(c))) {
    throw new Error("Need four colors like #5b8def");
  }
  return colors.map((c) => c.toLowerCase());
}

function checkLights(lights) {
  if (!Array.isArray(lights) || !lights.length || !lights.every((id) => typeof id === "string" && id)) {
    throw new Error("Pick at least one lamp");
  }
  return [...lights];
}

export function createSettings({ file, defaults }) {
  const path = file instanceof URL ? fileURLToPath(file) : file;
  let current = structuredClone(defaults);

  if (existsSync(path)) {
    try {
      const saved = JSON.parse(readFileSync(path, "utf8"));
      const lights = checkLights(saved.lights);
      if (PRESETS[saved.preset]) {
        // A chosen preset follows that preset, so palette improvements reach you.
        current = { preset: saved.preset, colors: [...PRESETS[saved.preset].colors], lights };
      } else {
        const colors = checkColors(saved.colors);
        current = { preset: matchPreset(colors), colors, lights };
      }
    } catch {
      // A broken or old file just means we start from the defaults.
    }
  }

  return {
    get: () => structuredClone(current),
    update(patch) {
      const next = structuredClone(current);
      if (patch.preset !== undefined && patch.preset !== "custom") {
        if (!PRESETS[patch.preset]) throw new Error(`Unknown palette "${patch.preset}"`);
        next.colors = [...PRESETS[patch.preset].colors];
        next.preset = patch.preset;
      }
      if (patch.colors !== undefined) {
        next.colors = checkColors(patch.colors);
        next.preset = matchPreset(next.colors);
      }
      if (patch.lights !== undefined) next.lights = checkLights(patch.lights);

      current = next;
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify(current, null, 2));
      return structuredClone(current);
    },
  };
}
