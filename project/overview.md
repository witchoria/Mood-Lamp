# Overview

## The idea

A mood ring for your body. Your chosen Hue lights glow with live heart rate from a WHOOP strap, all showing the same color:

- **Deep blue** when your heart rate sits near your resting heart rate (calm)
- **Pink-coral, then golden amber** as it climbs (lifted, revved)
- **Red** when you're well above resting (very revved)

All four colors can be changed on the dashboard with a color wheel.

## The dashboard (http://localhost:8788)

- Live heart rate, smoothed heart rate, WHOOP resting heart rate, distance above resting, strap status
- A gradient bar showing how the four colors blend across heart rates, with a "you are here" marker
- Four color squares (Calm, Lifted, Revved, Very revved) with their real bpm ranges. Click one to pick a color on a wheel. Reset colors returns to the defaults
- Preview mode: drag a pretend heart rate to see colors on the lamps
- Lamp checklist: tick which Hue lights show your mood
- Closing the dashboard doesn't stop the lamp

Resting heart rate comes from the WHOOP API each morning, so "calm" adjusts to how your body is doing that day.

## How it works

```
WHOOP strap ──Bluetooth──▶ PC (mood-lamp.mjs) ──▶ Hue Bridge ──▶ your chosen Hue lights
                                │
                                ├──▶ WHOOP API (resting heart rate, steps, strain) ──▶ local logs
                                └──▶ dashboard at http://localhost:8788
```

1. The WHOOP app's **Heart Rate Broadcast** sends heart rate over standard Bluetooth, about once a second. A background Node program picks it up with no browser, and reconnects by itself if the strap drops.
2. It smooths heart rate over about 2 minutes, so quick spikes don't flash the lamps.
3. It compares the smoothed heart rate to your WHOOP resting heart rate (re-checked hourly) and blends between your four colors.
4. It tells the Hue Bridge to fade every selected light to that color, at most every 5 seconds and only when the color changes.
5. A logger saves heart rate every minute and WHOOP steps/strain every 5 minutes, so we can later learn to tell stress apart from moving around.

## Where things live

| Path | What it is |
|---|---|
| `mood-lamp.mjs` | The main program (`npm start`) |
| `lib/` | Small focused pieces: `mood.mjs` (colors, smoothing), `lamp.mjs` (when to update lights), `strap.mjs` (Bluetooth), `heart-rate.mjs` (decoding heartbeats), `baseline.mjs` (resting HR), `settings.mjs` (saved colors and lamps), `logger.mjs` (CSV logs), `hue.mjs` and `whoop.mjs` (the two APIs), `env.mjs` (saving to `.env`) |
| `public/dashboard.html` | The dashboard page |
| `scripts/` | One-off commands (pair, lights, color, heart rate test, WHOOP login, check and history download) |
| `tests/` | Automated tests (`npm test`) |
| `.githooks/pre-commit`, `scripts/check-private.mjs`, `lib/privacy.mjs` | The privacy check that runs before every commit |
| `.privacy-allow` | Harmless things the privacy check should ignore |
| `project/` | These notes |
| `.env` | 🔒 Secrets: Hue key, WHOOP client ID and secret. Never committed |
| `tokens/` | 🔒 WHOOP login tokens. Never committed |
| `data/` | 🔒 Your heart rate logs, saved resting HR, dashboard settings. Never committed |

## Equipment and accounts

| Thing | Used for |
|---|---|
| WHOOP MG strap + WHOOP Life membership | Heart rate broadcast, WHOOP data |
| WHOOP developer app "Mood Lamp" | API access (free, personal sandbox tier) |
| Hue Bridge (square, BSB002) + Hue color lamp + 5 Hue color candles (all gamut C) | The lights |
| Windows PC with Bluetooth LE | Runs everything |
| Node.js 24 | The code |
| GitHub: witchoria/Mood-Lamp | Code backup (public) |

## Commands

| Command | What it does |
|---|---|
| `npm run pair` | One time: pair with the Hue Bridge (press its button) |
| `npm run lights -- "Hue color lamp"` | List lights and set the starting lamp (after that, pick lamps on the dashboard) |
| `npm run color -- "#ff6600" 70` | Set the starting lamp to a color and brightness (handy for testing) |
| `npm run whoop:login` | One time: log in to WHOOP in the browser |
| `npm run whoop:check` | Show resting heart rate, HRV, today's strain and steps |
| `npm run hr:test` | Read heart rate over Bluetooth for 60 seconds, no browser |
| `npm run whoop:history` | Download your whole WHOOP history (days, recovery, sleep, workouts) into `data/history/` |
| `npm start` | Run the mood lamp. Dashboard at http://localhost:8788. Stop with Ctrl+C |
| `npm test` | Run the unit tests |
| `npm run privacy` | Scan every file for private-looking data (also runs automatically before each commit) |
| `git push` | Back up to GitHub (witchoria) |

## Status

| Stage | Status |
|---|---|
| 1. Control the Hue lamp from the PC | ✅ Done |
| 2. Read live heart rate over Bluetooth (browser test) | ✅ Done |
| 3. Connect to the WHOOP API | ✅ Done |
| 4. Read heart rate with no browser (level 1 test) | ✅ Done |
| 5. V1 mood lamp + logger + dashboard | ✅ Done |
| 6. Stress vs movement, using logged data | Later |

## Known gaps

- **Reconnect after a dropout hasn't been seen yet.** The strap connects fine on every start; switching the broadcast off and on mid-session is still to be tried.
- **The lamp only runs while a terminal runs `npm start`.** Auto-start with Windows is next on the roadmap.
- **WHOOP's step count may lag** (strap to phone to cloud). The logs will show how fresh it is.
