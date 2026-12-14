import { switchRows } from "../engine/index.js";
import React, { useState } from "react";
import { t, title, Field, Select, Metric, Advanced, fmt } from "./ui";
import {
  pair,
  Grid,
  Issue,
  attempt,
  Numeric,
  card,
  identity,
  uid,
  csv,
  useRecord,
  localDate,
  saveFile,
} from "./common";
import { Bars } from "./research";
const eligible = (a, x) =>
  a.id === identity(x) && (!a.expiry || a.expiry >= localDate());
const available = (lots, x) =>
  lots.filter((a) => eligible(a, x)).reduce((s, a) => s + a.g, 0);
export function Stock({ doc, store, write }) {
  let [a, A] = useState({ date: localDate() }),
    p = pair(a, A);
  const lots = store.lots,
    rows = doc.rows;
  function receive() {
    const x = rows.find((x) => identity(x) === a.id) || { name: a.name };
    if (!x.name?.trim() || !a.lot?.trim() || !(a.g > 0)) return;
    const record = {
      ...a,
      name: x.name,
      id: identity(x),
      uuid: uid(),
      received: a.g,
    };
    if (write({ ...store, lots: [record, ...lots] })) A({ date: localDate() });
  }
  return (
    <div className="stack">
      {card(
        t("Receive stock", "批次入库"),
        <>
          <Select
            {...p}
            k="id"
            l={t("Ingredient", "原料")}
            opts={[
              ["", t("Enter name", "手动输入")],
              ...rows.map((x) => [identity(x), title(x) + " · " + identity(x)]),
            ]}
          />
          {!a.id && <Field {...p} k="name" txt l={t("Name", "原料名称")} />}
          <Numeric
            d={a}
            S={A}
            items={[
              ["lot", "Lot", "批号", { txt: true }],
              ["g", "Received g", "入库 g"],
              ["supplier", "Supplier", "供应商", { txt: true }],
              [
                "date",
                "Purchase date",
                "采购日期",
                { txt: true, type: "date" },
              ],
              ["expiry", "Expiry", "有效期至", { txt: true, type: "date" }],
            ]}
          />
          <button
            className="primary"
            onClick={receive}
            disabled={!a.lot || !(a.g > 0) || (!a.id && !a.name)}
          >
            {t("Receive lot", "登记入库")}
          </button>
        </>,
      )}
      {card(
        t("Stock ledger", "库存台账"),
        <>
          <small>
            {t(
              "Matched by CAS first, otherwise name. Expired lots excluded. Blank expiry is unverified.",
              "优先按 CAS 匹配，否则按名称。过期不计可用量，未填有效期须另行核实。",
            )}
          </small>
          <Grid
            cols={t(
              [
                "Ingredient",
                "Lot",
                "Supplier",
                "Purchased",
                "Expiry",
                "In g",
                "Left g",
                "Action",
              ],
              [
                "原料",
                "批号",
                "供应商",
                "采购日",
                "到期日",
                "入库 g",
                "结余 g",
                "操作",
              ],
            )}
            rows={lots.map((x) => [
              x.name,
              x.lot,
              x.supplier,
              x.date,
              x.expiry
                ? x.expiry +
                  (x.expiry < localDate()
                    ? t(" · Expired", " · 已过期")
                    : Date.parse(x.expiry) - Date.now() < 30 * 864e5
                      ? t(" · Due soon", " · 即将到期")
                      : "")
                : "—",
              x.received,
              x.g,
              <button
                onClick={() => {
                  let val = prompt(
                    t("New verified balance in g", "复核后结余 g"),
                    x.g,
                  );
                  if (val?.trim() && Number.isFinite(+val) && +val >= 0)
                    write({
                      ...store,
                      lots: lots.map((a) =>
                        a.uuid === x.uuid ? { ...a, g: +val } : a,
                      ),
                      adjustments: [
                        ...(store.adjustments || []),
                        {
                          at: new Date().toISOString(),
                          lot: x.lot,
                          id: x.id,
                          from: x.g,
                          to: +val,
                        },
                      ],
                    });
                }}
              >
                {t("Recount", "盘点")}
              </button>,
            ])}
          />
          <div className="toolbar">
            <button onClick={() => csv("stock", lots)}>CSV</button>
            <button onClick={() => saveFile("ledger.json", store)}>
              {t("Export full ledger", "导出台账与生产记录")}
            </button>
          </div>
        </>,
      )}
    </div>
  );
}
export function massRows(r, lots) {
  if (!r.g) return [];
  return r.parts.map((x) => ({
    ...x,
    percent: Math.min(100, (100 * x.g) / r.g),
    stock: available(lots, x),
  }));
}
export function Planning({ doc, r, store, write, load, go }) {
  let [d, D] = useRecord("planning", {
      loss: 0,
      relative: 1,
      tolerance: 0.01,
      lot: "",
      unc: {},
    }),
    p = pair(d, D);
  let rows = massRows(r, store.lots).map((x) => ({
    ...x,
    uncertainty: d.unc[identity(x)],
  }));
  const result = attempt("planning", {
    rows,
    total: r.g,
    loss: d.loss,
    relative: d.relative,
    step: doc.precision,
    pieces: doc.pieces,
  });
  const largest = Math.max(...(result.parts || []).map((x) => x.sigma), 1e-12);
  function start() {
    if (store.active) return go(7);
    if (
      write({
        ...store,
        active: {
          id: uid(),
          name: doc.name,
          lot: d.lot || "LOT-" + uid().slice(0, 8),
          steps: result.parts,
          tolerance: d.tolerance,
          actuals: [],
          started: new Date().toISOString(),
          paused: false,
        },
      })
    )
      go(7);
  }
  return (
    <div className="stack">
      {card(
        t("Production plan", "生产计划"),
        <>
          <Numeric
            d={d}
            S={D}
            items={[
              ["loss", "Measured loss %", "实测损耗 %"],
              ["relative", "Rounding limit %", "允许取整误差 %"],
              ["tolerance", "Weighing tolerance ±g", "称量允许偏差 ±g"],
              ["lot", "Batch ID", "生产批号", { txt: true }],
            ]}
          />
          <small>
            {t(
              "Target net mass and scale resolution come from the editor. The minimum assumes only a half-step rounding bound, not a certified minimum weight.",
              "净重和秤精度来自配方编辑器。最小值仅按半个分度的取整误差估算，不能替代秤的校准结果。",
            )}
          </small>
          {result.issue ? (
            <Issue code={result.issue} />
          ) : (
            <>
              <div className="grid">
                {[
                  [result.feed, "Prepare g", "应备 g"],
                  [result.lossG, "Loss g", "损耗 g"],
                  [result.minG, "Minimum per row g", "每项最小 g"],
                  [result.minimum, "Minimum net batch g", "最小净批量 g"],
                  [result.max, "Stock ceiling g", "库存最大净产量 g"],
                  [result.maxUnits, "Possible pieces", "最多件数"],
                ].map(([v, e, z]) => (
                  <Metric key={e} l={t(e, z)} v={v} />
                ))}
              </div>
              <Grid
                cols={t(
                  [
                    "Material",
                    "Target g",
                    "Rounded g",
                    "Stock g",
                    "Buy g",
                    "Resolution",
                  ],
                  [
                    "原料",
                    "目标 g",
                    "取整 g",
                    "可用库存 g",
                    "需采购 g",
                    "分度检查",
                  ],
                )}
                rows={result.parts.map((x) => [
                  x.name,
                  x.g,
                  x.rounded,
                  x.stock,
                  x.short,
                  x.adequate ? "✓" : t("Too small", "低于精度"),
                ])}
              />
              <div className="toolbar">
                <button
                  onClick={() =>
                    csv(
                      "purchase",
                      result.parts
                        .filter((x) => x.short > 0)
                        .map(({ name, stock, short }) => ({
                          name,
                          stock,
                          short,
                        })),
                    )
                  }
                  disabled={!result.parts.some((x) => x.short > 0)}
                >
                  {t("Purchase list", "采购清单")}
                </button>
                <button
                  onClick={() =>
                    csv(
                      "weighing",
                      result.parts.map(({ name, g, rounded, delta }) => ({
                        lot: d.lot,
                        name,
                        g,
                        rounded,
                        delta,
                        actual: "",
                      })),
                    )
                  }
                >
                  {t("Weighing sheet", "称量表")}
                </button>
                <button onClick={() => go(6)}>
                  {t("Stock ledger", "库存台账")}
                </button>
                <button
                  className="primary"
                  disabled={
                    !store.active &&
                    (!(d.tolerance >= 0) ||
                      d.tolerance == null ||
                      result.parts.some(
                        (x) =>
                          !x.rounded ||
                          !x.adequate ||
                          Math.abs(x.delta) > d.tolerance + 1e-10,
                      ))
                  }
                  onClick={start}
                >
                  {store.active
                    ? t("Resume existing run", "继续现有批次")
                    : t("Start weighing", "开始称量")}
                </button>
              </div>
              <small>
                {t(
                  "If weighing is unavailable, increase the batch or check scale resolution and tolerance.",
                  "若不能开始，请增大批量或复核秤精度与允许偏差。",
                )}
              </small>
            </>
          )}
        </>,
      )}
      {result.parts &&
        card(
          t("Uncertainty · ±1σ", "误差传播 · ±1σ"),
          <>
            <small>
              {t(
                "Enter independent standard uncertainties in grams. Blank uses resolution / √12. Bars are ±1σ in percentage points, on a common scale.",
                "填写独立标准不确定度 g。留空按分度值 / √12。区间使用统一尺度，单位为百分点。",
              )}
            </small>
            {result.parts.map((x) => (
              <div key={identity(x)} className="grid">
                <Field
                  d={{ u: x.uncertainty }}
                  k="u"
                  l={x.name + " σ g"}
                  set={(q) =>
                    D({ ...d, unc: { ...d.unc, [identity(x)]: q.u } })
                  }
                />
                <div>
                  <small>
                    {fmt(x.percent)}% ± {fmt(x.sigma)} pp
                  </small>
                  <div className="interval">
                    <i style={{ width: (100 * x.sigma) / largest + "%" }} />
                  </div>
                </div>
              </div>
            ))}
            <Metric
              l={t("Combined mass σ", "合计质量 σ")}
              v={result.sigmaG}
              unit="g"
            />
          </>,
        )}
    </div>
  );
}
export function Run({ store, write, notify, go }) {
  let [g, G] = useState(null),
    [lot, L] = useState(""),
    active = store.active;
  const i = active?.actuals.length,
    x = active?.steps[i],
    diff = x && g != null ? g - x.g : null;
  function patch(a) {
    return write({ ...store, active: { ...active, ...a } });
  }
  function next() {
    if (
      !x ||
      active.paused ||
      !(g > 0) ||
      Math.abs(diff) > active.tolerance + 1e-10
    )
      return;
    if (
      patch({
        actuals: [
          ...active.actuals,
          {
            name: x.name,
            id: identity(x),
            target: x.g,
            actual: g,
            error: diff,
            lot,
            at: new Date().toISOString(),
          },
        ],
      })
    ) {
      G(null);
      L("");
    }
  }
  function finish(debit) {
    const lots = store.lots.map((x) => ({ ...x })),
      moves = [];
    if (debit)
      for (let a of active.actuals) {
        let remaining = a.actual;
        for (let x of lots
          .filter(
            (x) =>
              x.id === a.id &&
              (!a.lot || a.lot === x.lot) &&
              (!x.expiry || x.expiry >= localDate()),
          )
          .sort((a, b) =>
            (a.expiry || "9999").localeCompare(b.expiry || "9999"),
          )) {
          let used = Math.min(remaining, x.g);
          if (used > 0)
            moves.push({ uuid: x.uuid, lot: x.lot, name: a.name, g: used });
          x.g -= used;
          remaining -= used;
        }
        if (remaining > 1e-8)
          return notify(
            t(
              "Insufficient eligible stock. Nothing deducted.",
              "可用库存不足，未扣减任何原料。",
            ),
          );
      }
    const done = {
      ...active,
      moves,
      debited: debit,
      completed: new Date().toISOString(),
    };
    write({ ...store, active: null, lots, runs: [done, ...store.runs] });
  }
  return (
    <div className="stack">
      {active ? (
        card(
          active.lot,
          <>
            <progress max={active.steps.length} value={i} />
            <div className="flex">
              <b>
                {active.name} · {i} / {active.steps.length}
              </b>
              <b>Σ {fmt(active.actuals.reduce((s, x) => s + x.actual, 0))} g</b>
            </div>
            {x ? (
              <>
                {active.paused ? (
                  <button onClick={() => patch({ paused: false })}>
                    {t("Resume", "继续称量")}
                  </button>
                ) : (
                  <>
                    <h2>
                      {i + 1}. {x.name}
                    </h2>
                    <div className="big">{fmt(x.rounded)} g</div>
                    <small>
                      {t("Theoretical", "理论量")} {fmt(x.g)} g · ±
                      {active.tolerance} g
                    </small>
                    <Field
                      d={{ g }}
                      k="g"
                      l={t("Actual g", "实称 g")}
                      set={(p) => G(p.g)}
                    />
                    <Field
                      d={{ lot }}
                      k="lot"
                      txt
                      l={t(
                        "Lot (blank = earliest expiry)",
                        "批号（留空按先到期出库）",
                      )}
                      set={(p) => L(p.lot)}
                    />
                    {diff != null && (
                      <p
                        role={
                          Math.abs(diff) > active.tolerance + 1e-10
                            ? "alert"
                            : "status"
                        }
                      >
                        Δ {fmt(diff)} g{" "}
                        {Math.abs(diff) > active.tolerance + 1e-10 &&
                          t("Outside tolerance", "超出允许误差")}
                      </p>
                    )}
                    <div className="toolbar">
                      <button
                        className="primary"
                        onClick={next}
                        disabled={
                          !(g > 0) || Math.abs(diff) > active.tolerance + 1e-10
                        }
                      >
                        {t("Confirm & next", "确认并继续")}
                      </button>
                      <button onClick={() => patch({ paused: true })}>
                        {t("Pause", "暂停")}
                      </button>
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                <small>
                  {t(
                    "Review all weights. A blank lot uses earliest expiry first.",
                    "请核对实称数据。未填原料批号时，优先扣减最早到期批次。",
                  )}
                </small>
                <button onClick={() => finish(false)}>
                  {t("Archive without stock change", "只存档，不扣库存")}
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    if (
                      confirm(
                        t(
                          "Deduct actual weights and archive?",
                          "按实称量扣减库存并存档？",
                        ),
                      )
                    )
                      finish(true);
                  }}
                >
                  {t("Deduct & archive", "出库并存档")}
                </button>
              </>
            )}
            <Grid
              cols={t(
                ["Material", "Target", "Actual", "Error", "Lot"],
                ["原料", "理论", "实称", "偏差", "批号"],
              )}
              rows={active.actuals.map((a) => [
                a.name,
                a.target,
                a.actual,
                a.error,
                a.lot,
              ])}
            />
            <div className="toolbar">
              {i > 0 && (
                <button
                  onClick={() => {
                    if (confirm(t("Reopen previous step?", "重新记录上一步？")))
                      patch({ actuals: active.actuals.slice(0, -1) });
                  }}
                >
                  {t("Undo last", "撤销上一步")}
                </button>
              )}
              <button
                onClick={() => {
                  if (
                    confirm(
                      t(
                        "Cancel this run without changing inventory?",
                        "取消批次且不修改库存？",
                      ),
                    )
                  )
                    write({
                      ...store,
                      active: null,
                      runs: [{ ...active, cancelled: true }, ...store.runs],
                    });
                }}
              >
                {t("Cancel run", "取消并记录")}
              </button>
            </div>
          </>,
        )
      ) : (
        <div className="toolbar">
          <button className="primary" onClick={() => go(5)}>
            {t("Open production plan", "前往生产计划")}
          </button>
          <p>
            {t(
              "Start weighing from your plan. Completed runs appear below.",
              "从生产计划开始称量，完成的批次会显示在下方。",
            )}
          </p>
        </div>
      )}
      {store.runs.map((a) => (
        <div key={a.id} className="glass stack run">
          <strong>
            {a.lot} · {a.started} ·{" "}
            {a.cancelled
              ? t("Canceled", "已取消")
              : a.debited
                ? t("Deducted", "已出库")
                : t("Archived", "已存档")}
          </strong>
          <div className="toolbar">
            <button onClick={() => csv(a.lot, a.actuals)}>CSV</button>
            <button onClick={() => saveFile(a.lot + ".json", a)}>JSON</button>
          </div>
        </div>
      ))}
    </div>
  );
}
export function Optimize({ doc, r, store, load }) {
  const [opt, O] = useState({ goal: "cost", limitStock: false, bounds: {} }),
    [result, R] = useState(null);
  const update = (p) => {
    O({ ...opt, ...p });
    R(null);
  };
  const rows = massRows(r, store.lots).map((x) => ({
    ...x,
    ...opt.bounds[identity(x)],
  }));
  const audit = attempt("audit", {
    rows,
    limits: rows.map((x) => ({
      name: x.name,
      low: x.low ?? 0,
      highLimit: x.highLimit ?? 100,
    })),
  });
  return card(
    t("Mass constraints", "质量配比约束"),
    <>
      <small>
        {t(
          "Use mass %. Prices come from the editor, inventory from the stock ledger. Bounds are your own specifications. A candidate does not establish equivalence.",
          "按质量百分比求解。价格来自编辑器，库存来自台账。上下限由用户提供，候选结果不保证风味等同。",
        )}
      </small>
      <Select
        d={opt}
        set={update}
        k="goal"
        l={t("Objective", "目标")}
        opts={[
          ["cost", t("Lowest cost", "最低成本")],
          ["stock", t("Use stock first", "优先消耗库存")],
          ["fewest", t("Fewest ingredients", "最少种类")],
        ]}
      />
      <Field
        d={opt}
        set={update}
        k="budget"
        l={t("Budget", "预算") + " " + doc.currency}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={opt.limitStock}
          onChange={(e) => update({ limitStock: e.target.checked })}
        />
        {t("Use only available stock", "仅使用库存")}
      </label>
      {rows.map((x, i) => {
        const k = identity(x),
          change = (p) =>
            update({
              bounds: { ...opt.bounds, [k]: { ...opt.bounds[k], ...p } },
            });
        return (
          <div key={i} className="bounds">
            <strong>
              {x.name} · {fmt(x.percent, 3)}%
            </strong>
            {["low", "highLimit"].map((f, j) => (
              <Field
                key={f}
                d={x}
                k={f}
                set={change}
                placeholder={j ? "100" : "0"}
                l={j ? t("Max", "上限") : t("Min", "下限")}
              />
            ))}
            {["locked", "ban"].map((f, j) => (
              <label className="check" key={f}>
                <input
                  type="checkbox"
                  checked={!!x[f]}
                  onChange={(e) => change({ [f]: e.target.checked })}
                />
                {j ? t("Exclude", "排除") : t("Lock", "锁定")}
              </label>
            ))}
          </div>
        );
      })}
      {audit.warnings
        ?.filter((s) => s.startsWith("LIMIT"))
        .map((x, i) => (
          <p role="alert" key={i}>
            {t("Outside user limits", "超出自定范围")} · {x.slice(6)}
          </p>
        ))}
      <button
        className="primary"
        onClick={() =>
          R(
            attempt("optimize", {
              ...opt,
              total: r.g,
              rows: rows.map((x) => ({
                ...x,
                low: x.low ?? 0,
                highLimit: x.highLimit ?? 100,
              })),
            }),
          )
        }
      >
        {t("Find candidate", "求解候选配方")}
      </button>
      <Issue code={result?.issue} />
      {result?.parts && (
        <>
          <Bars rows={result.parts.map((x) => [x.name, x.percent])} unit="%" />
          <Metric
            l={t("Cost", "原料成本")}
            v={result.cost}
            unit={doc.currency}
          />
          <button
            onClick={() => {
              let rebased;
              try {
                rebased = switchRows(doc.rows, doc.basis, "mass");
              } catch {
                return alert(
                  t(
                    "Missing density in nested material.",
                    "缺少嵌套原料密度。",
                  ),
                );
              }
              load({
                ...doc,
                unit: "g",
                amount: r.g,
                basis: "mass",
                rows: rebased.map((x, i) => ({
                  ...x,
                  percent: result.parts[i].percent,
                  locked: rows[i].locked,
                })),
              });
            }}
          >
            {t("Open as mass-based draft", "按质量基准打开为草稿")}
          </button>
        </>
      )}
    </>,
  );
}
export function Costs({ doc, r }) {
  let [d, D] = useRecord("cost", { loss: 0, orders: [] });
  let fields = [
    ["bottle", "Bottle", "瓶子"],
    ["cap", "Cap", "瓶盖"],
    ["label", "Label", "标签"],
    ["box", "Box", "包装盒"],
    ["labor", "Labor", "人工"],
    ["plant", "Equipment", "设备分摊"],
    ["lab", "Testing", "检测费"],
    ["shipment", "Shipping", "运费"],
  ];
  const sum = (a, b) =>
    fields.slice(a, b).reduce((s, [k]) => s + (d[k] || 0), 0);
  const orders = [{ grams: r.g / doc.pieces, units: doc.pieces }, ...d.orders];
  const calc = attempt("costing", {
    perG: r.cost == null ? null : r.cost / r.g,
    orders: orders.map((x) => ({
      ...x,
      pack: sum(0, 4),
      fixed: sum(4),
      loss: d.loss,
    })),
  });
  return card(
    t("Order costs", "订单成本") + " · " + doc.currency,
    <>
      <small>
        {t(
          "First four charges per unit, remaining four per order. Empty extras count as zero. Enter prices for each material in the formula.",
          "前四项按件，后四项按订单。空白附加费按零计，须先填写配方中各项单价。",
        )}
      </small>
      <Numeric d={d} S={D} items={[...fields, ["loss", "Loss %", "损耗 %"]]} />
      {d.orders.map((x, i) => (
        <div key={i} className="flex">
          <Numeric
            d={x}
            S={(v) =>
              D({ ...d, orders: d.orders.map((y, j) => (i === j ? v : y)) })
            }
            items={[
              ["grams", "g / unit", "单件 g"],
              ["units", "Units", "件数"],
            ]}
          />
          <button
            onClick={() =>
              D({ ...d, orders: d.orders.filter((_, j) => j !== i) })
            }
          >
            ×
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          D({
            ...d,
            orders: [
              ...d.orders,
              { units: doc.pieces, grams: r.g / doc.pieces },
            ],
          })
        }
      >
        {t("Add order size", "增加订单规格")}
      </button>
      {calc.issue ? (
        <Issue code={r.cost == null ? "PRICE" : calc.issue} />
      ) : (
        <>
          <Grid
            cols={t(
              ["g / unit", "Units", "Material", "Total", "Per unit"],
              ["单件 g", "数量", "原料", "合计", "单件成本"],
            )}
            rows={calc.map((x) => [
              x.grams,
              x.units,
              x.material,
              x.cost,
              x.perUnit,
            ])}
          />
          <Bars
            rows={calc.map((x, i) => [
              i + 1 + " · " + fmt(x.grams) + " g × " + x.units,
              x.perUnit,
            ])}
            unit={doc.currency}
          />
          <button onClick={() => csv("orders", calc)}>CSV</button>
        </>
      )}
    </>,
  );
}
