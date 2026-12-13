import React, { useState } from "react";
import { t, fmt, Field, Select, Metric, title } from "./ui";
import { run } from "../engine/index.js";
import Papa from "papaparse";
export const uid = () => crypto.randomUUID();
export function useRecord(key, init) {
  const [data, D] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ot3-" + key)) ?? init;
    } catch {
      return init;
    }
  });
  return [
    data,
    (x) => {
      try {
        if (key === "stock") {
          const saved = localStorage.getItem("ot3-" + key);
          if (saved && saved !== JSON.stringify(data)) {
            D(JSON.parse(saved));
            alert(
              t(
                "Another tab changed stock. Recheck the refreshed ledger.",
                "其他窗口已修改库存，台账已刷新，请复核后重试。",
              ),
            );
            return false;
          }
        }
        localStorage.setItem("ot3-" + key, JSON.stringify(x));
        D(x);
        return true;
      } catch {
        alert(
          t(
            "Local storage is full. Export a backup.",
            "本地存储不足，请导出备份。",
          ),
        );
        return false;
      }
    },
  ];
}
export const pair = (d, S) => ({ d, set: (p) => S({ ...d, ...p }) });
export function saveFile(n, data, type = "application/json") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [typeof data === "string" ? data : JSON.stringify(data, null, 2)],
      { type },
    ),
  );
  a.download = n;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export const csv = (n, rows) =>
  saveFile(
    n + ".csv",
    "\uFEFF" + Papa.unparse(rows, { escapeFormulae: true }),
    "text/csv",
  );
export const attempt = (tool, data) => {
  try {
    return run(tool, data);
  } catch (e) {
    return { issue: e.message };
  }
};
export function Issue({ code }) {
  if (!code) return null;
  const msg = {
    UNDER: ["Enter two independent values.", "请填两个独立的已知量。"],
    CONFLICT: ["These inputs conflict.", "输入条件相互矛盾。"],
    REFERENCE: ["Referenced formula missing.", "引用的配方不存在。"],
    DUPLICATE: [
      "Consolidate repeated identities first.",
      "请先合并重复原料或名称。",
    ],
    TOTAL: ["Percentages must add up to 100%.", "比例合计需为 100%。"],
    DENSITY: ["Enter the missing densities.", "请补齐所需密度。"],
    RATIO: [
      "Check active fraction and available stock.",
      "请检查浓度、总量及上一步余量。",
    ],
    PRICE: ["Fill in every price per gram.", "请补齐每克单价。"],
    STOCK: [
      "Provide stock in grams for each ingredient.",
      "请填写各项库存克数。",
    ],
    INFEASIBLE: [
      "No feasible solution. Check budget, bounds, stock and locks.",
      "暂无可行解，请检查预算、上下限、库存与锁定行。",
    ],
    RANGE: [
      "Use two distinct temperatures and stay within range.",
      "两个温度须不同，目标须在测量范围内。",
    ],
  };
  return (
    <small className="hint">
      {t(
        ...(msg[code] || [
          "Check units and required numbers.",
          "请检查单位和必填数值。",
        ]),
      )}
    </small>
  );
}
export function Grid({ cols, rows, caption }) {
  return (
    <div className="scroll" tabIndex={0}>
      <table className="data">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {cols.map((x, i) => (
              <th key={i}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((x, j) => (
                <td key={j}>{typeof x === "number" ? fmt(x) : (x ?? "—")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export const card = (name, children) => (
  <article className="glass stack">
    <h2>{name}</h2>
    {children}
  </article>
);
export function Tabs({ names, index, set }) {
  return (
    <div className="toolbar chips">
      {names.map((x, i) => (
        <button key={i} aria-pressed={index === i} onClick={() => set(i)}>
          {x}
        </button>
      ))}
    </div>
  );
}
export function Numeric({ d, S, items }) {
  return (
    <div className="grid">
      {items.map(([k, en, zh, props]) => (
        <Field key={k} {...pair(d, S)} k={k} l={t(en, zh)} {...props} />
      ))}
    </div>
  );
}
export const identity = (x) => x.cas?.trim() || x.name.trim().toLowerCase();
export const val = (x, n = 5) => (x == null ? "—" : fmt(x, n));
export function localDate() {
  return new Date().toLocaleDateString("sv-SE");
}
export function downloadLink(name, data) {
  return (
    <button onClick={() => saveFile(name + ".json", data)}>
      {t("Export", "导出")} JSON
    </button>
  );
}
export function columns(items) {
  return items.map((x) => t(...x));
}
