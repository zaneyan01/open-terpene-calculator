import test from "node:test";
import assert from "node:assert/strict";
import { run, units, library } from "../engine/index.js";
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + " vs " + b);
const pair = [
  { name: "a", density: 0.8, percent: 20, price: 2, odor: "pine" },
  { name: "b", density: 1, percent: 80, price: 1, odor: "sweet" },
];
const mix = (x = {}) =>
  run("formula", {
    amount: 100,
    unit: "mL",
    basis: "volume",
    rows: pair,
    ...x,
  });
for (let [label, fn] of Object.entries({
  cartridge: () =>
    near(run("batch", { amount: 1000, unit: "mL", target: 8 }).terpenes, 80),
  reverse: () =>
    near(
      run("reverse", { amount: 500, unit: "g", target: 10 }).terpenes,
      500 / 9,
    ),
  modifier: () =>
    near(
      run("reverse", { amount: 800, unit: "mg", target: 15, diluent: 5 })
        .diluent,
      50,
    ),
  repeat: () =>
    near(
      run("batch", { amount: 50, unit: "g", target: 10, diluent: 5, repeat: 3 })
        .base,
      127.5,
    ),
  down: () =>
    near(
      run("adjust", { current: 12, target: 10, amount: 100, unit: "g" })
        .addBase,
      20,
    ),
  up: () =>
    near(
      run("adjust", { current: 5, target: 10, amount: 900, unit: "g" })
        .addTerpenes,
      50,
    ),
  equal: () =>
    near(
      run("adjust", { current: 0, target: 0, amount: 100, unit: "L" }).total,
      100,
    ),
  beer: () =>
    near(
      run("dose", {
        amount: 1000,
        unit: "L",
        density: 1,
        mode: "ppm",
        value: 5,
      }).stockG,
      5,
    ),
  drink: () =>
    near(
      run("dose", {
        amount: 200,
        unit: "L",
        mode: "mg/L",
        value: 5,
        strength: 20,
      }).gPerL,
      0.025,
    ),
  food: () =>
    near(
      run("dose", {
        amount: 10,
        unit: "kg",
        mode: "mg/serving",
        value: 5,
        pieces: 100,
      }).stockG,
      0.5,
    ),
  pieces: () =>
    near(run("servings", { each: 0.75, unit: "g", pieces: 150 }).amount, 112.5),
  scale: () => near(mix({ unit: "kg", amount: 25 }).parts[0].g, 25000 / 6),
  density: () => near(mix().density, 0.96),
  inverse: () => near(mix({ basis: "mass" }).density, 100 / 105),
  cost: () => {
    let x = mix({ pieces: 8 });
    near(x.cost, 112);
    near(x.perUnit, 14);
    near(x.perML, 1.12);
  },
  round: () => {
    for (let p of [0.1, 0.01, 0.001]) {
      let x = mix({ amount: 1.232, precision: p });
      near(x.error, x.parts.reduce((s, r) => s + r.rounded, 0) - x.g);
      assert.ok(Math.abs(x.parts[0].error) <= p / 2);
    }
  },
  missing: () => {
    let x = mix({ rows: [{ name: "a", percent: 100 }] });
    for (let k of ["g", "density", "flashEstimate", "boiling", "cost", "error"])
      assert.equal(x[k], null);
  },
  aroma: () => assert.deepEqual(mix().aroma, [0, 20, 0, 0, 0, 0, 80, 0]),
  ideal: () => {
    let rows = library.slice(0, 2).map((r) => ({ ...r, percent: 50 })),
      x = mix({ rows });
    assert.ok(x.flashEstimate > 31.3 && x.flashEstimate < 51);
    assert.deepEqual(x.boiling, [155, 177]);
    near(mix({ rows: [{ ...rows[0], percent: 100 }] }).flashEstimate, 51);
  },
  locked: () => {
    let rows = [{ ...pair[0], locked: true }, ...pair];
    assert.deepEqual(
      run("normalize", { rows }).map((r) => r.percent),
      [20, 16, 64],
    );
  },
  emptyWeights: () =>
    near(
      run("normalize", { rows: pair.map((r) => ({ ...r, percent: 0 })) })[0]
        .percent,
      50,
    ),
  coa: () => {
    let x = run("coa", {
      text: "name,result\nA,5%\nB\t30 mg/g\nC 10000 ppm\nD ND",
    });
    near(x.total, 9);
    assert.equal(x.skipped.length, 2);
  },
  sources: () => {
    for (let r of library) assert.match(r.source, /^https:/);
    assert.equal(run("lookup", { query: "5989-27-5" })[0].name, "D-Limonene");
  },
  drops: () =>
    near(
      run("convert", {
        amount: 20,
        unit: "drop",
        drop: 0.05,
        to: "g",
        density: 0.8,
      }).amount,
      0.8,
    ),
  gallon: () =>
    near(
      run("convert", { amount: 1, unit: "gal", to: "mL" }).amount,
      3785.411784,
    ),
  beerBarrel: () =>
    near(run("convert", { amount: 1, unit: "US bbl", to: "gal" }).amount, 31),
  imperial: () =>
    near(
      run("convert", { amount: 1, unit: "imp gal", to: "imp fl oz" }).amount,
      160,
    ),
  ounce: () =>
    near(
      run("convert", { amount: 1, unit: "oz", to: "g" }).amount,
      28.349523125,
    ),
  roundtrip: () => {
    for (let unit of units)
      for (let to of units) {
        let p = { unit, to, density: 1.3, drop: 0.03, amount: 42 };
        near(
          run("convert", { ...p, ...run("convert", p), to: unit }).amount,
          42,
        );
      }
  },
  impossible: () => {
    for (let [k, p] of [
      ["adjust", { current: 2, target: 0 }],
      ["adjust", { current: 2, target: 100 }],
      ["reverse", { target: 100 }],
      ["batch", { target: 60, diluent: 41 }],
      ["dose", { mode: "ppm", value: 10 }],
      ["convert", { to: "g" }],
      ["convert", { to: "drop" }],
      ["batch", { target: -1 }],
      ["batch", { target: 1, amount: 0 }],
      ["coa", { text: "bad" }],
    ])
      assert.throws(() => run(k, { unit: "L", amount: 10, ...p }));
  },
  invalid: () => {
    assert.throws(() => mix({ rows: [pair[0]] }));
    assert.throws(() =>
      mix({ rows: [{ ...pair[0], density: 0, percent: 100 }] }),
    );
    assert.throws(() =>
      run("normalize", { rows: [{ ...pair[0], locked: true }] }),
    );
  },
}))
  test(label, fn);
