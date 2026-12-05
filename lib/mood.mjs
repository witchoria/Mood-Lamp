// The mood ring's brain: turns "how far above resting" into a color,
// and smooths heart rate so quick spikes don't flash the lamp.

// Beats per minute above resting heart rate where each palette color sits:
// calm, a little lifted, revved, very revved.
export const THRESHOLDS = [0, 12, 25, 40];

// Ready-made palettes, calm first. Pick one on the dashboard, or tweak any color.
// They're deliberately vivid: a lamp only gets a color's direction, not how pale
// it is, so pastels come out looking white. Each color here sits well away from
// white on the lamp's color map, and neighbors are clearly different in a room.
export const PRESETS = {
  "cool-to-warm": { name: "Cool to warm", colors: ["#1e5bff", "#ff5e7a", "#ffa000", "#ff1a1a"] },
  classic: { name: "Classic mood ring", colors: ["#7a1fff", "#00d26a", "#ffd000", "#ff1a1a"] },
  ocean: { name: "Ocean", colors: ["#0a2fff", "#00d68f", "#ffcf33", "#ff4040"] },
  sunset: { name: "Sunset", colors: ["#8a2be2", "#ff3d8b", "#ffb000", "#ff2a00"] },
};

export const stopsFrom = (colors) => colors.map((hex, i) => ({ at: THRESHOLDS[i], hex }));

export const STOPS = stopsFrom(PRESETS["cool-to-warm"].colors);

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
