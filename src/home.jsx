import React from "react";
import {
  ArrowUpRight,
  Calculator,
  LayoutGrid,
  ChartNoAxesCombined,
  SlidersHorizontal,
  NotebookPen,
  ClipboardList,
  Warehouse,
  Scale,
  ReceiptText,
  ScanLine,
} from "lucide-react";
import { t } from "./ui";
import "./home.css";

// Indexes correspond to the workbench tabs. Keep reading order row by row.
const tools = [
  [
    0,
    Calculator,
    "Advanced math",
    "高级计算",
    "Purity & dilution",
    "纯度修正、多级稀释与合批",
  ],
  [
    2,
    ChartNoAxesCombined,
    "Formula analysis",
    "配方分析",
    "Aroma & versions",
    "香气轮与多版本对比",
  ],
  [
    5,
    ClipboardList,
    "Production plan",
    "生产计划",
    "Loss & minimum batch",
    "损耗、缺料与最小批量",
  ],
  [
    1,
    LayoutGrid,
    "Applications",
    "应用场景",
    "16 application types",
    "饮料、扩香等 16 个场景",
  ],
  [
    3,
    SlidersHorizontal,
    "Optimization",
    "配方优化",
    "Budget & limits",
    "按预算和原料限制求解",
  ],
  [
    6,
    Warehouse,
    "Inventory",
    "库存台账",
    "Lots, expiry & quantities",
    "批号、有效期与库存量",
  ],
  [
    8,
    ReceiptText,
    "Costing",
    "成本核算",
    "Pack sizes & unit cost",
    "多规格与单件成本",
  ],
  [
    4,
    NotebookPen,
    "Experiments",
    "实验记录",
    "Photos & blind scoring",
    "照片、盲样与多人评分",
  ],
  [
    7,
    Scale,
    "Weighing",
    "逐项称量",
    "Actuals & deviations",
    "实称记录与超差提醒",
  ],
];

export function jumpToCalculator() {
  const heading = document.getElementById("quick-calc");
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start" });
}

export function HomeTools({ go }) {
  return (
    <section
      className="home-tools"
      aria-label={t("Workbench shortcuts", "工作区快捷入口")}
    >
      <button className="report-entry" onClick={() => go(9)}>
        <span className="report-tag">
          <ScanLine /> COA <span>·</span> OCR
        </span>
        <strong>{t("Lab reports", "检测报告识别")}</strong>
        <span className="report-types">
          {t("PDF, images & tables", "PDF、图片与表格")}
        </span>
        <span className="report-open">
          {t("Open reader", "打开识别工具")}
          <ArrowUpRight />
        </span>
      </button>
      <div className="tool-grid">
        {tools.map(([id, Icon, en, zh, detail, hint]) => (
          <button
            key={id}
            className="tool-link"
            onClick={() => go(id)}
            data-tool={id}
          >
            <span className="tool-mark">
              <Icon />
            </span>
            <span>
              <strong>{t(en, zh)}</strong>
              <small>{t(detail, hint)}</small>
            </span>
            <ArrowUpRight className="tool-arrow" />
          </button>
        ))}
      </div>
    </section>
  );
}
