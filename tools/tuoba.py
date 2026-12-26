"""【不良反应】脱靶：药在多大浓度上开始碰别的东西。

ChEMBL 里每一对「药—人体蛋白」的结合强度（pChEMBL，即 −log10 的摩尔浓度，
取 Ki、Kd、IC50、EC50 的中位数）。把一个药的全部靶按强弱排开，
再给一个浓度，就能算出每个靶被占了多少。

输入：raw 目录（affinity-*.json.gz、targets、components、protein_class、mechanisms、molecules）
输出：assets/d-tuoba.js、data/tuoba.csv
用法：python3 tools/tuoba.py <raw 目录>
"""
import collections, csv, glob, gzip, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = sys.argv[1]
MIN_T = 4          # 至少有这么多个靶才收
MIN_P = 4.0        # pChEMBL 低于这个的不算结合


def rd(n):
    p = os.path.join(RAW, n + ".json.gz")
    return json.load(gzip.open(p, "rt", encoding="utf-8")) if os.path.exists(p) \
        else json.load(open(os.path.join(RAW, n + ".json"), encoding="utf-8"))


def table(path):
    d = {}
    p = os.path.join(ROOT, "data", path)
    for l in open(p, encoding="utf-8"):
        l = l.rstrip("\n")
        if l.strip() and not l.startswith("#"):
            a = l.split("\t")
            if len(a) >= 2:
                d[a[0].strip().lower()] = a[1].strip()
    return d


YM, BM = table("yaoming.txt"), table("badian.txt")

A = []
for f in sorted(glob.glob(os.path.join(RAW, "affinity-[0-9]*.json.gz"))):
    A += json.load(gzip.open(f, "rt", encoding="utf-8"))
print("亲和力记录", len(A))

raw_mols = rd("molecules")
HAVE = {m["molecule_chembl_id"] for m in raw_mols}
# 盐型并到母体：ChEMBL 把盐酸氟西汀和氟西汀当两个分子
PAR = {m["molecule_chembl_id"]: (m.get("parent") if m.get("parent") in HAVE
                                 else m["molecule_chembl_id"]) for m in raw_mols}
mols = {}
for m in sorted(raw_mols, key=lambda x: x["molecule_chembl_id"] != PAR[x["molecule_chembl_id"]]):
    cid = PAR[m["molecule_chembl_id"]]
    if cid not in mols or (not (mols[cid].get("pref_name") or "").strip() and (m.get("pref_name") or "").strip()):
        mols[cid] = m
print(f"分子 {len(raw_mols)} 条，按母体合并成 {len(mols)} 个药")
tg = {t["target_chembl_id"]: t for t in rd("targets")}
pc = {p["protein_class_id"]: p for p in rd("protein_class")}
comp = {c["component_id"]: c for c in rd("components")}
acc2cls = {}
for c in comp.values():
    if c.get("accession") and c.get("cls"):
        best = max(c["cls"], key=lambda i: pc.get(i, {}).get("class_level", 0))
        ch, cid = [], best
        while cid is not None and cid in pc and pc[cid]["class_level"] > 0:
            ch.append(pc[cid]["pref_name"]); cid = pc[cid]["parent_id"]
        acc2cls[c["accession"]] = ch[::-1]

mech = collections.defaultdict(set)
for r in rd("mechanisms"):
    t = r.get("target_chembl_id")
    if not t:
        continue
    # 盐型和母体都记上：ChEMBL 的机制常挂在盐型上
    for k in (r.get("molecule_chembl_id"), r.get("parent_molecule_chembl_id")):
        if k:
            mech[k].add(t)

OKT = {"SINGLE PROTEIN", "PROTEIN COMPLEX", "PROTEIN FAMILY", "PROTEIN-PROTEIN INTERACTION",
       "CHIMERIC PROTEIN", "PROTEIN COMPLEX GROUP", "SELECTIVITY GROUP", "PROTEIN NUCLEIC-ACID COMPLEX"}
by = collections.defaultdict(list)
drop = collections.Counter()
for a in A:
    t = tg.get(a["t"])
    if not t or a["p"] < MIN_P or t.get("organism") != "Homo sapiens":
        continue
    if t.get("target_type") not in OKT:        # 细胞系、组织、未核对的，都不是靶点
        drop[t.get("target_type")] += 1
        continue
    by[PAR.get(a["m"], a["m"])].append(a)
print("丢掉的非蛋白条目", drop.most_common())

