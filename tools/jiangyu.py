"""【药理毒理】疆域：把 ChEMBL 的药—靶关系摆成一张地图。

土地是人体（和病原体）身上被药打中的那些蛋白。每一块地是一个靶点，
面积按打中它的已上市药有多少。药本身是地里的一粒粒分子。

输入：raw-data 分支上的 molecules / mechanisms / targets / components / protein_class / atc /
      warnings / indications（命令行第一个参数是放这些 .json.gz 的目录）
输出：assets/d-jiangyu.js、tools/_jiangyu-mols.json（给 fenzi.py）、data/jiangyu.csv

用法：python3 tools/jiangyu.py <raw 目录>
"""
import csv, gzip, json, os, re, sys, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = sys.argv[1]


def rd(name, must=True):
    p = os.path.join(RAW, name + ".json.gz")
    if os.path.exists(p):
        return json.load(gzip.open(p, "rt", encoding="utf-8"))
    q = os.path.join(RAW, name + ".json")
    if os.path.exists(q):
        return json.load(open(q, encoding="utf-8"))
    if must:
        raise FileNotFoundError(p)
    print(f"（没有 {name}，跳过）")
    return []


def table(path):
    d = {}
    p = os.path.join(ROOT, "data", path)
    if not os.path.exists(p):
        return d
    for l in open(p, encoding="utf-8"):
        l = l.rstrip("\n")
        if not l.strip() or l.startswith("#"):
            continue
        a = l.split("\t")
        if len(a) >= 2:
            d[a[0].strip().lower()] = a[1].strip()
    return d


YM = table("yaoming.txt")      # 药名
BM = table("badian.txt")       # 靶点名

# ───────── 蛋白质分类树 ─────────
pc = {p["protein_class_id"]: p for p in rd("protein_class")}


def chain(cid):
    o = []
    while cid is not None and cid in pc and pc[cid]["class_level"] > 0:
        o.append(pc[cid]["pref_name"])
        cid = pc[cid]["parent_id"]
    return o[::-1]


comp = {c["component_id"]: c for c in rd("components")}
acc2cls = {}
for c in comp.values():
    if c.get("accession") and c.get("cls"):
        best = max(c["cls"], key=lambda i: pc.get(i, {}).get("class_level", 0))
        acc2cls[c["accession"]] = chain(best)

# ───────── 大区 ─────────
# 每个大区：编号、名字、在地图上的老家（0-1 的相对坐标）、属于「我」还是「敌」
NAT = [
    ("kin",  "激酶",            .20, .18, 0),
    ("pro",  "蛋白酶",          .38, .13, 0),
    ("oxi",  "氧化还原酶",      .09, .33, 0),
    ("hyd",  "水解酶与其他酶",  .25, .34, 0),
    ("pde",  "磷酸二酯酶",      .40, .28, 0),
    ("gpa",  "胺类受体",        .62, .17, 0),
    ("gpp",  "肽与脂类受体",    .78, .26, 0),
    ("gpo",  "其他 G 蛋白受体", .70, .38, 0),
    ("ivg",  "电压门控通道",    .88, .46, 0),
    ("ilg",  "配体门控通道",    .78, .57, 0),
    ("slc",  "转运体",          .60, .55, 0),
    ("nr",   "核受体",          .44, .50, 0),
    ("epi",  "表观遗传",        .30, .52, 0),
    ("tf",   "转录因子与核内",  .18, .60, 0),
    ("cyt",  "细胞因子与分泌",  .36, .68, 0),
    ("sur",  "表面抗原与黏附",  .52, .72, 0),
    ("oth",  "其他人体蛋白",    .22, .76, 0),
    ("bac",  "外敌：细菌",      .74, .80, 1),
    ("vir",  "外敌：病毒",      .88, .70, 1),
    ("fun",  "外敌：真菌与寄生虫", .86, .88, 1),
    ("unk",  "没有记到靶点",    .50, .90, 2),
]
NATI = {k: i for i, (k, *_r) in enumerate(NAT)}


