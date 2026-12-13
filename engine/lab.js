import { z } from "zod";
import solver from "javascript-lp-solver";
import { library } from "./library.js";
const pos = z.number().positive(),
  n = z.number().nonnegative(),
  pct = n.max(100),
  text = z.string().trim().min(1),
  o = pos.nullish(),
  op = pct.nullish(),
  count = z.number().int().positive();
const item = z.object({
  name: text,
  cas: z.string().nullish(),
  percent: pct,
  price: n.nullish(),
  density: o,
  stock: n.nullish(),
  low: pct.default(0),
  highLimit: pct.default(100),
  locked: z.boolean().optional(),
  ban: z.boolean().optional(),
  uncertainty: n.nullish(),
  purity: pos.max(100).nullish(),
});
const basic = z.object({ amount: pos, percent: pct });
const nested = z.object({
  name: text,
  rows: z.array(item.extend({ ref: z.string().optional() })).min(1),
});
const minMax = z.object({
  name: text,
  low: pct.default(0),
  highLimit: pct.default(100),
});
export const labSchemas = {
  solve: z.object({
    total: o,
    base: n.nullish(),
    active: n.nullish(),
    percent: op,
  }),
  basis: z.object({
    basis: z.enum(["mass", "volume"]),
    amount: pos,
    rows: z.array(item).min(1),
  }),
  purity: z.object({
    nominal: pos.max(100),
    actual: pos.max(100),
    amount: pos,
    total: o,
  }),
  dilution: z.object({
    initial: pos.max(100),
    stages: z.array(z.object({ amount: pos, percent: pos.max(100) })).min(1),
  }),
  merge: z.object({ lots: z.array(basic).min(1) }),
  expand: z.object({ root: text, formulas: z.array(nested).min(1) }),
  compare: z.object({ formulas: z.array(nested).min(2) }),
  temperature: z.object({
    density: pos,
    t1: z.number(),
    density2: pos,
    t2: z.number(),
    target: z.number(),
  }),
  planning: z.object({
    rows: z.array(item).min(1),
    total: pos,
    loss: pct.lt(100).default(0),
    step: pos.default(0.01),
    relative: pos.max(100).default(1),
    pieces: count.default(1),
  }),
  optimize: z.object({
    rows: z.array(item).min(1).max(80),
    total: pos,
    budget: n.nullish(),
    goal: z.enum(["cost", "fewest", "stock"]).default("cost"),
    limitStock: z.boolean().default(false),
  }),
  costing: z.object({
    perG: n,
    orders: z
      .array(
        z.object({
          units: count,
          grams: pos,
          pack: n.default(0),
          fixed: n.default(0),
          loss: pct.lt(100).default(0),
        }),
      )
      .min(1),
  }),
  application: z.object({
    units: count,
    each: pos,
    percent: pct,
    loss: pct.lt(100).default(0),
    rate: o,
    capacity: o,
    density: o,
    stock: pos.max(100).default(100),
    baseRatio: z.boolean().default(false),
  }),
  report: z.object({
    text: text,
    unit: z.enum(["%", "mg/g", "mg/kg", "ppm"]).default("%"),
  }),
  audit: z.object({
    rows: z.array(item).min(1),
    limits: z.array(minMax).default([]),
  }),
  intent: z.object({ query: text }),
  documents: z.object({
    rows: z.array(item).min(1),
    total: pos,
    loss: pct.lt(100).default(0),
    lot: z.string().default(""),
  }),
};
export const labDesc = {
  solve:
    "Solve final = base + active and active = final × percent/100 using two or more known values in one unit.",
  basis:
    "Preserve physical composition. Input total in g for mass or mL for volume. Density in g/mL.",
  purity:
    "Correct a weighed nominal amount for actual purity, optionally hold total mass fixed.",
  dilution:
    "Mass-based serial dilution. Each stage uses stock from previous stage. Amount is desired total at that stage.",
  merge:
    "Combine batches with initial mass and mass percent. Use one mass unit.",
  expand:
    "Resolve a named acyclic graph of subformulas, merging identical CAS or exact names. Use one basis throughout.",
  compare:
    "Compare named compositions on the same basis, as percentage-point differences from first.",
  temperature:
    "Linearly interpolate density between two measured temperature points. No extrapolation.",
  planning:
    "Mass plan in grams. Includes yield, stock, minimum batch under rounding, and independent standard uncertainties in grams.",
  optimize:
    "Constrained mass percentages. Price per g, stock in g. Set low/highLimit, locks or bans, cost budget and stock limits.",
  costing:
    "Cost per order. Enter material price per g, packaging per unit, fixed costs per order and loss %.",
  application:
    "Units × individual size, active percentage, optional loss, usage rate, capacity, stock strength. Same units throughout. Density only for mL to g.",
  report:
    "Extract two-column mass-based data. Qualifiers and unrecognized lines are retained. Never infer missing values.",
  audit:
    "Review percentages, identities, missing inputs and user-supplied bounds. No safety judgment.",
  intent:
    "Suggest a tool from a Chinese or English prompt without executing it.",
  documents:
    "Produce CSV weighing and purchase lists. Mass percentages, total in grams, stock in grams.",
};
export const total = (a, f) => a.reduce((s, x) => s + f(x), 0);
const valid = (ok, e = "INPUT") => {
  if (!ok) throw Error(e);
};
const close = (a, b) =>
  Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
