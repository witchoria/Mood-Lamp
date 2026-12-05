// Sets the mood lamp to a color.
//   npm run color -- "#ff6600"        orange at 70% brightness
//   npm run color -- "#3b82f6" 40     blue at 40% brightness
//   npm run color -- off              turn it off

import { hueRequest, hexToXy } from "../lib/hue.mjs";

const lightId = process.env.HUE_LIGHT_ID;
if (!lightId) {
  console.error("HUE_LIGHT_ID is missing from .env. Run npm run lights to find it.");
  process.exit(1);
}

const [colorArg, brightnessArg] = process.argv.slice(2);
if (!colorArg) {
  console.error('Give me a color, like: npm run color -- "#ff6600"');
  process.exit(1);
}

let body;
if (colorArg === "off") {
  body = { on: { on: false } };
} else {
  const brightness = Math.min(100, Math.max(1, Number(brightnessArg ?? 70)));
  body = {
    on: { on: true },
    dimming: { brightness },
    color: { xy: hexToXy(colorArg) },
    dynamics: { duration: 800 }, // fade over 0.8 seconds
  };
}

const reply = await hueRequest("PUT", `/clip/v2/resource/light/${lightId}`, body);
if (reply.errors?.length) {
  console.error("The bridge said:", reply.errors.map((e) => e.description).join("; "));
  process.exit(1);
}
console.log(colorArg === "off" ? "Lamp off." : `Lamp set to ${colorArg}.`);
