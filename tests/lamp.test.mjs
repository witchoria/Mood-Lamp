import { test } from "node:test";
import assert from "node:assert/strict";
import { createLamp } from "../lib/lamp.mjs";

function setup(opts = {}) {
  const sent = [];
  let clock = 0;
  const errors = [];
  const lamp = createLamp({
    send: async (body) => sent.push(body),
    now: () => clock,
    onError: (e) => errors.push(e),
    ...opts,
  });
  return { lamp, sent, errors, advance: (ms) => (clock += ms) };
}
const flush = () => new Promise((r) => setImmediate(r));

test("first color is sent with brightness, xy color and fade", async () => {
  const { lamp, sent } = setup();
  assert.equal(lamp.show("#5b8def"), true);
  await flush();
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].on, { on: true });
  assert.equal(sent[0].dimming.brightness, 60);
  assert.ok(sent[0].color.xy.x > 0);
  assert.equal(sent[0].dynamics.duration, 4000);
});

test("a new color within 5 seconds waits", async () => {
  const { lamp, sent, advance } = setup();
  lamp.show("#5b8def");
  advance(2000);
  assert.equal(lamp.show("#ff8c1a"), false);
  advance(3000);
  assert.equal(lamp.show("#ff8c1a"), true);
  await flush();
  assert.equal(sent.length, 2);
});

test("a nearly identical color is skipped", async () => {
  const { lamp, sent, advance } = setup();
  lamp.show("#5b8def");
  advance(10000);
  assert.equal(lamp.show("#5c8dee"), false);
  await flush();
  assert.equal(sent.length, 1);
});

test("custom interval and fade for preview", async () => {
  const { lamp, sent, advance } = setup();
  lamp.show("#5b8def");
  advance(500);
  assert.equal(lamp.show("#ff8c1a", { minIntervalMs: 400, fadeMs: 400 }), true);
  await flush();
  assert.equal(sent[1].dynamics.duration, 400);
});

test("neutral is sent once, then color comes back", async () => {
  const { lamp, sent, advance } = setup();
  lamp.show("#5b8def");
  assert.equal(lamp.neutral(), true);
  assert.equal(lamp.neutral(), false);
  advance(5000);
  assert.equal(lamp.show("#5b8def"), true);
  await flush();
  assert.equal(sent.length, 3);
  assert.deepEqual(sent[1].color_temperature, { mirek: 370 });
  assert.equal(sent[1].dimming.brightness, 40);
});

test("reset makes the next color send right away, even if unchanged", async () => {
  const { lamp, sent } = setup();
  lamp.show("#5b8def");
  lamp.reset();
  assert.equal(lamp.show("#5b8def"), true);
  await flush();
  assert.equal(sent.length, 2);
});

test("a failed send reports the error and doesn't throw", async () => {
  const { lamp, errors } = setup({ send: async () => { throw new Error("bridge down"); } });
  assert.doesNotThrow(() => lamp.show("#5b8def"));
  await flush();
  assert.equal(errors[0].message, "bridge down");
});
