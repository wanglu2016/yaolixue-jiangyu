"""ChEMBL 网络接口的小工具：分页、重试、落盘。只在 GitHub Actions 上跑。"""
import json, os, sys, time, urllib.parse, urllib.request, gzip, io

BASE = "https://www.ebi.ac.uk/chembl/api/data"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "out")


def get(url, tries=6):
    for k in range(tries):
        try:
            rq = urllib.request.Request(url, headers={
                "User-Agent": "yaolixue-jiangyu/1.0 (https://github.com/wanglu2016/yaolixue-jiangyu)",
                "Accept": "application/json", "Accept-Encoding": "gzip"})
            with urllib.request.urlopen(rq, timeout=180) as r:
                raw = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    raw = gzip.decompress(raw)
                return json.loads(raw.decode("utf-8"))
        except Exception as e:
            if k == tries - 1:
                raise
            w = min(60, 3 * 2 ** k)
            print(f"  重试 {k+1}/{tries}（{type(e).__name__}: {str(e)[:90]}），等 {w}s", flush=True)
            time.sleep(w)


def page(res, params, key=None, limit=1000, cap=None):
    """把一个端点整页整页拉完。res 如 'mechanism'，key 默认同 res。"""
    key = key or res
    p = dict(params); p["limit"] = limit; p["format"] = "json"
    url = f"{BASE}/{res}.json?" + urllib.parse.urlencode(p)
    out = []
    while url:
        d = get(url)
        out += d[key]
        nxt = d["page_meta"].get("next")
        tot = d["page_meta"].get("total_count")
        print(f"  {res}: {len(out)}/{tot}", flush=True)
        if cap and len(out) >= cap:
            break
        url = ("https://www.ebi.ac.uk" + nxt) if nxt else None
    return out


def chunks(xs, n):
    xs = list(xs)
    for i in range(0, len(xs), n):
        yield xs[i:i + n]


def save(name, obj):
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, name)
    if name.endswith(".gz"):
        with gzip.open(p, "wt", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False)
    else:
        with open(p, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False)
    print(f"写出 {p}  {os.path.getsize(p)/1e6:.1f} MB  {len(obj)} 条", flush=True)
