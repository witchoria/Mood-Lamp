// Downloads your whole WHOOP history (days, recovery, sleep, workouts)
// into data/history/. Safe to re-run: it rewrites the files from scratch.
//   npm run whoop:history
//
// Saves two things per kind:
//   data/history/<kind>.csv        one row per record, easy to open in a spreadsheet
//   data/history/raw/<kind>.json   exactly what WHOOP sent, in case we want a field later

import { mkdirSync, writeFileSync } from "node:fs";
import { whoopGet } from "../lib/whoop.mjs";
import { KINDS, toCsv } from "../lib/whoop-history.mjs";

const OUT = new URL("../data/history/", import.meta.url);
const RAW = new URL("raw/", OUT);
mkdirSync(RAW, { recursive: true });

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// WHOOP hands back 25 records at a time plus a token for the next page.
async function fetchAll(path) {
  const all = [];
  let token = null;
  do {
    const query = new URLSearchParams({ limit: "25" });
    if (token) query.set("nextToken", token);
    const page = await whoopGet(`${path}?${query}`);
    all.push(...(page.records ?? []));
    token = page.next_token;
    process.stdout.write(`\r  ${all.length} records`);
    await pause(700); // stays well under WHOOP's 100 requests per minute
  } while (token);
  process.stdout.write("\n");
  return all;
}

for (const [kind, { path }] of Object.entries(KINDS)) {
  console.log(`Downloading ${kind}...`);
  const records = await fetchAll(path);
  writeFileSync(new URL(`${kind}.json`, RAW), JSON.stringify(records, null, 2));
  writeFileSync(new URL(`${kind}.csv`, OUT), toCsv(kind, records));
  const dates = records.map((r) => r.start ?? r.created_at).filter(Boolean).sort();
  const span = dates.length ? `${dates[0].slice(0, 10)} to ${dates.at(-1).slice(0, 10)}` : "none";
  console.log(`  saved data/history/${kind}.csv (${span})\n`);
}

console.log("Done. All of it stays on this computer (data/ is gitignored).");
