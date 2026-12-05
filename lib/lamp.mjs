// Decides when to actually talk to the lamp: only when the color really
// changes, at most every few seconds, with a slow fade. Keeps the lamp
// gentle and well inside Hue's rate limits.

import { hexToXy } from "./hue.mjs";

const BRIGHTNESS = 60;
const NEUTRAL = { brightness: 40, mirek: 370 }; // soft warm white

function closeEnough(a, b) {
  if (!a || !b) return false;
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  return [16, 8, 0].every((s) => Math.abs(((pa >> s) & 255) - ((pb >> s) & 255)) <= 3);
}

export function createLamp({
  send,
  minIntervalMs = 5000,
  fadeMs = 4000,
  now = Date.now,
  onError = (err) => console.error("Lamp:", err.message),
}) {
  let lastHex = null;
  let lastMode = null;
  let lastSentAt = -Infinity;

  function fire(body) {
    lastSentAt = now();
    Promise.resolve()
      .then(() => send(body))
      .catch(onError);
  }

  return {
    show(hex, opts = {}) {
      const interval = opts.minIntervalMs ?? minIntervalMs;
      if (lastMode === "color" && closeEnough(hex, lastHex)) return false;
      if (now() - lastSentAt < interval) return false;
      fire({
        on: { on: true },
        dimming: { brightness: BRIGHTNESS },
        color: { xy: hexToXy(hex) },
        dynamics: { duration: opts.fadeMs ?? fadeMs },
      });
      lastHex = hex;
      lastMode = "color";
      return true;
    },
    // Forget what was last sent, e.g. after lamps are added, so the next show() goes out right away.
    reset() {
      lastHex = null;
      lastMode = null;
      lastSentAt = -Infinity;
    },
    neutral() {
      if (lastMode === "neutral") return false;
      fire({
        on: { on: true },
        dimming: { brightness: NEUTRAL.brightness },
        color_temperature: { mirek: NEUTRAL.mirek },
        dynamics: { duration: fadeMs },
      });
      lastMode = "neutral";
      lastHex = null;
      return true;
    },
  };
}
