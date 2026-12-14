import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  FlaskConical,
  Globe,
  Save,
  Share,
  Printer,
  History,
  Copy,
  X,
  Trash2,
} from "lucide-react";
import { isMass, library, schemas } from "../engine/index.js";
import { calc, decode, encode, defaults, safe } from "./state";
import { Quick, Field, t, language, fmt, title, label } from "./ui";
import { Materials, Formula } from "./formula";
import "./style.css";
import "./lab.css";
import { HomeTools, jumpToCalculator } from "./home";

const Workspace = React.lazy(() => import("./workspace.jsx"));

function read(k, otherwise) {
  try {
    return JSON.parse(localStorage.getItem("ot-" + k)) ?? otherwise;
  } catch {
    return otherwise;
  }
}
let initial = defaults,
  invalid = false;
if (location.hash.startsWith("#f="))
  try {
    initial = decode();
  } catch {
    invalid = true;
  }
const repo = "https://github.com/zaneyan01/open-terpene-calculator";
const install =
  repo + "/releases/download/v3.0.0/open-terpene-calculator-3.0.0.tgz";
const config = JSON.stringify(
  {
    mcpServers: {
      "open-terpene": {
        command: "npx",
        args: ["-y", "--package=" + install, "open-terpene", "mcp"],
      },
    },
  },
  null,
  2,
);
function AI({ copy }) {
  return (
    <article className="glass stack prose">
      <h2>{t("Connect a local AI client", "连接本机 AI 客户端")}</h2>
      <ol>
        <li>
          {t(
            "Install Node.js 22.12 or later. Open a client that supports local MCP, such as Claude Desktop.",
            "安装 Node.js 22.12 或更高版本，打开支持本地 MCP 的客户端，例如 Claude Desktop。",
          )}
        </li>
        <li>
          {t(
            "In developer settings, edit the MCP configuration. Merge this entry into existing servers, then restart the client. The first run downloads the package from GitHub.",
            "在开发者设置中编辑 MCP 配置，将下面的条目合并到已有服务列表并重启客户端。首次会从 GitHub 下载程序包。",
          )}
        </li>
        <li>
          {t(
            "Ask “Use open-terpene to split 100 mL at 5% by volume.” Expect 5 mL and 95 mL.",
            "尝试提问“用 open-terpene 按体积拆分 100 mL，比例 5%”。应得到 5 mL 和 95 mL。",
          )}
        </li>
      </ol>
      <pre>{config}</pre>
      <button className="primary" onClick={() => copy(config)}>
        <Copy />
        {t("Copy configuration", "复制配置")}
      </button>
      <small>
        {t(
          "27 tools. The local server uses stdio. For remote clients, deploy the included HTTP worker at /mcp. No report or stock records are automatically sent to AI.",
          "共 27 个工具。本地连接使用 stdio。远程客户端需要部署仓库内的 HTTP 服务，路径为 /mcp。不会自动向 AI 提交本机的报告和库存。",
        )}
      </small>
      <div className="toolbar">
        <a href="./schemas/tools.json">JSON Schema</a>
        <a href="./llms.txt">llms.txt</a>
        <a href="./materials.json">{t("Database", "原料数据")}</a>
        <a href={repo}>GitHub</a>
      </div>
    </article>
  );
}
function Sheet({ d, r }) {
  let formula = d.page === 1;
  return (
    <div className="sheet">
      <h1>{d.name || t("Batch sheet", "生产配料单")}</h1>
      <p>
        Open Terpene · {d.lot || "________"} · {d.date} · {label(d.scene)}{" "}
        {d.kind} · {t("Units", "件数")} {d.pieces}
      </p>
      {r.parts ? (
        <>
          <p>
            {t("Target", "目标量")} {fmt(formula ? d.amount : r.total)}{" "}
            {label(d.unit)} ·{" "}
            {(formula ? d.basis === "mass" : isMass(d.unit)) ? "w/w" : "v/v"} ·{" "}
            {t("Scale", "秤精度")} {d.precision} g
          </p>
          {d.mode === "adjust" && !formula && (
            <p>
              {t("Add base / terpenes", "补加基底 / 萜烯")} {fmt(r.addBase)} /{" "}
              {fmt(r.addTerpenes)} {d.unit}
            </p>
          )}
          <table>
            <thead>
              <tr>
                {[
                  t("Check", "确认"),
                  t("Material", "原料"),
                  "%",
                  "g",
                  "mL",
                  t("Weigh g", "称量 g"),
                  "Δ g",
                  t("Actual", "实称"),
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.parts.map((x, i) => (
                <tr key={i}>
                  <td>□</td>
                  <td>{formula ? title(x) : label(x.name)}</td>
                  {[x.percent, x.g, x.mL, x.rounded, x.error].map((v, j) => (
                    <td key={j}>{fmt(v)}</td>
                  ))}
                  <td>______</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            {t("Total", "合计")} {fmt(r.g)} g · {fmt(r.mL)} mL · Δ{" "}
            {fmt(r.error)} g
          </p>
        </>
      ) : r.dose ? (
        <p>
          □ {d.doseValue} {d.doseMode} · {d.amount} {d.unit} · {fmt(r.activeMg)}{" "}
          mg · {d.strength}% → {fmt(r.stockG)} g
        </p>
      ) : (
        <p>
          □ {d.amount} {d.unit} = {fmt(r.amount)} {d.to}
        </p>
      )}
      <p>{d.notes}</p>
      <p>
        {t(
          "Verify all inputs. A dash indicates missing data.",
          "请复核所有输入。横线表示缺少数据。",
        )}
      </p>
      <p>
        {t("Prepared by", "操作人")} ______________　{t("Checked by", "复核人")}{" "}
        ______________
      </p>
    </div>
  );
}
function App() {
  let [zh, Z] = useState(read("lang", navigator.language.startsWith("zh"))),
    [d, D] = useState(initial),
    [page, P] = useState(initial.page),
    [tab, T] = useState(0),
    [custom, M] = useState(read("custom", [])),
    [history, H] = useState(read("history", [])),
    [modal, O] = useState(""),
    [msg, N] = useState(""),
    [link, L] = useState("");
  language(zh);
  document.documentElement.lang = zh ? "zh-CN" : "en";
  const drafts = React.useRef([{ ...defaults }, { ...defaults, page: 1 }]);
  let set = (patch) => D((old) => ({ ...old, ...patch })),
    r = calc(d);
  const pages = t(
    ["Calculator", "Formulas", "Materials", "Workbench", "AI tools"],
    ["计算器", "配方", "材料库", "工作区", "AI 工具"],
  );
  const headings = t(
    [
      "Terpene calculator",
      "Formula editor",
      "Material library",
      "Workbench",
      "AI tools",
    ],
    ["萜烯调配计算器", "配方编辑器", "材料库", "工作区", "AI 工具"],
  );
  function notify(s) {
    N(s);
    clearTimeout(window.otTimer);
    window.otTimer = setTimeout(() => N(""), 4000);
  }
  function store(k, x) {
    try {
      localStorage.setItem("ot-" + k, JSON.stringify(x));
      return true;
    } catch {
      notify(
        t(
          "Storage unavailable. Export your data.",
          "本机存储不可用，请导出数据。",
        ),
      );
      return false;
    }
  }
  function load(x) {
    if (location.hash) window.history.replaceState(null, "", location.pathname);
    if (x.page !== d.page) drafts.current[d.page] = d;
    D(x);
    P(x.page);
    O("");
    window.scrollTo(0, 0);
  }
  function go(i) {
    T(i);
    nav(3);
  }
  function nav(i) {
    P(i);
    if (i < 2 && i !== d.page) {
      drafts.current[d.page] = d;
      D(drafts.current[i]);
    }
    window.scrollTo(0, 0);
  }
  function add(x) {
    let base = d.page === 1 ? d : drafts.current[1];
    load({
      ...base,
      rows: [...base.rows, { ...x, percent: base.rows.length ? 0 : 100 }],
    });
  }
  function edit() {
    if (
      drafts.current[1].rows.length &&
      !confirm(
        t(
          "Replace the editor draft? Save a version first to keep it.",
          "替换编辑器里的草稿？如需保留，请先保存版本。",
        ),
      )
    )
      return;
    load({
      ...d,
      page: 1,
      amount: r.total,
      basis: isMass(d.unit) ? "mass" : "volume",
      rows: r.rows.map((x) => ({
        ...x,
        name:
          x.name === "terp"
            ? "Terpenes"
            : x.name === "base"
              ? "Base"
              : "Diluent",
        zh: x.name === "terp" ? "萜烯" : x.name === "base" ? "基底" : "稀释剂",
        category: x.name === "terp" ? "blend" : "carrier",
      })),
    });
  }
  function save() {
    try {
      let a = [
        {
          doc: safe(d),
          id: crypto.randomUUID(),
          time: new Date().toLocaleString(),
        },
        ...history,
      ];
      if (store("history", a)) {
        H(a);
        O("");
        notify(t("Version saved", "版本已保存"));
      }
    } catch {
      notify(label("INPUT"));
    }
  }
  async function copy(x) {
    try {
      await navigator.clipboard.writeText(x);
      notify(t("Copied", "已复制"));
    } catch {
      notify(t("Select and copy the text manually.", "请选中文字手动复制。"));
    }
  }
  function share() {
    try {
      let url = location.href.split("#")[0] + "#f=" + encode(safe(d));
      if (url.length > 32000)
        return notify(
          t("Link too long. Export JSON.", "链接过长，请导出 JSON。"),
        );
      L(url);
      O("share");
    } catch {
      notify(label("INPUT"));
    }
  }
  React.useEffect(() => {
    function follow() {
      if (location.hash.startsWith("#f="))
        try {
          let data = decode();
          D(data);
          P(data.page);
          O("");
        } catch {
          notify(t("Invalid snapshot", "快照无效"));
        }
    }
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, []);
  let actions = [
    [Save, t("Save", "保存"), () => O("save")],
    [Share, t("Share", "分享"), share],
    [Printer, t("Print", "打印"), () => O("print")],
    [History, t("Versions", "历史版本"), () => O("history")],
  ];
  return (
    <>
      <div className="app">
        <header className="glass">
          <button className="brand" onClick={() => nav(0)}>
            <FlaskConical />
            Open Terpene
          </button>
          <nav>
            {pages.map((x, i) => (
              <button
                aria-current={page === i ? "page" : undefined}
                key={i}
                onClick={() =>
                  i === 0 && page === 0 ? jumpToCalculator() : nav(i)
                }
              >
                {x}
                {(i === 2 || i === 4) && (
                  <span aria-hidden="true" className="nav-total">
                    {i === 2 ? library.length : Object.keys(schemas).length}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <button
            className="lang"
            title={t("简体中文", "English")}
            onClick={() => {
              store("lang", !zh);
              Z(!zh);
            }}
          >
            <Globe />
            {zh ? "EN" : "中文"}
          </button>
        </header>
        <main className={page === 0 ? "home" : undefined}>
          {page === 0 && <HomeTools go={go} />}
          <div className="heading">
            <h1
              id={page === 0 ? "quick-calc" : undefined}
              tabIndex={page === 0 ? -1 : undefined}
            >
              {headings[page]}
            </h1>
            {page < 2 && (
              <div className="toolbar">
                {actions.map(([Icon, l, fn], i) => (
                  <button
                    key={i}
                    disabled={i < 3 && !!r.issue}
                    title={l}
                    aria-label={l}
                    onClick={fn}
                  >
                    <Icon />
                    {i !== 3 && <span>{l}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          {invalid && (
            <p role="alert">
              {t(
                "Invalid shared link. Showing defaults.",
                "分享链接无效，已显示默认示例。",
              )}
            </p>
          )}
          {page === 0 ? (
            <Quick {...{ d, set, r, edit }} />
          ) : page === 1 ? (
            <Formula {...{ d, set, r, history, load, custom, notify, go }} />
          ) : page === 2 ? (
            <Materials
              {...{ custom, add, notify }}
              save={(a) => {
                if (store("custom", a)) {
                  M(a);
                  notify(t("Library updated", "材料库已更新"));
                }
              }}
            />
          ) : page === 3 ? (
            <React.Suspense fallback={<p>…</p>}>
              <Workspace
                {...{
                  doc: d.page === 1 ? d : drafts.current[1],
                  custom,
                  history,
                  load,
                  nav,
                  go,
                  tab,
                  notify,
                }}
              />
            </React.Suspense>
          ) : (
            <AI copy={copy} />
          )}
        </main>
        <footer>
          <span>
            by{" "}
            <a href="https://terplax.com" target="_blank" rel="noreferrer">
              TERPLAX
            </a>
          </span>
          <a href={repo}>GitHub · {t("Web", "网页")} 3.1</a>
        </footer>
        {modal && (
          <dialog
            ref={(node) => {
              if (node && !node.open) node.showModal();
            }}
            onCancel={() => O("")}
          >
            <div className="stack">
              <div className="flex">
                <h2>
                  {
                    {
                      save: t("Save version", "保存版本"),
                      history: t("Saved versions", "已保存版本"),
                      share: t("Share snapshot", "分享快照"),
                      print: t("Print / Save PDF", "打印 / 保存 PDF"),
                    }[modal]
                  }
                </h2>
                <button aria-label={t("Close", "关闭")} onClick={() => O("")}>
                  <X />
                </button>
              </div>
              {modal === "history" ? (
                <>
                  {!history.length && (
                    <p>
                      {t(
                        "No versions on this device yet.",
                        "本机尚无保存版本。",
                      )}
                    </p>
                  )}
                  {history.map((h) => (
                    <div key={h.id} className="flex">
                      <button onClick={() => load(h.doc)}>
                        {h.doc.name || pages[h.doc.page]} · {h.time}
                      </button>
                      <button
                        aria-label={t("Delete version", "删除版本")}
                        onClick={() => {
                          if (
                            confirm(t("Delete this version?", "删除此版本？"))
                          ) {
                            let a = history.filter((x) => x !== h);
                            if (store("history", a)) H(a);
                          }
                        }}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  ))}
                </>
              ) : modal === "share" ? (
                <>
                  <p>
                    {t(
                      "Anyone with this link can read the entire draft, including prices, notes and lot. Share only non-confidential data.",
                      "持有链接的人可读取完整草稿，包括价格、备注与批号。请勿分享保密资料。",
                    )}
                  </p>
                  <textarea
                    readOnly
                    value={link}
                    onFocus={(e) => e.target.select()}
                  />
                  <button className="primary" onClick={() => copy(link)}>
                    {t("Copy link", "复制链接")}
                  </button>
                </>
              ) : (
                <>
                  <Field d={d} set={set} k="name" l={t("Name", "名称")} txt />
                  {modal === "print" && (
                    <>
                      <Field d={d} set={set} k="lot" l={t("Lot", "批号")} txt />
                      <Field
                        d={d}
                        set={set}
                        k="date"
                        l={t("Date", "日期")}
                        txt
                        type="date"
                      />
                    </>
                  )}
                  <button
                    className="primary"
                    onClick={() => {
                      if (modal === "save") save();
                      else {
                        O("");
                        setTimeout(() => window.print(), 100);
                      }
                    }}
                  >
                    {modal === "save"
                      ? t("Save locally", "保存到本机")
                      : t("Print / Save PDF", "打印 / 保存 PDF")}
                  </button>
                </>
              )}
            </div>
            {msg && <p role="status">{msg}</p>}
          </dialog>
        )}
        {msg && !modal && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
      </div>
      {!r.issue && <Sheet d={d} r={r} />}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
