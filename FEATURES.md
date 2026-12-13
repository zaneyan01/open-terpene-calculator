# Feature inventory · 功能清单

Research snapshot, 2026-12-13. Representative public tools, not an exhaustive market census. No vendor recipe was copied. 下列公开样本用于比较工作流，不代表覆盖整个市场。未复制供应商配方。

| Tool / 工具 | Observed / 观察到的功能 |
|---|---|
| [TERPLAX](https://terplax.com/pages/terpene-mixing-calculator) | Batch size, percent, mass and volume / 总量、比例与克毫升结果 |
| [True Terpenes](https://trueterpenes.com/terpene-mixing-calculator/) | Diluent and terpene amounts / 稀释剂和萜烯分列 |
| [Abstrax](https://abstraxtech.com/pages/terpene-calculator-mixing-guide) | Application-specific examples / 按应用区分计算 |
| [Terpene Belt Farms](https://terpenebeltfarms.com/terpene-mixing-calculator/) | Existing base, modifiers, multiple batches / 基底反算、调整剂、多批次 |
| [Floraplex](https://www.buyterpenesonline.com/knowledge-center/mixing-terpenes/terpene-mixing-calculator/) | Beer units and dilution / 啤酒单位和稀释 |
| [ELR](https://e-liquid-recipes.com/guide) | Flavor library, prices and notes / 原料库、单价、笔记 |
| [Vape4Ever](https://www.vape4ever.com/calculators/ejuice-calculator) | Density, carriers / 密度和载体拆分 |

## Must · 必须有
1. Batch breakdown / 正算
2. Existing base / 反算
3. Correct high or low concentration / 浓度补救
4. Units and calibrated drops / 单位与每滴体积
5. Scale precision and residual / 秤精度和误差
6. Multi-row formulas / 多组分
7. Locks and proportional balance / 锁定与联动
8. Normalize to 100% / 归一化
9. Mass and volume scale-up / 跨单位放大缩小
10. Reference library with citations / 可追溯材料库
11. Custom ingredients / 自定义原料
12. Density / 混合密度
13. Conditional ideal flash estimate / 有条件的理想溶液闪点估算
14. Component boiling span / 组分沸点范围
15. Cost per batch, mL and unit / 批次、毫升和单件成本
16. Aroma radar and comparison / 双配方香气雷达
17. Cartridges and disposables / 烟弹与一次性
18. Pre-rolls and flower / 预卷与花
19. Food servings / 食品按份
20. Drinks / 饮料
21. Beer / 啤酒
22. Sprays / 喷雾
23. Cosmetics / 护肤
24. Candles and fragrance / 蜡烛香薰
25. Local snapshots / 本地版本
26. JSON and CSV round-trip / 文件双向交换
27. URL fragment sharing / 链接还原
28. Print and PDF / 打印配料单
29. COA table parsing / COA 表格
30. Language switch / 中英文
31. Responsive keyboard UI / 响应式与键盘
32. Offline PWA / 离线使用
33. Independent JS engine / 独立引擎
34. CLI / 命令行
35. MCP stdio / 本机工具接口
36. Schemas, llms.txt and setup / 机器可读定义与接入页

## Additional tools · 已有扩展
37. Independent diluent fraction / 独立稀释剂比例
38. Repeat batches / 多批次
39. Water-soluble stock strength / 水溶制剂有效含量
40. US beer barrels and Imperial units / 美制啤酒桶与英制
41. Formula notes / 配方笔记
42. Library search / 材料检索
43. Explicit ppm mass vs mg/L / 区分质量 ppm 与 mg/L
44. Ingredient lookup for agents / AI 原料查询

## Workbench and data · 新增功能

45. Solve missing quantities / 多变量反算
46. Preserve composition across bases / 质量与体积配比互换
47. Purity / 纯度补偿
48. Serial dilution / 逐级稀释
49. Merge batches / 多批合并
50. Density interpolation / 温度密度插值
51. Nested blends and path tree / 子配方与路径树
52. Combined raw totals / 逐层展开合并同料
53. Sankey / 配方流向图
54. Sensory wheel / 香气轮
55. Heat map and differences / 多版本热图和差异
56. Cost distribution / 成本贡献图
57. Composition waterfall / 配比变化瀑布图
58. Uncertainty / 误差传播与图表
59. Optimization / 锁定、禁用、上下限、库存和预算约束下的候选配方
60. Notebook / 带照片与改动原因的实验档案
61. Blind panel / 盲样与多人评分
62. Structure and identifiers / 结构、别名和物性来源
63. Material screening / 范围筛选与原料对照
64. Data export / 独立数据包与选中结果下载
65. Application workbench / 16 个场景入口，含宠物用品资料记录
66. Containers / 瓶数与罐容
67. Consumption / 喷次和日用量
68. Wax basis / 按蜡重换算
69. Yield / 按损耗反推投料
70. Batch floor / 最小称量与最小批量
71. Stock limits / 最大可产量与缺料
72. Inventory / 批号、到期与库存台账
73. Weighing / 逐项实称、暂停和恢复
74. Reconciliation / 超差拦截、确认扣库与归档
75. Order economics / 多规格、固定开支与包装成本
76. PDF and image OCR / 本机识别报告
77. Report review / 检出限、单位、重复项与未识别行
78. Report trends / 批次趋势和偏差
79. Purchase and weighing documents / 采购与称量清单
80. Bulk requests / 批量计算与逐项报错
81. Audit / 按用户条件审查配方
82. Intent / 中英文关键词匹配工具
83. Traces / 结果附方法、来源及不确定性
84. Remote MCP / 可独立部署的 HTTP 接口

## Later · 后续验证

- Validated nonideal models, contraction and laboratory comparisons / 非理想模型、体积收缩和实验验证
- More report layouts and source-verified properties / 更多报告版式与可核对物性
- Full workspace backup including photos / 连同照片的全工作区备份
