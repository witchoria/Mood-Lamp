import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createLogger } from "../lib/logger.mjs";

const tempDir = () => mkdtempSync(join(tmpdir(), "moodlamp-log-"));
const at = new Date(2026, 11, 5, 10, 0, 0); // Dec 5 2026, 10:00 local

test("flushMinute writes a header and one averaged row", () => {
  const dir = tempDir();
  const log = createLogger({ dir });
  log.addReading({ bpm: 70, smoothed: 70, resting: 60, delta: 2, color: "#6f95f0", preview: false });
  log.addReading({ bpm: 72, smoothed: 70.5, resting: 60, delta: 2.5, color: "#7397ef", preview: false });
  log.addReading({ bpm: 74, smoothed: 71.25, resting: 60, delta: 3.25, color: "#7a9aee", preview: false });
  const file = log.flushMinute(at);
  assert.equal(file, join(dir, "2026-12-05-heart.csv"));
  const lines = readFileSync(file, "utf8").trim().split("\n");
  assert.equal(lines[0], "time,readings,avg_hr,smoothed_hr,resting_hr,delta,color,preview");
  assert.equal(lines[1], "2026-12-05 10:00:00,3,72,71.3,60,3.3,#7a9aee,0");
});

test("flushMinute with no readings writes nothing", () => {
  const log = createLogger({ dir: tempDir() });
  assert.equal(log.flushMinute(at), null);
});

test("readings reset after each flush", () => {
  const dir = tempDir();
  const log = createLogger({ dir });
  log.addReading({ bpm: 60, smoothed: 60, resting: null, delta: null, color: null, preview: true });
  log.flushMinute(at);
  log.addReading({ bpm: 90, smoothed: 61, resting: null, delta: null, color: null, preview: true });
  log.flushMinute(at);
  const lines = readFileSync(join(dir, "2026-12-05-heart.csv"), "utf8").trim().split("\n");
  assert.equal(lines.length, 3);
  assert.equal(lines[2], "2026-12-05 10:00:00,1,90,61,,,,1");
});

test("whoopRow logs cycle strain, heart rate and steps", () => {
  const dir = tempDir();
  const log = createLogger({ dir });
  log.whoopRow(
    { start: "2026-12-05T06:00:00.000Z", score_state: "SCORED", step_count: 1234,
      score: { strain: 3.456, average_heart_rate: 81, max_heart_rate: 120 } },
    at
  );
  const lines = readFileSync(join(dir, "2026-12-05-whoop.csv"), "utf8").trim().split("\n");
  assert.equal(lines[0], "time,cycle_start,score_state,strain,avg_hr,max_hr,step_count");
  assert.equal(lines[1], "2026-12-05 10:00:00,2026-12-05T06:00:00.000Z,SCORED,3.5,81,120,1234");
});
