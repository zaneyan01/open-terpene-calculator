import React, { useState } from "react";
import { sankey, sankeyLinkHorizontal } from "d3-sankey";
import { set as put, get, del } from "idb-keyval";
import { t, title, fmt, Advanced, Select, Field, Metric } from "./ui";
import { run } from "../engine/index.js";
import {
  card,
  Grid,
  attempt,
  Issue,
  uid,
  identity,
  useRecord,
  pair,
  localDate,
  csv,
  saveFile,
} from "./common";
export function leaves(rows) {
  return rows.flatMap((x) =>
    x.blendRows?.length
      ? x.blendRows.map((y) => ({
          ...y,
          path: [x.name, ...y.path],
          percent: (y.percent * x.percent) / 100,
        }))
      : [
          {
            name: x.name,
            cas: x.cas,
            density: x.density,
            odor: x.odor,
            path: [x.name],
            percent: x.percent,
          },
        ],
  );
}
export function Nest({ d, set, history, notify }) {
  const options = history.filter(
    (h) => h.doc.page === 1 && h.doc.basis === d.basis,
  );
  return (
    <select
      aria-label={t("Add saved blend", "引用已存配方")}
      value=""
      onChange={(e) => {
        const h = options.find((x) => x.id === e.target.value);
        if (!h) return;
        const x = h.doc,
          r = attempt("formula", x);
        if (r.issue) return notify(t("Invalid blend", "配方数据无效"));
        const row = {
          name: x.name || h.time,
          category: "blend",
          percent: d.rows.length ? 0 : 100,
          density: r.density,
          price:
            r.cost != null && r.g && x.currency === d.currency
              ? r.cost / r.g
              : null,
          blendRows: leaves(x.rows),
        };
        set({ rows: [...d.rows, row] });
      }}
    >
      <option disabled value="">
        {t("Add saved blend", "引用已存配方")}
      </option>
      {options.map((h) => (
        <option key={h.id} value={h.id}>
          {h.doc.name} · {h.time}
        </option>
      ))}
    </select>
  );
}
function Flow({ rows }) {
  const paths = leaves(rows).filter((x) => x.percent > 0);
  const colors = ["#1259ef", "#6358bb", "#267985", "#425986", "#724775"];
  const nodes = new Map(),
    links = [];
  for (let x of paths) {
    const from = "a" + x.path[0],
      to = "b" + identity(x);
    nodes.set(from, x.path[0]);
    nodes.set(to, x.name);
    links.push({ source: from, target: to, value: x.percent });
  }
  if (!links.length || links.length > 180) return null;
  const h = Math.max(210, nodes.size * 23);
  const graph = sankey()
    .nodeId((x) => x.id)
    .nodeWidth(9)
    .nodePadding(20)
    .extent([
      [156, 12],
      [558, h - 12],
    ])({ nodes: [...nodes].map(([id, name]) => ({ id, name })), links });
  return (
    <div className="scroll">
      <svg
        role="img"
        aria-label={t("Material flow by percent", "组分比例流向")}
        viewBox={"0 0 740 " + h}
        className="flow"
      >
        {graph.links.map((x, i) => (
          <path
            key={i}
            d={sankeyLinkHorizontal()(x)}
            stroke={colors[x.source.index % 5]}
            fill="none"
            opacity=".42"
            strokeWidth={Math.max(0.6, x.width)}
          >
            <title>
              {x.source.name} → {x.target.name} {fmt(x.value)}%
            </title>
          </path>
        ))}
        {graph.nodes.map((x, i) => (
          <g key={i}>
            <rect
              x={x.x0}
              y={x.y0}
              width="9"
              height={Math.max(1, x.y1 - x.y0)}
              fill={colors[i % 5]}
            />
            <text
              x={x.depth ? 577 : 146}
              y={(x.y0 + x.y1) / 2 + 4}
              textAnchor={x.depth ? "start" : "end"}
              fontSize="12"
            >
              {x.name.length > 15 ? x.name.slice(0, 14) + "…" : x.name}{" "}
              {fmt(x.value, 2)}%
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
export function Wheel({ r }) {
  const words = t(
    ["Citrus", "Pine", "Floral", "Wood", "Spicy", "Fruit", "Sweet", "Cool"],
    ["柑橘", "松木", "花香", "土木", "辛辣", "果香", "甜", "凉"],
  );
  return (
    <div className="wheel">
      <svg
        role="img"
        aria-label={words.map((x, i) => x + " " + fmt(r.aroma[i])).join(", ")}
        viewBox="-170 -170 340 340"
      >
        {words.map((word, i) => {
          let a = (i * Math.PI) / 4,
            pt = (radius, t = a) => [
              radius * Math.sin(t),
              -radius * Math.cos(t),
            ],
            rad = 18 + Math.sqrt(r.aroma[i] / 100) * 86;
          return (
            <g key={i}>
              {[105, rad].map((v, j) => (
                <path
                  key={j}
                  fill={j ? (r.aroma[i] ? "#1259ef" : "#cbdaf0") : "#dae6f7"}
                  d={
                    "M0 0 L" +
                    pt(v, a - 0.37) +
                    " A" +
                    v +
                    " " +
                    v +
                    " 0 0 1 " +
                    pt(v, a + 0.37) +
                    "Z"
                  }
                />
              ))}
              <text
                x={pt(132)[0]}
                y={pt(132)[1]}
                fontSize="12"
                textAnchor="middle"
              >
                {word}
              </text>
              <text
                x={pt(132)[0]}
                y={pt(132)[1] + 14}
                fontSize="11"
                textAnchor="middle"
              >
                {fmt(r.aroma[i], 1)}%
              </text>
            </g>
          );
        })}
        <circle r="18" fill="white" />
      </svg>
      <small>
        {t(
          "Tag shares overlap. No sensory strength is inferred.",
          "香气标签可重叠，不代表实际感官强度。",
        )}
      </small>
    </div>
  );
}
export function Bars({ rows, unit }) {
  let max = Math.max(1e-10, ...rows.map((x) => x[1] || 0));
  return (
    <div>
      {rows.map(([k, v], i) => (
        <div key={i} className="costbar">
          <span>{k}</span>
          <div>
            <i style={{ width: ((v || 0) * 100) / max + "%" }} />
          </div>
          <b>
            {fmt(v, 3)} {v != null && unit}
          </b>
        </div>
      ))}
    </div>
  );
}
function Waterfall({ rows }) {
  let n = 0,
    steps = rows.map((x) => {
      let v = x.delta[1],
        start = n;
      n += v;
      return { name: x.name, start, n, v };
    });
  const min = Math.min(0, ...steps.map((x) => x.n)),
    span = Math.max(0, ...steps.map((x) => x.n)) - min || 1;
  return (
    <div>
      {steps.map(({ name, start, n, v }, i) => (
        <div className="costbar" key={i}>
          <span>{name}</span>
          <div>
            <i
              style={{
                background: v < 0 ? "#7757a7" : "#1259ef",
                marginLeft: ((Math.min(start, n) - min) * 100) / span + "%",
                width: (Math.abs(v) * 100) / span + "%",
              }}
            />
          </div>
          <b>
            {v > 0 ? "+" : ""}
            {fmt(v, 3)} pp
          </b>
        </div>
      ))}
    </div>
  );
}
export function Research({ doc: d, r, history, load }) {
  const [selected, S] = useState([]);
  let historyRows = history.filter(
      (x) => x.doc.page === 1 && x.doc.basis === d.basis,
    ),
    docs = [
      d,
      ...historyRows.filter((x) => selected.includes(x.id)).map((x) => x.doc),
    ];
  let paths = leaves(d.rows),
    grouped = new Map();
  for (let x of paths) {
    let k = identity(x);
    grouped.set(k, {
      ...x,
      percent: (grouped.get(k)?.percent || 0) + x.percent,
    });
  }
  const compare =
    docs.length > 1
      ? attempt("compare", {
          formulas: docs.map((x, i) => ({
            name: x.name || String(i + 1),
            rows: leaves(x.rows),
          })),
        })
      : null;
  const titles = docs.map((x, i) => x.name || t("Formula ", "配方 ") + (i + 1));
  return (
    <div className="stack">
      {card(
        t("Blend structure", "配方层级"),
        <>
          <small>
            {t(
              "In the editor, add saved blends on the same basis. Nested rows are frozen at import.",
              "在编辑器中引用同基准的已存配方。引用保存为快照，原始版本修改不会影响它。",
            )}
          </small>
          <div className="duo">
            <div className="tree">
              {paths.map((x, i) => (
                <div key={i}>
                  {x.path.map((s, j) => (
                    <span key={j} style={{ marginLeft: Math.min(j, 8) * 14 }}>
                      {j ? "└ " : ""}
                      {s}
                      {j === x.path.length - 1
                        ? " · " + fmt(x.percent) + "%"
                        : ""}
                    </span>
                  ))}
                </div>
              ))}
            </div>
            <div>
              <h3>{t("Consolidated composition", "合并同名或同 CAS 组分")}</h3>
              <Bars
                rows={[...grouped.values()].map((x) => [x.name, x.percent])}
                unit="%"
              />
              <button
                onClick={() =>
                  csv(
                    "composition",
                    [...grouped.values()].map(({ name, cas, percent }) => ({
                      name,
                      cas,
                      percent,
                    })),
                  )
                }
              >
                CSV
              </button>
            </div>
          </div>
          <Advanced name={t("Component flow · %", "组分流向 · %")}>
            <Flow rows={d.rows} />
            <small>
              {t(
                "Left to right, input to final constituent. See paths above for full labels.",
                "左侧为投入原料，右侧为最终组分。完整名称与中间路径见上表。",
              )}
            </small>
          </Advanced>
        </>,
      )}
      <div className="duo">
        {card(t("Aroma wheel", "香气轮"), <Wheel r={r} />)}
        {card(
          t("Cost contribution", "原料成本贡献"),
          <Bars
            rows={r.parts.map((x) => [title(x), x.cost])}
            unit={d.currency}
          />,
        )}
      </div>
      {card(
        t("Compare versions", "版本比较"),
        <>
          <small>
            {t(
              "Select saved formulas with the same basis. Differences are relative to the current formula.",
              "选择相同百分比基准的已存配方，差异以当前配方为参照。",
            )}
          </small>
          {historyRows.map((h) => (
            <label className="check" key={h.id}>
              <input
                type="checkbox"
                checked={selected.includes(h.id)}
                onChange={() =>
                  S(
                    selected.includes(h.id)
                      ? selected.filter((id) => id !== h.id)
                      : [...selected, h.id],
                  )
                }
              />
              {h.doc.name} · {h.time}
            </label>
          ))}
          {Array.isArray(compare) && (
            <>
              <Grid
                cols={["", ...titles]}
                rows={[
                  ["g", ...docs.map((x) => attempt("formula", x).g)],
                  ["g/mL", ...docs.map((x) => attempt("formula", x).density)],
                  [
                    t("Batch cost", "批次成本"),
                    ...docs.map(
                      (x) => fmt(attempt("formula", x).cost) + " " + x.currency,
                    ),
                  ],
                  [
                    t("Unique components", "独立组分"),
                    ...docs.map(
                      (x) => new Set(leaves(x.rows).map(identity)).size,
                    ),
                  ],
                  ...compare.map((x) => [
                    x.name,
                    ...x.values.map((v, i) => (
                      <span
                        className="heat"
                        style={{
                          background: "rgba(18,89,239," + v * 0.003 + ")",
                        }}
                      >
                        {fmt(v, 4)}%{" "}
                        {i
                          ? " (" +
                            (x.delta[i] > 0 ? "+" : "") +
                            fmt(x.delta[i], 3) +
                            ")"
                          : ""}
                      </span>
                    )),
                  ]),
                ]}
              />
              <h3>
                {titles[1]} − {titles[0]} · {t("percentage points", "百分点")}
              </h3>
              <Waterfall rows={compare} />
            </>
          )}
        </>,
      )}
    </div>
  );
}
export function Notebook({ doc, load, notify }) {
  const [entries, E] = useRecord("experiments", []),
    [d, D] = useState({}),
    [photo, P] = useState(null),
    [visible, V] = useState(null);
  async function save() {
    let id = uid(),
      entry = {
        id,
        code:
          "EXP-" +
          localDate().replaceAll("-", "") +
          "-" +
          id.slice(0, 5).toUpperCase(),
        blind: uid().slice(0, 6).toUpperCase(),
        date: new Date().toLocaleString(),
        doc,
        ...d,
        photo: !!photo,
        scores: [],
      };
    if (photo)
      try {
        await put("photo-" + id, photo);
      } catch {
        return notify(t("Photo storage unavailable", "无法保存照片"));
      }
    if (E([entry, ...entries])) {
      D({});
      P(null);
      document.getElementById("lab-photo").value = "";
    }
  }
  return (
    <div className="stack">
      {card(
        t("New experiment", "新建实验"),
        <>
          <p>
            {doc.name || t("Current editor snapshot", "当前编辑器快照")} ·{" "}
            {doc.rows.length} {t("materials", "种原料")}
          </p>
          {columnsForNotes().map(([k, e, z]) => (
            <Field key={k} {...pair(d, D)} txt k={k} l={t(e, z)} />
          ))}
          <label>
            {t("Attach photo · local only", "添加照片 · 仅本机")}
            <input
              id="lab-photo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => P(e.target.files[0])}
            />
          </label>
          <button
            className="primary"
            onClick={save}
            disabled={!doc.rows.length || !!attempt("formula", doc).issue}
          >
            {t("Record formula snapshot", "保存实验与配方快照")}
          </button>
          <button onClick={() => saveFile("experiments.json", entries)}>
            {t("Export notes without photos", "导出记录（不含照片）")}
          </button>
        </>,
      )}
      {entries.map((e) => (
        <Evaluation
          key={e.id}
          e={e}
          save={(p) =>
            E(entries.map((x) => (x.id === e.id ? { ...x, ...p } : x)))
          }
          load={load}
        />
      ))}
    </div>
  );
}
function columnsForNotes() {
  return [
    ["lots", "Material lots", "原料批号"],
    ["env", "Temperature / humidity", "温湿度与环境"],
    ["reason", "What changed and why", "修改内容与原因"],
  ];
}
function Evaluation({ e, save, load }) {
  const [d, D] = useState({}),
    [photo, P] = useState("");
  return card(
    t("Blind sample ", "盲样 ") + e.blind,
    <>
      <div className="grid">
        {[
          ["judge", "Panelist ID", "评测人代号"],
          ["point", "Time point", "评价时间点"],
          ["score", "Score 0–10", "评分 0–10"],
          ["comment", "Notes", "感官记录"],
        ].map(([k, en, zh]) => (
          <Field
            key={k}
            {...pair(d, D)}
            k={k}
            txt={k !== "score"}
            l={t(en, zh)}
          />
        ))}
      </div>
      <button
        disabled={!d.judge || d.score == null || d.score < 0 || d.score > 10}
        onClick={() => {
          save({
            scores: [...e.scores, { ...d, time: new Date().toLocaleString() }],
          });
          D({});
        }}
      >
        {t("Add rating", "添加评价")}
      </button>
      <Advanced name={t("Reveal sample & results", "揭晓样品与结果")}>
        <b>
          {e.code} · {e.date} · {e.doc.name}
        </b>
        {columnsForNotes().map(([k, en, zh]) => (
          <p key={k}>
            {t(en, zh)}　{e[k] || "—"}
          </p>
        ))}
        {e.photo && (
          <button
            onClick={async () => {
              if (photo) {
                URL.revokeObjectURL(photo);
                P("");
              } else {
                let file = await get("photo-" + e.id);
                if (file) P(URL.createObjectURL(file));
              }
            }}
          >
            {t("Toggle photo", "查看或收起照片")}
          </button>
        )}
        {photo && <img src={photo} alt={e.code} style={{ maxWidth: "100%" }} />}
        {e.scores.length > 0 && (
          <>
            <Metric
              l={t("Average", "平均分")}
              v={e.scores.reduce((s, x) => s + x.score, 0) / e.scores.length}
            />
            <Grid
              cols={t(
                ["Time", "Judge", "Point", "Score", "Notes"],
                ["时间", "代号", "阶段", "评分", "记录"],
              )}
              rows={e.scores.map((x) => [
                x.time,
                x.judge,
                x.point,
                x.score,
                x.comment,
              ])}
            />
          </>
        )}
        <button onClick={() => load(e.doc)}>
          {t("Restore in editor", "在编辑器中恢复")}
        </button>
      </Advanced>
    </>,
  );
}