# 同一个药、同一个靶，盐型和母体的记录合成一条（按记录数加权）
for m, lst in list(by.items()):
    agg = {}
    for a in lst:
        q = agg.get(a["t"])
        if q is None:
            agg[a["t"]] = dict(a)
        else:
            n1, n2 = q["n"], a["n"]
            q["p"] = round((q["p"] * n1 + a["p"] * n2) / (n1 + n2), 2)
            q["n"] = n1 + n2
            q["lo"] = min(q["lo"], a["lo"]); q["hi"] = max(q["hi"], a["hi"])
    by[m] = list(agg.values())

L1 = ["Enzyme", "Membrane receptor", "Ion channel", "Transporter", "Transcription factor",
      "Epigenetic regulator", "Secreted protein", "Surface antigen", "其他"]
L1Z = ["酶", "膜受体", "离子通道", "转运体", "转录因子", "表观遗传", "分泌蛋白", "表面抗原", "其他"]


def cls_of(t):
    for c in (tg[t].get("components") or []):
        a = c.get("accession")
        if a and a in acc2cls and acc2cls[a]:
            x = acc2cls[a][0]
            if x in L1:
                return L1.index(x)
    return len(L1) - 1


def gene_of(t):
    for c in (tg[t].get("components") or []):
        if c.get("gene"):
            return c["gene"]
    return ""


TN, TG, TC, TI = [], [], [], {}


def tix(t):
    if t in TI:
        return TI[t]
    i = len(TN)
    TI[t] = i
    en = tg[t].get("pref_name") or t
    g = gene_of(t)
    TN.append(BM.get(en.lower()) or BM.get(g.lower()) or en)
    TG.append(g)
    TC.append(cls_of(t))
    return i


drugs = []
for m, lst in by.items():
    if len(lst) < MIN_T or m not in mols:
        continue
    lst.sort(key=lambda a: -a["p"])
    nm = (mols[m].get("pref_name") or "").strip()
    if not nm:
        continue
    prim = set(mech.get(m, set()))
    for k, v in PAR.items():                  # 盐型记下的机制也算到母体头上
        if v == m and k != m:
            prim |= mech.get(k, set())
    drugs.append({
        "id": m, "en": nm.lower(), "zh": YM.get(nm.lower(), ""),
        "y": mols[m].get("first_approval") or 0,
        "t": [tix(a["t"]) for a in lst],
        "p": [round(a["p"], 2) for a in lst],
        "n": [a["n"] for a in lst],
        "m": [1 if a["t"] in prim else 0 for a in lst],
    })

drugs.sort(key=lambda d: (-len(d["t"]), d["en"]))
print("收进来的药", len(drugs), "；靶", len(TN),
      "；中文名", sum(1 for d in drugs if d["zh"]), "；靶中文名", sum(1 for x, t in zip(TN, TI) if x))

out = {
    "cls": L1Z,
    "tn": TN, "tg": TG, "tc": TC,
    "d": {
        "id": [d["id"] for d in drugs], "en": [d["en"] for d in drugs], "zh": [d["zh"] for d in drugs],
        "y": [d["y"] for d in drugs],
        "t": [d["t"] for d in drugs], "p": [d["p"] for d in drugs],
        "n": [d["n"] for d in drugs], "m": [d["m"] for d in drugs],
    },
}
p = os.path.join(ROOT, "assets", "d-tuoba.js")
open(p, "w", encoding="utf-8").write("window.TB=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(p, round(os.path.getsize(p) / 1e3), "KB")

q = os.path.join(ROOT, "data", "tuoba.csv")
with open(q, "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f)
    w.writerow(["药中文", "药英文", "ChEMBL", "靶中文", "靶英文基因", "pChEMBL", "记录数", "是不是作用机制靶"])
    for d in drugs:
        for j in range(len(d["t"])):
            i = d["t"][j]
            w.writerow([d["zh"], d["en"], d["id"], TN[i], TG[i], d["p"][j], d["n"][j], d["m"][j]])
print(q, round(os.path.getsize(q) / 1e3), "KB")

print("\n最不挑食的十个：")
for d in drugs[:10]:
    print(f"   {len(d['t']):4d} 个靶  {d['zh'] or d['en']}")
print("\n最挑剔的（主靶比第二个强一百倍以上）：")
sel = [d for d in drugs if len(d["p"]) > 1 and d["p"][0] - d["p"][1] >= 2]
sel.sort(key=lambda d: -(d["p"][0] - d["p"][1]))
for d in sel[:10]:
    print(f"   强 {10 ** (d['p'][0] - d['p'][1]):8.0f} 倍  {d['zh'] or d['en']}")
