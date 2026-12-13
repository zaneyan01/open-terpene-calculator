import React, { useState } from "react";
import { t, fmt, Field, Select, Metric, Advanced } from "./ui";
import { run } from "../engine/index.js";
import {
  Grid,
  Issue,
  attempt,
  Numeric,
  pair,
  Tabs,
  card,
  useRecord,
  columns,
} from "./common";
export function Equations() {
  const [tab, T] = useState(0),
    [d, S] = useRecord("math", {
      total: 100,
      percent: 5,
      amount: 10,
      nominal: 100,
      actual: 95,
      initial: 100,
      lots: [
        { amount: 100, percent: 5 },
        { amount: 50, percent: 10 },
      ],
      stages: [
        { amount: 100, percent: 10 },
        { amount: 100, percent: 1 },
      ],
    });
  let tool = ["solve", "purity", "dilution", "merge", "temperature"][tab],
    list = tab === 2 ? "stages" : "lots",
    r = attempt(tool, { ...d, total: tab === 1 ? d.final : d.total });
  const names = t(
    [
      "Any two values",
      "Purity",
      "Serial dilution",
      "Merge batches",
      "Temperature",
    ],
    ["任意两项反算", "纯度修正", "多级稀释", "合并批次", "温度修正"],
  );
  const specs = [
    [
      ["total", "Final amount", "最终总量"],
      ["active", "Component", "组分量"],
      ["base", "Base", "基底量"],
      ["percent", "Component %", "组分 %"],
    ],
    [
      ["amount", "Planned g", "原计划 g"],
      ["nominal", "Nominal %", "标称纯度 %"],
      ["actual", "Actual %", "实测纯度 %"],
      ["final", "Final g (optional)", "最终 g（选填）"],
    ],
    [["initial", "Initial stock %", "原液质量 %"]],
    [],
    [
      ["t1", "Temperature A °C", "温度 A °C", { min: -273.15 }],
      ["density", "Density A g/mL", "密度 A g/mL"],
      ["t2", "Temperature B °C", "温度 B °C", { min: -273.15 }],
      ["density2", "Density B g/mL", "密度 B g/mL"],
      ["target", "Target °C", "目标温度 °C", { min: -273.15 }],
    ],
  ];
  let result = [
    ["total", "Final", "最终总量"],
    ["mass", "Total g", "总质量 g"],
    ["active", "Component", "组分量"],
    ["base", "Base", "基底量"],
    ["percent", "Fraction %", "比例 %"],
    ["corrected", "Corrected g", "修正后 g"],
    ["balance", "Balance g", "剩余 g"],
    ["density", "Density g/mL", "密度 g/mL"],
  ];
  return (
    <div className="stack">
      <Tabs names={names} index={tab} set={T} />
      <div className="duo">
        {card(
          names[tab],
          <>
            <small>
              {t(
                [
                  "Keep all quantities in the same unit. Clear the values to solve for.",
                  "Use mass fractions and the same active ingredient.",
                  "Each stage draws from the previous stage.",
                  "Enter measured masses and mass percentages.",
                  "Interpolate between two measurements of the same material.",
                ][tab],
                [
                  "请将待求值留空。所有用量采用同一单位。",
                  "以同一有效成分的质量比例计算。",
                  "下一级取用上一级制剂，自动核对余量。",
                  "输入各批次实测质量和质量百分比。",
                  "同种原料两次实测值之间线性插值，不外推。",
                ][tab],
              )}
            </small>
            {specs[tab].map(([k, en, zh, props]) => (
              <Field key={k} {...pair(d, S)} l={t(en, zh)} k={k} {...props} />
            ))}
            {tab === 0 && (
              <button
                onClick={() =>
                  S({
                    ...d,
                    total: null,
                    active: null,
                    base: null,
                    percent: null,
                  })
                }
              >
                {t("Clear four values", "清空四项")}
              </button>
            )}
            {(tab === 2 || tab === 3) && (
              <>
                {d[list].map((row, i) => (
                  <div className="flex stage" key={i}>
                    <strong>{i + 1}</strong>
                    {["amount", "percent"].map((k) => (
                      <Field
                        d={row}
                        k={k}
                        key={k}
                        l={k === "percent" ? "%" : "g"}
                        set={(p) =>
                          S({
                            ...d,
                            [list]: d[list].map((x, j) =>
                              i === j ? { ...x, ...p } : x,
                            ),
                          })
                        }
                      />
                    ))}
                    <button
                      disabled={d[list].length === 1}
                      aria-label={t("Remove", "移除")}
                      onClick={() =>
                        S({ ...d, [list]: d[list].filter((_, j) => i !== j) })
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  onClick={() =>
                    S({
                      ...d,
                      [list]: [...d[list], { amount: null, percent: null }],
                    })
                  }
                >
                  + {tab === 2 ? t("Stage", "稀释阶段") : t("Batch", "批次")}
                </button>
              </>
            )}
          </>,
        )}
        {card(
          t("Calculation", "计算结果"),
          r.issue ? (
            <Issue code={r.issue} />
          ) : tab === 2 ? (
            <Grid
              cols={t(
                ["Stage", "Stock g", "Base g", "Final g", "%"],
                ["级数", "取液 g", "基底 g", "合计 g", "%"],
              )}
              rows={r.map((x, i) => [
                i + 1,
                x.stock,
                x.base,
                x.amount,
                x.percent,
              ])}
            />
          ) : (
            result
              .filter(([k]) => r[k] != null)
              .map(([k, en, zh]) => <Metric key={k} l={t(en, zh)} v={r[k]} />)
          ),
        )}
      </div>
    </div>
  );
}
const scenes = [
  ["Food", "食品", "g", "Serving mass", "每份质量"],
  ["Drinks", "饮料", "mL", "Bottle volume", "每瓶容量"],
  ["Beer", "啤酒", "mL", "Bottle volume", "每瓶容量"],
  ["Spray", "喷雾", "mL", "Bottle volume", "每瓶容量"],
  ["Cosmetics", "化妆品", "g", "Fill", "每件净含量"],
  ["Candle", "蜡烛", "g", "Finished mass", "成品质量"],
  ["Diffuser", "扩香", "mL", "Bottle volume", "每瓶容量"],
  ["Flower", "预卷与花", "g", "Final weight", "成品单重"],
  ["Cartridge", "烟弹", "mL", "Fill", "单件容量"],
  ["Perfume & room scent", "香水与室内香氛", "mL", "Fill", "每瓶净含量"],
  ["Essential oils", "精油混合", "mL", "Fill", "每瓶净含量"],
  ["Car & fragrance cards", "车载与香片", "g", "Uptake", "单片吸附量"],
  ["Beads", "爆珠", "mg", "Fill per bead", "单粒填充量"],
  ["Scented paper", "香味纸张", "g", "Uptake per sheet", "单张吸附量"],
  ["Cleaning", "日化清洁", "mL", "Pack volume", "单件净含量"],
  [
    "Pet product records",
    "宠物用品资料",
    "g",
    "Documented mass",
    "资料记录质量",
  ],
];
export function Applications({ custom }) {
  const [s, I] = useState(0),
    [all, A] = useRecord("apps", {});
  const d = all[s] || { units: 1, each: 1, stock: 100, loss: 0, percent: null },
    S = (x) => A({ ...all, [s]: x }),
    p = pair(d, S);
  let [en, zh, u, a, b] = scenes[s],
    liquid = u === "mL",
    beer = s === 2;
  let rate =
    s === 3
      ? t("mL / spray", "每次喷出 mL")
      : s === 6
        ? t("mL / day", "每日消耗 mL")
        : null;
  const r = attempt("application", {
    ...d,
    baseRatio: !!d.baseRatio,
    capacity: beer && d.barrel != null ? d.barrel * 117347.765304 : d.capacity,
  });
  return (
    <div className="stack">
      <Select
        k="index"
        d={{ index: s }}
        set={(x) => I(Number(x.index))}
        opts={scenes.map(([e, z], i) => [i, t(e, z)])}
        l={t("Application", "应用场景")}
      />
      {s === 15 ? (
        card(
          t(en, zh),
          <>
            <small>
              {t(
                "Keep source references only. No suitability or dosing conclusions.",
                "仅供独立记录原料资料，不推断适用性或用量。",
              )}
            </small>
            {[
              ["material", "Material / CAS", "原料 / CAS"],
              ["supplier", "Supplier & lot", "供应商与批号"],
              ["source", "Reference / SDS", "来源 / SDS"],
              ["notes", "Review notes", "复核记录"],
            ].map(([k, e, z]) => (
              <Field key={k} txt k={k} {...p} l={t(e, z)} />
            ))}
            <button
              onClick={() =>
                S({
                  ...d,
                  entries: [
                    ...(d.entries || []),
                    [d.material, d.supplier, d.source, d.notes],
                  ],
                })
              }
              disabled={!d.material}
            >
              {t("Add record", "添加记录")}
            </button>
            <Grid
              cols={t(
                ["Material", "Supplier", "Source", "Notes"],
                ["原料", "供应商", "来源", "备注"],
              )}
              rows={d.entries || []}
            />
          </>,
        )
      ) : (
        <div className="duo">
          {card(
            t(en, zh),
            <>
              <Field {...p} k="units" l={t("Count", "数量")} />
              <Field {...p} k="each" l={t(a, b) + " · " + u} />
              {s === 5 && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={!!d.baseRatio}
                    onChange={(e) => p.set({ baseRatio: e.target.checked })}
                  />
                  {t("Ratio relative to wax mass", "比例以蜡重为基准")}
                </label>
              )}
              <Field
                {...p}
                k="percent"
                l={
                  d.baseRatio
                    ? t("% of wax", "占蜡重 %")
                    : liquid
                      ? t("Volume %", "体积 %")
                      : t("Mass %", "质量 %")
                }
              />
              <Field
                {...p}
                k="stock"
                l={
                  liquid
                    ? t("Stock % v/v", "原液体积 %")
                    : t("Stock % w/w", "原液质量 %")
                }
              />
              <Field {...p} k="loss" l={t("Measured loss %", "实测损耗 %")} />
              {liquid && (
                <Field {...p} k="density" l={t("Final g/mL", "成品 g/mL")} />
              )}
              {rate && <Field {...p} k="rate" l={rate} />}
              <Field
                {...p}
                k={beer ? "barrel" : "capacity"}
                l={
                  beer
                    ? t("Tank size · US bbl", "罐容 · 美制啤酒桶")
                    : t("Container capacity", "容器容量") + " · " + u
                }
              />
              {(s === 0 || s === 7) && (
                <Field
                  {...p}
                  k="before"
                  l={t("Measured start g", "生产前实测 g")}
                />
              )}
              {s === 8 && (
                <Field
                  {...p}
                  k="pack"
                  l={t("Packaging / unit", "每件包装费")}
                />
              )}
              <small>
                {t(
                  "Assumes proportionate loss. No suggested dose. Use formulas for ingredient limits and lots.",
                  "按各组分同比例损耗估算。比例自行填写，组分限值和批次在配方工作区核对。",
                )}
              </small>
            </>,
          )}
          {card(
            t("Run size", "生产用量"),
            r.issue ? (
              <Issue code={r.issue} />
            ) : (
              <>
                {[
                  [r.net, "Finished", "净量"],
                  [r.gross, "Before losses", "投料量"],
                  [r.gross - r.net, "Loss", "损耗"],
                  [r.dose, "Stock", "原液"],
                  [r.base, "Base", "基底"],
                  [r.perUnit, "Active per unit", "单件有效量"],
                ].map(([v, e, z]) => (
                  <Metric key={e} l={t(e, z)} v={v} unit={u} />
                ))}
                {r.grams != null && (
                  <Metric l={t("Net mass", "成品质量")} v={r.grams} unit="g" />
                )}
                {r.uses != null && (
                  <Metric
                    l={
                      s === 3
                        ? t("Sprays per bottle", "每瓶喷次")
                        : t("Days per bottle", "每瓶使用天数")
                    }
                    v={s === 3 ? Math.floor(r.uses) : r.uses}
                  />
                )}
                {r.containers != null && (
                  <Metric
                    l={t("Containers needed", "所需容器")}
                    v={r.containers}
                  />
                )}
                {beer && <Metric l="US bbl" v={r.net / 117347.765304} />}
                {d.before && (
                  <Metric
                    l={t("Mass change", "质量变化")}
                    v={r.net - d.before}
                    unit="g"
                  />
                )}
                {d.pack != null && (
                  <Metric
                    l={t("Packaging cost", "包装成本")}
                    v={d.units * d.pack}
                  />
                )}
              </>
            ),
          )}
        </div>
      )}
    </div>
  );
}
