# Mood Lamp V1: design

Date: 2026-12-05
Status: built. During testing we changed a few things: vivid colors instead of pastels, a color wheel per range instead of fixed stops, a gradient scale, and a lamp checklist. See `project/decisions.md` for the current state.

## Goal

Chosen Hue lights glow with the owner's live heart rate compared to their WHOOP resting heart rate, deep blue when calm and red when very revved. A logger records heart rate and WHOOP data so we can later design a better stress signal (especially telling stress apart from movement). Personal ambient display, not medical.

## Already proven

- WHOOP MG heart rate broadcast reaches the PC over Bluetooth, first tested in Chrome (Web Bluetooth), then with no browser (about 1 reading per second). Beat-to-beat data arrives but is too noisy for live HRV.
- Hue Bridge (CLIP v2) is paired; light can be set from Node (`lib/hue.mjs`).
- WHOOP API v2 login works with `http://localhost:8787/callback`; `lib/whoop.mjs` refreshes and saves rotated tokens.
- Resting HR is available from the latest scored recovery. Cycle `step_count` freshness is unknown (it showed a very low count mid-morning).

## Architecture (updated: level 1, no browser)

```
WHOOP strap -> Node (Bluetooth via @stoprocent/noble) -> Hue Bridge -> lamp
                  |
                  +-> WHOOP API (baseline + 5 min polls) -> data/ log
                  +-> optional dashboard page at http://localhost:8788 (status + preview slider)
```

- **One Node program** (`mood-lamp.mjs`, started with `npm start`): finds the strap over Bluetooth, reconnects by itself when the strap drops or comes back in range, smooths, maps to color, updates the lamp, polls WHOOP, writes logs.
- **Bluetooth:** `@stoprocent/noble` 2.8.0, which ships a prebuilt Windows x64 binary and uses Windows' own Bluetooth stack (no driver changes). Proven on 2026-12-05: about 1 reading per second from the WHOOP MG with no browser. Backup if it ever breaks: Python + `bleak`.
- **Dashboard** (`public/dashboard.html`): optional. Shows live HR, smoothed HR, baseline, current color, a gradient scale with a live marker, a color wheel per range, the preview slider, and a checklist of which Hue color lights show the mood (all selected lights get the same color). Closing it doesn't stop the lamp.
- Auto-start with Windows (Task Scheduler) is a follow-up once V1 feels right.

## Units

| Unit | File | Job |
|---|---|---|
| Color scale | `lib/mood.mjs` | `colorFor(delta)` -> hex, blending between stops |
| Smoother | `lib/mood.mjs` | exponential moving average, about 2 minute time constant, time-based (handles uneven readings) |
| Lamp driver | `lib/lamp.mjs` | sends color to Hue at most every 5 s, skips tiny changes, 4 s fade |
| Baseline | `lib/baseline.mjs` | resting HR from latest SCORED recovery; fetched at start and refreshed hourly (so a new morning score is picked up) |
| Logger | `lib/logger.mjs` | appends CSV rows to `data/YYYY-MM-DD-*.csv` |
| Strap | `lib/strap.mjs` | scan, connect, subscribe, auto-reconnect; emits heart rate readings |
| Main | `mood-lamp.mjs` | wires it all together, timers, dashboard endpoints |
| Dashboard | `public/dashboard.html` | status display, preview slider |

Existing `lib/hue.mjs`, `lib/whoop.mjs`, `lib/env.mjs`, `lib/heart-rate.mjs` are reused.

## Color scale

`delta = smoothedHR - restingHR`

| delta (bpm) | name | default color | hex |
|---|---|---|---|
| 0 or below | Calm | deep blue | `#1e5bff` |
| +12 | Lifted | pink-coral | `#ff5e7a` |
| +25 | Revved | golden amber | `#ffa000` |
| +40 or above | Very revved | red | `#ff1a1a` |

Linear blend in RGB between neighboring stops. Brightness fixed at 60%. Thresholds are fixed in `lib/mood.mjs` (`THRESHOLDS`); colors are the user's choice, saved in `data/settings.json` (`lib/settings.mjs`) and picked on the dashboard with a color wheel per range.

Changed during build: the first palette was pastel (`#5b8def`, `#ffb38a`, `#ff8c1a`, `#d7261e`) and looked white on the lamp, since Hue only gets a color's xy direction. Defaults are now vivid, chosen by measuring distance from white and gaps between neighbors on the lamp's color map.

## Behavior

- **Smoothing:** EMA with about 2 minute time constant. First reading seeds the average.
- **Lamp updates:** at most every 5 s; skip if the new color is nearly identical to the last one sent.
- **Preview mode:** slider on the dashboard sends a fake heart rate; while preview is on, live readings are logged but do not drive the lamp.
- **No heartbeat for 5 minutes:** lamp fades to neutral warm white (`color_temperature` about 370 mirek, 40%).
- **No baseline yet** (WHOOP unscored or unreachable): use the last known value saved in `data/baseline.json`; if none, show the HR in the terminal and dashboard and keep the lamp neutral, with a message.

## Logging (`data/`, gitignored)

- `YYYY-MM-DD-heart.csv`, one row per minute: `time, readings, avg_hr, smoothed_hr, resting_hr, delta, color, preview`
- `YYYY-MM-DD-whoop.csv`, one row per 5 minute poll of the current cycle: `time, cycle_start, score_state, strain, avg_hr, max_hr, step_count`
- WHOOP polling: 12 requests per hour, well under the 100 per minute limit.

## Error handling

- Hue errors: logged to the terminal, retried on the next update; never crash the server.
- WHOOP errors (including 429): logged, skipped until the next poll.
- Bluetooth disconnect: the program goes back to scanning and reconnects by itself; meanwhile the no-heartbeat rule applies.

## Testing

- `node --test` (built in): color stops and blending, smoother math, lamp driver throttling (with a fake send function).
- Manual: preview slider across the full range on the real lamp, then live strap for a few minutes.

## Out of scope for V1

Live HRV, exercise detection, the five candles, auto-start with Windows, always-on hardware, working away from home.
