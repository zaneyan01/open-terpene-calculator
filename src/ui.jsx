import React from "react";
import { switchRows, run, units, isMass } from "../engine/index.js";
import {
  ChevronDown,
  Beer,
  GlassWater,
  Flame,
  Flower2,
  Utensils,
  SprayCan,
  Container,
  Leaf,
  ArrowRight,
  ChevronDownCircle,
  Minus,
  Plus,
} from "lucide-react";
import { cases } from "./state.js";
let chinese = false;
export function language(b) {
  chinese = b;
}
export const t = (en, zh) => (chinese ? zh : en);
export const title = (r) => (chinese && r.zh ? r.zh : r.name);
export const fmt = (v, n = 6) =>
  v == null
    ? "—"
    : Math.abs(v) < 1e-12
      ? "0"
      : Math.abs(v) < 10 ** -n
        ? Number(v.toPrecision(4)).toString()
        : Number(v.toFixed(n)).toLocaleString("en-US", {
            maximumFractionDigits: n,
          });
export const label = (k) =>
  ({
    terp: t("Terpenes", "萜烯"),
    base: t("Base", "基底"),
    dil: t("Diluent", "稀释剂"),
    batch: t("Batch", "正算"),
    reverse: t("Reverse", "反算"),
    adjust: t("Adjust", "补救"),
    convert: t("Convert", "换算"),
    cartridge: t("Vape", "烟弹"),
    flower: t("Flower", "预卷与花"),
    food: t("Food", "食品"),
    drink: t("Drinks", "饮料"),
    beer: t("Beer", "啤酒"),
    spray: t("Spray", "喷雾"),
    cosmetics: t("Cosmetics", "护肤"),
    candle: t("Candle", "香薰"),
    terpene: t("Terpene", "单体萜烯"),
    blend: t("Blend", "萜烯混合物"),
    flavor: t("Flavor", "香精"),
    sweetener: t("Sweetener", "甜味剂"),
    coolant: t("Coolant", "凉味剂"),
    carrier: t("Carrier", "载体 / 溶剂"),
    extract: t("Extract base", "提取物基底"),
    emulsifier: t("Emulsifier", "乳化剂"),
    custom: t("Custom", "自定义"),
    drop: t("drops", "滴"),
    "fl oz": "US fl oz",
    gal: "US gal",
    INPUT: t(
      "Enter valid amounts, percentages and whole counts.",
      "请填写有效的用量、比例及整数件数。",
    ),
    RATIO: t(
      "Impossible target. Check total fractions and stock strength.",
      "目标无法达到，请检查比例总和与制剂浓度。",
    ),
    DENSITY: t(
      "Enter density in g/mL to cross between mass and volume.",
      "跨质量和体积换算需填写密度（g/mL）。",
    ),
    DROP: t("Set the calibrated mL per drop.", "请填写实测每滴体积。"),
    TOTAL: t(
      "Total must be 100%. Normalize or edit the ratios.",
      "比例总和须为 100%，请归一化或修改。",
    ),
    LOCKED: t(
      "Unlock a row or reduce the locked total.",
      "请解锁一行或降低锁定比例。",
    ),
    COA: t("No numeric rows recognized.", "未找到有效数据行。"),
    OVERFLOW: t("Value too large.", "数值过大。"),
  })[k] || k;
