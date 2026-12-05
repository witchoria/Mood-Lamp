// Writes the data we'll study later to CSV files in data/ (gitignored).
// One heart row per minute, one WHOOP row per poll, one file per day.

import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HEART_HEADER = "time,readings,avg_hr,smoothed_hr,resting_hr,delta,color,preview";
const WHOOP_HEADER = "time,cycle_start,score_state,strain,avg_hr,max_hr,step_count";

const stamp = (d) => d.toLocaleString("sv-SE"); // "2026-12-05 10:56:11" in local time
const day = (d) => d.toLocaleDateString("sv-SE"); // "2026-12-05"
const round1 = (n) => (n == null ? "" : Math.round(n * 10) / 10);

export function createLogger({ dir }) {
  const root = dir instanceof URL ? fileURLToPath(dir) : dir;
  mkdirSync(root, { recursive: true });
  let readings = [];
  let latest = null;

  function append(kind, header, cells, now) {
    const file = join(root, `${day(now)}-${kind}.csv`);
    if (!existsSync(file)) appendFileSync(file, header + "\n");
    appendFileSync(file, cells.map((c) => c ?? "").join(",") + "\n");
    return file;
  }

  return {
    addReading(reading) {
      readings.push(reading.bpm);
      latest = reading;
    },
    flushMinute(now = new Date()) {
      if (!readings.length) return null;
      const avg = readings.reduce((a, b) => a + b, 0) / readings.length;
      const file = append(
        "heart",
        HEART_HEADER,
        [stamp(now), readings.length, round1(avg), round1(latest.smoothed), latest.resting,
          round1(latest.delta), latest.color, latest.preview ? 1 : 0],
        now
      );
      readings = [];
      return file;
    },
    whoopRow(cycle, now = new Date()) {
      const s = cycle?.score ?? {};
      return append(
        "whoop",
        WHOOP_HEADER,
        [stamp(now), cycle?.start, cycle?.score_state, round1(s.strain), s.average_heart_rate,
          s.max_heart_rate, cycle?.step_count ?? s.step_count],
        now
      );
    },
  };
}
