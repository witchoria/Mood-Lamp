# Mood Lamp: project notes

Start here when coming back to this project. These notes hold the context: what we built, what we decided and why, and where it could go next.

| File | What's in it |
|---|---|
| [overview.md](overview.md) | What Mood Lamp is, how it works, where things live, commands, status, known gaps |
| [decisions.md](decisions.md) | Every V1 decision and the reasoning, plus what we learned from research and tests |
| [roadmap.md](roadmap.md) | What's next: 1.1 sharing with friends (own keys, Claude setup), 1.2 shared WHOOP app, auto-start, stress vs movement, Raspberry Pi, iPhone, more light |

The original V1 design spec and build plan live in [../docs/superpowers/](../docs/superpowers/). They're a record of the plan; `decisions.md` has the current state.

## Ground rules for this project

- Personal ambient display, not a medical tool.
- Secrets (Hue app key, WHOOP client secret, WHOOP tokens) only live in `.env` and `tokens/`, which git ignores. Never in code, never pasted in chat.
- Health logs and settings live in `data/`, also ignored by git. The repo is public, so no personal health numbers or home network details go in committed files. Use placeholders (`<bridge-ip>`) or made-up example values.
- **A privacy check runs before every commit** and blocks network addresses, emails, device ids and serials, hardware addresses, secrets, and anything from `.env`, `tokens/` or `data/`. It can't spot health numbers or names, so those still rely on habit. Run it on everything with `npm run privacy`. False alarms go in `.privacy-allow`. In a fresh clone, switch it on with `git config core.hooksPath .githooks`.
- Pushes go to the personal GitHub account (witchoria) using a dedicated SSH key set up only for this folder. The `gh` tool and GitHub Desktop on this PC are the work account, so they're never used here.
- Keep it simple. No new hardware unless it solves a real problem.
