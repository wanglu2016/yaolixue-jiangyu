"""取：已上市药物对人体蛋白的全部结合强度（pChEMBL）。分片跑，参数是 第几片 共几片。

只要人的靶点、结合或功能试验、有 pChEMBL 值的记录。按（药，靶）聚合成中位数，
原始条数一并留下，供“脱靶”一页用。
"""
import sys, collections, statistics, ch

i, n = int(sys.argv[1]), int(sys.argv[2])

mols = sorted({m["molecule_chembl_id"] for m in
               ch.page("molecule", {"max_phase": 4, "only": "molecule_chembl_id"}, key="molecules")})
mine = [m for k, m in enumerate(mols) if k % n == i]
print(f"第 {i}/{n} 片：{len(mine)} 个分子", flush=True)

agg = collections.defaultdict(list)
typ = collections.Counter()
for k, grp in enumerate(ch.chunks(mine, 15)):
    rows = ch.page("activity", {
        "molecule_chembl_id__in": ",".join(grp),
        "pchembl_value__isnull": "false",
        "target_organism": "Homo sapiens",
        "only": "molecule_chembl_id,target_chembl_id,pchembl_value,standard_type,"
                "assay_type,standard_relation,document_chembl_id",
    }, key="activities")
    for a in rows:
        if a.get("assay_type") not in ("B", "F"):
            continue
        if a.get("standard_relation") not in ("=", None):
            continue
        try:
            v = float(a["pchembl_value"])
        except (TypeError, ValueError):
            continue
        agg[(a["molecule_chembl_id"], a["target_chembl_id"])].append(v)
        typ[a.get("standard_type")] += 1
    print(f"[{k}] 已聚 {len(agg)} 对", flush=True)

out = [{"m": m, "t": t, "p": round(statistics.median(v), 2), "n": len(v),
        "lo": round(min(v), 2), "hi": round(max(v), 2)} for (m, t), v in agg.items()]
ch.save(f"affinity-{i}.json", out)
ch.save(f"affinity-types-{i}.json", dict(typ))
