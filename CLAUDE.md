# Mood Lamp

Philips Hue lights that glow with live heart rate from a WHOOP strap. Calm is cool colors, a climbing heart rate warms toward red. It's a personal ambient light and a hobby project, never a medical tool.

The person you're helping might be the author or a friend who cloned the repo. Assume they're comfortable with GitHub but new to Bluetooth and APIs. Explain plainly, go one step at a time, and ask before installing anything or changing files.

## First time here?

If `.env` or `tokens/` is missing, or they ask how to get started, point them to `/setup`. It walks through everything and ends with the dashboard open.

## Running it day to day

- **Start:** check Heart Rate Broadcast is on in the WHOOP app, then `npm start`.
- **Dashboard:** http://localhost:8788. It only works while `npm start` is running.
- `public/dashboard.html` is the dashboard's source file. Opening it straight from disk shows an empty page because nothing is answering its requests for live data. Always use the localhost address.
- **Stop:** `Ctrl+C` in the terminal. Closing the dashboard tab leaves the lamp running.
- **Restart:** `Ctrl+C`, then `npm start` again.
- It runs only while the terminal is open. Auto-start with Windows is on the roadmap.

## When something's off

Check what the program sees before guessing: `curl http://localhost:8788/api/state` shows strap status, heart rate, resting heart rate, mode and color.

| Symptom | Likely cause and fix |
|---|---|
| Dashboard page is empty | Opened the HTML file directly, or `npm start` isn't running. Use http://localhost:8788 |
| Port 8788 already in use | An old copy is still running. On Windows, `Stop-Process -Name node` (this also closes other Node apps). On Mac, `pkill -f mood-lamp.mjs` |
| Strap stuck on "looking for strap" | Broadcast is off, or another app (like `npm run hr:test` or a Chrome tab) is holding the connection. Toggle Broadcast off and on. On a Mac, Terminal needs Bluetooth permission in System Settings > Privacy & Security > Bluetooth |
| Mode "no resting heart rate yet" | WHOOP hasn't scored a recovery yet, or the login expired. Try `npm run whoop:check`, and `npm run whoop:login` if that fails |
| Mode "no heartbeat" | No reading in 5 minutes. The lamp fades to neutral white on purpose |
| Lamp doesn't change | Check which lamps are ticked on the dashboard. Colors only update every 5 seconds and only when they change |

## Ground rules

- **Secrets stay out of chat.** The Hue app key, WHOOP client ID and secret, and WHOOP tokens live only in `.env` and `tokens/`. Never read, print or ask for them. `.claude/settings.json` blocks reading those files. Scripts write `.env` themselves (`npm run pair`, `npm run lights`, `npm run whoop:setup`). If a secret ever lands in a chat, tell them to reset it on the WHOOP developer dashboard or re-pair the bridge.
- **The repo is public.** Health numbers, home network addresses, device ids and real names never go in committed files. Use placeholders like `<bridge-ip>` or made-up values. Logs and settings live in `data/`, which git ignores.
- **A privacy check runs before every commit** (`.githooks/pre-commit`). In a fresh clone, switch it on with `git config core.hooksPath .githooks`. Scan everything with `npm run privacy`. Never skip it with `--no-verify`. False alarms go in `.privacy-allow`.
- **Colors must be vivid.** A Hue lamp only uses a color's hue direction, so pastels look white in a room. The dashboard warns about pale picks.
- **Keep it simple.** One dependency (`@stoprocent/noble` for Bluetooth), plain Node, no build step.

## Layout

| Path | What it is |
|---|---|
| `mood-lamp.mjs` | Main program and dashboard server (`npm start`) |
| `lib/` | Small pieces: `mood.mjs` colors and smoothing, `lamp.mjs` when to update lights, `strap.mjs` Bluetooth, `baseline.mjs` resting heart rate, `settings.mjs`, `logger.mjs`, `hue.mjs`, `whoop.mjs`, `env.mjs` |
| `public/dashboard.html` | Dashboard source, served at http://localhost:8788 |
| `scripts/` | One-off commands behind the `npm run` scripts in `package.json` |
| `tests/` | `npm test` |
| `project/` | Notes: `overview.md`, `decisions.md` (why things are the way they are), `roadmap.md` |
| `.env`, `tokens/`, `data/` | Private and gitignored |

Read `project/decisions.md` before changing how colors, smoothing or the lamp behave. Most choices there came from testing on the real lamp.

## Platforms

Built and tested on Windows with Node 24. The Bluetooth library supports Mac, but nobody has tried it there yet, so a Mac friend is the first tester. Note anything that breaks.
