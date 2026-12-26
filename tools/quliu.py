"""【药代动力学】去留：把 Lombardo 2018 的人体静脉药动学表做成页面用的数据。

输入：Lombardo F, Berellini G, Obach RS. Trend Analysis of a Database of Intravenous
Pharmacokinetic Parameters in Humans for 1352 Drug Compounds. Drug Metab Dispos 2018;
46:1466-1477. 补充材料的 xlsx（命令行第一个参数）。

输出：assets/d-quliu.js（药的参数表）和 data/quliu.csv（同样的东西，给人看的）。
中文名从 data/yaoming.txt 来，没有就留空，页面上显示英文名。

用法：python3 tools/quliu.py <Supplemental_82966_revised_corrected.xlsx>
"""
import csv, json, os, re, sys

import pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def names():
    d = {}
    p = os.path.join(ROOT, "data", "yaoming.txt")
    for l in open(p, encoding="utf-8"):
        l = l.strip()
        if not l or l.startswith("#"):
            continue
        a = l.split("\t")
        if len(a) == 2:
            d[a[0].strip().lower()] = a[1].strip()
    return d


def key(s):
    """把名字收拾成能对上的样子：去括号、去盐、小写。"""
    s = str(s or "").strip().lower()
    s = re.sub(r"\s*\(.*?\)\s*", " ", s)
    s = re.sub(r"[\u2010-\u2015\u2212]", "-", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\s+(hydrochloride|hcl|sodium|potassium|sulfate|sulphate|mesylate|maleate|"
               r"tartrate|citrate|acetate|succinate|fumarate|besylate|tosylate|phosphate)$", "", s)
    return s.strip()


def main():
    src = sys.argv[1]
    d = pd.read_excel(src, header=8)
    d.columns = [re.sub(r"\s+", " ", str(c)).strip() for c in d.columns]
    col = {c.lower(): c for c in d.columns}

    def C(*cands):
        for x in cands:
            for k, v in col.items():
                if x in k:
                    return v
        raise KeyError(cands)

    cN, cS = C("name"), C("smiles")
    cV, cC = C("vdss"), C("human cl")
    cF, cM, cT = C("unbound"), C("mrt"), C("t1/2")
    cY, cW = C("year of first"), C("mw")
    cI = C("ionstate")
    cP, cD = C("moka.logp"), C("moka.logd")
    cCas = C("cas")

    NM = names()
    rows, hit = [], 0
    for r in d.itertuples(index=False):
        g = dict(zip(d.columns, r))
        nm = str(g[cN]).strip()
        if not nm or nm == "nan":
            continue
        smi = g[cS]
        smi = None if (not isinstance(smi, str) or not smi.strip()) else smi.strip()

        def num(c):
            v = g[c]
            try:
                v = float(v)
            except (TypeError, ValueError):
                return None
            return None if v != v else v

        vd, cl = num(cV), num(cC)
        if vd is None or cl is None or vd <= 0 or cl <= 0:
            continue                      # 这一页画的是 CL×Vdss，两个都得有
        zh = NM.get(key(nm), "")
        if zh:
            hit += 1
        ion = str(g[cI] or "").strip().lower()
        ion = {"neutral": 0, "acidic": 1, "basic": 2, "zwitterion": 3, "cationic": 2,
               "anionic": 1, "zwitterionic": 3}.get(ion, 4)
        rows.append({
            "n": nm, "zh": zh, "cas": str(g[cCas] or "").strip(),
            "smiles": smi,
            "vd": round(vd, 4), "cl": round(cl, 4),
            "fu": num(cF), "mrt": num(cM), "t": num(cT),
            "y": int(g[cY]) if str(g[cY]).strip().isdigit() else None,
            "mw": round(num(cW), 1) if num(cW) else None,
            "ion": ion,
            "logp": num(cP), "logd": num(cD),
        })

    rows.sort(key=lambda r: r["n"].lower())
    print(f"{len(rows)} 个药有 CL 和 Vdss；对上中文名 {hit} 个；"
          f"有 fu {sum(1 for r in rows if r['fu'])}；有 t½ {sum(1 for r in rows if r['t'])}")

    # 给页面：紧凑的平行数组
    p = os.path.join(ROOT, "assets", "d-quliu.js")
    cols = {
        "n": [r["n"] for r in rows],
        "zh": [r["zh"] for r in rows],
        "vd": [r["vd"] for r in rows],
        "cl": [r["cl"] for r in rows],
        "fu": [r["fu"] for r in rows],
        "t": [r["t"] for r in rows],
        "mrt": [r["mrt"] for r in rows],
        "y": [r["y"] for r in rows],
        "mw": [r["mw"] for r in rows],
        "ion": [r["ion"] for r in rows],
        "logd": [r["logd"] for r in rows],
    }
    with open(p, "w", encoding="utf-8") as f:
        f.write("window.QULIU={\n")
        for k, v in cols.items():
            f.write(f"{k}:" + json.dumps(v, ensure_ascii=False, separators=(",", ":")) + ",\n")
        f.write("};\n")
    print(p, round(os.path.getsize(p) / 1e3), "KB")

    # 给人看的 csv
    q = os.path.join(ROOT, "data", "quliu.csv")
    with open(q, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["英文名", "中文名", "CAS", "Vdss_L_per_kg", "CL_mL_per_min_per_kg",
                    "血浆游离分数", "平均滞留时间_h", "终末半衰期_h", "首次披露年", "分子量", "离子状态", "logD7.4", "SMILES"])
        ION = ["中性", "酸性", "碱性", "两性", "未注明"]
        for r in rows:
            w.writerow([r["n"], r["zh"], r["cas"], r["vd"], r["cl"], r["fu"], r["mrt"], r["t"],
                        r["y"], r["mw"], ION[r["ion"]], r["logd"], r["smiles"] or ""])
    print(q, round(os.path.getsize(q) / 1e3), "KB")

    # 结构式：只给这一页用的那批
    mp = os.path.join(ROOT, "tools", "_quliu-mols.json")
    json.dump([{"id": i, "smiles": r["smiles"]} for i, r in enumerate(rows) if r["smiles"]],
              open(mp, "w"), ensure_ascii=False)
    print("结构式待处理：", mp, "→ python3 tools/fenzi.py", mp, "d-quliu-fz.js")


if __name__ == "__main__":
    main()
