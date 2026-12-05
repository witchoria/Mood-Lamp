// One-time setup: asks the Hue Bridge for an app key and saves it to .env.
//   npm run pair -- <bridge-ip>   (find it at https://discovery.meethue.com)
// Start this, then press the round button on top of the bridge.

import { hueRequest } from "../lib/hue.mjs";
import { saveToEnv } from "../lib/env.mjs";

const WAIT_SECONDS = 120;

const ipArg = process.argv[2];
if (ipArg) saveToEnv("HUE_BRIDGE_IP", ipArg);
if (!process.env.HUE_BRIDGE_IP) {
  console.error("Tell me the bridge IP, : npm run pair -- <bridge-ip> (find yours at https://discovery.meethue.com)");
  process.exit(1);
}

if (process.env.HUE_APP_KEY) {
  console.log("You already have an app key in .env. Delete that line first if you want a new one.");
  process.exit(0);
}

console.log(`Go press the round button on top of the Hue Bridge. Waiting up to ${WAIT_SECONDS} seconds...`);

const deadline = Date.now() + WAIT_SECONDS * 1000;
while (Date.now() < deadline) {
  const reply = await hueRequest(
    "POST",
    "/api",
    { devicetype: "mood-lamp#pc", generateclientkey: true },
    { auth: false }
  );
  const result = reply?.[0];

  if (result?.success?.username) {
    saveToEnv("HUE_APP_KEY", result.success.username);
    console.log("Paired! Your app key is saved in .env (it isn't printed here on purpose).");
    console.log("Next: npm run lights");
    process.exit(0);
  }

  // Error 101 means "button not pressed yet". Anything else is a real problem.
  if (result?.error?.type !== 101) {
    console.error("The bridge said:", result?.error?.description ?? reply);
    process.exit(1);
  }

  const left = Math.round((deadline - Date.now()) / 1000);
  if (left % 10 < 2) process.stdout.write(` ${left}s `);
  else process.stdout.write(".");
  await new Promise((r) => setTimeout(r, 2000));
}

console.log("\nTimed out. Run npm run pair again and press the button a bit sooner.");
process.exit(1);
