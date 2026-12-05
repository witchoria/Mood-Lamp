# Decisions

Each decision and why we made it. Newest discoveries are folded in where they belong.

## The signal: live heart rate, not the Stress Monitor

- **Wanted:** WHOOP's Stress Monitor, because "mood ring" should feel live.
- **Found:** the official WHOOP API (v2) has no stress data at all. It offers recovery, sleep, cycles, workouts and profile only, all as summaries, with no minute-by-minute heart rate.
- **Rejected:** a morning blend of resting HR, HRV, respiratory rate and skin temp. That's basically WHOOP's recovery score again, and it only updates once a day.
- **Rejected for now:** WHOOP's private web API. It has per-minute heart rate, but it's delayed (strap to phone to cloud), needs your WHOOP password, breaks often, and goes against WHOOP's terms. Kept as a backup.
- **Chosen:** the WHOOP app's **Heart Rate Broadcast** over Bluetooth. It's an official feature, live (about once a second), and needs no cloud or password.

## What we learned from the Bluetooth test

- The strap is a **WHOOP MG** (5.0 generation) and broadcasts over standard Bluetooth Low Energy.
- Heart rate arrives smoothly, about once a second.
- Beat-to-beat timing also arrives, but it's noisy (missed and doubled beats, gaps in the data), which makes live HRV unreliable. **Decision:** heart rate is the main signal, and live HRV waits for later, with filtering.

## Who listens to Bluetooth: Node, no browser (level 1)

- The first test used Chrome, which needs an open tab and a Connect click every time.
- **Chosen for V1:** a background Node program reads Bluetooth itself, using `@stoprocent/noble` 2.8.0. It ships a ready-made Windows build (nothing to compile) and uses Windows' own Bluetooth, so the PC's Bluetooth driver isn't touched. Install: 61 packages, 0 vulnerabilities.
- **Proven 2026-12-05:** found the strap, connected, and got 60 readings in 60 seconds with no browser.
- **Backup:** Python + `bleak` if the Node library ever breaks.
- The dashboard page is optional and only shows status plus the preview slider.

## The palette: cool to warm

- Options were a classic mood ring rainbow, cool to warm, or one signature color using intensity.
- **Chosen:** cool to warm, because it's the easiest to remember at a glance (calm is cool, revved is hot).

| Above resting HR | Color | Hex |
|---|---|---|
| 0 or below | soft blue | `#5b8def` |
| +12 bpm | peach | `#ffb38a` |
| +25 bpm | amber | `#ff8c1a` |
| +40 bpm or more | ember red | `#d7261e` |

Colors blend smoothly between these stops. Brightness stays at 60% so only color carries meaning. The stops are a starting point, to be tuned on the real lamp with a preview slider.

## The baseline: resting heart rate from the WHOOP API

- **Rejected:** typing resting HR into a settings file. We want this to actually use the APIs.
- **Chosen:** pull resting HR from the latest scored WHOOP recovery, re-checked hourly so each morning's new value gets picked up. If WHOOP hasn't scored yet, use the last saved value.

## Exercise vs stress: decide later, with data

- Heart rate alone can't tell stress from moving around. WHOOP's Stress Monitor uses motion data, which we don't get over Bluetooth.
- **Helpful fact:** workouts happen at the gym, out of Bluetooth range, so they can't trigger the lamp.
- **Idea:** use WHOOP's step count as a tie-breaker (steps rising means moving, flat steps plus high HR means stress). It's unknown how fresh steps are in the API, since a first check showed a very low step count mid-morning.
- **Decision:** V1 smooths over about 2 minutes (ignores quick spikes) and treats everything on one scale. A logger collects heart rate and WHOOP steps/strain so we can design the stress-vs-movement logic from real data.

## Lamp behavior

- Update at most every 5 seconds, only when the color actually changes, with a 4-second fade.
- Preview slider: drag a fake heart rate to see colors on the lamp. Real readings are still logged but don't drive the lamp while previewing.
- No heartbeat for 5 minutes: fade to a gentle neutral white.
- Only the Hue color lamp for now. The five Hue color candles are out of scope.

## Access and APIs

- **Hue:** local CLIP v2 API on the home network. No Hue account is needed for the local API. The app key came from pressing the bridge button. The bridge uses a certificate Windows doesn't recognize, so the certificate check is skipped only for requests to the bridge's local address.
- **WHOOP:** developer app "Mood Lamp" on the free sandbox tier (up to 10 users, no review). Scopes: `read:recovery read:cycles read:sleep read:workout read:profile offline`. Redirect `http://localhost:8787/callback` was accepted. Tokens refresh every hour, and WHOOP replaces the refresh token each time, so the code always saves the new one.
- **Webhooks:** skipped. They need a public https server, and polling is enough.
- **Privacy policy:** WHOOP requires one, so it lives at [../PRIVACY.md](../PRIVACY.md).

## Tools and safety

- **Node.js** is already installed and Python isn't, so the code is JavaScript. The only installed package is the Bluetooth library.
- **Secrets** live in `.env` (Hue key, WHOOP client ID and secret) and `tokens/` (WHOOP tokens), both ignored by git. Scripts write `.env` themselves so secrets never get pasted in chat.
- **Git:** this folder uses a personal name and email set only for this repo. Pushes use a dedicated SSH key for witchoria, set only in this folder, because the `gh` tool and GitHub Desktop are logged in as the work account.
- **Repo is public:** no personal health numbers or home network details go in committed files.
