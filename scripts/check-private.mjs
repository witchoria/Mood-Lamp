// Privacy check. Blocks a commit that would put private things on GitHub.
//   Runs automatically before every commit (see .githooks/pre-commit).
//   npm run privacy        scan every tracked file, any time
//
// False alarm? Add the exact text to .privacy-allow (one per line),
// or "file:path/to/file" to skip a whole file.

import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { findPrivate, blockedPath } from "../lib/privacy.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 });
const SKIP_FILES = new Set(["package-lock.json"]);

const allowLines = existsSync(".privacy-allow")
  ? readFileSync(".privacy-allow", "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
  : [];
const allowFiles = new Set(allowLines.filter((l) => l.startsWith("file:")).map((l) => l.slice(5)));
const allowText = allowLines.filter((l) => !l.startsWith("file:"));
const skip = (file) => SKIP_FILES.has(file) || allowFiles.has(file);

const problems = [];
const scanAll = process.argv.includes("--all");

if (scanAll) {
  for (const file of git("ls-files").split("\n").filter(Boolean)) {
    if (blockedPath(file)) problems.push({ file, line: "-", kind: "private file", match: file });
    if (skip(file) || !existsSync(file)) continue;
    readFileSync(file, "utf8").split(/\r?\n/).forEach((text, i) => {
      for (const f of findPrivate(text, allowText)) problems.push({ file, line: i + 1, ...f });
    });
  }
} else {
  for (const file of git("diff", "--cached", "--name-only", "--diff-filter=ACMR").split("\n").filter(Boolean)) {
    if (blockedPath(file)) problems.push({ file, line: "-", kind: "private file", match: file });
  }
  // Only the lines being added in this commit.
  let file = null;
  let lineNo = 0;
  for (const text of git("diff", "--cached", "-U0", "--no-color").split("\n")) {
    if (text.startsWith("+++ ")) {
      file = text.startsWith("+++ b/") ? text.slice(6) : null;
    } else if (text.startsWith("@@")) {
      lineNo = Number(/\+(\d+)/.exec(text)?.[1] ?? 0);
    } else if (text.startsWith("+") && file && !skip(file)) {
      for (const f of findPrivate(text.slice(1), allowText)) problems.push({ file, line: lineNo, ...f });
      lineNo++;
    }
  }
}

if (!problems.length) {
  if (scanAll) console.log("Privacy check: nothing private found.");
  process.exit(0);
}

console.error("\n🔒 Privacy check found things that look private:\n");
for (const p of problems) console.error(`  ${p.file}:${p.line}  ${p.kind}: ${p.match}`);
console.error(
  "\nUse a made-up example or a placeholder like <bridge-ip> instead." +
    "\nIf it's a harmless false alarm, add the exact text to .privacy-allow and try again.\n"
);
process.exit(1);
