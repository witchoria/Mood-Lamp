// Saves a setting into the local .env file (which git ignores).
// Scripts use this so you never have to copy secrets around by hand.

import { readFileSync, writeFileSync, existsSync } from "node:fs";

const ENV_PATH = new URL("../.env", import.meta.url);

export function saveToEnv(name, value) {
  let text = existsSync(ENV_PATH) ? readFileSync(ENV_PATH, "utf8") : "";
  const line = `${name}=${value}`;
  const pattern = new RegExp(`^${name}=.*$`, "m");
  text = pattern.test(text) ? text.replace(pattern, line) : text.trimEnd() + (text.trim() ? "\n" : "") + line + "\n";
  writeFileSync(ENV_PATH, text);
  process.env[name] = value;
}
