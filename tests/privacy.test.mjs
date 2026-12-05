import { test } from "node:test";
import assert from "node:assert/strict";
import { findPrivate, blockedPath } from "../lib/privacy.mjs";

const kinds = (line, allow) => findPrivate(line, allow).map((f) => f.kind);

test("spots a home network address", () => {
  assert.deepEqual(kinds("bridge at 192.168.4.17"), ["network address"]);
});

test("localhost addresses are fine", () => {
  assert.deepEqual(kinds('listen(8788, "127.0.0.1")'), []);
  assert.deepEqual(kinds("bind 0.0.0.0"), []);
});

test("spots emails", () => {
  assert.deepEqual(kinds("contact me at someone@example.com"), ["email"]);
});

test("spots lamp ids and other UUIDs", () => {
  assert.deepEqual(kinds("id: 3f2b9c1e-7a4d-4e8f-9b21-0c5d6e7f8a90"), ["device or app id"]);
});

test("spots WHOOP strap serials", () => {
  assert.deepEqual(kinds("Found WHOOP MGB0123456"), ["device serial"]);
});

test("spots MAC addresses and Hue bridge ids", () => {
  assert.deepEqual(kinds("mac aa:bb:cc:11:22:33"), ["hardware address"]);
  assert.deepEqual(kinds("bridgeid 001788fffe123456"), ["hardware address"]);
});

test("spots secrets assigned in code or config", () => {
  assert.deepEqual(kinds('const token = "abcd1234efgh5678ijkl"'), ["secret"]);
  assert.deepEqual(kinds("WHOOP_CLIENT_SECRET=abc123def456ghi789"), ["secret"]);
});

test("spots long random token-looking strings", () => {
  assert.deepEqual(kinds("Bearer 8f3K2m9QxL4v7Tn1Rb6Wz0Yc5Hd2Jp8Ae"), ["secret"]);
});

test("ordinary code and long names are fine", () => {
  assert.deepEqual(kinds("await peripheral.discoverSomeServicesAndCharacteristicsAsync([HEART_RATE_SERVICE])"), []);
  assert.deepEqual(kinds('colors: ["#1e5bff", "#ff5e7a", "#ffa000", "#ff1a1a"]'), []);
  assert.deepEqual(kinds("npm run pair -- <bridge-ip>"), []);
  assert.deepEqual(kinds("WHOOP_CLIENT_SECRET="), []);
  assert.deepEqual(kinds("see docs/superpowers/specs/2026-12-05-mood-lamp-v1-design.md"), []);
});

test("long hex strings like keys are still caught", () => {
  assert.deepEqual(kinds("key 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b"), ["secret"]);
});

test("allowlisted text is ignored", () => {
  assert.deepEqual(kinds("docs example 192.168.4.17", ["192.168.4.17"]), []);
});

test("secret folders and files are blocked, the example env file is not", () => {
  assert.equal(blockedPath(".env"), true);
  assert.equal(blockedPath("tokens/whoop.secret.json"), true);
  assert.equal(blockedPath("data/2026-12-05-heart.csv"), true);
  assert.equal(blockedPath("anything.secret.json"), true);
  assert.equal(blockedPath(".env.example"), false);
  assert.equal(blockedPath("lib/hue.mjs"), false);
});
