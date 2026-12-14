import React, { useState } from "react";
import { t, fmt, title } from "./ui";
import { attempt, Issue, card, Tabs, useRecord } from "./common";
import { Equations, Applications } from "./math";
import { Research, Notebook } from "./research";
import { Stock, Costs, Run, Optimize, Planning } from "./production";
import { defaults } from "./state";
import { Reports } from "./reports";
export default function Workspace(props) {
  const { doc, go, nav, tab } = props;
  const [store, write] = useRecord("stock", {
    lots: [],
    runs: [],
    active: null,
  });
  const r = attempt("formula", doc);
  const names = t(
    [
      "Calculations",
      "Applications",
      "Analysis",
      "Optimization",
      "Experiments",
      "Planning",
      "Inventory",
      "Weighing",
      "Costs",
      "Reports",
    ],
    [
      "高级计算",
      "应用场景",
      "配方分析",
      "配方优化",
      "实验记录",
      "生产计划",
      "库存台账",
      "逐项称量",
      "成本核算",
      "检测报告",
    ],
  );
  const Module = [
    Equations,
    Applications,
    Research,
    Optimize,
    Notebook,
    Planning,
    Stock,
    Run,
    Costs,
    Reports,
  ][tab];
  const blocking =
    [2, 3, 5, 8].includes(tab) && (r.issue || (!r.g && tab !== 2));
  const input = tab > 1 && tab !== 7;
  const canTry = !doc.rows.length && !doc.name && !doc.notes && !doc.lot;
  function tryExample() {
    if (!canTry) return;
    props.load({
      ...defaults,
      page: 1,
      basis: "mass",
      amount: 100,
      unit: "g",
      name: t("Example · simulated data", "示例 · 模拟数据"),
      notes: t(
        "Fictional data for exploring the tools only.",
        "仅供熟悉工具的虚构数据。",
      ),
      rows: [
        {
          name: t("Sample A", "样品 A"),
          odor: "citrus",
          percent: 50,
          price: 1.2,
          density: 0.9,
        },
        {
          name: t("Sample B", "样品 B"),
          odor: "floral",
          percent: 30,
          price: 1.8,
          density: 0.95,
        },
        {
          name: t("Sample C", "样品 C"),
          odor: "woody",
          percent: 20,
          price: 0.8,
          density: 1,
        },
      ],
    });
    go(tab);
  }
  return (
    <div className="stack studio">
      <Tabs names={names} index={tab} set={go} />
      {input && (
        <div className="context flex">
          <div>
            <small>{t("Editor draft", "编辑器草稿")}</small>
            <strong>
              {doc.name || t("Untitled", "未命名")} · {doc.rows.length}{" "}
              {t("rows", "行")} · {fmt(r.g)} g · {fmt(r.mL)} mL
            </strong>
          </div>
          <button onClick={() => nav(1)}>
            {t("Edit formula", "编辑配方")} →
          </button>
        </div>
      )}
      {blocking ? (
        card(
          names[tab],
          <>
            <p>
              {t(
                "Open the formula editor and add ingredients. Percentages must total 100%. Mass-based planning also needs the mass of each ingredient.",
                "请先在配方编辑器添加原料，合计为 100%。生产、优化与成本还需要每项原料的质量。",
              )}
            </p>
            {canTry ? (
              <>
                <button className="primary" onClick={tryExample}>
                  {t("Try a sample formula", "载入示例配方试用")}
                </button>
                <small>
                  {t(
                    "Loads a 100 g draft with fictional ingredients, densities and prices. Nothing is saved automatically.",
                    "将载入 100 g 示例草稿。原料、密度和价格均为虚构值，不会自动保存。",
                  )}
                </small>
              </>
            ) : (
              <Issue code={r.issue || "DENSITY"} />
            )}
            <button onClick={() => nav(1)}>
              {t("Go to editor", "前往配方编辑器")}
            </button>
          </>,
        )
      ) : (
        <Module {...{ ...props, r, store, write }} />
      )}
    </div>
  );
}
