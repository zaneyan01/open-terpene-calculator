import { test } from "node:test";
import assert from "node:assert/strict";
import { run, explain, library, switchRows } from "../engine/index.js";
const rows = [
  { name: "A", percent: 20, stock: 10, price: 2, density: 0.8 },
  { name: "B", percent: 80, stock: 100, price: 1, density: 1 },
];
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + " != " + b);
const opt = (p) => run("optimize", { total: 100, rows, ...p });
for (let [name, fn] of Object.entries({
  "all inverse pairs": () => {
    let values = { total: 100, active: 10, base: 90, percent: 10 };
    for (let a in values)
      for (let b in values)
        if (a !== b)
          assert.deepEqual(
            run("solve", { [a]: values[a], [b]: values[b] }),
            values,
          );
  },
  "underdetermined or contradictory": () => {
    for (let p of [
      { total: 1 },
      { active: 0, percent: 0 },
      { base: 0, percent: 100 },
      { total: 10, base: 9, active: 3 },
    ])
      assert.throws(() => run("solve", p));
  },
  "basis change round trip": () => {
    const v = run("basis", { basis: "volume", amount: 100, rows });
    near(v.g, 96);
    near(v.rows[0].mass, 100 / 6);
    near(
      switchRows(switchRows(rows, "volume", "mass"), "mass", "volume")[0]
        .percent,
      20,
    );
  },
  "nested basis": () => {
    const x = switchRows(
      [{ name: "Blend", density: 0.96, percent: 100, blendRows: rows }],
      "volume",
      "mass",
    );
    near(x[0].blendRows[0].percent, 100 / 6);
  },
  "basis requires densities": () =>
    assert.throws(() =>
      switchRows([{ name: "A", percent: 100 }], "volume", "mass"),
    ),
  purity: () =>
    near(
      run("purity", { nominal: 90, actual: 80, amount: 10 }).corrected,
      11.25,
    ),
  "unattainable purity": () =>
    assert.throws(() =>
      run("purity", { nominal: 90, actual: 10, amount: 10, total: 20 }),
    ),
  serial: () =>
    near(
      run("dilution", {
        initial: 100,
        stages: [
          { amount: 100, percent: 20 },
          { amount: 100, percent: 1 },
        ],
      })[1].stock,
      5,
    ),
  "insufficient prior stage": () =>
    assert.throws(() =>
      run("dilution", {
        initial: 100,
        stages: [
          { amount: 1, percent: 20 },
          { amount: 500, percent: 1 },
        ],
      }),
    ),
  merge: () =>
    near(
      run("merge", {
        lots: [
          { amount: 100, percent: 5 },
          { amount: 50, percent: 20 },
        ],
      }).percent,
      10,
    ),
  "graph expansion": () => {
    let x = run("expand", {
      root: "AB",
      formulas: [
        { name: "A", rows },
        {
          name: "AB",
          rows: [
            { name: "mix", ref: "A", percent: 50 },
            { name: "A", percent: 50 },
          ],
        },
      ],
    });
    near(x.rows[0].percent, 60);
    near(x.rows[1].percent, 40);
  },
  "graph cycle": () =>
    assert.throws(() =>
      run("expand", {
        root: "A",
        formulas: [
          { name: "A", rows: [{ name: "loop", ref: "A", percent: 100 }] },
        ],
      }),
    ),
  delta: () =>
    near(
      run("compare", {
        formulas: [
          { name: "1", rows },
          { name: "2", rows: [{ name: "B", percent: 100 }] },
        ],
      })[0].delta[1],
      -20,
    ),
  temperature: () =>
    near(
      run("temperature", {
        t1: 10,
        t2: 30,
        target: 20,
        density: 0.9,
        density2: 0.8,
      }).density,
      0.85,
    ),
  "extrapolation rejected": () =>
    assert.throws(() =>
      run("temperature", {
        t1: 10,
        t2: 30,
        target: 35,
        density: 0.9,
        density2: 0.8,
      }),
    ),
  "production ceiling": () => {
    let r = run("planning", { total: 90, loss: 10, rows, pieces: 10 });
    near(r.feed, 100);
    near(r.max, 45);
    near(r.maxUnits, 5);
    near(r.parts[0].short, 10);
    near(r.minimum, 2.25);
  },
  "error propagation": () => {
    let r = run("planning", {
      total: 100,
      rows: rows.map((x) => ({ ...x, uncertainty: 1 })),
    });
    near(r.sigmaG, Math.SQRT2);
    near(r.parts[0].sigma, Math.sqrt(0.68));
  },
  "LP budget": () => near(opt({ budget: 110 }).cost, 100),
  "LP lower bound": () =>
    near(opt({ rows: [{ ...rows[0], low: 35 }, rows[1]] }).cost, 135),
  "LP budget infeasible": () => assert.throws(() => opt({ budget: 50 })),
  "LP exclusion": () =>
    near(opt({ rows: [rows[0], { ...rows[1], ban: true }] }).cost, 200),
  "LP lock": () =>
    near(opt({ rows: [{ ...rows[0], locked: true }, rows[1]] }).cost, 120),
  "LP stock": () => near(opt({ goal: "stock" }).stockUsed, 100),
  "LP stock infeasible": () =>
    assert.throws(() => opt({ total: 200, limitStock: true })),
  "MILP minimum count": () => assert.equal(opt({ goal: "fewest" }).used, 1),
  "MILP constrained count": () =>
    assert.equal(
      opt({ goal: "fewest", rows: rows.map((x) => ({ ...x, highLimit: 60 })) })
        .used,
      2,
    ),
  "cost by size": () =>
    near(
      run("costing", {
        perG: 1,
        orders: [{ units: 10, grams: 9, loss: 10, pack: 1, fixed: 10 }],
      })[0].perUnit,
      12,
    ),
  "application yield": () => {
    let x = run("application", {
      units: 10,
      each: 90,
      percent: 5,
      stock: 25,
      loss: 10,
      capacity: 500,
      rate: 0.1,
    });
    near(x.dose, 200);
    near(x.uses, 900);
    near(x.containers, 2);
  },
  "wax basis": () =>
    near(
      run("application", { units: 1, each: 110, percent: 10, baseRatio: true })
        .active,
      10,
    ),
  "report units": () => {
    let r = run("report", {
      text: "Myrcene 10 mg/g\nLinalool 200 ppm\nCitral 200 mg/kg",
    });
    near(r.quantified, 1.04);
    assert.equal(r.unknown, 0);
  },
  "qualifiers retained": () => {
    let r = run("report", { text: "A <0.1%\nB ND\nC <LOQ\nD LOD\nE 未检出" });
    assert.equal(r.qualified, 5);
    assert.ok(r.rows.every((x) => x.percent === null));
  },
  "report duplicate": () =>
    assert.equal(
      run("report", { text: "Myrcene 10 mg/g\n123-35-3 1%" }).duplicate,
      true,
    ),
  audit: () =>
    assert.ok(
      run("audit", {
        rows,
        limits: [{ name: "A", highLimit: 10 }],
      }).warnings.includes("LIMIT A"),
    ),
  "document exports": () =>
    assert.match(run("documents", { total: 100, rows }).purchase, /short/),
  "intent routing": () =>
    assert.equal(run("intent", { query: "请帮我检查配方" }).tool, "audit"),
  "bulk isolation": () => {
    let r = run("bulk", {
      calls: [
        { tool: "solve", args: { total: 100, base: 90 } },
        { tool: "bogus", args: {} },
      ],
    });
    near(r[0].result.percent, 10);
    assert.ok(r[1].error);
  },
  "catalog identity and provenance": () => {
    assert.equal(new Set(library.map((x) => x.cid)).size, 306);
    for (let r of library)
      assert.ok(r.reference.endsWith(String(r.cid)) && r.formula && r.smiles);
  },
  "AI trace data": () => {
    let r = explain("formula", { unit: "g", basis: "mass", rows, amount: 100 });
    assert.ok(
      r.result &&
        r.method &&
        r.assumptions &&
        r.sources.length &&
        r.uncertainty.length,
    );
  },
}))
  test(name, fn);
