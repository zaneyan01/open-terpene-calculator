import React, { useState } from "react";
import { t, title, Field, Select, Advanced, fmt, label } from "./ui";
import { saveFile, Grid, pair, useRecord } from "./common";
const props = {
  Density: "密度",
  "Refractive Index": "折射率",
  Solubility: "水溶性",
  "Vapor Pressure": "蒸气压",
  "Boiling Point": "沸点",
  "Flash Point": "闪点",
  "Odor Threshold": "气味阈值",
  Odor: "气味标签",
  "Stability/Shelf Life": "稳定性与保存",
};
export function Directory({ matches, add, custom, save, query }) {
  const [filters, F] = useState({ property: "", lo: null, hi: null }),
    [ids, Pick] = useState([]),
    [n, N] = useState(16);
  let { property, lo, hi } = filters;
  let found = matches.filter(
    (x) =>
      !property ||
      (x[property] != null &&
        x[property] >= (lo ?? -Infinity) &&
        x[property] <= (hi ?? Infinity)),
  );
  return (
    <>
      <Advanced name={t("Filter and compare", "物性筛选与对比")}>
        <Select
          {...pair(filters, F)}
          k="property"
          l={t("Property", "筛选字段")}
          opts={[
            ["", t("All", "全部")],
            ["mw", t("Molar mass", "摩尔质量")],
            ["density", t("Density", "密度")],
            ["flash", t("Flash point", "闪点")],
            ["bp", t("Normal boiling", "常压沸点")],
          ]}
        />
        <div className="grid">
          <Field
            {...pair(filters, F)}
            min={-273.15}
            k="lo"
            l={t("Minimum", "最小值")}
          />
          <Field
            {...pair(filters, F)}
            min={-273.15}
            k="hi"
            l={t("Maximum", "最大值")}
          />
        </div>
        <small>
          {t(
            "Range uses numerical reference fields only. Check grade, units and temperature.",
            "范围筛选只使用已结构化的数值，使用前核对规格、单位与温度。",
          )}
        </small>
      </Advanced>
      {ids.length > 0 && (
        <>
          <Grid
            cols={[
              "CAS",
              t("Name", "原料"),
              "g/mol",
              "g/mL",
              t("Boil °C", "沸点 °C"),
              t("Flash °C", "闪点 °C"),
              t("Odor", "气味"),
            ]}
            rows={ids.map((x) => [
              x.cas,
              title(x),
              x.mw,
              x.density,
              x.bp,
              x.flash,
              x.odor,
            ])}
          />
          <div className="toolbar">
            <button onClick={() => Pick([])}>
              {t("Clear comparison", "清除对比")}
            </button>
            <button onClick={() => saveFile("selection.json", ids)}>
              JSON
            </button>
          </div>
        </>
      )}
      <div className="flex">
        <b>
          {found.length} {t("matches", "条匹配记录")}
        </b>
        <button onClick={() => saveFile("materials.json", found)}>
          {t("Export", "下载结果")} JSON
        </button>
      </div>
      {found.slice(0, n).map((x, i) => (
        <div key={String(x.cid || x.name) + "-" + i} className="record">
          <div className="material">
            <label className="check">
              <input
                type="checkbox"
                aria-label={t("Compare ", "对比 ") + x.name}
                checked={ids.includes(x)}
                onChange={() =>
                  Pick(
                    ids.includes(x) ? ids.filter((y) => y !== x) : [...ids, x],
                  )
                }
              />
              <span>
                <strong>{title(x)}</strong>
                <small>
                  {x.cas || "—"} · {x.formula || label(x.category)}
                </small>
              </span>
            </label>
            <div>
              {t(x.odor, x.scent || x.odor) || "—"}
              <small>
                {t("Density", "密度")} {x.density ?? "—"}{" "}
                {x.temp ? "@ " + x.temp + "°C" : ""}
              </small>
            </div>
            <div>
              {t("Boil", "沸点")} {x.bp ?? "—"}
              {x.high && x.high !== x.bp ? "–" + x.high : ""}
              <small>
                {t("Flash", "闪点")} {x.flash ?? "—"}
              </small>
            </div>
            {x.source ? (
              <a href={x.source} rel="noreferrer" target="_blank">
                {t("Source", "来源")} ↗
              </a>
            ) : (
              <button
                onClick={() => {
                  save(custom.filter((y) => y !== x));
                  Pick(ids.filter((y) => y !== x));
                }}
              >
                {t("Delete", "删除")}
              </button>
            )}
            <button onClick={() => add(x)}>＋ {t("Add", "添加")}</button>
          </div>
          <details
            onToggle={(e) => {
              let el = e.currentTarget.querySelector("use");
              if (el && e.currentTarget.open)
                el.setAttribute("href", "./structures.svg#c" + x.cid);
            }}
          >
            <summary>
              {t("Record", "材料档案")} · {x.name}
            </summary>
            <div className="duo">
              <div>
                {x.cid && (
                  <svg
                    className="molecule"
                    role="img"
                    aria-label={x.name}
                    viewBox="0 0 300 190"
                  >
                    <use />
                  </svg>
                )}
                <p>
                  {x.formula} · {x.mw ?? "—"} g/mol
                </p>
                <small>{x.ikey}</small>
                <small>{x.aliases?.join(" · ")}</small>
                <small>{x.smiles}</small>
              </div>
              <div className="stack">
                {x.reference && (
                  <a href={x.reference} target="_blank" rel="noreferrer">
                    PubChem CID {x.cid} · {x.updated} ↗
                  </a>
                )}
                {x.bpSource && (
                  <a href={x.bpSource} target="_blank" rel="noreferrer">
                    NIST WebBook ↗
                  </a>
                )}
                <small>
                  {t(
                    "Reference entries, not lot measurements. Structure drawn from SMILES. Verify stereochemistry.",
                    "文献参考，非批次实测。结构图由 SMILES 绘制，请核对立体异构体。",
                  )}
                </small>
                {Object.entries(props).map(([k, z]) => (
                  <div key={k}>
                    <b>{t(k, z)}</b>
                    {x.properties?.[k]?.map(([value, source], i) => (
                      <small key={i}>
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href={
                            x.reference +
                            "#section=" +
                            encodeURIComponent(k.replaceAll(" ", "-"))
                          }
                        >
                          {source}
                        </a>{" "}
                        · {value}
                      </small>
                    )) || <small>—</small>}
                  </div>
                ))}
              </div>
            </div>
            <Annotations id={x.cid || x.name} />
          </details>
        </div>
      ))}
      {n < found.length && (
        <button onClick={() => N(n + 24)}>{t("Load more", "继续加载")}</button>
      )}
    </>
  );
}
function Annotations({ id }) {
  const [doc, S] = useRecord("notes-" + id, {});
  return (
    <Advanced
      name={t("Local evidence and sensory notes", "本地证据与感官记录")}
    >
      {[
        ["solvent", "Solvent / solubility", "溶剂与溶解性"],
        ["threshold", "Odor threshold / medium", "气味阈值与介质"],
        ["note", "Top, heart or base notes", "前调、中调、后调"],
        ["stability", "Light, temperature, oxidation", "光照、温度、氧化"],
        ["source", "Evidence, method & date", "来源、测定方法与日期"],
      ].map(([k, en, zh]) => (
        <Field txt key={k} {...pair(doc, S)} k={k} l={t(en, zh)} />
      ))}
      <button onClick={() => saveFile("notes.json", { id, ...doc })}>
        {t("Export local notes", "导出本地记录")}
      </button>
    </Advanced>
  );
}
