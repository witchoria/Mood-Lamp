// The mood ring's brain: turns "how far above resting" into a color,
// and smooths heart rate so quick spikes don't flash the lamp.

// Tune the palette here. "at" is beats per minute above resting heart rate.
export const STOPS = [
  { at: 0, hex: "#5b8def" }, // soft blue: calm
  { at: 12, hex: "#ffb38a" }, // peach: a little lifted
  { at: 25, hex: "#ff8c1a" }, // amber: revved
  { at: 40, hex: "#d7261e" }, // ember red: very revved
];

const toRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const toHex = (rgb) => "#" + rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");

// Blend between the two stops on either side of delta.
export function colorFor(delta, stops = STOPS) {
  if (delta <= stops[0].at) return stops[0].hex;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    if (delta <= b.at) {
      const t = (delta - a.at) / (b.at - a.at);
      const ca = toRgb(a.hex);
      const cb = toRgb(b.hex);
      return toHex(ca.map((c, k) => c + (cb[k] - c) * t));
    }
  }
  return stops[stops.length - 1].hex;
}

// Exponential moving average that respects real time between readings,
// so a missed reading or two doesn't throw it off.
export function createSmoother({ timeConstantMs = 120000 } = {}) {
  let value = null;
  let lastAt = null;
  return {
    update(bpm, now = Date.now()) {
      if (value === null) {
        value = bpm;
        lastAt = now;
        return value;
      }
      const dt = Math.max(0, now - lastAt);
      const alpha = 1 - Math.exp(-dt / timeConstantMs);
      value += (bpm - value) * alpha;
      lastAt = now;
      return value;
    },
    get value() {
      return value;
    },
  };
}
