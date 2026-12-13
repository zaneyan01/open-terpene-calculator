import React, { useState } from "react";
import {
  Plus,
  X,
  Lock,
  LockOpen,
  Trash2,
  Search,
  ExternalLink,
  ArrowRight,
  Download,
  Upload,
} from "lucide-react";
import { run, schemas } from "../engine/index.js";
import { names, exportData, readData } from "./state";
import {
  Field,
  Measure,
  Advanced,
  Select,
  Basis,
  Precision,
  Metric,
  t,
  fmt,
  title,
  label,
} from "./ui";
const blank = { name: "", category: "custom", percent: 0 };
function EditFields({ d, set }) {
  const p = { d, set };
  return (
    <div className="grid">
      <Field {...p} k="name" l={t("Name", "名称")} txt />
      <Select {...p} k="category" l={t("Category", "类别")} opts={names} />
      <Field {...p} k="cas" l="CAS" txt />
      <Field {...p} k="odor" l={t("Aroma notes", "气味描述")} txt />
      <Field {...p} k="density" l={t("Density (g/mL)", "密度 (g/mL)")} />
      <Field {...p} k="price" l={t("Price per g", "每克单价")} />
      <Field
        {...p}
        k="flash"
        min={-273.14}
        l={t("Flash point °C", "闪点 °C")}
      />
      <Field
        {...p}
        k="bp"
        min={-273.14}
        l={t("Normal boiling °C", "常压沸点 °C")}
      />
      <Field {...p} k="mw" l={t("Molar mass g/mol", "摩尔质量 g/mol")} />
      <Field {...p} k="vp" l={t("Vapor mmHg at 20°C", "20°C 蒸气压 mmHg")} />
    </div>
  );
}
export function Materials({ custom, save, add, notify }) {
  let [query, Q] = useState(""),
    [item, I] = useState(blank);
  const matches = [
    ...custom.filter((x) =>
      (x.name + x.cas).toLowerCase().includes(query.toLowerCase()),
    ),
    ...run("lookup", { query }),
  ];
  return (
    <article className="glass stack">
      <div className="toolbar">
        <Search />
        <input
          placeholder={t("Search name, aroma or CAS", "搜索名称、气味或 CAS")}
          aria-label={t("Search", "搜索")}
          value={query}
          onChange={(e) => Q(e.target.value)}
        />
      </div>
      <Advanced name={t("Create material", "新建材料")}>
        <small>
          {t(
            "Choose carrier for MCT, PG, VG, TEC or ethanol. Use extract base for distillate, live resin or rosin. Enter your own data.",
            "MCT、PG、VG、TEC 和乙醇可选载体类。蒸馏物、活树脂和松香可选提取物基底。请按实际资料填写。",
          )}
        </small>
        <EditFields d={item} set={(patch) => I({ ...item, ...patch })} />
        <button
          className="primary"
          onClick={() => {
            let a = schemas.formula.shape.rows.element.safeParse(item);
            if (!a.success) return notify(label("INPUT"));
            save([...custom, a.data]);
            I(blank);
            Q("");
          }}
        >
          {t("Save on this device", "保存到本机")}
        </button>
      </Advanced>
      <small>
        {t(
          "Reference grades only. Density in g/mL, temperatures in °C. A dash means data pending. Check the linked grade before using it.",
          "仅列参考规格。密度单位 g/mL，温度单位 °C。横线表示待补，使用前请核对链接中的具体规格。",
        )}
      </small>
      {!matches.length && <p>{t("No matches", "没有匹配项")}</p>}
      <div>
        {matches.map((r, i) => (
          <div className="material" key={i}>
            <div>
              <strong>{title(r)}</strong>
              <small>
                {r.cas || "—"} · {label(r.category)}
              </small>
            </div>
            <div>
              {t(r.odor, r.scent || r.odor) || "—"}
              <small>
                {t("Density", "密度")} {r.density ?? "—"}{" "}
                {r.temp ? "@ " + r.temp + "°C" : ""}
              </small>
            </div>
            <div>
              {t("Boiling", "沸点")} {r.bp ?? "—"}
              {r.high && r.high !== r.bp ? "–" + r.high : ""}
              <small>
                {t("Flash", "闪点")} {r.flash ?? "—"}
              </small>
            </div>
            {r.source ? (
              <a href={r.source} rel="noreferrer" target="_blank">
                {t("Source", "来源")} <ExternalLink />
              </a>
            ) : (
              <button
                title={t("Delete", "删除")}
                aria-label={t("Delete", "删除")}
                onClick={() => save(custom.filter((x) => x !== r))}
              >
                <Trash2 />
              </button>
            )}
            <button onClick={() => add(r)}>
              <Plus />
              {t("Add", "添加")}
            </button>
          </div>
        ))}
      </div>
    </article>
  );
}
function Radar({ r, compare }) {
  let words = t(
    ["Citrus", "Pine", "Floral", "Wood", "Spicy", "Fruit", "Sweet", "Cool"],
    ["柑橘", "松木", "花香", "土木", "辛辣", "果香", "甜", "凉"],
  );
  const pt = (i, l) => [
    160 + l * Math.sin((i * Math.PI) / 4),
    140 - l * Math.cos((i * Math.PI) / 4),
  ];
  const poly = (values) => values.map((x, i) => pt(i, x).join(",")).join(" ");
  return (
    <div className="radar">
      <svg
        role="img"
        aria-label={words
          .map((s, i) => s + " " + fmt(r.aroma[i]) + "%")
          .join(", ")}
        viewBox="0 0 320 280"
      >
        {[25, 50, 75, 100].map((n) => (
          <polygon
            key={n}
            points={poly(words.map(() => n))}
            fill="none"
            stroke="#b4c7e6"
          />
        ))}
        {words.map((w, i) => (
          <g key={w}>
            <line
              x1="160"
              y1="140"
              x2={pt(i, 100)[0]}
              y2={pt(i, 100)[1]}
              stroke="#b4c7e6"
            />
            <text
              x={pt(i, 123)[0]}
              y={pt(i, 123)[1] + 4}
              textAnchor="middle"
              fontSize="12"
              fill="currentColor"
            >
              {w}
            </text>
          </g>
        ))}
        {[r, compare].map(
          (x, i) =>
            x?.aroma && (
              <polygon
                key={i}
                points={poly(x.aroma)}
                stroke={i ? "#704297" : "#1259ef"}
                strokeWidth="2"
                strokeDasharray={i ? "5 3" : "none"}
                fill={i ? "#70429720" : "#1259ef25"}
              />
            ),
        )}
      </svg>
    </div>
  );
}
export function Formula({ d, set, r, custom, history, notify, load }) {
  const p = { d, set },
    rows = d.rows,
    [coa, C] = useState(""),
    [u, U] = useState("%"),
    [cmp, B] = useState(""),
    [auto, A] = useState(true);
  let opts = [
      ...custom,
      ...run("lookup", {}),
      ...["MCT", "Distillate", "Live resin", "Rosin"].map((name, i) => ({
        name,
        category: i ? "extract" : "carrier",
      })),
    ],
    compare = history.find((h) => h.id === cmp)?.doc,
    cr;
  if (compare)
    try {
      cr = run("formula", compare);
    } catch {}
  function balance(arr) {
    try {
      return run("normalize", {
        rows: arr.map((a, i) => ({ ...a, name: a.name.trim() || "#" + i })),
      }).map((a, i) => ({ ...arr[i], percent: a.percent }));
    } catch (e) {
      notify(label(e.message));
      return arr;
    }
  }
  function change(i, patch) {
    if ("bp" in patch) patch.high = patch.bp;
    if ("name" in patch) patch.zh = null;
    if ("odor" in patch) patch.scent = null;

    let a = rows.map((x, j) => (j === i ? { ...x, ...patch } : x));
    if (
      auto &&
      patch.percent != null &&
      a.some((x, j) => i !== j && !x.locked) &&
      a.every((x) => x.percent != null)
    ) {
      a[i].locked = true;
      a = balance(a);
      a[i].locked = false;
    }
    set({ rows: a });
  }
  function insert(item) {
    set({ rows: [...rows, { ...item, percent: rows.length ? 0 : 100 }] });
  }
  let preview;
  try {
    preview = run("coa", { text: coa, unit: u });
  } catch {}
  return (
    <div className="stack">
      <article className="glass stack">
        <div className="grid">
          <Field {...p} k="name" l={t("Formula name", "配方名")} txt />
          <Measure {...p} l={t("Target batch", "目标批量")} />
          <Basis {...p} formula />
          <Precision {...p} />
          {d.unit === "drop" && (
            <Field {...p} k="drop" l={t("mL per drop", "每滴 mL")} />
          )}
        </div>
        <div className="toolbar">
          <button onClick={() => insert(blank)}>
            <Plus />
            {t("New row", "新增一行")}
          </button>
          <select
            aria-label={t("Add material", "添加材料")}
            value=""
            onChange={(e) => insert(opts[Number(e.target.value)])}
          >
            <option value="" disabled>
              {t("From library", "从材料库选择")}
            </option>
            {opts.map((x, i) => (
              <option key={i} value={i}>
                {title(x)}
              </option>
            ))}
          </select>
          <button
            disabled={!rows.length}
            onClick={() => set({ rows: balance(rows) })}
          >
            {t("Normalize", "归一化")}
          </button>
          <label className="check">
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => A(e.target.checked)}
            />
            {t("Auto balance", "自动平衡")}
          </label>
          <strong>Σ {fmt(rows.reduce((s, r) => s + r.percent, 0))}%</strong>
        </div>
        {!rows.length && (
          <p>
            {t(
              "Choose a material or import a table below.",
              "请从材料库选择原料，或在下方导入表格。",
            )}
          </p>
        )}
        <div>
          {rows.map((x, i) => {
            let line = r.parts?.[i],
              p = {
                d: x,
                set: (patch) =>
                  change(i, {
                    ...patch,
                    ...("name" in patch ? { zh: null } : {}),
                  }),
              };
            return (
              <div key={i} className="ingredient">
                <div className="line">
                  <button
                    title={x.locked ? t("Unlock", "解锁") : t("Lock", "锁定")}
                    aria-label={
                      x.locked ? t("Unlock", "解锁") : t("Lock", "锁定")
                    }
                    aria-pressed={!!x.locked}
                    onClick={() => change(i, { locked: !x.locked })}
                  >
                    {x.locked ? <Lock /> : <LockOpen />}
                  </button>
                  <Field
                    {...p}
                    k="name"
                    l={t("Material", "原料")}
                    txt
                    value={title(x)}
                  />
                  <Field {...p} k="percent" l="%" disabled={x.locked} />
                  <Field {...p} k="density" l="g/mL" />
                  <Field {...p} k="price" l={d.currency + "/g"} />
                  <button
                    aria-label={t("Remove", "移除")}
                    title={t("Remove", "移除")}
                    disabled={x.locked}
                    onClick={() => {
                      let a = rows.filter((_, j) => i !== j);
                      set({
                        rows: auto && a.some((x) => !x.locked) ? balance(a) : a,
                      });
                    }}
                  >
                    <X />
                  </button>
                </div>
                {line && (
                  <div className="lineout">
                    <b>{fmt(line.g)} g</b>
                    <b>{fmt(line.mL)} mL</b>
                    <span>
                      {t("Weigh", "称量")} {fmt(line.rounded)} g
                    </span>
                    <span>Δ {fmt(line.error)} g</span>
                    <span>
                      {d.currency} {fmt(line.cost)}
                    </span>
                  </div>
                )}
                <Advanced
                  name={t("Material details", "原料详情") + " · " + title(x)}
                >
                  <EditFields {...p} />
                  {x.source && (
                    <small>
                      {t(
                        "Imported reference. Edits are local.",
                        "来源为初始参考，手动修改仅在本地生效。",
                      )}
                    </small>
                  )}
                </Advanced>
              </div>
            );
          })}
        </div>
        {r.error && <p role="alert">{label(r.error)}</p>}
        <Advanced
          name={t("Batch record & cost settings", "批次资料与成本设置")}
        >
          <div className="grid">
            <Field {...p} k="lot" txt l={t("Lot", "批号")} />
            <Field {...p} k="date" txt type="date" l={t("Date", "日期")} />
            <Field {...p} k="pieces" step={1} l={t("Units", "件数")} />
            <Select
              {...p}
              k="currency"
              opts={["USD", "CNY", "EUR", "GBP", "CAD", "THB", "JPY"]}
              l={t("Currency", "币种")}
            />
          </div>
          <Field {...p} k="notes" txt l={t("Notes", "备注")} />
        </Advanced>
        <Advanced name={t("Import, export & COA", "导入、导出与 COA")}>
          <div className="toolbar">
            {[false, true].map((b) => (
              <button
                disabled={!r.parts}
                key={String(b)}
                onClick={() => exportData(d, b)}
              >
                <Download />
                {b ? "CSV" : "JSON"}
              </button>
            ))}
            <label className="file">
              {t("Import JSON / CSV", "导入 JSON / CSV")}
              <input
                type="file"
                accept=".csv,.json"
                onChange={async (e) => {
                  let file = e.target.files[0];
                  e.target.value = "";
                  if (file)
                    try {
                      load(readData(await file.text()));
                    } catch {
                      notify(
                        t(
                          "Check file format and columns.",
                          "请检查文件格式与表头。",
                        ),
                      );
                    }
                }}
              />
            </label>
          </div>
          <small>
            {t(
              "Import replaces this draft. Save a version first. Paste one analyte and one result per line. Set the unit for bare numbers.",
              "导入会替换当前草稿，建议先保存一个版本。每行粘贴名称与一个检测值，并选择无单位数值的单位。",
            )}
          </small>
          <textarea
            aria-label="COA"
            placeholder={"D-Limonene\t3%\nMyrcene\t12 mg/g"}
            value={coa}
            onChange={(e) => C(e.target.value)}
          />
          <Select
            d={{ u }}
            set={(p) => U(p.u)}
            k="u"
            l={t("Default unit", "默认单位")}
            opts={["%", "mg/g", "ppm"]}
          />
          {preview ? (
            <>
              <small>
                {preview.rows
                  .map((r) => r.name + " " + fmt(r.percent) + "%")
                  .join(" · ")}{" "}
                · Σ {fmt(preview.total)}%<br />
                {t("Skipped", "已跳过")} {preview.skipped.join(" / ") || "0"}
              </small>
              <button
                onClick={() => {
                  set({ rows: preview.rows, basis: "mass" });
                  C("");
                }}
              >
                {t("Replace rows · mass basis", "替换明细 · 质量基准")}
              </button>
            </>
          ) : (
            coa && <p>{label("COA")}</p>
          )}
        </Advanced>
      </article>
      {r.parts && (
        <div className="duo">
          <article className="glass stack">
            <h2>{t("Calculated properties", "计算属性")}</h2>
            <Metric l={t("Total mass", "总质量")} v={r.g} unit="g" />
            <Metric l={t("Volume estimate", "估算体积")} v={r.mL} unit="mL" />
            <Metric
              l={t("Density estimate", "估算密度")}
              v={r.density}
              unit="g/mL"
            />
            <Metric l={t("Scale error", "秤取整总误差")} v={r.error} unit="g" />
            <Metric
              l={t("Component boiling span", "组分沸点范围")}
              v={r.boiling?.join("–")}
              unit="°C"
            />
            <Metric
              l={t("Ideal flash estimate", "理想模型估算闪点")}
              v={r.flashEstimate == null ? null : fmt(r.flashEstimate, 1)}
              unit="°C"
            />
            <small>
              {t(
                "Assumes additive volumes. Boiling span covers pure components. Flash uses an ideal vapor model only with complete data. Never use it for safety, shipping or classification.",
                "假定体积可加。沸点范围取各纯组分端点。仅在数据齐全时按理想蒸气模型估算闪点，不得用于安全、运输或分类判断。",
              )}{" "}
              <a href="./METHODS.md" target="_blank">
                {t("Methods", "方法说明")}
              </a>
            </small>
            <Metric
              l={t("Batch cost", "批次成本")}
              v={r.cost}
              unit={d.currency}
            />
            <Metric l={t("Per mL", "每毫升")} v={r.perML} unit={d.currency} />
            <Metric l={t("Per unit", "每件")} v={r.perUnit} unit={d.currency} />
            <small>
              {t(
                "Enter densities and prices for missing fields. Currency labels do not convert prices.",
                "补齐密度与单价后可查看相应结果。切换币种不换算汇率。",
              )}
            </small>
          </article>
          <article className="glass stack">
            <h2>{t("Aroma profile · estimate", "香气轮廓 · 估算")}</h2>
            <Radar r={r} compare={cr} />
            <Select
              d={{ cmp }}
              k="cmp"
              set={(p) => B(p.cmp)}
              l={t("Compare", "叠加比较")}
              opts={[
                ["", t("Select saved formula", "选择已保存配方")],
                ...history
                  .filter((h) => h.doc.page === 1 && h.doc.basis === d.basis)
                  .map((h) => [h.id, h.doc.name + " " + h.time]),
              ]}
            />
            <small>
              {t(
                "Solid line = current formula. Dashed = saved version on the same basis. Each axis sums tagged percentages, not sensory intensity. Aroma data coverage",
                "实线为当前配方，虚线为同基准的已存版本。各轴为对应气味标签的比例合计，不代表感官强度。描述覆盖率",
              )}{" "}
              {fmt(r.aromaCoverage)}%
            </small>
          </article>
        </div>
      )}
    </div>
  );
}
