// Level 1 test: read the WHOOP heart rate broadcast with no browser.
//   npm run hr:test
// Finds the strap, connects, prints heart rate for 60 seconds, then disconnects.

import noble from "@stoprocent/noble";
import { parseHeartRate, HEART_RATE_SERVICE, HEART_RATE_MEASUREMENT } from "../lib/heart-rate.mjs";

const LISTEN_SECONDS = 60;
const SCAN_TIMEOUT_SECONDS = 30;

console.log("Waiting for Windows Bluetooth...");
await noble.waitForPoweredOnAsync();

console.log("Looking for a heart rate broadcast (is Heart Rate Broadcast on in the WHOOP app?)...");
const scanTimer = setTimeout(() => {
  console.log(`\nNothing found after ${SCAN_TIMEOUT_SECONDS}s. Check the broadcast is on, and close the Chrome test page if it's still connected.`);
  process.exit(1);
}, SCAN_TIMEOUT_SECONDS * 1000);

noble.on("discover", async (peripheral) => {
  clearTimeout(scanTimer);
  await noble.stopScanningAsync();
  const name = peripheral.advertisement?.localName || "(unnamed device)";
  console.log(`Found ${name}. Connecting...`);

  peripheral.once("disconnect", () => {
    console.log("Disconnected.");
    process.exit(0);
  });

  await peripheral.connectAsync();
  const { characteristics } = await peripheral.discoverSomeServicesAndCharacteristicsAsync(
    [HEART_RATE_SERVICE],
    [HEART_RATE_MEASUREMENT]
  );
  const hr = characteristics[0];
  if (!hr) {
    console.log("Connected, but it has no heart rate data. Odd! Tell Claude.");
    await peripheral.disconnectAsync();
    return;
  }

  let count = 0;
  hr.on("data", (data) => {
    const { bpm, rr } = parseHeartRate(data);
    count++;
    console.log(`${new Date().toLocaleTimeString()}  ${String(bpm).padStart(3)} bpm${rr.length ? `   gaps: ${rr.join(", ")} ms` : ""}`);
  });
  await hr.subscribeAsync();
  console.log(`Connected with no browser! Listening for ${LISTEN_SECONDS} seconds...\n`);

  setTimeout(async () => {
    console.log(`\nGot ${count} readings. Level 1 works!`);
    await peripheral.disconnectAsync();
  }, LISTEN_SECONDS * 1000);
});

await noble.startScanningAsync([HEART_RATE_SERVICE], false);