def nation_of(t, ch):
    """t 是靶点记录，ch 是蛋白质分类链。返回大区的 key。"""
    org = (t.get("organism") or "")
    tt = (t.get("target_type") or "")
    low = org.lower()
    # 先看是不是外敌
    if tt == "ORGANISM" or (org and "homo sapiens" not in low):
        if any(w in low for w in ("virus", "viridae", "viral", "hiv", "hepatit", "influenza")):
            return "vir"
        if any(w in low for w in ("fungus", "candida", "aspergillus", "plasmodium", "trypanosom",
                                  "leishman", "schistosom", "helminth", "toxoplasma", "saccharomyces",
                                  "cryptococcus", "trichophyton", "pneumocystis", "entamoeba",
                                  "giardia", "onchocerca", "wuchereria", "ascaris", "strongyloides",
                                  "babesia", "theileria", "eimeria", "nematod", "cestod", "trematod")):
            return "fun"
        if "homo sapiens" in low:
            pass
        else:
            return "bac"
    c = " / ".join(ch).lower() if ch else ""
    l1 = ch[0] if ch else ""
    if "kinase" in c and l1 == "Enzyme":
        return "kin"
    if "protease" in c or "peptidase" in c:
        return "pro"
    if "phosphodiesterase" in c:
        return "pde"
    if l1 == "Enzyme":
        if "oxidoreductase" in c or "cytochrome p450" in c:
            return "oxi"
        return "hyd"
    if l1 == "Membrane receptor":
        if "family a g protein-coupled receptor" in c:
            if "monoamine" in c or "small molecule receptor" in c or "nucleotide-like" in c:
                return "gpa"
            if "peptide receptor" in c or "lipid-like" in c or "protein receptor" in c:
                return "gpp"
            return "gpo"
        if "g protein-coupled receptor" in c:
            return "gpo"
        if "ligand-gated ion channel" in c:
            return "ilg"
        return "sur"
    if l1 == "Ion channel":
        if "voltage-gated" in c:
            return "ivg"
        if "ligand-gated" in c:
            return "ilg"
        return "ivg"
    if l1 == "Transporter" or l1 == "Auxiliary transport protein":
        return "slc"
    if l1 == "Transcription factor":
        return "nr" if "nuclear receptor" in c else "tf"
    if l1 == "Epigenetic regulator":
        return "epi"
    if l1 == "Secreted protein":
        return "cyt"
    if l1 in ("Surface antigen", "Adhesion", "Structural protein"):
        return "sur"
    # 没有分类：看名字猜一猜，猜不出放「其他人体蛋白」
    nm = (t.get("pref_name") or "").lower()
    if "receptor" in nm:
        return "sur"
    if "channel" in nm:
        return "ivg"
    if "transporter" in nm or "carrier" in nm:
        return "slc"
    if "kinase" in nm:
        return "kin"
    return "oth"


# ───────── 药 ─────────
# ChEMBL 把盐型和母体当成两个分子（氟西汀 / 盐酸氟西汀），两者都在已上市名单里，
# 而作用机制往往只记在其中一个上。这里按母体合并成一个「药」。
raw_mols = rd("molecules")
HAVE = {m["molecule_chembl_id"] for m in raw_mols}
PAR = {}
for m in raw_mols:
    p0 = m.get("parent") or m["molecule_chembl_id"]
    PAR[m["molecule_chembl_id"]] = p0 if p0 in HAVE else m["molecule_chembl_id"]

