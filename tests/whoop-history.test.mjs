import { test } from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "../lib/whoop-history.mjs";

// Made-up records shaped like WHOOP's v2 replies.
const sleep = (start, extra = {}) => ({
  id: `s-${start}`,
  start,
  end: start,
  nap: false,
  score_state: "SCORED",
  score: {
    stage_summary: {
      total_in_bed_time_milli: 8 * 3600000,
      total_slow_wave_sleep_time_milli: 90 * 60000,
      total_rem_sleep_time_milli: 100 * 60000,
      sleep_cycle_count: 4,
    },
    respiratory_rate: 14.23,
    sleep_performance_percentage: 88,
  },
  ...extra,
});

test("sleep rows are oldest first, with milliseconds turned into minutes", () => {
  const csv = toCsv("sleep", [sleep("2026-12-04T06:00:00Z"), sleep("2026-12-03T06:00:00Z")]);
  const [header, first, second] = csv.trim().split("\n");
  const col = (row, name) => row.split(",")[header.split(",").indexOf(name)];
  assert.equal(col(first, "id"), "s-2026-12-03T06:00:00Z");
  assert.equal(col(second, "id"), "s-2026-12-04T06:00:00Z");
  assert.equal(col(first, "in_bed_min"), "480");
  assert.equal(col(first, "deep_min"), "90");
  assert.equal(col(first, "respiratory_rate"), "14.2");
  assert.equal(col(first, "awake_min"), "");
});

test("unscored records still get a row with blanks", () => {
  const csv = toCsv("recovery", [{ created_at: "2026-12-05T12:00:00Z", score_state: "PENDING_SCORE" }]);
  const row = csv.trim().split("\n")[1];
  assert.match(row, /PENDING_SCORE,,,,,,$/);
});

test("text with commas is quoted", () => {
  const csv = toCsv("workouts", [{ id: "w1", start: "2026-12-05T12:00:00Z", sport_name: "walking, dog" }]);
  assert.match(csv, /"walking, dog"/);
});

test("workouts have no calorie column", () => {
  assert.doesNotMatch(toCsv("workouts", []), /kcal|kilojoule/);
});