const composition = (a) =>
  valid(Math.abs(total(a, (x) => x.percent) - 100) < 1e-6, "TOTAL");
const key = (x) => x.cas?.trim() || x.name.trim().toLowerCase();
function solve({ total: t, base: b, active: a, percent: p }) {
  const f = p == null ? null : p / 100;
  if (t == null) {
    if (a != null && b != null) t = a + b;
    else if (a != null && f > 0) t = a / f;
    else if (b != null && f != null && f < 1) t = b / (1 - f);
  }
  valid(t > 0 && (a != null || b != null || f != null), "UNDER");
  a ??= b == null ? t * f : t - b;
  b ??= t - a;
  valid(
    a >= 0 && b >= 0 && close(t, a + b) && (f == null || close(a, t * f)),
    "CONFLICT",
  );
  return { total: t, base: b, active: a, percent: (100 * a) / t };
}
function basis({ basis, amount, rows }) {
  composition(rows);
  valid(
    rows.every((x) => !x.percent || x.density),
    "DENSITY",
  );
  const mass = basis === "mass";
  let parts = rows.map((x) => {
    const v = (amount * x.percent) / 100;
    return {
      ...x,
      g: mass ? v : v * (x.density || 1),
      mL: mass ? v / (x.density || 1) : v,
    };
  });
  let g = total(parts, (x) => x.g),
    mL = total(parts, (x) => x.mL);
  return {
    g,
    mL,
    density: g / mL,
    rows: parts.map((x) => ({
      ...x,
      mass: (100 * x.g) / g,
      volume: (100 * x.mL) / mL,
    })),
  };
}
function expand({ root, formulas }) {
  const map = new Map(formulas.map((f) => [f.name, f.rows])),
    out = new Map(),
    flows = [];
  valid(map.size === formulas.length, "DUPLICATE");
  function visit(name, scale, path) {
    valid(!path.includes(name) && path.length < 32, "CYCLE");
    let list = map.get(name);
    valid(list, "REFERENCE");
    composition(list);
    for (let x of list) {
      valid(++visits <= 20000, "SIZE");
      let percent = (scale * x.percent) / 100;
      if (x.ref) visit(x.ref, percent, [...path, name]);
      else {
        let id = key(x),
          old = out.get(id);
        out.set(id, {
          name: old?.name || x.name,
          cas: x.cas,
          percent: (old?.percent || 0) + percent,
        });
        flows.push({ path: [...path, name, x.name], percent });
      }
    }
  }
  let visits = 0;
  visit(root, 100, []);
  return { rows: [...out.values()], flows };
}
function compare({ formulas }) {
  const maps = formulas.map((f) => {
    let map = new Map();
    for (let r of f.rows) map.set(key(r), (map.get(key(r)) || 0) + r.percent);
    return map;
  });
  return [
    ...new Map(formulas.flatMap((f) => f.rows.map((r) => [key(r), r.name]))),
  ].map(([id, name]) => {
    const values = maps.map((m) => m.get(id) ?? 0);
    return { id, name, values, delta: values.map((v) => v - values[0]) };
  });
}
function planning({
  rows,
  total: target,
  loss = 0,
  step = 0.01,
  relative = 1,
  pieces = 1,
}) {
  composition(rows);
  let feed = target / (1 - loss / 100),
    minG = (step * 50) / relative;
  const a = rows.filter((r) => r.percent > 0);
  valid(new Set(a.map(key)).size === a.length, "DUPLICATE");
  const ks = a.map((x) => x.uncertainty ?? step / Math.sqrt(12));
  const variance = total(ks, (v) => v * v);
  const parts = a.map((x, i) => {
    let f = x.percent / 100,
      g = feed * f,
      rounded = Math.round(g / step + 1e-10) * step;
    let sigma =
      (Math.sqrt(
        (1 - f) ** 2 * ks[i] ** 2 + f * f * Math.max(0, variance - ks[i] ** 2),
      ) *
        100) /
      feed;
    return {
      ...x,
      g,
      rounded,
      delta: rounded - g,
      sigma,
      short: x.stock == null ? null : Math.max(0, g - x.stock),
      adequate: g >= minG,
    };
  });
  const max = a.some((x) => x.stock == null)
    ? null
    : Math.min(...a.map((x) => (100 * x.stock) / x.percent)) * (1 - loss / 100);
  return {
    parts,
    feed,
    lossG: feed - target,
    max,
    maxUnits: max == null ? null : Math.floor((max * pieces) / target + 1e-10),
    minG,
    minimum:
      Math.max(...a.map((x) => (100 * minG) / x.percent)) * (1 - loss / 100),
    sigmaG: Math.sqrt(variance),
  };
}
function optimize({ rows, total: grams, budget, goal, limitStock }) {
  valid(new Set(rows.map(key)).size === rows.length, "DUPLICATE");
  const priced = rows.every((r) => r.price != null);
  valid(priced || (goal !== "cost" && budget == null), "PRICE");
  valid(
    !(limitStock || goal === "stock") || rows.every((r) => r.stock != null),
    "STOCK",
  );
  const constraints = { sum: { equal: 100 } },
    variables = {},
    binaries = {};
  if (budget != null) constraints.money = { max: budget };
  rows.forEach((r, i) => {
    let min = r.low,
      max = Math.min(
        r.ban ? 0 : r.highLimit,
        limitStock ? (r.stock * 100) / grams : 100,
      );
    if (r.locked) {
      min = Math.max(min, r.percent);
      max = Math.min(max, r.percent);
    }
    valid(min <= max, "INFEASIBLE");
    constraints["b" + i] = { min, max };
    let x = (variables["x" + i] = {
      sum: 1,
      ["b" + i]: 1,
      target: goal === "cost" ? (r.price * grams) / 100 : 0,
      money: ((r.price || 0) * grams) / 100,
    });
    if (goal === "fewest") {
      constraints["z" + i] = { max: 0 };
      x["z" + i] = 1;
      variables["y" + i] = { target: 1, ["z" + i]: -100 };
      binaries["y" + i] = 1;
    }
    if (goal === "stock") {
      constraints["s" + i] = { max: 0 };
      constraints["u" + i] = { max: r.stock };
      x["s" + i] = -grams / 100;
      variables["y" + i] = { target: 1, ["s" + i]: 1, ["u" + i]: 1 };
    }
  });
  const sol = solver.Solve({
    optimize: "target",
    opType: goal === "stock" ? "max" : "min",
    constraints,
    variables,
    binaries,
    options: { timeout: 1000 },
  });
  valid(sol.feasible && sol.bounded !== false, "INFEASIBLE");
  const parts = rows.map((r, i) => ({
    ...r,
    percent: Math.max(0, sol["x" + i] || 0),
  }));
  composition(parts);
  let cost = priced
    ? total(parts, (x) => (x.percent * grams * x.price) / 100)
    : null;
  valid(
    (budget == null || cost <= budget + 1e-6) &&
      parts.every(
        (x) =>
          x.percent >= x.low - 1e-6 &&
          x.percent <= x.highLimit + 1e-6 &&
          (!x.ban || !x.percent) &&
          (!limitStock || (x.percent * grams) / 100 <= x.stock + 1e-6) &&
          (!x.locked ||
            close(x.percent, rows.find((y) => key(y) === key(x)).percent)),
      ),
    "INFEASIBLE",
  );
  return {
    parts,
    cost,
    used: parts.filter((x) => x.percent > 1e-7).length,
    stockUsed:
      goal === "stock"
        ? total(parts, (x) => Math.min(x.stock, (x.percent * grams) / 100))
        : null,
  };
}
const canonical = (s) =>
  s
    .toLowerCase()
    .replaceAll("α", "alpha")
    .replaceAll("β", "beta")
    .replaceAll("γ", "gamma")
    .replaceAll("−", "-")
    .replace(/[\s_]/g, "");
