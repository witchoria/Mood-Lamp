// Lists every light on the bridge with its ID.
//   npm run lights                          list them
//   npm run lights -- "Hue color lamp"      pick that one as the mood lamp (saved to .env)

import { hueRequest } from "../lib/hue.mjs";
import { saveToEnv } from "../lib/env.mjs";

const reply = await hueRequest("GET", "/clip/v2/resource/light");
if (reply.errors?.length) {
  console.error("The bridge said:", reply.errors.map((e) => e.description).join("; "));
  process.exit(1);
}

for (const light of reply.data) {
  const on = light.on?.on ? "on " : "off";
  const color = light.color ? `color (gamut ${light.color.gamut_type})` : "white only";
  console.log(`${on}  ${light.metadata.name.padEnd(22)} ${color.padEnd(20)} id: ${light.id}`);
}

// Join all the words, since npm on Windows can drop the quotes around names with spaces.
const pick = process.argv.slice(2).join(" ").trim();
if (pick) {
  const match = reply.data.find((l) => l.metadata.name.toLowerCase() === pick.toLowerCase());
  if (!match) {
    console.error(`\nNo light named "${pick}". Check the spelling against the list above.`);
    process.exit(1);
  }
  saveToEnv("HUE_LIGHT_ID", match.id);
  console.log(`\n"${match.metadata.name}" is now the mood lamp (saved to .env).`);
}
