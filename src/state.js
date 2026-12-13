import { z } from "zod";
import LZ from "lz-string";
import Papa from "papaparse";
import { schemas, run, isMass } from "../engine/index.js";
export const names = [
  "terpene",
  "blend",
  "flavor",
  "sweetener",
  "coolant",
  "carrier",
  "extract",
  "emulsifier",
  "custom",
];
export const cases = [
  "cartridge",
  "flower",
  "food",
  "drink",
  "beer",
  "spray",
  "cosmetics",
  "candle",
];
export const defaults = {
  page: 0,
  mode: "batch",
  scene: "",
  amount: 100,
  unit: "mL",
  target: 5,
  current: 0,
  diluent: 0,
  repeat: 1,
  drop: null,
  to: "g",
  density: null,
  baseD: null,
  terpD: null,
  dilD: null,
  precision: 0.01,
  each: 1,
  pieces: 1,
  strength: 100,
  doseMode: "ppm",
  doseValue: null,
  kind: "",
  name: "",
  notes: "",
  lot: "",
  date: new Date().toLocaleDateString("sv-SE"),
  basis: "volume",
  rows: [],
  currency: "USD",
};
const shape = Object.fromEntries(
  Object.entries(defaults).map(([k, v]) => [
    k,
    typeof v === "string" ? z.string() : z.number().nullable(),
  ]),
);
const model = z.object({
  ...shape,
  page: z.number().int().min(0).max(1),
  mode: z.enum(["batch", "reverse", "adjust", "convert"]),
  scene: z.enum(["", ...cases]),
  unit: schemas.convert.shape.unit,
  to: schemas.convert.shape.to,
  basis: schemas.formula.shape.basis,
  rows: z.array(schemas.formula.shape.rows.element).default([]),
});
export const safe = (doc) => {
  const result = model.parse(doc);
  if (result.page === 1 && !result.rows.length) throw Error("FILE");
  return result;
};
export const encode = (d) =>
  LZ.compressToEncodedURIComponent(JSON.stringify(d));
export function decode() {
  if (location.hash.length > 32000) throw Error("FILE");
  return safe(
    JSON.parse(LZ.decompressFromEncodedURIComponent(location.hash.slice(3))),
  );
}
export function exportData(d, csv) {
  let text = JSON.stringify(d, null, 2);
  if (csv) {
    const { rows, ...settings } = d;
    const flat = rows.map((r) => ({
      name: r.name,
      percent: r.percent,
      density: r.density,
      price: r.price,
      category: r.category,
      cas: r.cas,
      locked: r.locked,
      details: JSON.stringify(r),
      settings: JSON.stringify(settings),
    }));
    text = "\uFEFF" + Papa.unparse(flat, { escapeFormulae: true });
  }
  const url = URL.createObjectURL(
      new Blob([text], {
        type: csv ? "text/csv;charset=utf-8" : "application/json",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = (d.name || "formula") + (csv ? ".csv" : ".json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function readData(str) {
  if (str.trim().startsWith("{")) return safe(JSON.parse(str));
  const res = Papa.parse(str.trim(), { header: true, skipEmptyLines: true });
  if (res.errors.length || !res.data.length) throw Error("FILE");
  let rows = res.data.map((r) => {
    let info = r.details ? JSON.parse(r.details) : {};
    return {
      ...info,
      name: r.name === "'" + info.name ? info.name : r.name,
      percent: r.percent === "" ? null : Number(r.percent),
      density: r.density ? Number(r.density) : null,
      price: r.price ? Number(r.price) : null,
      category: r.category || "custom",
      cas: r.cas || "",
      locked: r.locked === "true",
    };
  });
  return safe({
    ...defaults,
    ...JSON.parse(res.data[0].settings || "{}"),
    page: 1,
    rows,
  });
}
export function calc(d) {
  try {
    let { mode, unit, amount, scene, pieces, each } = d;
    if (d.page === 1) return run("formula", d);
    if (["food", "drink", "beer"].includes(scene)) {
      let baseUnit = isMass(unit) ? "kg" : "L";
      let v = run("convert", { amount, unit, to: baseUnit, drop: d.drop });
      return {
        ...run("dose", {
          ...v,
          mode: d.doseMode,
          value: d.doseValue,
          density: d.density,
          pieces,
          strength: d.strength,
        }),
        dose: true,
      };
    }
    if (scene) amount = run("servings", { unit, each, pieces }).amount;
    if (mode === "convert") return { ...run(mode, d), conversion: true };
    const r = run(mode, { ...d, amount });
    if (mode === "adjust") {
      const final = run("batch", { amount: r.total, unit, target: d.target });
      r.terpenes = final.terpenes;
      r.base = final.base;
    }
    let ratio = mode === "adjust" ? 0 : d.diluent;
    let rows = [
      ["terp", d.target, d.terpD],
      ["base", Math.max(0, 100 - d.target - ratio), d.baseD],
      ["dil", ratio, d.dilD],
    ]
      .filter((_, i) => i < 2 || ratio > 0)
      .map(([name, percent, density]) => ({ name, percent, density }));
    let f = run("formula", {
      ...d,
      amount: r.total,
      basis: isMass(unit) ? "mass" : "volume",
      rows,
    });
    return { ...r, ...f, rows };
  } catch (e) {
    return { issue: e.message };
  }
}
