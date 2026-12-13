# Open Terpene Calculator · 萜烯调配计算器

[Open calculator / 在线使用](https://zaneyan01.github.io/open-terpene-calculator/) · [Features / 功能及调研](FEATURES.md) · [Methods / 公式和边界](METHODS.md) · [Changes / 更新](CHANGELOG.md) · [MIT](LICENSE)

A bilingual, local-first calculator by [TERPLAX](https://terplax.com). No account, API key or backend. Enter a quantity and a final percentage. Choose Reverse if you have a fixed starting base, Adjust for an existing mixture, or open Formulas for component densities, costs, aroma and weighing. Change the target amount and unit to scale a formula. Keep the percentage basis fixed for equivalent scale-up.

中英文免费计算器。输入总量和成品比例即可计算。已有基底选反算，已有混合物选补救。多原料请进入配方页，填写密度和单价，再修改批量与单位即可放大。等比例放大请保持百分比基准不变。应用场景不预填建议添加量。

## Data / 数据

Save creates an immutable local snapshot. Versions can be reopened or deleted in this browser. Save before leaving or replacing a draft. Export backups under Formulas → Import, export & COA. JSON preserves the full draft. CSV accepts name,percent with optional density,price,category,cas,locked and retains metadata on round trips. COA supports simple two-column tables, not PDFs. Check every imported value. Share links contain readable, compressed data in the fragment. Anyone with the URL can recover the draft. Do not share secrets. Printed sheets use the browser's Save as PDF. Offline use requires one successful load and service worker installation.

保存会在本机浏览器中创建独立版本。离开或替换草稿前请保存。在配方页的导入导出区备份 JSON 或 CSV。COA 仅支持两列表格，需复核。分享链接携带完整数据，得到链接即可解码。请勿分享保密信息。打印时选择另存为 PDF。首次联网加载并完成离线缓存后可离线使用。

This is arithmetic, not a use recommendation or product qualification. No example establishes safety for inhalation, ingestion, skin contact or other exposure. Never use calculated flash points for shipping, storage, safety or regulatory decisions. See methods for assumptions and missing inputs.

所有示例仅供演算，不能证明产品适合吸入、食用、皮肤接触等用途。闪点估算不可用于安全、运输、仓储或法规判断。详见方法说明。

## CLI, library and MCP / 命令行、引擎及 AI

Node.js 22+. The versioned GitHub package works independently of npm registry publication. 安装 Node.js 22 或更高版本后可直接使用 GitHub 发布包。

```sh
npm install https://github.com/zaneyan01/open-terpene-calculator/releases/download/v1.0.0/open-terpene-calculator-1.0.0.tgz
npx open-terpene batch '{"amount":100,"unit":"mL","target":5}'
npx open-terpene mcp
```

```js
import { run } from 'open-terpene-calculator'
console.log(run('convert', { amount: 1, unit: 'L', to: 'mL' }))
```

[Tool definitions / 工具定义](schemas/tools.json) · [Agent index](docs/llms.txt). Open AI tools on the site for a copyable local stdio configuration. For a local checkout configure the MCP client with command node and one absolute path to bin/main.js followed by mcp as separate arguments. No HTTP server or authentication is bundled. Remote-only clients require their own hosted connector.

网页的 AI 工具页提供可复制配置。Claude Desktop 等支持本地 stdio 的客户端可以直接调用。远程客户端需要自行部署连接器。工具仅做计算与查询，不读取用户浏览器保存的配方。

## Development / 开发

```sh
npm ci
npm test
npm run dev
npm run build
npm pack
```

React + Vite, static docs directory, self-hosted Inter (OFL), Lucide icons. Publish main /docs with GitHub Pages. Build regenerates schemas and offline cache. Tests exercise the shared math and a real MCP SDK client over stdio. Local price units must match, and a currency selector does not convert currencies.

静态网站使用 React 和 Vite，部署目录为 main 分支的 docs。构建会重新生成接口定义与离线缓存。自动测试包含计算引擎与真实 MCP 客户端。单价须使用同一币种。

## Three prototypes / 三种设计

[Glass / 双栏](docs/design-options/glass.png) · [Archive / 侧栏](docs/design-options/archive.png) · [Compact / 紧凑](docs/design-options/compact.png)

The selected layout keeps input and output visible together. The alternatives are early design prototypes. 双栏将输入和结果同时展示，另两张为早期原型截图。
