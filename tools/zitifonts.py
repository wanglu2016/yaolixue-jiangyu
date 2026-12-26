"""按本站实际用到的字，裁出两个很小的中文字体。

把所有 html、css、js、data 里出现过的字符收集起来（页面上的字几乎都从这些文件来），
再加上常用标点和数字，交给 pyftsubset 生成 woff2。
字体来源：notofonts/noto-cjk 的 Serif/SubsetOTF/SC 与 Sans/SubsetOTF/SC。

用法：python3 tools/zitifonts.py [noto-cjk 的本地路径]
"""
import glob, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NF = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/nf")
OUT = os.path.join(ROOT, "assets", "fonts")

SRC = [
    ("YSong", os.path.join(NF, "Serif/SubsetOTF/SC/NotoSerifSC-Regular.otf"), "serif-r"),
    ("YSong", os.path.join(NF, "Serif/SubsetOTF/SC/NotoSerifSC-Bold.otf"), "serif-b"),
    ("YHei", os.path.join(NF, "Sans/SubsetOTF/SC/NotoSansSC-Regular.otf"), "sans-r"),
    ("YHei", os.path.join(NF, "Sans/SubsetOTF/SC/NotoSansSC-Bold.otf"), "sans-b"),
]

ALWAYS = ("0123456789"
          "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
          " .,:;!?'\"()[]{}<>/\\|-–—_=+*&^%$#@~`"
          "。，、；：？！“”‘’（）【】《》〈〉—…·～﹙﹚「」『』／＋－×÷＝"
          "αβγδεκλμπσωΔΩ±≈≠≤≥→←↑↓∞°′″‰※†‡§¶©®™"
          "⁰¹²³⁴⁵⁶⁷⁸⁹⁻½¼¾"
          "一二三四五六七八九十百千万亿零")


def chars():
    s = set(ALWAYS)
    # 只收会显示在页面上的文字：csv 和 tools 里的中文不上屏，不收
    pats = ["*.html", "assets/*.css", "assets/*.js", "data/*.txt", "data/*/*.txt"]
    for p in pats:
        for f in glob.glob(os.path.join(ROOT, p)):
            if "/fonts/" in f:
                continue
            try:
                s |= set(open(f, encoding="utf-8").read())
            except (UnicodeDecodeError, OSError):
                pass
    # 大数据文件里的中文（药名、靶点名）也要
    for f in glob.glob(os.path.join(ROOT, "assets", "d-*.js")):
        try:
            s |= set(re.sub(r"[\x00-\x7f]+", "", open(f, encoding="utf-8").read()))
        except (UnicodeDecodeError, OSError):
            pass
    s = {c for c in s if c.isprintable() and c not in "\u200b\ufeff"}
    return "".join(sorted(s))


def main():
    os.makedirs(OUT, exist_ok=True)
    txt = chars()
    tp = os.path.join(OUT, "_yongzi.txt")
    open(tp, "w", encoding="utf-8").write(txt)
    print("用到的字符", len(txt))
    css = ["/* 按本站用字裁剪的 Noto CJK，许可见 fonts/OFL.txt */"]
    for fam, src, name in SRC:
        if not os.path.exists(src):
            print("找不到", src); continue
        dst = os.path.join(OUT, name + ".woff2")
        subprocess.run([sys.executable, "-m", "fontTools.subset", src,
                        "--text-file=" + tp, "--flavor=woff2", "--output-file=" + dst,
                        "--layout-features=*", "--no-hinting", "--desubroutinize"], check=True)
        w = "700" if name.endswith("-b") else "400"
        css.append(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};"
                   f"font-display:swap;src:url('{name}.woff2') format('woff2')}}")
        print(f"  {name}.woff2  {os.path.getsize(dst)//1024} KB")
    open(os.path.join(OUT, "fonts.css"), "w", encoding="utf-8").write("\n".join(css) + "\n")
    os.remove(tp)
    for lic in (os.path.join(NF, "Serif/LICENSE"), os.path.join(NF, "LICENSE")):
        if os.path.exists(lic):
            open(os.path.join(OUT, "OFL.txt"), "w", encoding="utf-8").write(open(lic, encoding="utf-8").read())
            break
    print("写出", os.path.join(OUT, "fonts.css"))


if __name__ == "__main__":
    main()
