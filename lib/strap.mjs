// Finds the WHOOP heart rate broadcast over Bluetooth and keeps listening.
// If the strap drops or walks out of range, it goes back to looking and
// reconnects by itself.
//   events "reading" -> { bpm, rr }
//   events "status"  -> human-readable string

import { EventEmitter } from "node:events";
import noble from "@stoprocent/noble";
import { parseHeartRate, HEART_RATE_SERVICE, HEART_RATE_MEASUREMENT } from "./heart-rate.mjs";

const RETRY_MS = 5000;

export function createStrap() {
  const events = new EventEmitter();
  let busy = false;
  const status = (s) => events.emit("status", s);

  async function scan() {
    busy = false;
    status("looking for strap");
    try {
      await noble.startScanningAsync([HEART_RATE_SERVICE], false);
    } catch (err) {
      status(`scan failed: ${err.message}`);
      setTimeout(scan, RETRY_MS);
    }
  }

  async function connect(peripheral) {
    const name = peripheral.advertisement?.localName || "heart rate device";
    status(`connecting to ${name}`);
    peripheral.once("disconnect", () => {
      status("disconnected");
      setTimeout(scan, RETRY_MS);
    });
    await peripheral.connectAsync();
    const { characteristics } = await peripheral.discoverSomeServicesAndCharacteristicsAsync(
      [HEART_RATE_SERVICE],
      [HEART_RATE_MEASUREMENT]
    );
    const hr = characteristics[0];
    if (!hr) throw new Error("no heart rate data on this device");
    hr.on("data", (data) => events.emit("reading", parseHeartRate(data)));
    await hr.subscribeAsync();
    status(`connected to ${name}`);
  }

  noble.on("discover", async (peripheral) => {
    if (busy) return;
    busy = true;
    await noble.stopScanningAsync().catch(() => {});
    try {
      await connect(peripheral);
    } catch (err) {
      status(`connect failed: ${err.message}`);
      peripheral.removeAllListeners("disconnect");
      await peripheral.disconnectAsync().catch(() => {});
      setTimeout(scan, RETRY_MS);
    }
  });

  return {
    events,
    async start() {
      status("waiting for Windows Bluetooth");
      await noble.waitForPoweredOnAsync(30000);
      await scan();
    },
  };
}
