// Quick look at what WHOOP gives us, to prove the connection works.
//   npm run whoop:check

import { whoopGet } from "../lib/whoop.mjs";

const profile = await whoopGet("/v2/user/profile/basic");
console.log(`Hi ${profile.first_name}! Connected to WHOOP.\n`);

const recovery = (await whoopGet("/v2/recovery?limit=1")).records?.[0];
if (recovery?.score_state === "SCORED") {
  const s = recovery.score;
  console.log("Latest recovery");
  console.log(`  Resting heart rate  ${s.resting_heart_rate} bpm   <- the lamp's "calm" baseline`);
  console.log(`  HRV                 ${Math.round(s.hrv_rmssd_milli)} ms`);
  console.log(`  Recovery            ${s.recovery_score}%`);
} else {
  console.log(`Latest recovery isn't scored yet (state: ${recovery?.score_state ?? "none"})`);
}

const cycle = (await whoopGet("/v2/cycle?limit=1")).records?.[0];
if (cycle) {
  console.log("\nToday's cycle so far");
  console.log(`  Started    ${new Date(cycle.start).toLocaleString()}`);
  console.log(`  State      ${cycle.score_state}`);
  if (cycle.score) {
    console.log(`  Strain     ${cycle.score.strain?.toFixed(1)}`);
    console.log(`  Avg HR     ${cycle.score.average_heart_rate} bpm`);
    console.log(`  Max HR     ${cycle.score.max_heart_rate} bpm`);
  }
  console.log(`  Steps      ${cycle.step_count ?? cycle.score?.step_count ?? "not reported"}`);
}
