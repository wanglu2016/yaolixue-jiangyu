"""把 SMILES 变成能在网页上画出来的二维结构式，压成很小的一段二进制。

RDKit 算好坐标，这里只留下画图要用的东西：原子的位置和元素、键的两端和级数、
楔形键的方向。键长归一到 1，坐标用 1/512 单位的 int16 存，够用也够准。
存成 base64 的裸二进制，不另外压：网页服务器会自己 gzip，离线包里 zip 也会压，
这样页面解开它不用异步，双击打开也能用。
输出 assets/d-fenzi.js，页面里由 fenzi.js 解开来画。

用法：python3 tools/fenzi.py 分子表.json [输出名]
分子表是 [{"id":..., "smiles":...}, ...]
"""
import base64, json, os, sys

from rdkit import Chem, RDLogger
from rdkit.Chem import AllChem, rdMolTransforms  # noqa: F401
RDLogger.DisableLog("rdApp.*")

# 元素表。序号就是存进去的编码，0 号留给碳（画的时候不写字）
EL = ("C N O S P F Cl Br I B Si Se As Na K Li Ca Mg Zn Fe Cu Mn Co Ni Al Ba Sr "
      "Pt Au Ag Hg Gd Tc Cr Bi Sb Te Sn Ti V W Mo Zr La Lu Y Ra Sm Ho Re Rb Cs H").split()
ELI = {e: i for i, e in enumerate(EL)}
MAXA = 255          # 原子数上限，超了就不画结构式（多半是多肽和抗体）
SCALE = 512         # 坐标单位：1/512 个键长


def one(smi):
    """返回 (bytes, 原子数) 或 None。"""
    m = Chem.MolFromSmiles(smi)
    if m is None:
        return None
    # 只取最大的那一片：盐和溶剂不画
    frags = Chem.GetMolFrags(m, asMols=True, sanitizeFrags=False)
    if len(frags) > 1:
        m = max(frags, key=lambda f: f.GetNumHeavyAtoms())
    if m.GetNumAtoms() == 0 or m.GetNumAtoms() > MAXA:
        return None
    try:
        Chem.SanitizeMol(m)
        Chem.Kekulize(m, clearAromaticFlags=True)
    except Exception:
        try:
            Chem.SanitizeMol(m, Chem.SanitizeFlags.SANITIZE_ALL ^ Chem.SanitizeFlags.SANITIZE_KEKULIZE)
        except Exception:
            return None
    try:
        AllChem.Compute2DCoords(m)
        Chem.WedgeMolBonds(m, m.GetConformer())
    except Exception:
        return None

    cf = m.GetConformer()
    pts = [(cf.GetAtomPosition(i).x, cf.GetAtomPosition(i).y) for i in range(m.GetNumAtoms())]
    # 归一：平均键长变 1，几何中心到原点
    bl = []
    for b in m.GetBonds():
        i, j = b.GetBeginAtomIdx(), b.GetEndAtomIdx()
        bl.append(((pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2) ** .5)
    u = (sum(bl) / len(bl)) if bl else 1.0
    if u < 1e-6:
        u = 1.0
    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    q = []
    for x, y in pts:
        X = round((x - cx) / u * SCALE)
        Y = round(-(y - cy) / u * SCALE)     # 画布 y 向下
        if not (-32768 <= X <= 32767 and -32768 <= Y <= 32767):
            return None
        q.append((X, Y))

    out = bytearray()
    out += bytes([m.GetNumAtoms(), min(m.GetNumBonds(), 255)])
    for (X, Y), a in zip(q, m.GetAtoms()):
        out += int(X).to_bytes(2, "little", signed=True)
        out += int(Y).to_bytes(2, "little", signed=True)
        out.append(ELI.get(a.GetSymbol(), len(EL)))        # 不认识的元素放最后一格
        c = max(-3, min(3, a.GetFormalCharge()))
        nh = min(3, a.GetTotalNumHs())
        out.append(((c + 3) & 7) | (nh << 3))               # 电荷 3 位 + 氢数 2 位
    for b in list(m.GetBonds())[:255]:
        out.append(b.GetBeginAtomIdx())
        out.append(b.GetEndAtomIdx())
        o = {Chem.BondType.SINGLE: 1, Chem.BondType.DOUBLE: 2, Chem.BondType.TRIPLE: 3}.get(b.GetBondType(), 1)
        d = b.GetBondDir()
        w = 1 if d == Chem.BondDir.BEGINWEDGE else (2 if d == Chem.BondDir.BEGINDASH else 0)
        ring = 1 if b.IsInRing() else 0
        out.append(o | (w << 2) | (ring << 4))
    return bytes(out), m.GetNumAtoms()


def main():
    src = json.load(open(sys.argv[1], encoding="utf-8"))
    name = sys.argv[2] if len(sys.argv) > 2 else "d-fenzi.js"
    ids, blob, idx = [], bytearray(), []
    ok = skip = 0
    for k, r in enumerate(src):
        if k % 400 == 0:
            print(f"  {k}/{len(src)}", flush=True)
        smi = r.get("smiles")
        res = one(smi) if smi else None
        if res is None:
            skip += 1
            continue
        b, na = res
        ids.append(r["id"]); idx.append((len(blob), len(b)))
        blob += b
        ok += 1
    raw = bytes(blob)
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    p = os.path.join(root, "assets", name)
    with open(p, "w", encoding="utf-8") as f:
        f.write("window.FENZI={\n")
        f.write("id:" + json.dumps(ids, separators=(",", ":")) + ",\n")
        f.write("at:" + json.dumps([a for a, _ in idx], separators=(",", ":")) + ",\n")
        f.write("ln:" + json.dumps([l for _, l in idx], separators=(",", ":")) + ",\n")
        f.write("el:" + json.dumps(EL, separators=(",", ":")) + ",\n")
        f.write("b:\"" + base64.b64encode(raw).decode() + "\"};\n")
    print(f"画得出 {ok}，画不出 {skip}；二进制 {len(raw)/1e6:.2f} MB，文件 {os.path.getsize(p)/1e6:.2f} MB")


if __name__ == "__main__":
    main()