export function Field({
  d,
  set,
  k,
  l,
  txt = false,
  extra,
  min = 0,
  max,
  step = "any",
  ...props
}) {
  return (
    <label className="field">
      <span>{l}</span>
      <span className="entry">
        <input
          type={txt ? "text" : "number"}
          aria-label={l}
          {...(txt ? {} : { min, max, step })}
          value={d[k] ?? ""}
          onChange={(e) =>
            set({
              [k]: txt
                ? e.target.value
                : e.target.value === ""
                  ? null
                  : Number(e.target.value),
            })
          }
          {...props}
        />
        {extra}
      </span>
    </label>
  );
}
export function Select({ d, set, k, opts, l, inline = false }) {
  const el = (
    <select
      aria-label={l}
      value={d[k] ?? ""}
      onChange={(e) =>
        set({
          [k]:
            typeof opts[0] === "number"
              ? Number(e.target.value)
              : e.target.value,
        })
      }
    >
      {opts.map((x) =>
        Array.isArray(x) ? (
          <option key={x[0]} value={x[0]}>
            {x[1]}
          </option>
        ) : (
          <option key={x} value={x}>
            {label(x)}
          </option>
        ),
      )}
    </select>
  );
  return inline ? (
    el
  ) : (
    <label className="field">
      <span>{l}</span>
      {el}
    </label>
  );
}
export function Advanced({ children, name }) {
  return (
    <details>
      <summary>
        <ChevronDown />
        {name || t("Advanced settings", "高级设置")}
      </summary>
      <div className="stack">{children}</div>
    </details>
  );
}
export function Metric({ l, v, unit = "" }) {
  return (
    <div className="metric">
      <span>{l}</span>
      <strong>
        {v != null && typeof v === "number" ? fmt(v) : (v ?? "—")}{" "}
        {v != null && unit}
      </strong>
    </div>
  );
}
export function Basis({ d, set, formula = false }) {
  let m = formula ? d.basis === "mass" : isMass(d.unit);
  function change(b) {
    if (b === m) return;
    if (formula) {
      if (!d.rows.length) {
        set({ basis: b ? "mass" : "volume" });
        return;
      }
      try {
        const basis = b ? "mass" : "volume";
        set({ basis, rows: switchRows(d.rows, d.basis, basis) });
      } catch {
        if (d.rows.some((x) => x.blendRows)) {
          alert(
            t(
              "Provide densities for all constituents of nested snapshots first.",
              "请先补齐嵌套快照内的所有组分密度。",
            ),
          );
          return;
        }
        if (
          confirm(
            t(
              "Cannot convert without complete densities and percentages. Reinterpret the numbers on the new basis instead?",
              "密度或比例不完整，不能等量互转。是否保留数字并按新基准重新解释？",
            ),
          )
        )
          set({ basis: b ? "mass" : "volume" });
      }
      return;
    }
    let unit = b ? "g" : "mL";
    try {
      const k = d.scene ? "each" : "amount";
      const v = run("convert", {
        amount: d[k],
        unit: d.unit,
        to: m ? "g" : "mL",
        drop: d.drop,
      }).amount;
      const dist = (target, dil = 0) =>
        run("basis", {
          basis: m ? "mass" : "volume",
          amount: v,
          rows: [
            { name: "T", percent: target, density: d.terpD },
            { name: "B", percent: 100 - target - dil, density: d.baseD },
            { name: "D", percent: dil, density: d.dilD },
          ],
        });
      const ratio = d.mode === "adjust" ? 0 : d.diluent,
        part = dist(d.target, ratio),
        cur = d.mode === "adjust" ? dist(d.current) : part;
      const key = b ? "mass" : "volume";
      const quantity =
        d.mode === "reverse"
          ? run("convert", {
              amount: d.amount,
              unit: d.unit,
              to: unit,
              density: d.baseD,
              drop: d.drop,
            }).amount
          : b
            ? cur.g
            : cur.mL;
      set({
        unit,
        [k]: quantity,
        target: part.rows[0][key],
        diluent: part.rows[2][key],
        ...(d.mode === "adjust" ? { current: cur.rows[0][key] } : {}),
      });
    } catch {
      if (
        confirm(
          t(
            "Densities or inputs missing. Change basis and keep numbers unchanged?",
            "密度或输入缺失。是否保留数字并按新基准重新解释？",
          ),
        )
      )
        set({ unit });
    }
  }
  return (
    <div className="basis">
      <strong>{t("Basis", "比例基准")}</strong>
      {[false, true].map((b) => (
        <button
          key={String(b)}
          aria-pressed={m === b}
          onClick={() => change(b)}
        >
          <i />
          {b ? t("Mass (g)", "质量 (g)") : t("Volume (mL)", "体积 (mL)")}
        </button>
      ))}
    </div>
  );
}
export function Measure({ d, set, k = "amount", l, opts = units }) {
  return (
    <Field
      d={d}
      set={set}
      k={k}
      l={l}
      extra={
        <Select
          d={d}
          set={set}
          k="unit"
          opts={opts}
          l={t("Input unit", "输入单位")}
          inline
        />
      }
    />
  );
}
export function Precision(p) {
  return (
    <Select
      {...p}
      k="precision"
      l={t("Scale resolution (g)", "秤精度 (g)")}
      opts={[0.1, 0.01, 0.001]}
    />
  );
}
const icons = [
  Container,
  Leaf,
  Utensils,
  GlassWater,
  Beer,
  SprayCan,
  Flower2,
  Flame,
];
export function Scenes({ d, set }) {
  return (
    <section className="scenes">
      <h2>{t("Application", "应用场景")}</h2>
      {cases.map((x, i) => {
        let Icon = icons[i];
        return (
          <button
            key={x}
            aria-pressed={x === d.scene}
            onClick={() =>
              set({
                scene: x,
                mode: "batch",
                target: null,
                diluent: 0,
                repeat: 1,
                unit: ["beer", "drink"].includes(x)
                  ? "L"
                  : x === "food"
                    ? "kg"
                    : ["flower", "cosmetics", "candle"].includes(x)
                      ? "g"
                      : "mL",
                pieces: 1,
                amount: 1,
                each: 1,
                doseValue: null,
                density: null,
                kind: "",
                doseMode: x === "food" ? "mg/serving" : "ppm",
                strength: 100,
              })
            }
          >
            <Icon />
            {label(x)}
          </button>
        );
      })}
    </section>
  );
}
export function Quick({ d, set, r, edit }) {
  let { mode, scene, unit } = d,
    p = { d, set },
    conv = mode === "convert",
    adj = mode === "adjust",
    dose = ["food", "drink", "beer"].includes(scene);
  let categories = {
    cartridge: [
      ["cart", t("Cartridge", "烟弹")],
      ["single", t("Disposable", "一次性")],
    ],
    flower: [
      ["pr", t("Pre-roll", "预卷")],
      ["bud", t("Flower", "花")],
    ],
    food: [
      ["gum", t("Gummy", "软糖")],
      ["bake", t("Baking", "烘焙")],
      ["choc", t("Chocolate", "巧克力")],
    ],
    candle: [
      ["wax", t("Candle", "蜡烛")],
      ["diff", t("Diffuser", "扩香")],
    ],
  };
  const density = (
    <Field
      {...p}
      k="density"
      l={
        dose
          ? t("Final density (g/mL)", "成品密度 (g/mL)")
          : t("Density (g/mL)", "密度 (g/mL)")
      }
    />
  );
  const drop = <Field {...p} k="drop" l={t("mL per drop", "每滴 mL")} />;
  return (
    <>
      <div className="duo">
        <article className="glass stack controls">
          {scene ? (
            <div className="flex">
              <h2>{label(scene)}</h2>
              <button
                onClick={() =>
                  set({
                    scene: "",
                    amount: 100,
                    unit: "mL",
                    target: 5,
                    pieces: 1,
                  })
                }
              >
                {t("Back to calculator", "返回计算器")}
              </button>
            </div>
          ) : (
            <div className="tabs">
              {["batch", "reverse", "adjust", "convert"].map((x) => (
                <button
                  key={x}
                  aria-pressed={mode === x}
                  onClick={() => set({ mode: x, repeat: 1 })}
                >
                  {label(x)}
                </button>
              ))}
            </div>
          )}
          {!r.issue && (
            <button
              className="mobile-summary"
              onClick={() => {
                const results = document.getElementById("quick-results");
                results.focus({ preventScroll: true });
                results.scrollIntoView({ block: "center" });
              }}
            >
              <span>
                {dose
                  ? t("Stock", "制剂") + " " + fmt(r.stockG) + " g"
                  : conv
                    ? fmt(r.amount) + " " + label(r.unit)
                    : r.parts
                        .map(
                          (x, i) =>
                            label(x.name) +
                            " " +
                            fmt([r.terpenes, r.base, r.diluent][i]) +
                            " " +
                            label(unit),
                        )
                        .join("  ·  ")}
              </span>
              <ChevronDownCircle aria-label={t("View results", "查看结果")} />
            </button>
          )}
          {categories[scene] && (
            <Select
              {...p}
              k="kind"
              opts={[["", t("Choose type", "选择类型")], ...categories[scene]]}
              l={t("Product", "产品")}
            />
          )}
          {scene && (
            <Field
              {...p}
              k="pieces"
              step={1}
              min={1}
              l={dose ? t("Servings", "份数") : t("Units", "件数")}
            />
          )}
          <Measure
            {...p}
            k={scene && !dose ? "each" : "amount"}
            l={
              scene && !dose
                ? t("Per unit", "每件用量")
                : adj
                  ? t("Existing mix", "已有混合物")
                  : mode === "reverse"
                    ? t("Starting base", "已有基底")
                    : conv
                      ? t("Amount", "用量")
                      : t("Total batch", "最终总量")
            }
            opts={
              dose ? ["kg", "g", "L", "mL", "gal", "imp gal", "US bbl"] : units
            }
          />
          {dose ? (
            <>
              <Select
                {...p}
                k="doseMode"
                l={t("Concentration", "浓度基准")}
                opts={[
                  ["ppm", "ppm (mg/kg)"],
                  ["mg/L", "mg/L"],
                  ["mg/serving", t("mg / serving", "mg / 份")],
                ]}
              />
              <Field
                {...p}
                k="doseValue"
                l={
                  t("Target", "目标值") +
                  " · " +
                  (d.doseMode === "mg/serving"
                    ? t("mg/serving", "mg/份")
                    : d.doseMode)
                }
              />
              {density}
              <Field
                {...p}
                k="strength"
                max={100}
                l={t("Active in stock (% w/w)", "制剂有效含量（质量 %）")}
              />
              <small>
                {t(
                  "For water-soluble stock, enter the supplier’s active fraction. No solubility prediction.",
                  "水溶制剂请按供应商资料填写有效含量。本工具不预测溶解性。",
                )}
              </small>
            </>
          ) : conv ? (
            <>
              <Select
                {...p}
                k="to"
                opts={units}
                l={t("Convert to", "换算为")}
              />
              {density}
              {drop}
              <button
                className="outline"
                disabled={!r.conversion}
                onClick={() =>
                  set({ unit: d.to, to: d.unit, amount: r.amount })
                }
              >
                {t("Swap units", "交换单位")}
              </button>
            </>
          ) : (
            <>
              {adj && (
                <Field
                  {...p}
                  k="current"
                  max={100}
                  l={t("Current ratio", "当前比例")}
                  extra={<b>%</b>}
                />
              )}
              <Field
                {...p}
                k="target"
                max={100}
                l={
                  adj
                    ? t("Target ratio", "目标比例")
                    : t("Terpene ratio", "萜烯比例")
                }
                extra={<b>%</b>}
              />
              <div className="scale">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step=".1"
                  aria-label={t("Ratio slider", "比例滑块")}
                  style={{ "--value": (d.target || 0) + "%" }}
                  value={d.target ?? 0}
                  onChange={(e) => set({ target: Number(e.target.value) })}
                />
                <div className="flex">
                  <small>0%</small>
                  <small>50%</small>
                  <small>100%</small>
                </div>
              </div>
              <Basis {...p} />
              {unit === "drop" && drop}
              <Advanced>
                {!adj && (
                  <Field
                    {...p}
                    k="diluent"
                    max={100}
                    l={t("Diluent (% of final)", "稀释剂占成品 %")}
                  />
                )}
                {mode === "batch" && !scene && (
                  <Field
                    {...p}
                    k="repeat"
                    step={1}
                    min={1}
                    l={t("Batches of this size", "同规格批次数")}
                  />
                )}
                {["terp", "base", ...(!adj && d.diluent ? ["dil"] : [])].map(
                  (x) => (
                    <Field
                      key={x}
                      {...p}
                      k={x + "D"}
                      l={label(x) + " (g/mL)"}
                    />
                  ),
                )}
                {unit !== "drop" && drop}
                <Precision {...p} />
                <small>
                  {t(
                    "Density is required only for mass–volume conversion. US and Imperial units are listed separately.",
                    "仅在质量和体积互转时需要密度。美制和英制单位单独列出。",
                  )}
                </small>
              </Advanced>
            </>
          )}
        </article>
        <article
          id="quick-results"
          tabIndex={-1}
          className="glass stack result"
          aria-live="polite"
        >
          <h2>
            {conv ? t("Conversion", "换算结果") : t("Batch result", "配料结果")}
          </h2>
          {r.issue ? (
            <p role="alert">{label(r.issue)}</p>
          ) : dose ? (
            <>
              <Metric l={t("Active", "有效成分")} v={r.activeMg} unit="mg" />
              <Metric
                l={t("Stock to weigh", "制剂称量")}
                v={r.stockG}
                unit="g"
              />
              <Metric
                l={t("Stock per liter", "每升制剂")}
                v={r.gPerL}
                unit="g/L"
              />
              <Metric
                l={t("Active per serving", "每份有效成分")}
                v={r.mgPerServing}
                unit="mg"
              />
              <Metric
                l={t("Remaining base", "剩余基底")}
                v={r.baseKg}
                unit="kg"
              />
              <small>
                {t(
                  "Final-batch basis. Missing conversions need density.",
                  "按成品总量计算。补充密度可显示跨单位结果。",
                )}
              </small>
            </>
          ) : conv ? (
            <>
              <div className="big">
                {fmt(r.amount)} {label(r.unit)}
              </div>
              <small>
                {fmt(d.amount)} {label(unit)} = {fmt(r.amount)} {label(r.unit)}
              </small>
            </>
          ) : (
            <>
              {adj && (
                <strong className="notice">
                  {r.addBase || r.addTerpenes
                    ? t("Add ", "需补加") +
                      label(r.addBase ? "base" : "terp") +
                      " " +
                      fmt(r.addBase || r.addTerpenes) +
                      " " +
                      label(unit)
                    : t("Already on target", "已达到目标")}
                </strong>
              )}
              <div className="chart">
                <div className="dial">
                  <div
                    className="ring"
                    style={{
                      "--p": d.target + "%",
                      "--b": 100 - (adj ? 0 : d.diluent) + "%",
                    }}
                  >
                    <span>
                      {fmt(r.total, 4)} {label(unit)}
                    </span>
                  </div>
                </div>
                <div className="legend">
                  {r.parts.map((x, i) => (
                    <div key={x.name}>
                      <Metric
                        l={
                          <>
                            <i className={"dot d" + i} />
                            {label(x.name)}
                          </>
                        }
                        v={[r.terpenes, r.base, r.diluent][i]}
                        unit={label(unit)}
                      />
                      {x.g != null && (
                        <small>
                          {isMass(unit)
                            ? x.mL != null
                              ? fmt(x.mL) + " mL · "
                              : ""
                            : fmt(x.g) + " g · "}
                          {t("weigh", "称量")} {fmt(x.rounded)} g (Δ{" "}
                          {fmt(x.error)} g)
                        </small>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              {d.drop > 0 && r.mL != null && (
                <small>
                  {t("Total drops", "合计滴数")} {fmt(r.mL / d.drop)}
                </small>
              )}
              <button className="primary" onClick={edit}>
                {t("Edit formula", "编辑配方")} <ArrowRight />
              </button>
            </>
          )}
        </article>
      </div>
      <Scenes {...p} />
      <p className="note">
        {t(
          "Example values only. Check supplier data and suitability for your use.",
          "示例数值仅供演算。请核对供应商资料及具体用途的适用性。",
        )}
      </p>
    </>
  );
}
