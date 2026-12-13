# Open Terpene Database 3.0.0 · 原料数据库

[JSON](https://zaneyan01.github.io/open-terpene-calculator/materials.json) · [Structures](https://zaneyan01.github.io/open-terpene-calculator/structures.svg) · [Releases](https://github.com/zaneyan01/open-terpene-calculator/releases)

Snapshot dated 2026-12-13. This release has 306 distinct PubChem compound IDs for terpenes, aroma ingredients and carriers. Each record includes a structure, formula, molar mass, InChIKey, SMILES and reference URL. CAS appears on 231 records. Use the CID for structure lookup, for example `structures.svg#c440917`. For Node, import `library` from `open-terpene-calculator/database`.

本版收录 306 个不同的 PubChem CID，涵盖萜烯、其他香气组分和载体。以 CID 关联结构图。记录包含分子式、摩尔质量、InChIKey、SMILES、别名及来源，231 条带 CAS。确认物料时应核对异构体、纯度与牌号。类别仅便于查找，未审核用途。

| Field | Meaning / 含义 |
|---|---|
| reference, cid, aliases | [PubChem](https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest) compound record, selected names and identifiers. 原始化合物条目及部分别名。 |
| source, temp, density, mw | Product or compound reference, °C, g/mL, g/mol. 16 条原始物料保留产品页。仅 17 条包含直接参与换算的密度，请优先使用实际批次资料。 |
| bp, high, bpSource | Normal boiling endpoints in °C. Product links or NIST WebBook values via chemicals 1.5.2. 常压沸点采用产品记录或 NIST 数据，换算自 K。 |
| flash, vp | Flash point in °C and vapor pressure at 20 °C in mmHg when specified. 闪点及蒸气压请核对具体来源、条件与测试方法。 |
| properties | Selected reported values and attribution from [PubChem PUG View](https://pubchem.ncbi.nlm.nih.gov/docs/pug-view). Pairs contain source text or tags and provider name. Use the linked record to check context. 热物性等保留来源条件和单位。稳定性箭头指向资料入口。 |
| odor, scent | Descriptive tags from product records or keywords in reported descriptions. 仅为气味标签，不等同于强度、含量或有效阈值。 |

253 records have additional reference material, including 204 with refractive index, 121 with density references, 85 with water solubility references, 75 with stability links and 28 with odor thresholds. These fields have differing methods and conditions. Blank fields mean missing. Values are unverified for any given lot.

253 条有拓展资料，其中折射率 204 条、密度参考 121 条、水溶性资料 85 条、稳定性入口 75 条、气味阈值 28 条。参考区数据不直接参与计算。空项表示缺少资料。记录不能代替原始检测或批次证明。

Structures were drawn using [RDKit](https://www.rdkit.org/). Additional CAS candidates were matched against InChIKeys using [chemicals](https://github.com/CalebBell/chemicals). See chemicals-license.txt. The MIT license covers project code. Check [PubChem source information](https://pubchem.ncbi.nlm.nih.gov/sources/) and original providers for terms of reuse. 代码采用 MIT 协议，第三方数据和软件按各自许可使用。