function identify(s) {
  const id = canonical(s);
  const exact = library.filter((x) =>
    [x.cas, x.name, x.zh].filter(Boolean).some((a) => canonical(a) === id),
  );
  const matches = exact.length
    ? exact
    : library.filter((x) => x.aliases?.some((a) => canonical(a) === id));
  return matches.length === 1 ? matches[0] : null;
}
function report({ text, unit }) {
  const rows = [],
    skipped = [];
  for (const raw of text.split(/\r?\n/)) {
    const s = raw.trim();
    if (!s) continue;
    let m = s.match(
      /^(.+?)(?:\s*[,;\t]\s*|\s+)(ND|N\.D\.|Not Detected|未检出|(?:[<≤>]\s*)?(?:LOD|LOQ|\d*\.?\d+))\s*(%|ppm|mg\s*\/\s*kg|mg\s*\/\s*g)?$/i,
    );
    if (
      !m ||
      /^(total|sum|合计|总计|总量)/i.test(s) ||
      /[,;\t]|\s[\d.]+$|[<>≤]$/.test(m[1])
    ) {
      skipped.push(s);
      continue;
    }
    const hit = identify(m[1]),
      u = m[3]?.toLowerCase().replaceAll(" ", "") || unit;
    const value = Number(m[2]),
      percent = Number.isFinite(value)
        ? value / { "%": 1, "mg/g": 10, "mg/kg": 10000, ppm: 10000 }[u]
        : null;
    rows.push({
      raw: s,
      name: hit?.name || m[1],
      cas: hit?.cas || null,
      source: hit?.source || null,
      percent,
      qualifier: percent == null ? m[2] : null,
      unit: u,
      assumedUnit: !m[3],
    });
  }
  const sum = total(rows, (x) => x.percent ?? 0);
  return {
    rows,
    skipped,
    quantified: sum,
    unaccounted: 100 - sum,
    unknown: rows.filter((x) => !x.source).length,
    qualified: rows.filter((x) => x.percent == null).length,
    duplicate: new Set(rows.map(key)).size !== rows.length,
  };
}
function audit({ rows, limits }) {
  const warnings = [];
  if (Math.abs(total(rows, (x) => x.percent) - 100) > 1e-6)
    warnings.push("TOTAL");
  if (new Set(rows.map(key)).size !== rows.length) warnings.push("DUPLICATE");
  for (let r of rows) if (!r.density) warnings.push("DENSITY " + r.name);
  for (let l of limits) {
    const match = rows.filter((x) => x.name === l.name || x.cas === l.name),
      value = total(match, (x) => x.percent);
    if (!match.length || value < l.low || value > l.highLimit)
      warnings.push("LIMIT " + l.name);
  }
  return { warnings, total: total(rows, (x) => x.percent) };
}
export const labTools = {
  solve,
  basis,
  expand,
  compare,
  planning,
  optimize,
  report,
  audit,
  purity: ({ amount, actual, nominal, total: t }) => {
    let corrected = (amount * nominal) / actual;
    valid(!t || (corrected <= t && amount <= t), "RATIO");
    return {
      corrected,
      active: (amount * nominal) / 100,
      balance: t ? t - corrected : null,
    };
  },
  dilution: ({ initial, stages }) =>
    stages.map(({ amount, percent }, i) => {
      let stock = (amount * percent) / (i ? stages[i - 1].percent : initial);
      valid(
        stock <= amount + 1e-9 && (!i || stock <= stages[i - 1].amount + 1e-9),
        "RATIO",
      );
      return { amount, percent, stock, base: amount - stock };
    }),
  merge: ({ lots }) => {
    let mass = total(lots, (x) => x.amount),
      active = total(lots, (x) => (x.amount * x.percent) / 100);
    return { mass, active, percent: (active * 100) / mass };
  },
  temperature: ({ density, t1, density2, t2, target }) => {
    valid(t1 !== t2 && (target - t1) * (target - t2) <= 0, "RANGE");
    return {
      density: density + ((density2 - density) * (target - t1)) / (t2 - t1),
    };
  },
  costing: ({ perG, orders }) =>
    orders.map(({ units, grams, loss, pack, fixed }) => {
      let material = (perG * units * grams) / (1 - loss / 100),
        cost = material + units * pack + fixed;
      return { units, grams, material, cost, perUnit: cost / units };
    }),
  application: ({
    units,
    each,
    percent,
    loss,
    rate,
    capacity,
    density,
    stock,
    baseRatio,
  }) => {
    let net = each * units,
      gross = net / (1 - loss / 100),
      active = (gross * percent) / (baseRatio ? 100 + percent : 100),
      dose = (active * 100) / stock;
    valid(dose <= gross + 1e-9, "RATIO");
    return {
      net,
      gross,
      active,
      dose,
      base: gross - dose,
      perUnit: (active * (1 - loss / 100)) / units,
      uses: rate ? each / rate : null,
      containers: capacity ? Math.ceil(net / capacity) : null,
      grams: density ? net * density : null,
    };
  },
  documents: (p) => {
    let { parts } = planning(p);
    const csv = (cols) =>
      [
        cols.join(","),
        ...parts.map((x) =>
          cols
            .map((k) => {
              let s = String(k === "lot" ? p.lot : (x[k] ?? ""));
              return (
                '"' +
                (/^[=+@\-\s]/.test(s) ? "'" : "") +
                s.replaceAll('"', '""') +
                '"'
              );
            })
            .join(","),
        ),
      ].join("\r\n");
    return {
      weighing: csv(["lot", "name", "g", "actual"]),
      purchase: csv(["lot", "name", "stock", "short"]),
      cost: csv(["name", "g", "price"]),
    };
  },
  intent: ({ query }) => ({
    tool:
      [
        ["report", /检测|报告|coa/i],
        ["optimize", /优化|最低|optimi|cheap/i],
        ["compare", /比较|差异|compar/i],
        ["audit", /审查|检查|audit|review/i],
        ["planning", /库存|损耗|stock|loss/i],
        ["adjust", /补救|加多|降至|adjust/i],
        ["reverse", /已有|反算|reverse/i],
        ["convert", /换算|convert/i],
        ["basis", /基准|basis/i],
        ["purity", /纯度|purity/i],
        ["expand", /拆解|expand/i],
        ["merge", /合并|merge/i],
        ["dose", /ppm|每份|mg\/l/i],
        ["lookup", /查询|cas|lookup/i],
        ["batch", /比例|合计|%|batch/i],
      ].find(([, re]) => re.test(query))?.[0] ?? null,
    requiresReview: true,
  }),
};
