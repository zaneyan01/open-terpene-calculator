# Calculation notes · 计算说明

All percentages describe final composition. Enter final mass for w/w or volume for v/v. The editor also accepts an independent target quantity. The landing example is arithmetic only. Application targets are deliberately blank. Supplier-specific ratios do not establish safe use for an arbitrary material or process.

百分比指最终成品占比。快速计算以输入单位确定质量或体积基准。配方编辑器可独立选择目标量和比例基准。首页仅作演算，场景比例留空。供应商特定产品的比例不能证明其他原料或工艺的安全性。

- Batch / 正算 · total × fraction. Repeat multiplies the final quantity. A diluent has its own final fraction. 总量乘比例，重复批次按总量倍增，稀释剂独立计入。
- Reverse / 反算 · final = existing base ÷ (1 − terpene fraction − diluent fraction). 现有量是纯基底，分母须大于零。
- Correction / 补救 · starting amount A, current c, target t. For c > t add A(c−t)/t base. For c < t add A(t−c)/(1−t) pure component. Equality adds zero. 无法通过有限补加达到的端点会报错。已知浓度和目标须同基准。
- Units / 单位 · 1 oz = 28.349523125 g, 1 lb = 453.59237 g, 1 US gal = 3785.411784 mL = 128 US fl oz, 1 UK gal = 4546.09 mL = 160 UK fl oz, 1 US beer bbl = 31 US gal. Calibrate drops manually. 滴体积必须自行标定。
- Scale / 放大 · assumes additive volumes and constant densities. For volume fractions v, ρ = Σvᵢρᵢ. For mass fractions w, ρ = 1/Σ(wᵢ/ρᵢ). Mass = volume × density. No correction for temperature, losses or contraction. 假设体积可加、密度恒定。未修正温度、损耗或收缩。改变基准会按新基准解释比例。
- Balance / 平衡 · reserve locked percentages, distribute remainder by relative unlocked weights. If all weights are zero, split evenly. 锁定行保持不动，余量按未锁定权重分摊，全零则均分。自动平衡会临时固定正编辑的行。
- Precision / 精度 · round each mass to nearest scale step, ties up. Error = rounded − theoretical. Cost uses theoretical mass × price/g, summed and divided by final mL or pieces. 逐行四舍五入，误差为取整值减理论值，成本按理论质量计算。Display is rounded, computation uses unrounded JS numbers. 页面显示精度不代表实测精度。
- Dose / 用量 · ppm means mg/kg. mg/L is separate. Total active mg = specified value × kg, L or servings. Stock g = active mg ÷ 1000 ÷ active mass fraction. Use density of the final mixture, not the stock. 每份、每升、质量 ppm 分开计算。水溶制剂按质量有效含量反算，溶解性和稳定性需另行验证。
- Aroma / 香气 · descriptors come from product references or user text. Eight axes count the percentage carrying each tag, independent of other axes. Citrus includes lemon, floral includes rose, cool includes mint. No intensity inference. Missing descriptors contribute no tags. Coverage reports the described share. 各轴可重复计入，同基准叠加，仅比较标签分布，不推断感官强度。
- Boiling / 沸点 · lowest to highest normal boiling endpoints among active components. This is not a mixture distillation curve. 仅列各组分常压沸点跨度，减压数据排除，缺项不估算。
- Flash / 闪点 · educational ideal-solution approximation. Require all positive components to have mass, molar mass, pure flash point, normal boiling point above 20 °C and vapor pressure P20 in mmHg. Use the low boiling endpoint Tb. Fit B = ln(760/P20)/(1/293.15 − 1/Tb) in kelvins. Bisect between component flash points to solve Σ xᵢ exp[Bᵢ(1/Fᵢ − 1/T)] = 1, with mole fractions x and pure flash points F in K. [Model background](https://chemip.org/en/calc/mix-flash-point/). This is a two-point pressure approximation, not a validated mixture test. Product grades and test methods may differ. Nonideal or multiphase mixtures may fall outside the calculated range. Do not use for safety, classification, storage, shipping or SDS.
- 闪点仅作理想溶液演算，按质量和摩尔质量求摩尔分数，以 20°C 蒸气压和常压沸点下端拟合，再在各组分闪点之间二分求根。混合物非理想性、分相、纯度和测试方法均可能导致严重偏差。缺少数据时留空。不能用于安全、分类、仓储、运输或 SDS。请依据实际批次资料和合格实验室检测。
- COA / 报告 · accepts two columns separated by a tab, comma, semicolon or space. Pure numbers use the chosen default. For mg/g divide by 10 to get %, for ppm divide by 10000. Check skipped rows, units and totals. Do not normalize partial results without accounting for the remainder. 仅接受名称和数值两列，核对跳过项、单位、检出限和总和。部分检测值不能直接当完整配方。该功能不鉴定报告真伪。
- Sources / 来源 · each entry links to the specific Sigma-Aldrich product record. Values may refer to different temperatures or grades. A dash denotes unavailable data. 参考物性逐条链接具体产品，温度和规格可能不同。横线为待补。内置价格均为空。
