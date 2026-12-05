// Mood Lamp: your heart rate, as a color, on the Hue color lamp.
//   npm start            then optionally open http://localhost:8788
// Stop with Ctrl+C.

import http from "node:http";
import { readFileSync } from "node:fs";
import { createStrap } from "./lib/strap.mjs";
import { createSmoother, colorFor } from "./lib/mood.mjs";
import { createLamp } from "./lib/lamp.mjs";
import { createBaseline } from "./lib/baseline.mjs";
import { createLogger } from "./lib/logger.mjs";
import { hueRequest } from "./lib/hue.mjs";
import { whoopGet } from "./lib/whoop.mjs";

const PORT = 8788;
const NO_HEARTBEAT_MS = 5 * 60 * 1000;
const lightId = process.env.HUE_LIGHT_ID;
if (!lightId) {
  console.error('HUE_LIGHT_ID is missing from .env. Run: npm run lights -- "Hue color lamp"');
  process.exit(1);
}

const state = {
  mode: "starting", strap: "starting", bpm: null, lastReadingAt: null,
  smoothed: null, resting: null, delta: null, color: null, preview: null,
};

const smoother = createSmoother();
const logger = createLogger({ dir: new URL("./data/", import.meta.url) });
const baseline = createBaseline({
  fetchRecovery: () => whoopGet("/v2/recovery?limit=5"),
  file: new URL("./data/baseline.json", import.meta.url),
  onError: (err) => console.warn("WHOOP baseline:", err.message),
});
const lamp = createLamp({
  send: async (body) => {
    const reply = await hueRequest("PUT", `/clip/v2/resource/light/${lightId}`, body);
    if (reply.errors?.length) throw new Error(reply.errors.map((e) => e.description).join("; "));
  },
});
const strap = createStrap();

// Decide what the lamp should show right now. Called on every reading and every second.
function render() {
  state.resting = baseline.value;
  const previewing = state.preview != null;
  const stale = state.lastReadingAt == null || Date.now() - state.lastReadingAt > NO_HEARTBEAT_MS;

  if (!previewing && stale) return goNeutral("no heartbeat");
  if (state.resting == null) return goNeutral("no resting heart rate yet");

  const bpm = previewing ? state.preview : state.smoothed;
  state.delta = bpm - state.resting;
  state.color = colorFor(state.delta);
  state.mode = previewing ? "preview" : "live";
  lamp.show(state.color, previewing ? { minIntervalMs: 400, fadeMs: 400 } : {});
}

function goNeutral(reason) {
  state.mode = reason;
  state.color = null;
  state.delta = null;
  lamp.neutral();
}

strap.events.on("status", (s) => {
  state.strap = s;
  console.log(`Strap: ${s}`);
});

strap.events.on("reading", ({ bpm }) => {
  const now = Date.now();
  state.bpm = bpm;
  state.lastReadingAt = now;
  state.smoothed = smoother.update(bpm, now);
  render();
  // Log the live values even while previewing, so the log stays honest.
  const liveDelta = state.resting == null ? null : state.smoothed - state.resting;
  logger.addReading({
    bpm,
    smoothed: state.smoothed,
    resting: state.resting,
    delta: liveDelta,
    color: liveDelta == null ? null : colorFor(liveDelta),
    preview: state.preview != null,
  });
});

async function pollWhoop() {
  try {
    const cycle = (await whoopGet("/v2/cycle?limit=1")).records?.[0];
    if (cycle) logger.whoopRow(cycle);
  } catch (err) {
    console.warn("WHOOP poll:", err.message);
  }
}

function printStatus() {
  const sign = state.delta != null && state.delta >= 0 ? "+" : "";
  const delta = state.delta == null ? "" : `${sign}${state.delta.toFixed(1)}`;
  console.log(
    `${new Date().toLocaleTimeString()}  HR ${state.bpm ?? "--"}  smoothed ${state.smoothed?.toFixed(1) ?? "--"}` +
      `  resting ${state.resting ?? "--"}  ${delta}  ${state.color ?? ""}  ${state.mode}`
  );
}

const dashboard = new URL("./public/dashboard.html", import.meta.url);
http
  .createServer((req, res) => {
    if (req.method === "GET" && req.url === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(readFileSync(dashboard));
    } else if (req.method === "GET" && req.url === "/api/state") {
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(state));
    } else if (req.method === "POST" && req.url === "/api/preview") {
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        try {
          const { bpm } = JSON.parse(body || "{}");
          state.preview = Number.isFinite(bpm) ? bpm : null;
          render();
          res.writeHead(204).end();
        } catch {
          res.writeHead(400).end();
        }
      });
    } else {
      res.writeHead(404).end();
    }
  })
  .listen(PORT, "127.0.0.1", () => console.log(`Dashboard (optional): http://localhost:${PORT}`));

console.log("Mood Lamp starting...");
await baseline.refresh();
console.log(
  baseline.value
    ? `Resting heart rate from WHOOP: ${baseline.value} bpm`
    : "No resting heart rate yet. The lamp stays neutral until WHOOP has one."
);
setInterval(() => baseline.refresh(), 60 * 60 * 1000);
pollWhoop();
setInterval(pollWhoop, 5 * 60 * 1000);
setInterval(render, 1000);
setInterval(() => {
  if (logger.flushMinute()) printStatus();
}, 60 * 1000);
await strap.start();