M = {}
for m in sorted(raw_mols, key=lambda x: (x["molecule_chembl_id"] != PAR.get(x["molecule_chembl_id"]),
                                         x["molecule_chembl_id"])):
    cid = PAR[m["molecule_chembl_id"]]
    nm = (m.get("pref_name") or "").strip()
    if not nm:
        nm = next((s for s in (m.get("syn") or []) if s), "") or m["molecule_chembl_id"]
    r = M.get(cid)
    if r is None:
        r = M[cid] = {"id": cid, "en": nm.lower(), "zh": YM.get(nm.lower().strip(), ""),
                      "y": None, "ya": None, "type": "", "wd": 0, "bb": 0, "np": 0, "pd": 0,
                      "oral": 0, "atc": [], "stem": "", "stemd": "", "smiles": None, "mw": None,
                      "salts": 0}
    r["salts"] += 1
    for k, f in (("first_approval", "ya"), ("usan_year", None)):
        pass
    ya = m.get("first_approval")
    if ya and (r["ya"] is None or ya < r["ya"]):
        r["ya"] = ya
    y = m.get("first_approval") or m.get("usan_year")
    if y and (r["y"] is None or y < r["y"]):
        r["y"] = y
    for k in ("withdrawn_flag", "black_box_warning", "natural_product", "prodrug", "oral"):
        kk = {"withdrawn_flag": "wd", "black_box_warning": "bb", "natural_product": "np",
              "prodrug": "pd", "oral": "oral"}[k]
        if m.get(k):
            r[kk] = 1
    for a in (m.get("atc_classifications") or []):
        if a not in r["atc"]:
            r["atc"].append(a)
    if not r["type"] and m.get("molecule_type"):
        r["type"] = m["molecule_type"]
    if not r["stem"] and m.get("usan_stem"):
        r["stem"] = m["usan_stem"]; r["stemd"] = m.get("usan_stem_definition") or ""
    # 结构式用母体那一条；母体没有结构就用最大的那个
    if m["molecule_chembl_id"] == cid and m.get("smiles"):
        r["smiles"] = m["smiles"]; r["mw"] = m.get("full_mwt")
    elif not r["smiles"] and m.get("smiles"):
        r["smiles"] = m["smiles"]; r["mw"] = m.get("full_mwt")

print(f"ChEMBL 的已上市分子 {len(raw_mols)} 条，按母体合并成 {len(M)} 个药"
      f"（{sum(1 for r in M.values() if r['salts'] > 1)} 个有盐型）")

# 撤市原因
for w in rd("warnings", False):
    cid = PAR.get(w.get("molecule_chembl_id"), w.get("molecule_chembl_id"))
    if cid in M and (w.get("warning_type") or "").lower().startswith("withdraw"):
        M[cid]["wd"] = 1
        M[cid].setdefault("wdy", w.get("warning_year"))
        M[cid].setdefault("wdr", (w.get("warning_description") or "").strip())
        if w.get("warning_year") and (not M[cid].get("wdy") or w["warning_year"] < M[cid]["wdy"]):
            M[cid]["wdy"] = w["warning_year"]

# 适应症（取 max_phase 最高的那几个 MeSH 名）
ind = collections.defaultdict(set)
for r in rd("indications", False):
    cid = PAR.get(r.get("molecule_chembl_id"), r.get("molecule_chembl_id"))
    if cid in M and r.get("mesh_heading"):
        ind[cid].add(r["mesh_heading"])

# ───────── 靶点 ─────────
T = {}
for t in rd("targets"):
    ch = []
    gene = None
    for c in (t.get("components") or []):
        a = c.get("accession")
        if a and a in acc2cls and len(acc2cls[a]) > len(ch):
            ch = acc2cls[a]
        if c.get("gene") and not gene:
            gene = c["gene"]
    T[t["target_chembl_id"]] = {
        "id": t["target_chembl_id"], "en": t.get("pref_name") or t["target_chembl_id"],
        "org": t.get("organism") or "", "tt": t.get("target_type") or "",
        "gene": gene or "", "chain": ch, "nat": nation_of(t, ch),
    }

# ───────── 机制 ─────────
mech = collections.defaultdict(list)       # target -> [(mol, action)]
mol2t = collections.defaultdict(list)      # mol -> [(target, action)]
ACT = {}
for r in rd("mechanisms"):
    tid = r.get("target_chembl_id")
    # ChEMBL 常把机制记在盐型上，母体编号在 parent_molecule_chembl_id。
    # 先认母体；母体不在已上市名单里，再退回盐型本身。
    cid = PAR.get(r.get("parent_molecule_chembl_id"))
    if cid not in M:
        cid = PAR.get(r.get("molecule_chembl_id"))
    if cid not in M or not tid or tid not in T:
        continue
    act = (r.get("action_type") or "").upper()
    mech[tid].append((cid, act))
    mol2t[cid].append((tid, act, r.get("mechanism_of_action") or ""))
    ACT[act] = ACT.get(act, 0) + 1

