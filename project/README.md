# Mood Lamp: project notes

Start here when coming back to this project. These notes hold the context: what we're building, what we decided and why, and where it could go next.

| File | What's in it |
|---|---|
| [overview.md](overview.md) | What Mood Lamp is, how it works, how to run it, status |
| [decisions.md](decisions.md) | Every V1 decision and the reasoning, plus what we learned from research and tests |
| [roadmap.md](roadmap.md) | Where it could go: running without the browser, always on, working away from home, smarter stress |

The detailed technical spec lives in [../docs/superpowers/specs/](../docs/superpowers/specs/).

## Ground rules for this project

- Personal ambient display, not a medical tool.
- Secrets (Hue app key, WHOOP client secret, WHOOP tokens) only live in `.env` and `tokens/`, which git ignores. Never in code, never pasted in chat.
- Health logs live in `data/`, also ignored by git. The repo is public.
- Pushes go to the personal GitHub account (witchoria) using a dedicated SSH key set up only for this folder. The `gh` tool and GitHub Desktop on this PC are the work account, so they're never used here.
- Keep it simple. No new hardware unless it solves a real problem.
