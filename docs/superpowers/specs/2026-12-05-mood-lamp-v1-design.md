# Mood Lamp V1: design

Date: 2026-12-05
Status: approved in conversation, pending review of this write-up

## Goal

The "Hue color lamp" glows with Victoria's live heart rate compared to her WHOOP resting heart rate, cool blue when calm and ember red when revved. A logger records heart rate and WHOOP data so we can later design a better stress signal (especially telling stress apart from movement). Personal ambient display, not medical.

## Already proven

- WHOOP MG heart rate broadcast reaches the PC over Bluetooth via Chrome Web Bluetooth (about 1 reading per second). Beat-to-beat data arrives but is too noisy for live HRV.
- Hue Bridge (CLIP v2) is paired; light can be set from Node (`lib/hue.mjs`).
- WHOOP API v2 login works with `http://localhost:8787/callback`; `lib/whoop.mjs` refreshes and saves rotated tokens.
- Resting HR is available from the latest scored recovery. Cycle `step_count` freshness is unknown (it showed a very low count mid-morning).

## Architecture

```
WHOOP strap -> Chrome page (Web Bluetooth) -> local Node server -> Hue Bridge -> lamp
                                                    |
                                                    +-> WHOOP API (baseline + 5 min polls) -> data/ log
```

- **Chrome page** (`public/lamp.html`, served by the Node server at `http://localhost:8788`): connects to the strap, forwards each heart rate reading to the server, shows live HR, smoothed HR, baseline, current color, and a preview slider. Does no color math and holds no secrets.
- **Node server** (`server.mjs`, zero dependencies): receives readings, smooths, maps to color, updates the lamp, polls WHOOP, writes logs.
- Start with `npm start`; it opens the page. User clicks Connect each session (a Chrome requirement).

## Units

| Unit | File | Job |
|---|---|---|
| Color scale | `lib/mood.mjs` | `colorFor(delta)` -> hex, blending between stops |
| Smoother | `lib/mood.mjs` | exponential moving average, about 2 minute time constant, time-based (handles uneven readings) |
| Lamp driver | `lib/lamp.mjs` | sends color to Hue at most every 5 s, skips tiny changes, 4 s fade |
| Baseline | `lib/baseline.mjs` | resting HR from latest SCORED recovery; fetched at start and refreshed hourly (so a new morning score is picked up) |
| Logger | `lib/logger.mjs` | appends CSV rows to `data/YYYY-MM-DD-*.csv` |
| Server | `server.mjs` | wires it all together, HTTP endpoints, timers |
| Page | `public/lamp.html` | Bluetooth, display, preview slider |

Existing `lib/hue.mjs`, `lib/whoop.mjs`, `lib/env.mjs` are reused.

## Color scale

`delta = smoothedHR - restingHR`

| delta (bpm) | color | hex |
|---|---|---|
| 0 or below | soft blue | `#5b8def` |
| +12 | peach | `#ffb38a` |
| +25 | amber | `#ff8c1a` |
| +40 or above | ember red | `#d7261e` |

Linear blend in RGB between neighboring stops. Brightness fixed at 60%. Stops live in one list so tuning is a one-line change.

## Behavior

- **Smoothing:** EMA with about 2 minute time constant. First reading seeds the average.
- **Lamp updates:** at most every 5 s; skip if the new color is nearly identical to the last one sent.
- **Preview mode:** slider on the page sends a fake heart rate; while preview is on, live readings are logged but do not drive the lamp.
- **No heartbeat for 5 minutes:** lamp fades to neutral warm white (`color_temperature` about 370 mirek, 40%).
- **No baseline yet** (WHOOP unscored or unreachable): use the last known value saved in `data/baseline.json`; if none, show the HR on the page and keep the lamp neutral, with a message.

## Logging (`data/`, gitignored)

- `YYYY-MM-DD-heart.csv`, one row per minute: `time, readings, avg_hr, smoothed_hr, resting_hr, delta, color, preview`
- `YYYY-MM-DD-whoop.csv`, one row per 5 minute poll of the current cycle: `time, cycle_start, score_state, strain, avg_hr, max_hr, step_count`
- WHOOP polling: 12 requests per hour, well under the 100 per minute limit.

## Error handling

- Hue errors: logged to the terminal, retried on the next update; never crash the server.
- WHOOP errors (including 429): logged, skipped until the next poll.
- Bluetooth disconnect: page shows it and offers Connect again; server falls back to the no-heartbeat rule.

## Testing

- `node --test` (built in): color stops and blending, smoother math, lamp driver throttling (with a fake send function).
- Manual: preview slider across the full range on the real lamp, then live strap for a few minutes.

## Out of scope for V1

Live HRV, exercise detection, the five candles, running without the browser, working away from home.
