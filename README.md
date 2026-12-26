# 药理学疆域图

把药理学做成**一张摊开的药品说明书**。六页，页名就是说明书上的栏目名。

**在线看：https://wanglu2016.github.io/yaolixue-jiangyu/**

![疆域](assets/preview.jpg)

---

## 六页

| 页 | 说明书上的那一栏 | 它回答什么 |
|---|---|---|
| [疆域](https://wanglu2016.github.io/yaolixue-jiangyu/) | 【药理毒理】 | 2,996 个上市药（盐型已并入母体），各自打在哪个分子上。土地是被药打中的蛋白，面积是药的个数。放大，每一粒药会变成它真实的结构式。拖年代，看这片土地怎样一块块被占下来。 |
| [去留](https://wanglu2016.github.io/yaolixue-jiangyu/quliu.html) | 【药代动力学】 | 1,313 个药在人身上实测的清除率与分布容积。斜线是半衰期等值线。点一个，算出它的血药浓度曲线，可切单次、多次、恒速输注。 |
| [脱靶](https://wanglu2016.github.io/yaolixue-jiangyu/tuoba.html) | 【不良反应】 | 1,230 个药、22,555 对药—蛋白结合数据。拖动浓度，看一个药从只碰一个靶，到见谁碰谁。副作用的物质基础。 |
| [源流](https://wanglu2016.github.io/yaolixue-jiangyu/yuanliu.html) | 【成份】 | 346 样东西的家谱：罂粟、柳皮、金鸡纳、染料、霉、毒气、蛇毒、蜥蜴唾液。十二条带，250 条承接。 |
| [推演](https://wanglu2016.github.io/yaolixue-jiangyu/tuiyan.html) | 【用法用量】 | 十条药理学方程，在浏览器里现算：占领、拮抗、部分激动、酶抑制、饱和消除、蓄积与负荷量、口服首过、治疗窗、离子捕获、耐受。 |
| [读图](https://wanglu2016.github.io/yaolixue-jiangyu/dutu.html) | 【注意事项】 | 从这些数据里算出来的十二件事。最后一节专讲这些图**读不出**什么。 |

<p align="center">
<img src="assets/preview-quliu.jpg" width="48%"> <img src="assets/preview-tuoba.jpg" width="48%"><br>
<img src="assets/preview-yuanliu.jpg" width="48%"> <img src="assets/preview-tuiyan.jpg" width="48%">
</p>

## 为什么是一张说明书

药品说明书是普通人唯一会认真读的药理学文本。它的每一栏都在断言一件事——
「本品为选择性 β1 受体阻滞剂」「t½ 约 3–4 小时」「常见口干、便秘」——
但它只给结论，不给根据。

这六页把那些断言还原成可以自己看、自己算的东西：
【药理毒理】那一栏说的靶点，在图上是一块地；【药代动力学】那一栏的半衰期，
是清除率和分布容积的比值，可以拖着看；【不良反应】那一栏的症状，
在图上是浓度抬高之后一个个亮起来的格子。

样子也照着说明书做：程序生成的薄纸纹、按三折对折排的折痕、背面透过来的字、
当作专色油墨处理的配色（画布用 `multiply` 叠在纸上，淡色是网点百分比而不是透明度）。

## 看点

- **每一粒药都是真的分子。** 2,256 个药的二维结构式由 RDKit 算出坐标，压成
  200 KB 的二进制，在画布上现画。放大主图到一定程度，一块地里就是几十个骨架式排在一起。
- **「没有记到靶点」是地图的一部分。** 2,996 个上市药里有 675 个（22.5%）在 ChEMBL 里没有写明作用靶点。主图上有一个开关可以把这块地显示出来。一张诚实的地图应该留出空白。
- **盐型和母体是两条记录。** ChEMBL 把「氟西汀」和「盐酸氟西汀」当两个分子，作用机制往往只记在其中一条上。
  本项目按母体合并，4,225 条合成 2,996 个药——不合并的话，会有一大批药被误判成「不知道打哪里」。
- **1982 年那根柱子是假的。** 美国橙皮书从 1982 年开始登记，更早上市的药很多被一律记成那一年。
  年代轴上标了出来。
- **大多数药并不专一。** 主靶比第二名强多少？中位数只有 **2.8 倍**，75.2% 的药不到十倍。
- **药名的词尾就是族徽。** -tinib 替尼、-mab 单抗、-prazole 拉唑、-olol 洛尔、-sartan 沙坦。
  中文译名把这套规矩完整搬了过来。

## 下载

- **离线版**（解压双击 `index.html` 即可，不联网也能用）：
  [yaolixue-jiangyu-site.zip](https://github.com/wanglu2016/yaolixue-jiangyu/raw/main/download/yaolixue-jiangyu-site.zip)
- **表格**（可直接用 Excel 打开）：
  [jiangyu.csv](https://github.com/wanglu2016/yaolixue-jiangyu/raw/main/data/jiangyu.csv) 靶点与药 ·
  [yaowu.csv](https://github.com/wanglu2016/yaolixue-jiangyu/raw/main/data/yaowu.csv) 药物总表 ·
  [quliu.csv](https://github.com/wanglu2016/yaolixue-jiangyu/raw/main/data/quliu.csv) 人体药动学参数 ·
  [tuoba.csv](https://github.com/wanglu2016/yaolixue-jiangyu/raw/main/data/tuoba.csv) 药—靶结合强度 ·
  [yuanliu.csv](https://github.com/wanglu2016/yaolixue-jiangyu/raw/main/data/yuanliu.csv) 家谱

## 这不是用药指导

这里所有数字都是群体的典型值，所有模型都是教学用的简化。
【用法用量】能算出血药浓度曲线，但它不知道你的肝肾功能、体重、年龄、基因型和正在吃的别的药。
**任何实际的用药决定，请按药品说明书和医生的判断来。**

## 数据来源与许可

| 用在哪 | 来源 | 许可 |
|---|---|---|
| 药、靶点、作用机制、适应症、蛋白质分类、结合强度 | [ChEMBL](https://www.ebi.ac.uk/chembl/)（EMBL-EBI），2026-12 经 REST 接口取得 | CC BY-SA 3.0 |
| 人体静脉药代动力学参数（1352 个化合物） | Lombardo F, Berellini G, Obach RS. *Drug Metab Dispos* 2018;46:1466–1477 | 论文补充材料 |
| 二维结构式坐标 | 由 SMILES 经 [RDKit](https://www.rdkit.org/) 计算 | BSD 3-Clause |
| 药名中文对照、靶点中文名、源流家谱 | 本项目手写，见 `data/` | CC BY 4.0 |
| 中文字体 | [Noto Serif SC / Noto Sans SC](https://github.com/notofonts/noto-cjk)，按本站用字裁剪 | SIL OFL 1.1 |

由 ChEMBL 派生的数据文件（`data/jiangyu.csv`、`data/yaowu.csv`、`data/tuoba.csv`、
`assets/d-jiangyu*.js`、`assets/d-tuoba.js`、`assets/d-dutu.js`）同样以 **CC BY-SA 3.0** 提供。
代码 **MIT**，手写的文字与数据 **CC BY 4.0**。

## 目录

```
index.html quliu.html tuoba.html yuanliu.html tuiyan.html dutu.html guanyu.html
assets/
  site.css tuiyan.css          样式（说明书纸的那一套）
  site.js nav.js               公用：画布、平移缩放、提示框、数字排版、油墨色
  atlas.js                     加权 Voronoi 地图引擎（与同系列项目共用）
  fenzi.js                     二维结构式的解码与绘制
  jiangyu.js quliu.js tuoba.js yuanliu.js tuiyan.js dutu.js
  d-*.js                       各页的数据
  zhi.png                      程序生成的纸纹
  fonts/                       裁剪过的中文字体
data/
  yaoming.txt                  药名中文对照（手写，约 1900 条）
  badian.txt                   靶点中文名（手写）
  yuanliu/*.txt                源流家谱底本（手写，346 条）
  *.csv                        给人看的同一份数据
tools/
  qushu/                       取数脚本（在 GitHub Actions 上跑）
  jiangyu.py quliu.py tuoba.py yuanliu.py dutu.py fenzi.py zhi.py zitifonts.py
download/                      离线包
```

## 自己重做一遍

取数要联网访问 ChEMBL，放在 GitHub Actions 上跑（`.github/workflows/qushu.yml`，手动触发），
结果推到 `raw-data` 分支。然后本地：

```bash
git clone -b raw-data https://github.com/wanglu2016/yaolixue-jiangyu raw
pip install rdkit pandas openpyxl numpy pillow fonttools brotli

python3 tools/jiangyu.py raw/data/raw
python3 tools/fenzi.py tools/_jiangyu-mols.json d-jiangyu-fz.js
python3 tools/quliu.py <Lombardo 的 xlsx>
python3 tools/fenzi.py tools/_quliu-mols.json d-quliu-fz.js
python3 tools/tuoba.py raw/data/raw
python3 tools/yuanliu.py
python3 tools/dutu.py raw/data/raw
python3 tools/zhi.py
python3 tools/zitifonts.py <noto-cjk 的本地路径>
```

## 改正

手写的部分（中文药名、靶点名、源流家谱）一定有错。
发现了就直接改 `data/` 里的那一行提 PR，或者开一个
[issue](https://github.com/wanglu2016/yaolixue-jiangyu/issues)。改一条是一条。

---

同系列：[医学疆域图](https://wanglu2016.github.io/yixue-jiangyu/) ·
[生物学疆域图](https://wanglu2016.github.io/shengwuxue-jiangyu/) ·
[神经科学疆域图](https://wanglu2016.github.io/shenjingkexue-jiangyu/) ·
[坤舆纪年](https://wanglu2016.github.io/kunyu-jinian/)
