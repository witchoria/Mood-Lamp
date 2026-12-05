// Keeps track of resting heart rate: the lamp's "calm" point.
// Comes from the newest scored WHOOP recovery, saved to disk so the lamp
// still works early in the morning before WHOOP has scored you.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

export function pickRestingHr(reply) {
  const rec = reply?.records?.find((r) => r.score_state === "SCORED" && r.score?.resting_heart_rate);
  return rec ? rec.score.resting_heart_rate : null;
}

export function createBaseline({ fetchRecovery, file, onError = (err) => console.warn("Baseline:", err.message) }) {
  const path = file instanceof URL ? fileURLToPath(file) : file;
  let value = null;
  if (existsSync(path)) {
    try {
      value = JSON.parse(readFileSync(path, "utf8")).resting_hr ?? null;
    } catch {
      value = null;
    }
  }

  return {
    get value() {
      return value;
    },
    async refresh() {
      try {
        const fresh = pickRestingHr(await fetchRecovery());
        if (fresh) {
          value = fresh;
          mkdirSync(dirname(path), { recursive: true });
          writeFileSync(path, JSON.stringify({ resting_hr: fresh, saved_at: new Date().toISOString() }));
        }
      } catch (err) {
        onError(err);
      }
      return value;
    },
  };
}