print("已上市分子", len(M), "；有机制记录的", len(mol2t), "；被打中的靶", len(mech))
print("作用方式", sorted(ACT.items(), key=lambda x: -x[1])[:12])

# ───────── 组装地图 ─────────
cells = []
for tid, lst in mech.items():
    t = T[tid]
    mids = sorted({c for c, _a in lst})
    yrs = [M[c]["y"] for c in mids if M[c]["y"]]
    cells.append({
        "t": tid, "en": t["en"], "zh": BM.get(t["en"].lower(), "") or BM.get((t["gene"] or "").lower(), ""),
        "gene": t["gene"], "nat": t["nat"], "org": t["org"],
        "m": mids, "y0": min(yrs) if yrs else None,
        "act": collections.Counter(a for _c, a in lst).most_common(1)[0][0] if lst else "",
    })

# 没有机制记录的药，各自成一块很小的地，放在「没有记到靶点」
noM = [c for c in M if c not in mol2t]
print("没有机制记录的已上市药", len(noM))

cells.sort(key=lambda c: (-len(c["m"]), c["en"]))
print("有药打中的靶点", len(cells))
nc = collections.Counter(c["nat"] for c in cells)
print("各大区的靶点数", [(k, nc.get(k, 0)) for k, *_ in NAT])
md = collections.Counter()
for c in cells:
    md[c["nat"]] += len(c["m"])
print("各大区的药次数", [(k, md.get(k, 0)) for k, *_ in NAT])
print("最大的 20 块地：")
for c in cells[:20]:
    print(f"   {len(c['m']):4d}  {c['zh'] or '—':14s} {c['en'][:52]:54s} {c['gene']}")

# ───────── 没有机制记录的药：按 ATC 第一位归到「没有记到靶点」 ─────────
ATCN = {"A": "消化与代谢", "B": "血液", "C": "心血管", "D": "皮肤", "G": "泌尿与性激素",
        "H": "全身性激素", "J": "抗感染", "L": "抗肿瘤与免疫", "M": "肌肉骨骼",
        "N": "神经", "P": "抗寄生虫", "R": "呼吸", "S": "感官", "V": "其他"}
unk = collections.defaultdict(list)
for cid in noM:
    a = M[cid]["atc"]
    k = a[0][0] if a else "?"
    unk[k if k in ATCN else "?"].append(cid)
for k, mids in sorted(unk.items(), key=lambda x: -len(x[1])):
    cells.append({"t": "UNK-" + k, "en": ("No recorded target · " + ATCN.get(k, "未分类")),
                  "zh": "没记到靶点 · " + ATCN.get(k, "未归类"), "gene": "", "nat": "unk", "org": "",
                  "m": sorted(mids), "y0": min([M[c]["y"] for c in mids if M[c]["y"]] or [None]) if any(M[c]["y"] for c in mids) else None,
                  "act": ""})

cells.sort(key=lambda c: (NATI[c["nat"]], -len(c["m"]), c["en"]))

# ───────── 要用到的药，重新编号 ─────────
used = []
seen = set()
for c in cells:
    for m in c["m"]:
        if m not in seen:
            seen.add(m); used.append(m)
MI = {m: i for i, m in enumerate(used)}
print("地图上出现的药", len(used), "；地块", len(cells))

zhhit = sum(1 for c in cells if c["zh"])
print(f"靶点有中文名 {zhhit}/{len(cells)}；药有中文名 {sum(1 for m in used if M[m]['zh'])}/{len(used)}")

# ATC 第一位，用来给药上色
def atc1(cid):
    a = M[cid]["atc"]
    return a[0][0] if a and a[0][0] in ATCN else "?"

TYPE = ["小分子", "抗体", "蛋白", "多肽", "寡核苷酸", "酶", "细胞", "其他", "不详"]
def mtype(t):
    t = (t or "").lower()
    if "antibody" in t: return 1
    if "protein" in t: return 2
    if t.startswith("small"): return 0
    if "oligosacch" in t: return 7
    if "oligonucleotide" in t: return 4
    if "enzyme" in t: return 5
    if "cell" in t: return 6
    if "gene" in t: return 6
    if t in ("", "unknown"): return 8
    return 7

