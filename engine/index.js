import { z } from "zod";
import { library } from "./library.js";
export { library };
const mass = { mg: 0.001, g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237 };
const volume = {
  mL: 1,
  L: 1000,
  "fl oz": 29.5735295625,
  gal: 3785.411784,
  "imp fl oz": 28.4130625,
  "imp gal": 4546.09,
  "US bbl": 117347.765304,
};
export const units = [...Object.keys(mass), ...Object.keys(volume), "drop"];
export const isMass = (u) => Object.hasOwn(mass, u);
const unit = z.enum(units),
  pos = z.number().positive(),
  non = z.number().nonnegative(),
  pct = non.max(100),
  count = z.number().int().positive(),
  opt = pos.nullish(),
  str = z.string().nullish(),
  num = z.number().nullish();
const common = { amount: pos, unit, drop: opt },
  basis = z.enum(["mass", "volume"]);
const row = z.object({
  name: z.string().trim().min(1),
  zh: str,
  category: str,
  cas: str,
  source: str,
  odor: str,
  scent: str,
  density: opt,
  price: non.nullish(),
  bp: num,
  high: num,
  temp: num,
  flash: num,
  mw: opt,
  vp: opt,
  percent: non,
  locked: z.boolean().optional(),
});
export const schemas = {
  convert: z.object({ ...common, to: unit, density: opt }),
  batch: z.object({
    ...common,
    target: pct,
    diluent: pct.default(0),
    repeat: count.default(1),
  }),
  reverse: z.object({ ...common, target: pct, diluent: pct.default(0) }),
  adjust: z.object({ ...common, current: pct, target: pct }),
  normalize: z.object({ rows: z.array(row).min(1) }),
  formula: z.object({
    ...common,
    basis,
    rows: z.array(row).min(1),
    precision: z
      .union([z.literal(0.1), z.literal(0.01), z.literal(0.001)])
      .default(0.01),
    pieces: count.default(1),
  }),
  servings: z.object({ pieces: count, each: pos, unit }),
  dose: z.object({
    amount: pos,
    unit: z.enum(["L", "kg"]),
    mode: z.enum(["ppm", "mg/L", "mg/serving"]),
    value: non,
    density: opt,
    pieces: count.default(1),
    strength: pos.max(100).default(100),
  }),
  lookup: z.object({ query: z.string().default("") }),
  coa: z.object({
    text: z.string().min(1),
    unit: z.enum(["%", "mg/g", "ppm"]).default("%"),
  }),
};
export const descriptions = {
  convert:
    "Convert units. Density in g/mL, drop in mL/drop. fl oz and gal are US.",
  batch: "Split final quantity by final percentages. Same basis as unit.",
  reverse:
    "Start with pure base and calculate additions as percentages of final total.",
  adjust:
    "Correct existing mixture by adding pure component or pure base. Percent on input basis.",
  normalize: "Rebalance unlocked rows to 100 percent.",
  formula:
    "Scale composition. Density g/mL, price per g, mw g/mol, bp and flash Celsius, vp mmHg at 20 C. Estimates only, never safety limits.",
  servings: "Final quantity from number of pieces and quantity per piece.",
  dose: "Final mass ppm (mg/kg), mg/L or mg per serving to stock mass. Strength percent by mass. Density of final batch g/mL.",
  lookup: "Search source-linked reference ingredients by name or CAS.",
  coa: "Parse a simple two-column table of analyte and value. Review results before use.",
};
function check(valid, code) {
  if (!valid) throw Error(code);
}
function factor(u, drop) {
  if (u === "drop") {
    check(drop, "DROP");
    return drop;
  }
  return mass[u] ?? volume[u];
}
function convert({ amount, unit, to, density, drop }) {
  let n = (amount * factor(unit, drop)) / factor(to, drop);
  if (isMass(unit) !== isMass(to)) {
    check(density, "DENSITY");
    n *= isMass(unit) ? 1 / density : density;
  }
  return { amount: n, unit: to };
}
function split({ amount, target, diluent, unit, repeat = 1 }, reverse) {
  let left = 100 - (target + diluent);
  check(reverse ? left > 0 : left >= 0, "RATIO");
  let total = reverse ? (amount * 100) / left : amount * repeat;
  return {
    total,
    unit,
    terpenes: (total * target) / 100,
    base: reverse ? amount : (total * left) / 100,
    diluent: (total * diluent) / 100,
  };
}
function adjust({ amount, current, target, unit }) {
  let delta = target - current,
    add =
      delta === 0 ? 0 : (amount * delta) / (delta > 0 ? 100 - target : -target);
  check(Number.isFinite(add), "RATIO");
  return {
    total: amount + add,
    unit,
    addBase: delta < 0 ? add : 0,
    addTerpenes: delta > 0 ? add : 0,
  };
}
const sum = (rows, fn) => rows.reduce((s, r) => s + fn(r), 0);
function normalize({ rows }) {
  let free = rows.filter((r) => !r.locked),
    left = 100 - sum(rows, (r) => (r.locked ? r.percent : 0)),
    total = sum(free, (r) => r.percent);
  check(left >= -1e-9 && (free.length || Math.abs(left) < 1e-9), "LOCKED");
  return rows.map((r) =>
    r.locked
      ? r
      : {
          ...r,
          percent:
            Math.max(0, left) * (total ? r.percent / total : 1 / free.length),
        },
  );
}
// Ideal vapor-pressure ratio model. B is fitted from 20 °C and normal boiling point.
function flashEstimate(rows) {
  if (
    rows.some(
      (r) =>
        !r.mw ||
        r.flash == null ||
        !(r.flash > -273.15) ||
        !(r.bp > 20) ||
        !(r.vp > 0 && r.vp < 760) ||
        r.g == null,
    )
  )
    return null;
  let n = sum(rows, (r) => r.g / r.mw);
  let lo = Infinity,
    hi = -Infinity;
  let terms = rows.map((r) => {
    lo = Math.min(lo, r.flash);
    hi = Math.max(hi, r.flash);
    return {
      x: r.g / r.mw / n,
      b: Math.log(760 / r.vp) / (1 / 293.15 - 1 / (273.15 + r.bp)),
      f: 1 / (273.15 + r.flash),
    };
  });
  for (let i = 0; i < 65; i++) {
    let mid = (lo + hi) / 2;
    if (sum(terms, (t) => t.x * Math.exp(t.b * (t.f - 1 / (273.15 + mid)))) < 1)
      lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
const axes = [
  /citrus|lemon|柑|橘|柠檬/i,
  /pine|松木/i,
  /floral|rose|花|玫瑰/i,
  /wood|earth|木香|土木/i,
  /spic|辛/i,
  /fruit|果香/i,
  /sweet|甜/i,
  /mint|cool|凉|薄荷/i,
];
function formula({ amount, unit, rows, basis, precision, pieces, drop }) {
  check(Math.abs(sum(rows, (r) => r.percent) - 100) < 1e-7, "TOTAL");
  const active = rows.filter((r) => r.percent > 0),
    byMass = basis === "mass";
  let density = null;
  if (active.every((r) => r.density))
    density = byMass
      ? 100 / sum(active, (r) => r.percent / r.density)
      : sum(active, (r) => r.percent * r.density) / 100;
  let total = convert({
    amount,
    unit,
    to: byMass ? "g" : "mL",
    density,
    drop,
  }).amount;
  const parts = rows.map((r) => {
    let v = (total * r.percent) / 100;
    let g = byMass ? v : !v ? 0 : r.density ? v * r.density : null,
      mL = !byMass ? v : !v ? 0 : r.density ? v / r.density : null;
    let rounded =
      g == null ? null : Math.round(g / precision + 1e-10) * precision;
    return {
      ...r,
      g,
      mL,
      rounded,
      error: g == null ? null : rounded - g,
      cost: !v ? 0 : g != null && r.price != null ? r.price * g : null,
    };
  });
  let valid = parts.filter((r) => r.percent > 0);
  const aggregate = (k) =>
    valid.some((r) => r[k] == null) ? null : sum(valid, (r) => r[k]);
  let g = aggregate("g"),
    mL = aggregate("mL"),
    cost = aggregate("cost");
  let boiling = valid.some((r) => r.bp == null)
    ? null
    : valid.reduce(
        ([a, b], r) => [Math.min(a, r.bp), Math.max(b, r.high ?? r.bp)],
        [Infinity, -Infinity],
      );
  return {
    parts,
    density,
    g,
    mL,
    cost,
    perUnit: cost == null ? null : cost / pieces,
    perML: cost == null || !mL ? null : cost / mL,
    error: aggregate("error"),
    boiling,
    flashEstimate: flashEstimate(valid),
    aroma: axes.map((re) =>
      sum(valid, (r) => (re.test(r.odor || "") ? r.percent : 0)),
    ),
    aromaCoverage: sum(valid, (r) => (r.odor ? r.percent : 0)),
  };
}
function dose({ amount, unit, mode, value, pieces, density, strength }) {
  let kg = unit === "kg" ? amount : density ? amount * density : null;
  let L = unit === "L" ? amount : density ? amount / density : null;
  check(mode === "mg/serving" || (mode === "ppm" ? kg : L), "DENSITY");
  let activeMg = value * (mode === "ppm" ? kg : mode === "mg/L" ? L : pieces);
  let stockG = activeMg / 10 / strength;
  check(!kg || stockG <= kg * 1000 + 1e-9, "RATIO");
  return {
    activeMg,
    stockG,
    gPerL: L ? stockG / L : null,
    mgPerServing: activeMg / pieces,
    baseKg: kg == null ? null : kg - stockG / 1000,
  };
}
function coa({ text, unit }) {
  let rows = [],
    skipped = [];
  for (let line of text.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    let m = line
      .trim()
      .match(/^([^,;\t]+?)(?:\s*[,;\t]\s*|\s+)(\d*\.?\d+)\s*(%|mg\/g|ppm)?$/i);
    if (
      !m ||
      /[<>≤≥]/.test(m[1]) ||
      /\s\d+(?:\.\d+)?$/.test(m[1]) ||
      /^(total|合计|总计)/i.test(m[1])
    ) {
      skipped.push(line);
      continue;
    }
    let name = m[1].trim(),
      percent =
        Number(m[2]) /
        { "%": 1, "mg/g": 10, ppm: 10000 }[(m[3] || unit).toLowerCase()];
    let match = library.find((r) =>
      [r.name.toLowerCase(), r.zh, r.cas].includes(name.toLowerCase()),
    );
    rows.push({ ...match, name: match?.name || name, percent });
  }
  check(rows.length, "COA");
  return { rows, skipped, total: sum(rows, (r) => r.percent) };
}
const funcs = {
  convert,
  batch: (p) => split(p, false),
  reverse: (p) => split(p, true),
  adjust,
  normalize,
  formula,
  dose,
  servings: ({ each, pieces, unit }) => ({ amount: each * pieces, unit }),
  lookup: ({ query }) =>
    library.filter((r) =>
      [r.name, r.zh, r.cas, r.odor, r.scent]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
    ),
  coa,
};
export function run(tool, params) {
  check(Object.hasOwn(schemas, tool), "TOOL");
  let parsed = schemas[tool].safeParse(params);
  check(parsed.success, "INPUT");
  const result = funcs[tool](parsed.data);
  JSON.stringify(result, (_, x) => {
    check(typeof x !== "number" || Number.isFinite(x), "OVERFLOW");
    return x;
  });
  return result;
}
