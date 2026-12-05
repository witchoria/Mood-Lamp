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

## Colors: cool to warm, vivid, yours to change

- Options were a classic mood ring rainbow, cool to warm, or one signature color using intensity.
- **Chosen:** cool to warm, because it's the easiest to remember at a glance (calm is cool, revved is hot).
- **Lesson from the real lamp:** the first palette was pastel, and the lamp looked white. A Hue lamp only gets a color's direction (xy), not how pale it is, so pastels land next to white. **Colors must be vivid** to show up in a room. We measured each candidate's distance from white on the lamp's color map, and the gap between neighbors, before choosing.
- **Defaults (vivid):** updated 2026-12-05 to the palette picked on the dashboard. Revved changed from peach `#ffaa7e` to orange `#ff7e3a` the same day. The first defaults were deep blue `#1e5bff`, pink-coral `#ff5e7a`, golden amber `#ffa000`, red `#ff1a1a`.

| Range (above resting) | Name | Default | Hex |
|---|---|---|---|
| under +12 | Calm | violet | `#822cff` |
| +12 to +24 | Lifted | bright blue | `#1e7cff` |
| +25 to +39 | Revved | orange | `#ff7e3a` |
| +40 and up | Very revved | red | `#ff1a1a` |

- **Customizing:** we tried preset palettes in a dropdown, then dropped them. The four squares are the whole color UI: click one, pick on a Hue-style color wheel (edge = vivid, center = pale, with a warning when too pale), and save. Reset colors returns to the defaults. The lamps don't change while picking.
- **Blending:** smooth. Every heart rate gets an in-between color (for example blue to pink passes through purple). We considered four solid colors, and kept the blend. The dashboard's gradient bar shows exactly how it blends.
- **Ranges are distances from resting HR,** so the bpm numbers move with each morning's WHOOP resting heart rate. The dashboard shows the real bpm for each range.
- Brightness stays at 60% so only color carries meaning.

## Which lamps

- Any of the Hue color lights can show the mood (lamp and candles 1 to 5), picked with a checklist on the dashboard. At least one must stay selected.
- **All selected lamps show the same color,** since it's one mood. Ripples or spreads across the candles are roadmap ideas.
- Hue handles about 10 commands per second, so preview slows slightly when many lamps are selected. Unticked lamps keep their last color.
- Settings (colors, lamps) are saved in `data/settings.json`.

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
- No heartbeat for 5 minutes (or right after starting, before the first heartbeat): fade to a gentle neutral white.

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

## Privacy: what happened and the guard

- **What slipped (2026-12-05):** the bridge's home network address, the resting heart rate, and a few real WHOOP readings (steps, average and max heart rate) ended up in docs, a code comment and test data, and reached GitHub. No secrets, tokens or logs ever did.
- **Fix:** history was rewritten so those values are replaced everywhere (address → `<bridge-ip>`, numbers → made-up ones), then force-pushed. The local backup of the old history was purged. The owner's name was left in, by choice.
- **Guard:** a pre-commit check (`.githooks/pre-commit` → `scripts/check-private.mjs`) blocks commits whose added lines contain network addresses (except localhost), emails, UUIDs, WHOOP serials, MAC/bridge ids, or secrets, and blocks any file in `.env`, `tokens/` or `data/`. Tested by trying to commit a fake address, which was blocked.
- **Limits:** it can't recognize health numbers or names. Rule of thumb: real values only in `.env`, `tokens/`, `data/`; everything committed uses placeholders or made-up examples.
- **Also worth turning on:** GitHub's Secret Protection and push protection in the repo settings, which catch known token formats.

## WHOOP history download

- **Added 2026-12-05:** `npm run whoop:history` pulls every past WHOOP day (cycle), recovery, sleep and workout into `data/history/` (gitignored). Each kind gets a CSV for tinkering plus the raw JSON, so we can add a field later without downloading again. Safe to re-run, it rewrites from scratch.
- **Left out on purpose:** calories, body measurements, profile. A WHOOP "cycle" is one physiological day (wake to wake), not a menstrual cycle. WHOOP's menstrual tracking isn't in the API.
- **First pull:** about 9 months (March to December 2026). Every column filled except workout distance and altitude, which only show up on GPS workouts.
