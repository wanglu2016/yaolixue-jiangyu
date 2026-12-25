"""生成说明书纸的纹理贴图：一张可平铺的 512×512 PNG。

薄纸的特征是三样东西叠起来：很细的随机颗粒、拉长的纸纤维、偶尔的杂质斑点。
全部用无缝（环形）噪声做，平铺不露缝。输出灰度 PNG，页面用 multiply 叠在纸色上。
"""
import numpy as np
from PIL import Image
import os

N = 256
rng = np.random.default_rng(20261225)


def ring(shape, lo, hi):
    """环形带通噪声：在频域里只留 lo..hi 的频率，空间域自然无缝。"""
    f = rng.normal(size=shape)
    F = np.fft.fft2(f)
    u = np.fft.fftfreq(shape[0])[:, None] * shape[0]
    v = np.fft.fftfreq(shape[1])[None, :] * shape[1]
    r = np.hypot(u, v)
    F *= (r >= lo) & (r <= hi)
    g = np.real(np.fft.ifft2(F))
    s = g.std() or 1
    return g / s


def fibre(shape, n, ax):
    """纤维：白噪声沿一个方向长长地糊开，成细丝。用 FFT 卷积，天然无缝。"""
    g = rng.normal(size=shape)
    k = np.zeros(shape[ax]); k[:n] = 1 / n
    K = np.fft.fft(k)
    G = np.fft.fft(g, axis=ax)
    G *= K.reshape((-1, 1) if ax == 0 else (1, -1))
    g = np.real(np.fft.ifft(G, axis=ax))
    s = g.std() or 1
    return g / s


grain = ring((N, N), 80, 256) * 1.0
fib = fibre((N, N), 15, 1) * .80 + fibre((N, N), 9, 0) * .30
blot = ring((N, N), 3, 10) * .45

a = grain * 1.05 + fib * .62 + blot
a = a / (a.std() or 1)

# 杂质：纸浆里没打匀的木屑，暗一点的小点
sp = np.zeros((N, N))
for _ in range(34):
    y, x = rng.integers(0, N, 2)
    r = rng.integers(1, 3)
    yy, xx = np.ogrid[-r:r + 1, -r:r + 1]
    m = (yy * yy + xx * xx) <= r * r
    ys, xs = (np.arange(y - r, y + r + 1) % N), (np.arange(x - r, x + r + 1) % N)
    sp[np.ix_(ys, xs)] -= m * rng.uniform(.5, 1.5)

v = 245 + a * 9.0 + sp * 10
# 量化到 48 级灰，存成调色板 PNG，体积小一个数量级，这点对比度看不出台阶
q = np.clip(v, 190, 255)
lo, hi = q.min(), q.max()
idx = np.round((q - lo) / max(hi - lo, 1e-9) * 47).astype(np.uint8)
img = Image.fromarray(idx, "P")
pal = []
for i in range(48):
    g = int(round(lo + (hi - lo) * i / 47))
    pal += [g, g, g]
img.putpalette(pal + [0] * (768 - len(pal)))
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "zhi.png")
img.save(out, optimize=True)
print(out, os.path.getsize(out) // 1024, "KB", "均值", round(float(np.clip(v, 0, 255).mean()), 1))
