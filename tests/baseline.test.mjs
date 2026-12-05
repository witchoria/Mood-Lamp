import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pickRestingHr, createBaseline } from "../lib/baseline.mjs";

const scored = (rhr) => ({ score_state: "SCORED", score: { resting_heart_rate: rhr } });
const tempFile = () => join(mkdtempSync(join(tmpdir(), "moodlamp-")), "baseline.json");

test("picks the newest scored recovery", () => {
  assert.equal(pickRestingHr({ records: [{ score_state: "PENDING_SCORE" }, scored(66), scored(70)] }), 66);
});

test("returns null when nothing is scored", () => {
  assert.equal(pickRestingHr({ records: [{ score_state: "PENDING_SCORE" }] }), null);
  assert.equal(pickRestingHr({}), null);
});

test("refresh saves the value and a new instance loads it", async () => {
  const file = tempFile();
  const a = createBaseline({ fetchRecovery: async () => ({ records: [scored(64)] }), file });
  assert.equal(await a.refresh(), 64);
  const b = createBaseline({ fetchRecovery: async () => ({ records: [] }), file });
  assert.equal(b.value, 64);
});

test("a failed fetch keeps the saved value and reports the error", async () => {
  const file = tempFile();
  await createBaseline({ fetchRecovery: async () => ({ records: [scored(61)] }), file }).refresh();
  const errors = [];
  const b = createBaseline({
    fetchRecovery: async () => { throw new Error("offline"); },
    file,
    onError: (e) => errors.push(e),
  });
  assert.equal(await b.refresh(), 61);
  assert.equal(errors[0].message, "offline");
});

test("no saved file and nothing scored means null", async () => {
  const b = createBaseline({ fetchRecovery: async () => ({ records: [] }), file: tempFile() });
  assert.equal(await b.refresh(), null);
});
