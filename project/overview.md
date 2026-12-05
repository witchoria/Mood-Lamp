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
WHOOP strap ──Bluetooth──▶ PC ──▶ Hue Bridge ──▶ Hue color lamp
                            │
                            └──▶ WHOOP API (resting heart rate, steps, strain) ──▶ local logs
```

1. The WHOOP app's **Heart Rate Broadcast** sends heart rate over standard Bluetooth, about once a second.
2. The PC smooths it over about 2 minutes, so quick spikes don't flash the lamp.
3. It compares the smoothed heart rate to your WHOOP resting heart rate and picks a color on the cool to warm scale.
4. It tells the Hue Bridge to fade the lamp to that color.
5. A logger saves heart rate every minute and WHOOP steps/strain every 5 minutes, so we can later learn to tell stress apart from moving around.

## Equipment and accounts

| Thing | Used for |
|---|---|
| WHOOP MG strap + WHOOP Life membership | Heart rate broadcast, WHOOP data |
| WHOOP developer app "Mood Lamp" | API access (free, personal sandbox tier) |
| Hue Bridge (square, BSB002) + Hue color lamp | The light |
| Windows PC with Bluetooth LE | Runs everything |
| Node.js 24 | The code |
| GitHub: witchoria/Mood-Lamp | Code backup (public) |

## Commands

| Command | What it does |
|---|---|
| `npm run pair` | One time: pair with the Hue Bridge (press its button) |
| `npm run lights -- "Hue color lamp"` | List lights and pick the mood lamp |
| `npm run color -- "#ff6600" 70` | Set the lamp to a color and brightness |
| `npm run whoop:login` | One time: log in to WHOOP in the browser |
| `npm run whoop:check` | Show resting heart rate, HRV, today's strain and steps |
| `npm run hr:test` | Read heart rate over Bluetooth for 60 seconds, no browser |
| `npm start` | Run the mood lamp. Dashboard at http://localhost:8788. Stop with Ctrl+C |
| `npm test` | Run the unit tests |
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
