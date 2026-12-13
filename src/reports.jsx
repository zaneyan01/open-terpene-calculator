import React, { useState } from "react";
import { Field, Select, Advanced, t, fmt } from "./ui";
import {
  Grid,
  card,
  attempt,
  pair,
  uid,
  saveFile,
  identity,
  useRecord,
  csv,
} from "./common";
import { switchRows, run, library } from "../engine/index";
import { leaves } from "./research";
import { defaults } from "./state";
import { extract } from "./extract";
export function Reports({ doc, load, notify }) {
  const [reports, S] = useRecord("reports", []),
    [d, D] = useState({ unit: "%", lang: "eng", text: "", name: "" }),
    [status, P] = useState(""),
    [q, Q] = useState(""),
    [err, E] = useState(""),
    [idx, I] = useState(0);
  const p = pair(d, D);
  const current = attempt("report", d);
  function ingest(items) {
    const ok = items
      .filter((x) => !x.error && x.text.trim())
      .map((x) => ({
        ...x,
        id: uid(),
        unit: d.unit,
        at: new Date().toISOString(),
      }));
    if (ok.length && S([...ok, ...reports])) I(0);
    E(
      items
        .filter((x) => x.error || !x.text.trim())
        .map((x) => x.name + " · " + (x.error || t("No text", "未识别文字")))
        .join(" / "),
    );
  }
  const list = reports.map((x) => ({ ...x, ...attempt("report", x) })),
    x = list[idx];
  let a;
  try {
    a = run("formula", doc);
  } catch {}
  const theory = new Map();
  let theoretical = [];
  if (a?.g)
    try {
      theoretical = leaves(switchRows(doc.rows, doc.basis, "mass"));
    } catch {}
  for (let y of theoretical) {
    theory.set(identity(y), (theory.get(identity(y)) || 0) + y.percent);
  }
  const all = [
    ...new Map(
      list.flatMap((e) => (e.rows || []).map((r) => [identity(r), r.name])),
    ),
  ];
  function reading(e, id) {
    const rs = e.rows?.filter((x) => identity(x) === id);
    return rs?.length === 1
      ? (rs[0].percent ?? rs[0].qualifier)
      : rs?.length
        ? t("Duplicate", "重复")
        : null;
  }
  const pick = all.find(([id]) => id === q) || all[0];
  const series = pick ? list.map((e) => reading(e, pick[0])).reverse() : [];
  let max = Math.max(1e-8, ...series.filter((v) => typeof v === "number"));
  function open(x) {
    if (
      !x.rows?.length ||
      x.duplicate ||
      x.qualified ||
      x.quantified > 100.000001 ||
      x.rows.some((a) => a.percent > 100) ||
      !confirm(
        t(
          "Replace editor draft with the reviewed rows? No normalization will be performed.",
          "用已核对的明细替换编辑器草稿？不进行归一化。",
        ),
      )
    )
      return;
    load({
      ...defaults,
      unit: "g",
      basis: "mass",
      page: 1,
      name: x.name,
      rows: x.rows.map((r) => ({
        ...library.find((y) => y.name === r.name),
        name: r.name,
        percent: r.percent,
      })),
    });
  }
  return (
    <div className="stack">
      {card(
        t("Read certificates of analysis", "检测报告识别"),
        <>
          <small>
            {t(
              "Local extraction. Check every unit, qualifier and row before use. For complex reports, edit the extracted text down to two columns first. No automatic normalization.",
              "在本机识别。请逐行复核单位与限定符。复杂版式可先将识别文本整理为名称、结果两列。不会自动归一化。",
            )}
          </small>
          <div className="grid">
            <Select
              {...p}
              k="unit"
              opts={["%", "mg/g", "mg/kg", "ppm"]}
              l={t("Unmarked values", "无单位数值")}
            />
            <Select
              {...p}
              k="lang"
              opts={[
                ["eng", "English"],
                ["eng+chi_sim", "中文 + English"],
              ]}
              l="OCR"
            />
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={!!d.force}
              onChange={(e) => p.set({ force: e.target.checked })}
            />
            {t("Force OCR on every PDF page", "所有 PDF 页强制图片识别")}
          </label>
          <input
            aria-label={t("Select files", "选择文件")}
            type="file"
            multiple
            accept=".pdf,image/png,image/jpeg,image/webp,.csv,.txt,.tsv"
            disabled={!!status}
            onChange={async (e) => {
              const files = [...e.target.files];
              e.target.value = "";
              P("…");
              try {
                ingest(await extract(files, d.lang, d.force, P));
              } catch (e) {
                E(e.message);
              } finally {
                P("");
              }
            }}
          />
          <small role="status">
            {status ||
              t(
                "PDF, images, CSV, TXT · multiple files · 40 MB each",
                "PDF、图片、CSV、TXT · 支持多选 · 单文件 40 MB",
              )}
          </small>
          {err && <p role="alert">{err}</p>}
          <Field
            {...p}
            k="name"
            l={t("Report / supplier / lot", "报告名、供应商或批次")}
            txt
          />
          <textarea
            placeholder={"Myrcene 20 mg/g\nD-Limonene 30 mg/kg\nLinalool <LOQ"}
            aria-label="COA"
            value={d.text}
            onChange={(e) => p.set({ text: e.target.value })}
          />
          <button
            className="primary"
            disabled={!current.rows?.length}
            onClick={() => {
              ingest([
                { name: d.name || "COA " + (reports.length + 1), text: d.text },
              ]);
              p.set({ text: "", name: "" });
            }}
          >
            {t("Save as new report", "存为新报告")}
          </button>
        </>,
      )}
      {x &&
        card(
          t("Review results", "核对检测结果"),
          <>
            <Select
              d={{ idx }}
              k="idx"
              set={(v) => I(+v.idx)}
              opts={list.map((r, i) => [i, r.name + " · " + r.at.slice(0, 10)])}
              l={t("Report", "报告")}
            />
            <div className="toolbar">
              <button
                onClick={() =>
                  D({ ...d, text: x.text, name: x.name, unit: x.unit })
                }
              >
                {t("Copy source text to editor", "复制原文到上方修订")}
              </button>
              <button
                onClick={() => {
                  if (
                    confirm(
                      t("Remove this local record?", "删除这份本地报告？"),
                    )
                  ) {
                    S(reports.filter((y) => y.id !== x.id));
                    I(0);
                  }
                }}
              >
                {t("Remove", "移除")}
              </button>
              <button onClick={() => saveFile("reports.json", list)}>
                JSON
              </button>
              <button
                onClick={() => csv("results", x.rows)}
                disabled={!x.rows?.length}
              >
                CSV
              </button>
            </div>
            <div className="grid">
              {[
                [x.quantified, "Quantified %", "已定量 %"],
                [x.unaccounted, "Unaccounted %", "未计入 %"],
                [x.unknown, "Identity unmatched", "身份未匹配"],
                [x.qualified, "Qualified results", "含限定符"],
              ].map(([v, e, z]) => (
                <MetricLine key={e} name={t(e, z)} value={v} />
              ))}
            </div>
            <small>
              {t(
                "An asterisk means the default unit was assumed. Remainder can contain non-detects, unmeasured or skipped material. Negative remainder or duplicates require review.",
                "星号表示采用默认单位。未计入部分可能包含未检出、未测或跳过项。负余量或重复项必须复核。",
              )}
            </small>
            {x.duplicate && (
              <p role="alert">{t("Repeated identity", "存在重复组分")}</p>
            )}
            <Grid
              cols={t(
                [
                  "Input",
                  "Identity",
                  "CAS",
                  "Unit",
                  "Mass %",
                  "Editor %",
                  "Δ pp",
                ],
                [
                  "原文",
                  "归一名称",
                  "CAS",
                  "单位",
                  "实测 %",
                  "编辑器 %",
                  "差值 pp",
                ],
              )}
              rows={x.rows.map((v) => {
                let f = theory.get(identity(v));
                return [
                  v.raw,
                  v.name,
                  v.cas,
                  v.unit + (v.assumedUnit ? " *" : ""),
                  v.percent ?? v.qualifier,
                  f,
                  v.percent != null && f != null ? v.percent - f : null,
                ];
              })}
            />
            <small>
              {t("Skipped", "跳过项")} · {x.skipped.join(" / ") || "0"}
            </small>
            <button
              disabled={
                !x.rows.length ||
                x.duplicate ||
                !!x.qualified ||
                x.quantified > 100.000001
              }
              onClick={() => open(x)}
            >
              {t("Use reviewed rows in formula", "将已核对明细载入配方")}
            </button>
          </>,
        )}
      {pick &&
        list.length > 1 &&
        card(
          t("Batch trend · mass %", "批次趋势 · 质量 %"),
          <>
            <Select
              k="key"
              d={{ key: pick[0] }}
              set={(x) => Q(x.key)}
              opts={all}
              l={t("Analyte", "检测项")}
            />
            <small>
              {t(
                "Import order, oldest first. Gaps are not zero.",
                "按导入次序从早到晚，空缺不作零处理。",
              )}
            </small>
            <div className="scroll">
              <div className="trend">
                {series.map((v, i) => (
                  <div key={i}>
                    <strong>
                      {typeof v === "number" ? fmt(v) : (v ?? "—")}
                    </strong>
                    <i
                      style={{
                        height: typeof v === "number" ? (v / max) * 130 : 0,
                      }}
                    />
                    <small>{list[list.length - i - 1].name}</small>
                  </div>
                ))}
              </div>
            </div>
            <Grid
              cols={["", ...list.map((e) => e.name)]}
              rows={all.map(([id, n]) => [
                n,
                ...list.map((e) => reading(e, id)),
              ])}
            />
          </>,
        )}
    </div>
  );
}
function MetricLine({ name, value }) {
  return (
    <div className="metric">
      {name}
      <b>{fmt(value)}</b>
    </div>
  );
}
