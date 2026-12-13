import test from "node:test";
import assert from "node:assert/strict";
import {
  safe,
  defaults,
  readData,
  calc,
  encode,
  decode,
} from "../src/state.js";
test("empty editor rows do not block quick snapshots", () =>
  assert.deepEqual(safe(defaults), defaults));
test("share restores formula metadata", () => {
  const doc = {
    ...defaults,
    page: 1,
    lot: "TEST 1",
    name: "柠檬",
    rows: [{ name: "a", percent: 100, density: 0.9, locked: true }],
  };
  global.location = { hash: "#f=" + encode(doc) };
  assert.deepEqual(decode(), doc);
  assert.deepEqual(readData(JSON.stringify(doc)), doc);
});
test("two column import", () =>
  assert.equal(readData("name,percent\na,75\nb,25").rows.length, 2));
test("malformed import fails", () =>
  assert.throws(() => readData("name,percent\na,bad")));
test("dose is final batch, not stock quantity", () =>
  assert.equal(
    calc({
      ...defaults,
      scene: "beer",
      amount: 1000,
      unit: "L",
      density: 1,
      doseValue: 5,
    }).stockG,
    5,
  ));
test("per-item split", () =>
  assert.equal(
    calc({
      ...defaults,
      scene: "cartridge",
      each: 1,
      pieces: 1000,
      target: 8,
      terpD: 0.85,
      baseD: 1,
    }).parts[0].g,
    68,
  ));
test("quick split without densities", () =>
  assert.equal(calc(defaults).parts[0].mL, 5));
test("scale residual is independent of validation", () => {
  const r = calc({
    ...defaults,
    mode: "reverse",
    amount: 500,
    unit: "g",
    target: 10,
  });
  assert.equal(r.issue, undefined);
  assert.ok(Math.abs(r.error) > 0);
  assert.equal(
    calc({ ...defaults, mode: "reverse", target: 100 }).issue,
    "RATIO",
  );
});
test("adjust displays corrected components and delta", () => {
  const r = calc({
    ...defaults,
    mode: "adjust",
    amount: 100,
    current: 12,
    target: 10,
    unit: "g",
  });
  assert.deepEqual([r.addBase, r.base, r.terpenes], [20, 108, 12]);
});