AK = list(ATCN.keys()) + ["?"]
drugs = {
    "en": [M[m]["en"] for m in used],
    "zh": [M[m]["zh"] for m in used],
    "y": [M[m]["y"] or 0 for m in used],
    "ya": [1 if M[m]["ya"] else 0 for m in used],
    "ty": [mtype(M[m]["type"]) for m in used],
    "wd": [M[m]["wd"] for m in used],
    "bb": [M[m]["bb"] for m in used],
    "np": [M[m]["np"] for m in used],
    "or": [M[m]["oral"] for m in used],
    "atc": [AK.index(atc1(m)) for m in used],
    "stem": [M[m]["stem"] for m in used],
    "id": [m for m in used],
    "ind": ["；".join(sorted(ind.get(m, []))[:6]) for m in used],
    "moa": ["；".join(sorted({x[2] for x in mol2t.get(m, []) if x[2]})[:3]) for m in used],
}

out = {
    "nat": [{"k": k, "n": n, "x": x, "y": y, "s": s} for k, n, x, y, s in NAT],
    "atcn": [ATCN.get(k, "未归类") for k in AK],
    "type": TYPE,
    "cell": {
        "t": [c["t"] for c in cells],
        "en": [c["en"] for c in cells],
        "zh": [c["zh"] for c in cells],
        "g": [c["gene"] for c in cells],
        "nat": [NATI[c["nat"]] for c in cells],
        "y0": [c["y0"] or 0 for c in cells],
        "act": [c["act"] for c in cells],
        "m": [[MI[m] for m in c["m"]] for c in cells],
    },
    "drug": drugs,
}

p = os.path.join(ROOT, "assets", "d-jiangyu.js")
with open(p, "w", encoding="utf-8") as f:
    f.write("window.JY=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(p, round(os.path.getsize(p) / 1e3), "KB")

# 结构式
mp = os.path.join(ROOT, "tools", "_jiangyu-mols.json")
json.dump([{"id": i, "smiles": M[m]["smiles"]} for i, m in enumerate(used) if M[m]["smiles"]],
          open(mp, "w"), ensure_ascii=False)
print("结构式待处理：", mp)

# 给人看的表
q = os.path.join(ROOT, "data", "jiangyu.csv")
with open(q, "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f)
    w.writerow(["靶点中文", "靶点英文", "基因", "大区", "物种", "最早一个药的年份", "药数", "药（英文名）"])
    NATN = {k: n for k, n, *_r in NAT}
    for c in cells:
        w.writerow([c["zh"], c["en"], c["gene"], NATN[c["nat"]], c["org"], c["y0"] or "",
                    len(c["m"]), "; ".join(M[m]["en"] for m in c["m"])])
print(q, round(os.path.getsize(q) / 1e3), "KB")

q2 = os.path.join(ROOT, "data", "yaowu.csv")
with open(q2, "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f)
    w.writerow(["中文名", "英文名", "ChEMBL", "首次批准年", "类型", "ATC", "词尾", "撤市", "黑框警告",
                "天然产物", "可口服", "靶点"])
    for m in used:
        d = M[m]
        w.writerow([d["zh"], d["en"], m, d["ya"] or "", d["type"], ",".join(d["atc"][:4]), d["stem"],
                    d["wd"], d["bb"], d["np"], d["oral"],
                    "; ".join(sorted({T[t]["en"] for t, _a, _x in mol2t.get(m, [])}))])
print(q2, round(os.path.getsize(q2) / 1e3), "KB")

if os.environ.get("LIST"):
    import sys as _s
    cum = 0
    tot = sum(len(c["m"]) for c in cells)
    for c in cells:
        cum += len(c["m"])
        print(f"{len(c['m']):4d} {c['nat']:4s} {c['gene'][:14]:15s} {c['en'][:70]}")
        if cum / tot > float(os.environ.get("FRAC", "1.0")):
            break
