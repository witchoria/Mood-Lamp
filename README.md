# Mood Lamp

A mood ring for your body. Philips Hue lights glow with your live heart rate from a WHOOP strap: deep blue when you're calm, warming through pink and amber to red as your heart rate climbs above your resting heart rate.

A personal hobby project and ambient light, not a medical device.

## How it works

- The WHOOP app's **Heart Rate Broadcast** sends heart rate over standard Bluetooth. A small Node program on a Windows PC picks it up, with no browser needed.
- **Resting heart rate** comes from the official WHOOP API, so "calm" follows how your body is doing that day.
- The program blends between four colors (one per range above resting) and fades the chosen **Hue lights** through the local Hue Bridge API.
- A **dashboard** at `http://localhost:8788` shows live numbers, a gradient of how the colors blend, a color wheel for each range, a preview slider, and which lights to use.

## Setup

You'll need a WHOOP strap, a Hue Bridge with color lights, a PC with Bluetooth LE, and Node.js 24.

1. `npm install`
2. `npm run pair -- <bridge-ip>` then press the bridge button (find the IP at https://discovery.meethue.com)
3. `npm run lights -- "<your light name>"`
4. Create a WHOOP developer app with redirect `http://localhost:8787/callback`, put `WHOOP_CLIENT_ID` and `WHOOP_CLIENT_SECRET` in `.env` (see `.env.example`), then `npm run whoop:login`
5. Turn on Heart Rate Broadcast in the WHOOP app, then `npm start`

Secrets stay in `.env` and `tokens/`, and logs stay in `data/`. All three are gitignored.

To switch on the privacy check that runs before each commit: `git config core.hooksPath .githooks`. Scan everything any time with `npm run privacy`.

## More

Project notes, decisions and roadmap: [project/](project/). Privacy: [PRIVACY.md](PRIVACY.md).
