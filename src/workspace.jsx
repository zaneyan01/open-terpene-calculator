import React, { useState } from "react";
import { t, fmt, title } from "./ui";
import { attempt, Issue, card, Tabs, useRecord } from "./common";
import { Equations, Applications } from "./math";
import { Research, Notebook } from "./research";
import { Stock, Costs, Run, Optimize, Planning } from "./production";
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
            <Issue code={r.issue || "DENSITY"} />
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
