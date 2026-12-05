// One-time setup: saves your WHOOP developer app's client ID and secret to .env.
//   npm run whoop:setup
// Run it in your own terminal window. The secret is hidden while you type,
// and it never gets printed, so it stays out of chats and screenshots.

import readline from "node:readline";
import { saveToEnv } from "../lib/env.mjs";

if (!process.stdin.isTTY) {
  console.error("This needs a real terminal window so it can hide your secret. Open one in this folder and run: npm run whoop:setup");
  process.exit(1);
}

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      // Print the question, then a * for each character typed.
      rl._writeToOutput = (text) => {
        if (text.includes(question)) rl.output.write(text);
        else if (text === "\r\n" || text === "\n") rl.output.write(text);
        else rl.output.write("*".repeat(text.length));
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

console.log("Find these on your app at https://developer-dashboard.whoop.com\n");

const id = await ask("WHOOP client ID: ");
const secret = await ask("WHOOP client secret (hidden): ", { hidden: true });

if (!id || !secret) {
  console.error("Both are needed. Nothing was saved. Run npm run whoop:setup to try again.");
  process.exit(1);
}

saveToEnv("WHOOP_CLIENT_ID", id);
saveToEnv("WHOOP_CLIENT_SECRET", secret);
console.log("Saved to .env (not printed here on purpose).");
console.log("Next: npm run whoop:login");
