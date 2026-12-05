// Choices made on the dashboard: the four mood colors and which lamps show
// the mood. Saved to data/settings.json so they survive a restart.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HEX = /^#[0-9a-f]{6}$/i;

function checkColors(colors) {
  if (!Array.isArray(colors) || colors.length !== 4 || !colors.every((c) => HEX.test(c))) {
    throw new Error("Need four colors like #1e5bff");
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
      // Older versions had palettes. A file that picked one (not "custom") gets the new defaults.
      const usedPalette = saved.preset && saved.preset !== "custom";
      const colors = usedPalette ? [...defaults.colors] : checkColors(saved.colors);
      current = { colors, lights };
    } catch {
      // A broken file just means we start from the defaults.
    }
  }

  return {
    get: () => structuredClone(current),
    update(patch) {
      const next = structuredClone(current);
      if (patch.colors !== undefined) next.colors = checkColors(patch.colors);
      if (patch.lights !== undefined) next.lights = checkLights(patch.lights);
      current = next;
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, JSON.stringify(current, null, 2));
      return structuredClone(current);
    },
  };
}
