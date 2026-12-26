"""【注意事项】读图：从前面几页的数据里，算出一些值得说的事。

全部是现算的，不是从别处抄来的数字。输出 assets/d-dutu.js。
用法：python3 tools/dutu.py <raw 目录>
"""
import collections, csv, glob, gzip, json, math, os, statistics, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = sys.argv[1]
F = {}


def rd(n):
    p = os.path.join(RAW, n + ".json.gz")
    return json.load(gzip.open(p, "rt", encoding="utf-8")) if os.path.exists(p) \
        else json.load(open(os.path.join(RAW, n + ".json"), encoding="utf-8"))


def jy():
    s = open(os.path.join(ROOT, "assets", "d-jiangyu.js"), encoding="utf-8").read()
    return json.loads(s[len("window.JY="):-2])


def tb():
    s = open(os.path.join(ROOT, "assets", "d-tuoba.js"), encoding="utf-8").read()
    return json.loads(s[len("window.TB="):-2])


J, T = jy(), tb()
CL, DR = J["cell"], J["drug"]
NATK = [n["k"] for n in J["nat"]]
NATN = [n["n"] for n in J["nat"]]

# ── 1 少数靶点吃掉大部分药 ──
cnt = sorted((len(m) for i, m in enumerate(CL["m"]) if NATK[CL["nat"][i]] != "unk"), reverse=True)
tot = sum(cnt)
cum, conc = 0, []
for i, c in enumerate(cnt):                      # 从大到小累：前百分之几的靶，占了多少药
    cum += c
    conc.append([round((i + 1) / len(cnt), 4), round(cum / tot, 4)])
half = next(i for i, p in enumerate(conc) if p[1] >= .5) + 1
asc = sorted(cnt)                                # 真正的洛伦兹要从小到大
cum2, lor = 0, [[0, 0]]
for i, c in enumerate(asc):
    cum2 += c
    lor.append([(i + 1) / len(asc), cum2 / tot])
