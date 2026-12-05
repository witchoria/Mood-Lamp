# Mood Lamp

A mood ring for your body. Philips Hue lights glow with your live heart rate from a WHOOP strap: violet when you're calm, shifting through blue and orange to red as your heart rate climbs above your resting heart rate. You can pick your own four colors on the dashboard.

A personal hobby project and ambient light, not a medical device.

## How it works

- The WHOOP app's **Heart Rate Broadcast** sends heart rate over standard Bluetooth. A small Node program on your computer picks it up, with no browser needed.
- **Resting heart rate** comes from the official WHOOP API, so "calm" follows how your body is doing that day.
- The program blends between four colors (one per range above resting) and fades your chosen **Hue lights** through the Hue Bridge on your home network.
- A **dashboard** at http://localhost:8788 shows live numbers, how the colors blend, a color wheel for each range, a preview slider, and which lights to use.

## What you'll need

- A WHOOP strap and the WHOOP app
- A Hue Bridge with at least one color light
- A computer with Bluetooth, on the same Wi-Fi as the bridge (built on Windows; Mac should work but is untested)
- Node.js 24 or newer
- A free WHOOP developer account (setup walks you through it)

## Quickstart with Claude Code (recommended)

1. Clone this repo (or your fork of it) and open the folder in [Claude Code](https://claude.com/claude-code).
2. Type `/setup`.

Claude checks what's already done, then walks you through each step: installing, testing the heart rate broadcast, pairing your bridge, picking a lamp, connecting WHOOP, and finally starting the lamp with the dashboard open. You'll press the bridge button, tap a few things in the WHOOP app, and type your WHOOP keys into a terminal prompt yourself.

**Your keys stay private.** They're saved to `.env` and `tokens/` on your computer by scripts, and this repo's Claude settings block Claude from reading those files. Never paste a key into the chat. If one slips in, reset it.

## Running it day to day

1. Turn on Heart Rate Broadcast in the WHOOP app.
2. In this folder, run `npm start`.
3. Open http://localhost:8788.

Stop it with `Ctrl+C`. To restart, stop it and run `npm start` again. Closing the dashboard tab leaves the lamp running.

**Empty dashboard?** `public/dashboard.html` is the dashboard's source file. Opened straight from the folder it can't reach the lamp program, so it stays blank. Always use http://localhost:8788 while `npm start` is running.

Stuck on something else? Ask Claude in this folder. `CLAUDE.md` gives it a troubleshooting guide.

## Setup without Claude

1. `npm install`
2. Turn on Heart Rate Broadcast in the WHOOP app and check it works: `npm run hr:test`
3. `npm run pair -- <bridge-ip>`, then press the round button on the bridge (find the address at https://discovery.meethue.com)
4. `npm run lights` to list lights, then `npm run lights -- "<your light name>"` to pick one
5. Create an app at https://developer-dashboard.whoop.com with redirect URL `http://localhost:8787/callback` and scopes `read:recovery read:cycles read:sleep read:workout read:profile offline`
6. `npm run whoop:setup` to save its client ID and secret (or fill in `.env` by hand from `.env.example`), then `npm run whoop:login`
7. `npm start` and open http://localhost:8788

## Commands

| Command | What it does |
|---|---|
| `npm start` | Run the mood lamp, with the dashboard at http://localhost:8788 |
| `npm run hr:test` | Read heart rate over Bluetooth for 60 seconds |
| `npm run pair -- <bridge-ip>` | Pair with the Hue Bridge (press its button) |
| `npm run lights` | List lights, or add a name to pick the starting lamp |
| `npm run color -- "#ff6600" 70` | Set the starting lamp to a color and brightness |
| `npm run whoop:setup` | Save your WHOOP app keys to `.env` (hidden typing) |
| `npm run whoop:login` | Log in to WHOOP in your browser |
| `npm run whoop:check` | Show resting heart rate, HRV, strain and steps |
| `npm run whoop:history` | Download your WHOOP history into `data/history/` |
| `npm test` | Run the tests |
| `npm run privacy` | Scan files for private-looking data |

## Privacy

Secrets stay in `.env` and `tokens/`, and your logs and settings stay in `data/`. All three are gitignored and never leave your computer.

If you'll commit changes, switch on the privacy check that runs before each commit: `git config core.hooksPath .githooks`. Scan everything any time with `npm run privacy`.

## More

Project notes, decisions and roadmap: [project/](project/). Privacy policy: [PRIVACY.md](PRIVACY.md).
