---
name: setup
description: Walk someone through setting up Mood Lamp on their own computer, from npm install to their Hue lamp glowing with their WHOOP heart rate and the dashboard open. Use when they type /setup, just cloned the repo, or ask how to get it running for the first time.
---

# Set up Mood Lamp

Guide them one step at a time. Explain each step in a sentence or two, do what you can yourself, and wait for them to confirm the parts only they can do (phone, bridge button, browser logins). Skip any step that's already done, and tell them it's done.

**Secrets rule:** never ask for, read or print the Hue key, WHOOP client ID or secret, or tokens. Scripts save them to `.env` and `tokens/`. If they paste a secret into the chat, tell them to reset it and carry on.

## 0. See what's already done

Run this. It shows which settings exist without showing any values:

```
node --env-file-if-exists=.env -e "for (const k of ['HUE_BRIDGE_IP','HUE_APP_KEY','HUE_LIGHT_ID','WHOOP_CLIENT_ID','WHOOP_CLIENT_SECRET']) console.log(k, process.env[k] ? 'set' : 'missing'); console.log('WHOOP login', require('fs').existsSync('tokens/whoop.secret.json') ? 'done' : 'missing'); console.log('node_modules', require('fs').existsSync('node_modules') ? 'installed' : 'missing'); console.log('Node', process.version)"
```

Give them a short checklist of what's done and what's left, then start at the first missing step.

## 1. What you'll need

Check they have: a WHOOP strap with the WHOOP app on their phone, a Hue Bridge with at least one color light, and a computer with Bluetooth on the same Wi-Fi as the bridge.

## 2. Node and packages

- Needs Node.js 24 or newer (it uses `--env-file-if-exists`). If it's older or missing, point them to https://nodejs.org and wait.
- Run `npm install`. One package, the Bluetooth library.
- Switch on the privacy check: `git config core.hooksPath .githooks`.

## 3. Heart rate over Bluetooth

1. Ask them to open the WHOOP app, go to the heart rate broadcast setting (in device settings), and turn on **Heart Rate Broadcast**.
2. Run `npm run hr:test`. It looks for the strap for 30 seconds, then prints heart rate for 60 seconds.
3. If nothing shows up: check Bluetooth is on, the strap is close, and nothing else (like a Chrome tab) is connected to it. **On a Mac**, macOS has to allow Bluetooth for the terminal app: System Settings > Privacy & Security > Bluetooth. If it's blocked, the strap just never appears.

## 4. Pair the Hue Bridge

1. They find the bridge's address at https://discovery.meethue.com (the `internalipaddress` value) or in the Hue app under Settings > Bridges. Don't write it into any committed file.
2. Ask them to get ready to press the round button on top of the bridge, then run `npm run pair -- <bridge-ip>` with their address. They have 2 minutes to press it.
3. The key gets saved to `.env` and isn't printed.

## 5. Pick a starting lamp

1. Run `npm run lights` to list their lights. Only ones marked "color" will work.
2. Ask which one, then run `npm run lights -- "<light name>"`. They can tick more lamps later on the dashboard.
3. Optional check: `npm run color -- "#1e7cff" 70` should turn it bright blue.

## 6. WHOOP developer app

This gets resting heart rate from WHOOP, which is what "calm" is measured against.

1. Ask them to go to https://developer-dashboard.whoop.com, sign in with their WHOOP account, and create an app:
   - **Name:** anything, like "Mood Lamp"
   - **Redirect URL:** `http://localhost:8787/callback` (exactly this)
   - **Scopes:** read:recovery, read:cycles, read:sleep, read:workout, read:profile, and offline
   - **Privacy policy URL:** WHOOP asks for one. The `PRIVACY.md` on their own fork of the repo works.
2. Save the keys. Tell them to open **their own terminal window** in this folder and run `npm run whoop:setup`. It asks for the client ID and secret and hides the secret while they type. It needs a real terminal, so don't run it yourself or with the `!` prefix.
3. When they say it's saved, run step 0's check again to confirm both show "set".
4. Run `npm run whoop:login`. It opens a WHOOP page in the browser. They tap Allow, then come back. If no browser opens, they can copy the link it prints.
5. Run `npm run whoop:check`. If it shows a resting heart rate, WHOOP is connected. A brand new WHOOP account may not have one yet, and the lamp stays neutral white until it does.

## 7. Start it and open the dashboard

1. Run `npm start` in the background, so the chat stays usable.
2. Wait for "Strap: connected" in the output, then check `curl http://localhost:8788/api/state`.
3. Open http://localhost:8788 for them (on Windows `start http://localhost:8788`, on a Mac `open http://localhost:8788`).
4. Explain the dashboard: live heart rate, the four colors and their ranges, the preview slider for trying colors, and the lamp checklist.

## 8. Wrap up

Tell them how to run it from now on:
- Turn on Heart Rate Broadcast, run `npm start`, open http://localhost:8788
- Stop with `Ctrl+C`, and run `npm start` again to restart
- Opening `public/dashboard.html` straight from the folder shows an empty page. Always use the localhost address.
- Their logs and settings stay in `data/` on their computer, and git ignores it.

If anything broke along the way, especially on a Mac, offer to write it up so it can be fixed in the repo.
