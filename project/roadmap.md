# Roadmap

Where Mood Lamp could go after V1. Versions 1.1 and 1.2 are about sharing it with friends. The levels further down (Raspberry Pi, iPhone, away from home) are future extensions.

## V1 (done): mood lamp + logger + dashboard

Live heart rate over Bluetooth with no browser, compared to WHOOP resting heart rate. Vivid cool to warm colors you can change with a color wheel, a gradient scale, preview slider, choice of lamps, and a data logger. See [decisions.md](decisions.md).

## 1.1: friends can run it with their own keys

**Goal:** a friend with a WHOOP strap and a Hue bridge clones the repo, opens it in Claude Code, types `/setup`, and ends up looking at their own dashboard with their lamp glowing. They use their own WHOOP developer app and their own Hue key. Early friends are comfortable with GitHub and will use Claude to tinker, so there's no installer or setup screen to build. Some may be on a Mac.

**What to build, in order:**

1. **`CLAUDE.md`** in the repo. Claude Code reads it automatically when someone opens the folder. It explains the project, the layout, and the ground rules: secrets never go in chat, no health data in commits, colors must be vivid.
2. **A `/setup` skill** (`.claude/skills/setup/SKILL.md`) that walks through setup one step at a time and skips anything already done:
   1. Check Node and run `npm install`
   2. Turn on Heart Rate Broadcast in the WHOOP app, confirm with `npm run hr:test`
   3. Pair the Hue bridge (`npm run pair`, press the button)
   4. Pick a starting lamp
   5. Make a WHOOP developer app (the skill says exactly what to fill in, including the redirect address), save its keys with `npm run whoop:setup`, then `npm run whoop:login`
   6. Start the lamp and **open the dashboard** at http://localhost:8788 as the last step
3. **`.claude/settings.json`** in the repo that blocks Claude from reading `.env` and `tokens/`, so every friend gets that protection automatically.
4. **`npm run whoop:setup`**: asks for the WHOOP client ID and secret in the terminal and saves them to `.env`. The skill tells the friend to run it themselves with the `!` prefix, so the typing never passes through Claude.
5. **`.env.example`** with placeholder values, for anyone who'd rather fill in the file by hand.
6. **Dashboard only accepts changes from itself.** The dashboard already only listens to the same computer. This adds a check so a different website open in the same browser can't quietly change lamps, colors or settings by sending requests to `localhost:8788`.
7. **README quickstart:** clone, open in Claude Code, type `/setup`.

**Mac notes:**
- The Bluetooth library supports Mac, but macOS has to allow Bluetooth for Terminal (or whichever app runs `node`). If it's blocked, the strap just never shows up, so the setup skill checks for this.
- Auto-start is Windows-only for now (Task Scheduler). Mac would need its own version (launchd).
- Nobody has tested it on a Mac yet, so the first Mac friend is the tester.

**Secrets rule:** keys get typed into terminal prompts or `.env` by the friend, and scripts save them. If a secret ever gets pasted into a Claude chat, reset it.

## 1.2: friends use my WHOOP app

**Goal:** friends skip making their own WHOOP developer app and click "Connect WHOOP" on the Mood Lamp app instead. The free sandbox tier allows up to 10 people without WHOOP reviewing it.

- **The catch:** the login handoff needs the app's client secret, which can't go in the public repo or be handed out.
- **Likely approach:** a tiny hosted helper (a free serverless function) that holds the secret and does the login handoff. Tokens still get saved only on each friend's own computer.
- `PRIVACY.md` gets updated to explain what the helper sees (only the login handoff, no health data).
- Hue stays local, with each friend pressing their own bridge button.

## Next small things

- Auto-start with Windows (Task Scheduler), so the lamp runs without opening a terminal.
- Look at a couple of days of logs and decide how to tell stress apart from moving around.
- Maybe make the range distances (+12, +25, +40) adjustable.

## Level 1: no browser ✅ (done in V1)

**What changes:** a background program reads Bluetooth itself, so Chrome no longer has to.

| | Browser (Chrome reads Bluetooth) | Level 1 (background program reads Bluetooth) |
|---|---|---|
| Installs | None | A Bluetooth library (Node, or Python + `bleak` as backup) |
| Starting it | Open the page, click Connect, every time | Starts by itself when the PC turns on |
| Walk out of range and back | Stops until you click Connect again | Reconnects by itself |
| Needs a tab open | Yes | No |
| Risk | Already proven to work | Bluetooth libraries can be fiddly on Windows, so test first |

Everything else stays the same: smoothing, colors, lamp, WHOOP, logger. The browser page becomes an optional dashboard with the preview slider.

## Level 2: always on (Raspberry Pi)

Same as level 1, running on a small always-on computer near the lamp (like a Raspberry Pi, about $60 to $80), so the PC can be off. The one hardware addition that would earn its place, and only if PC-off time becomes annoying.

## Level 3: works away from home (iPhone)

Bluetooth only reaches about one room, so away from home the phone has to relay the heart rate.

- **Full live version:** a small phone app reads the broadcast and sends it over the internet. Home receives it through Hue's Remote API (Hue's cloud, needs its own developer registration and login) or a secure tunnel to the home PC. The phone app is its own project.
- **Cheaper middle ground:** when away, skip live heart rate and use WHOOP's cloud data. A small cloud script polls WHOOP and sets the lamp through Hue's Remote API. Delayed and coarse, no phone app needed. Fun if someone at home wants to see how your day is going.

## Smarter stress (any level)

- **Steps as a tie-breaker:** rising steps means moving, flat steps plus raised heart rate means stress. Depends on how fresh WHOOP's step count is (to be learned from the logs).
- **Live HRV:** filter out impossible beat gaps and only trust HRV while still. It's the real Stress Monitor ingredient, but noisy from the wrist.
- **Day-aware sensitivity:** a low HRV or low recovery morning could make the lamp more sensitive.
- **A separate active look:** above an exercise-level heart rate, switch to a distinct look so red keeps meaning stressed.

## More light

- The candles can already join in with the same color. Fancier ideas: a ripple, a breathing pulse at your heart rate, or a history (each candle shows a different hour).
