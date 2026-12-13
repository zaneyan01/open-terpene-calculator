# Calculation notes · 计算说明

Percentages use final composition unless an input explicitly names another basis. Enter final mass for w/w or volume for v/v. The editor also accepts an independent target quantity. The landing example is arithmetic only. Application targets are deliberately blank. Supplier-specific ratios do not establish safe use for an arbitrary material or process.

百分比默认指成品占比，另标基准时除外。快速计算以输入单位确定质量或体积基准。配方编辑器可独立选择目标量和比例基准。首页仅作演算，场景比例留空。供应商特定产品的比例不能证明其他原料或工艺的安全性。

- Batch / 正算 · total × fraction. Repeat multiplies the final quantity. A diluent has its own final fraction. 总量乘比例，重复批次按总量倍增，稀释剂独立计入。
- Reverse / 反算 · final = existing base ÷ (1 − terpene fraction − diluent fraction). 现有量是纯基底，分母须大于零。
- Correction / 补救 · starting amount A, current c, target t. For c > t add A(c−t)/t base. For c < t add A(t−c)/(1−t) pure component. Equality adds zero. 无法通过有限补加达到的端点会报错。已知浓度和目标须同基准。
- Units / 单位 · 1 oz = 28.349523125 g, 1 lb = 453.59237 g, 1 US gal = 3785.411784 mL = 128 US fl oz, 1 UK gal = 4546.09 mL = 160 UK fl oz, 1 US beer bbl = 31 US gal. Calibrate drops manually. 滴体积必须自行标定。
- Scale / 放大 · assumes additive volumes and constant densities. For volume fractions v, ρ = Σvᵢρᵢ. For mass fractions w, ρ = 1/Σ(wᵢ/ρᵢ). Mass = volume × density. Apply measured density and loss separately. Volume contraction is excluded. 假设体积可加、密度恒定。温度插值与损耗在工作区单独计算，未修正收缩。配方切换质量和体积基准时按密度换算，缺项请先补齐。
- Balance / 平衡 · reserve locked percentages, distribute remainder by relative unlocked weights. If all weights are zero, split evenly. 锁定行保持不动，余量按未锁定权重分摊，全零则均分。自动平衡会临时固定正编辑的行。
- Precision / 精度 · round each mass to nearest scale step, ties up. Error = rounded − theoretical. Cost uses theoretical mass × price/g, summed and divided by final mL or pieces. 逐行四舍五入，误差为取整值减理论值，成本按理论质量计算。Display is rounded, computation uses unrounded JS numbers. 页面显示精度不代表实测精度。
- Dose / 用量 · ppm means mg/kg. mg/L is separate. Total active mg = specified value × kg, L or servings. Stock g = active mg ÷ 1000 ÷ active mass fraction. Use density of the final mixture, not the stock. 每份、每升、质量 ppm 分开计算。水溶制剂按质量有效含量反算，溶解性和稳定性需另行验证。
- Aroma / 香气 · descriptors come from product references or user text. Eight axes count the percentage carrying each tag, independent of other axes. Citrus includes lemon, floral includes rose, cool includes mint. No intensity inference. Missing descriptors contribute no tags. Coverage reports the described share. 各轴可重复计入，同基准叠加，仅比较标签分布，不推断感官强度。
- Boiling / 沸点 · lowest to highest normal boiling endpoints among active components. This is not a mixture distillation curve. 仅列各组分常压沸点跨度，减压数据排除，缺项不估算。
- Flash / 闪点 · educational ideal-solution approximation. Require all positive components to have mass, molar mass, pure flash point, normal boiling point above 20 °C and vapor pressure P20 in mmHg. Use the low boiling endpoint Tb. Fit B = ln(760/P20)/(1/293.15 − 1/Tb) in kelvins. Bisect between component flash points to solve Σ xᵢ exp[Bᵢ(1/Fᵢ − 1/T)] = 1, with mole fractions x and pure flash points F in K. [Model background](https://chemip.org/en/calc/mix-flash-point/). This is a two-point pressure approximation, not a validated mixture test. Product grades and test methods may differ. Nonideal or multiphase mixtures may fall outside the calculated range. Do not use for safety, classification, storage, shipping or SDS.
- 闪点仅作理想溶液演算，按质量和摩尔质量求摩尔分数，以 20°C 蒸气压和常压沸点下端拟合，再在各组分闪点之间二分求根。混合物非理想性、分相、纯度和测试方法均可能导致严重偏差。缺少数据时留空。不能用于安全、分类、仓储、运输或 SDS。请依据实际批次资料和合格实验室检测。
- COA / 报告 · accepts two columns separated by a tab, comma, semicolon or space. Pure numbers use the chosen default. For mg/g divide by 10 to get %, for ppm divide by 10000. Check skipped rows, units and totals. Do not normalize partial results without accounting for the remainder. 快速解析按名称和数值两列读取，核对跳过项、单位、检出限和总和。部分检测值不能直接当完整配方。该功能不鉴定报告真伪。
- Sources / 来源 · see [data provenance](DATA.md) for product and compound records. Values may refer to different temperatures or grades. A dash denotes unavailable data. 参考物性逐条链接具体产品，温度和规格可能不同。横线为待补。内置价格均为空。

## Workbench / 工作区

- Solve and blend · T = B + A, A = T × p/100. Purity correction multiplies nominal mass by nominal / actual strength. Dilution draws from the preceding stage. Merge uses a mass-weighted mean. 反算需提供独立且一致的已知量。逐级稀释受前一步可用量限制。多批合并按质量加权。
- Expansion · multiply fractions along each nested path and sum by CAS or exact normalized name. Saved child formulas are snapshots. 展开后按 CAS 或去除两端空格并统一大小写的名称合并，须人工检查同名异物和异构体。父配方保留引用时的副本。对比差额单位为百分点。
- Temperature · linear interpolation only inside two input measurements. 同一原料、相同测量条件下的两点线性插值，不外推。
- Planning · gross input = net / (1 − loss fraction). Loss is uniform. Minimum component mass = half the balance step / tolerated relative fraction. At mass share fᵢ and total M, σ(fᵢ)² = [(1 − fᵢ)²σᵢ² + fᵢ²Σⱼ≠ᵢσⱼ²]/M². Independent standard uncertainties default to step / √12. 计划默认各组分同比例损耗。以半个秤分度估算最小称量，独立误差一阶传播，未包含系统偏差和相关性。配方误差按百分点显示。
- Optimization · linear or mixed-integer optimization under entered bounds, locks, exclusions, stock and budget. The solver has a time limit. Review candidates before adopting them. 目标为降低成本、增加库存使用量或减少种类，未评价香气等效性和适用性。不同规格的成本分开计算材料损耗、包装和固定开支。
- Applications · ordinary percentage = active / finished amount. For a wax-relative ratio r, active = total × r / (1 + r). A stock fraction s requires active / s of stock. 质量和体积分别计算，同一场景的比例和制剂含量须同基准。宠物用品页只保存资料。
- Reports · the browser reads PDF text first and uses local OCR for scans or forced recognition. The parser expects one name and one result per row. ND, LOD, LOQ and inequalities remain qualified. Totals exclude qualified results. 复杂多列、跨页和小数点可能错读。先核对原文、量纲、缺项、重复项和未识别行，再比较或导入。归一化仅代表已量化部分之间的相对比例。
- Storage · stock, runs, notes and reports are local to this site and browser. Photos use IndexedDB. Formula backups cover the formula only. 本机数据可能随清除浏览器或超出配额而丢失。盲样编号便于记录，不能阻止有本机访问权限的人查阅。库存由用户确认扣减，非多人同步系统。
