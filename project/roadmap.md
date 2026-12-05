# Roadmap

Where Mood Lamp could go after V1. Each level builds on the last.

## V1 (done): mood lamp + logger + dashboard

Live heart rate over Bluetooth with no browser, compared to WHOOP resting heart rate. Vivid cool to warm colors you can change with a color wheel, a gradient scale, preview slider, choice of lamps, and a data logger. See [decisions.md](decisions.md).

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

## Level 2: always on

Same as level 1, running on a small always-on computer near the lamp (like a Raspberry Pi, about $60 to $80), so the PC can be off. The one hardware addition that would earn its place, and only if PC-off time becomes annoying.

## Level 3: works away from home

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