gini = 1 - sum((lor[i][1] + lor[i - 1][1]) * (lor[i][0] - lor[i - 1][0]) for i in range(1, len(lor)))
F["jizhong"] = {"n": len(cnt), "tot": tot, "half": half, "halfpct": round(half / len(cnt) * 100, 1),
                "gini": round(gini, 3), "lorenz": [[round(a, 4), round(b, 4)] for a, b in conc][::max(1, len(conc) // 240)],
                "top": [{"n": CL["zh"][i] or CL["en"][i], "c": len(CL["m"][i])}
                        for i in sorted(range(len(CL["m"])), key=lambda i: -len(CL["m"][i]))[:12]
                        if NATK[CL["nat"][i]] != "unk"][:10]}

# ── 2 没记到靶点的那一半 ──
known = set()
for i, m in enumerate(CL["m"]):
    if NATK[CL["nat"][i]] != "unk":
        known |= set(m)
F["weizhi"] = {"all": len(DR["en"]), "known": len(known), "unk": len(DR["en"]) - len(known),
               "pct": round((len(DR["en"]) - len(known)) / len(DR["en"]) * 100, 1)}

# ── 3 批准年的分布与 1982 的假柱子 ──
yr = collections.Counter(y for y in DR["y"] if y)
ys = sorted(yr)
F["nian"] = {"hist": [[y, yr[y]] for y in range(1900, 2027)],
             "spike": yr.get(1982, 0),
             "median": int(statistics.median([y for y in DR["y"] if y])),
             "noyear": sum(1 for y in DR["y"] if not y)}

# ── 4 新靶点的开拓速度：每年第一次被药打中的靶有几个 ──
first = collections.Counter()
for i, y0 in enumerate(CL["y0"]):
    if y0 and NATK[CL["nat"][i]] != "unk":
        first[y0] += 1
F["xinba"] = {"hist": [[y, first.get(y, 0)] for y in range(1930, 2027)],
              "peak": max(range(1930, 2027), key=lambda y: first.get(y, 0)),
              "peakn": max(first.get(y, 0) for y in range(1930, 2027)),
              "last10": sum(first.get(y, 0) for y in range(2016, 2027)),
              "prev10": sum(first.get(y, 0) for y in range(2006, 2016))}

# ── 5 药的类型随年代 ──
TY = J["type"]
bucket = [(1900, 1979), (1980, 1994), (1995, 2004), (2005, 2014), (2015, 2026)]
tyb = []
for a, b in bucket:
    c = collections.Counter()
    for d in range(len(DR["en"])):
        y = DR["y"][d]
        if y and a <= y <= b:
            c[DR["ty"][d]] += 1
    n = sum(c.values()) or 1
    tyb.append({"lab": f"{a}–{b}" if a > 1900 else "1979 以前", "n": n,
                "p": [round(c.get(i, 0) / n * 100, 1) for i in range(len(TY))]})
F["leixing"] = {"ty": TY, "b": tyb}

# ── 6 天然产物的比例 ──
nat = []
for a, b in bucket:
    tt = nn = 0
    for d in range(len(DR["en"])):
        y = DR["y"][d]
        if y and a <= y <= b:
            tt += 1
            nn += DR["np"][d]
    nat.append({"lab": f"{a}–{b}" if a > 1900 else "1979 以前", "pct": round(nn / max(1, tt) * 100, 1), "n": tt})
F["tianran"] = nat

# ── 7 去留：酸碱与分布容积 ──
rows = list(csv.DictReader(open(os.path.join(ROOT, "data", "quliu.csv"), encoding="utf-8")))
def fv(r, k):
    try:
        return float(r[k])
    except (TypeError, ValueError):
        return None
byion = collections.defaultdict(list)
for r in rows:
    v = fv(r, "Vdss_L_per_kg")
    if v:
        byion[r["离子状态"]].append(v)
F["suanjian"] = {"g": [{"n": k, "n2": len(v), "med": round(statistics.median(v), 2),
                        "q1": round(sorted(v)[len(v) // 4], 2), "q3": round(sorted(v)[len(v) * 3 // 4], 2)}
                       for k, v in sorted(byion.items(), key=lambda x: -statistics.median(x[1])) if len(v) >= 12]}

# ── 8 半衰期跨几个数量级 ──
th = []
for r in rows:
    vd, cl = fv(r, "Vdss_L_per_kg"), fv(r, "CL_mL_per_min_per_kg")
    if vd and cl:
        th.append((math.log(2) * vd / (cl * 0.06), r["中文名"] or r["英文名"]))
th.sort()
hb = collections.Counter()
for t, _n in th:
    hb[round(math.log10(t) * 2) / 2] += 1
F["banshuai"] = {"n": len(th), "min": [round(th[0][0], 4), th[0][1]], "max": [round(th[-1][0], 1), th[-1][1]],
                 "med": round(statistics.median([t for t, _ in th]), 2),
                 "hist": [[k, hb[k]] for k in sorted(hb)],
                 "span": round(math.log10(th[-1][0] / th[0][0]), 1)}

# 清除率超过肝血流
over = [(fv(r, "CL_mL_per_min_per_kg"), r["中文名"] or r["英文名"]) for r in rows if fv(r, "CL_mL_per_min_per_kg")]
F["ganxueliu"] = {"n": sum(1 for c, _ in over if c > 21), "all": len(over),
                  "top": [{"n": n, "v": round(c, 1)} for c, n in sorted(over, reverse=True)[:8]]}

# ── 9 脱靶：主靶与第二名的差距 ──
D = T["d"]
gaps = [D["p"][i][0] - D["p"][i][1] for i in range(len(D["en"])) if len(D["p"][i]) > 1]
gb = collections.Counter(round(g * 2) / 2 for g in gaps)
F["tuoba"] = {"n": len(gaps), "med": round(10 ** statistics.median(gaps), 1),
              "lt10": round(sum(1 for g in gaps if g < 1) / len(gaps) * 100, 1),
              "hist": [[k, gb[k]] for k in sorted(gb)],
              "nt": {"med": statistics.median([len(x) for x in D["t"]]),
                     "max": max(len(x) for x in D["t"])},
              "pairs": sum(len(x) for x in D["t"]), "ndrug": len(D["en"]), "ntgt": len(T["tn"])}

# ── 10 词尾：名字里就写着靶点 ──
stem = collections.Counter(s for s in DR["stem"] if s)
tops = []
for s, c in stem.most_common(18):
    tgt = collections.Counter()
    for i, m in enumerate(CL["m"]):
        if NATK[CL["nat"][i]] == "unk":
            continue
        for d in m:
            if DR["stem"][d] == s:
                tgt[CL["zh"][i] or CL["en"][i]] += 1
    tops.append({"s": s, "c": c, "t": tgt.most_common(2)})
F["ciwei"] = {"n": sum(1 for s in DR["stem"] if s), "all": len(DR["stem"]), "top": tops}

# ── 11 撤市 ──
wd = [d for d in range(len(DR["en"])) if DR["wd"][d]]
F["chushi"] = {"n": len(wd), "all": len(DR["en"]),
               "pct": round(len(wd) / len(DR["en"]) * 100, 1),
               "list": [{"n": DR["zh"][d] or DR["en"][d], "y": DR["y"][d]} for d in
                        sorted(wd, key=lambda d: -(DR["y"][d] or 0))[:14]]}

# ── 12 人身上的地与外敌的地 ──
sidec = collections.Counter()
for i, m in enumerate(CL["m"]):
    s = J["nat"][CL["nat"][i]]["s"]
    sidec[s] += len(m)
F["diren"] = {"self": sidec.get(0, 0), "foe": sidec.get(1, 0), "unk": sidec.get(2, 0),
              "natn": NATN,
              "bynat": sorted([{"n": NATN[k], "c": sum(len(CL["m"][i]) for i in range(len(CL["m"])) if CL["nat"][i] == k),
                                "t": sum(1 for i in range(len(CL["m"])) if CL["nat"][i] == k)}
                               for k in range(len(NATN))], key=lambda x: -x["c"])}

p = os.path.join(ROOT, "assets", "d-dutu.js")
open(p, "w", encoding="utf-8").write("window.DT=" + json.dumps(F, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(p, round(os.path.getsize(p) / 1e3), "KB")
for k, v in F.items():
    print(" ", k, str(v)[:150])
