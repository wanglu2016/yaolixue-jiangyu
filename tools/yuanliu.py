"""【成份】源流：把手写的药物家谱排成一张图。

横轴是年代（古代压缩、近代拉开），纵轴分成十二条带，一条带一支源流。
带里的位置用一个很简单的办法定：先按深度和年代排个初始次序，
再反复把每个点往「爹娘和儿女的平均位置」挪一点，这样连线少打结。

输出 assets/d-yuanliu.js、tools/_yuanliu-mols.json、data/yuanliu.csv
用法：python3 tools/yuanliu.py
"""
import csv, glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

BAND = {
    "01": ("罂粟", "割开的罂粟果"),
    "02": ("柳与水杨", "嚼柳皮退热"),
    "03": ("金鸡纳", "安第斯的树皮"),
    "04": ("茄科与古柯", "颠茄、麻黄、古柯叶"),
    "05": ("染料", "煤焦油里的颜色"),
    "06": ("霉与土", "一团霉，一铲土"),
    "07": ("毒气与化疗", "伊普尔的糜烂剂"),
    "08": ("内分泌", "腺体里的信使"),
    "09": ("动物与毒液", "蛇、水蛭、蜥蜴"),
    "10": ("受体与递质", "神经用化学说话"),
    "11": ("生物技术", "让细胞替人造"),
    "12": ("设计与规矩", "照着结构画分子"),
}
KIND = ["植", "菌", "动", "矿", "染", "毒", "合", "生"]
KINDN = ["植物", "微生物", "动物与内源", "矿物与元素", "染料与工业品", "毒物与战剂", "人工合成", "生物技术"]


def load():
    rows = []
    for f in sorted(glob.glob(os.path.join(ROOT, "data", "yuanliu", "*.txt"))):
        b = os.path.basename(f)[:2]
        if b not in BAND:
            continue
        for ln, l in enumerate(open(f, encoding="utf-8"), 1):
            l = l.rstrip("\n")
            if not l.strip() or l.startswith("#"):
                continue
            a = [x.strip() for x in l.split("|")]
            assert len(a) == 7, (f, ln, l)
            n, en, y, who, k, par, txt = a
            assert k in KIND, (f, ln, k)
            rows.append({"n": n, "en": en, "y": int(y), "who": who, "k": KIND.index(k),
                         "par": [p.strip() for p in par.split(",") if p.strip()],
                         "t": txt, "b": b, "f": os.path.basename(f)})
    return rows


def xscale(y):
    """年代：公元前压得很扁，近两百年拉开。返回 0..1"""
    pts = [(-3500, 0), (-500, .05), (1000, .09), (1500, .13), (1700, .19),
           (1800, .26), (1850, .34), (1900, .45), (1950, .62), (1980, .76),
           (2000, .86), (2026, 1.0)]
    if y <= pts[0][0]:
        return 0.0
    for (a, u), (b, v) in zip(pts, pts[1:]):
        if y <= b:
            return u + (v - u) * (y - a) / (b - a)
    return 1.0


def main():
    R = load()
    idx = {r["n"]: i for i, r in enumerate(R)}
    for r in R:
        r["pi"] = [idx[p] for p in r["par"] if p in idx]
        miss = [p for p in r["par"] if p not in idx]
        assert not miss, (r["n"], miss)
    kids = [[] for _ in R]
    for i, r in enumerate(R):
        for p in r["pi"]:
            kids[p].append(i)

    # 深度
    depth = [0] * len(R)
    for _ in range(12):
        for i, r in enumerate(R):
            if r["pi"]:
                depth[i] = max(depth[p] for p in r["pi"]) + 1

    bands = sorted(BAND)
    bi = {b: k for k, b in enumerate(bands)}
    # 带里的初始次序
    order = {}
    for b in bands:
        mem = [i for i, r in enumerate(R) if r["b"] == b]
        mem.sort(key=lambda i: (depth[i], R[i]["y"], R[i]["n"]))
        for s, i in enumerate(mem):
            order[i] = s / max(1, len(mem) - 1)
    pos = [order[i] for i in range(len(R))]

    # 反复往亲属的平均位置挪，带内归一
    for _ in range(260):
        new = pos[:]
        for i in range(len(R)):
            rel = [pos[p] for p in R[i]["pi"] if R[p]["b"] == R[i]["b"]] + \
                  [pos[c] for c in kids[i] if R[c]["b"] == R[i]["b"]]
            if rel:
                new[i] = pos[i] * .72 + (sum(rel) / len(rel)) * .28
        pos = new
        for b in bands:
            mem = [i for i in range(len(R)) if R[i]["b"] == b]
            mem.sort(key=lambda i: pos[i])
            for s, i in enumerate(mem):
                pos[i] = s / max(1, len(mem) - 1)

    out = {
        "band": [{"k": b, "n": BAND[b][0], "s": BAND[b][1]} for b in bands],
        "kind": KINDN,
        "n": [r["n"] for r in R],
        "en": [r["en"] for r in R],
        "y": [r["y"] for r in R],
        "who": [r["who"] for r in R],
        "k": [r["k"] for r in R],
        "t": [r["t"] for r in R],
        "b": [bi[r["b"]] for r in R],
        "x": [round(xscale(r["y"]), 5) for r in R],
        "p": [round(pos[i], 5) for i in range(len(R))],
        "par": [r["pi"] for r in R],
        "kid": kids,
        "d": depth,
    }
    p = os.path.join(ROOT, "assets", "d-yuanliu.js")
    open(p, "w", encoding="utf-8").write(
        "window.YL=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(p, round(os.path.getsize(p) / 1e3), "KB；", len(R), "条，", sum(len(k) for k in kids), "条连线")

    q = os.path.join(ROOT, "data", "yuanliu.csv")
    with open(q, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["名称", "英文", "年份", "人物", "种类", "源流", "承", "说明"])
        for r in R:
            w.writerow([r["n"], r["en"], r["y"], r["who"], KINDN[r["k"]], BAND[r["b"]][0],
                        "；".join(r["par"]), r["t"]])
    print(q, round(os.path.getsize(q) / 1e3), "KB")

    # 哪些能画结构式：用英文名猜 SMILES 是做不到的，这里只给有把握的几个留空
    print("最能生的十个：")
    for i in sorted(range(len(R)), key=lambda i: -len(kids[i]))[:10]:
        print(f"   {len(kids[i]):3d}  {R[i]['n']}")


if __name__ == "__main__":
    main()
