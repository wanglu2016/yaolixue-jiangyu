"use strict";
/* 把 d-fenzi.js 里的二进制解开，在画布上画骨架式。
   键长为 1，所以给一个「一根键画多长」的像素数就能画。
   太小的时候只画线，不写字；大到一定程度才写杂原子和氢。 */
const FZ = (() => {
  let AT = null, LN = null, BUF = null, EL = null, IX = null, ready = false;

  function init() {
    if (ready || !window.FENZI) return ready;
    const F = window.FENZI;
    const s = atob(F.b), n = s.length, u = new Uint8Array(n);
    for (let i = 0; i < n; i++) u[i] = s.charCodeAt(i);
    BUF = u; AT = F.at; LN = F.ln; EL = F.el;
    IX = new Map(); F.id.forEach((d, i) => IX.set(d, i));
    ready = true;
    return true;
  }

  /* 解一个分子，结果缓存 */
  const cache = new Map();
  function get(id) {
    if (!init()) return null;
    if (cache.has(id)) return cache.get(id);
    const k = IX.get(id);
    if (k === undefined) { cache.set(id, null); return null; }
    const o = AT[k], dv = new DataView(BUF.buffer, BUF.byteOffset + o, LN[k]);
    const na = dv.getUint8(0), nb = dv.getUint8(1);
    const x = new Float32Array(na), y = new Float32Array(na),
          el = new Uint8Array(na), ch = new Int8Array(na), nh = new Uint8Array(na);
    let p = 2;
    for (let i = 0; i < na; i++) {
      x[i] = dv.getInt16(p, true) / 512; y[i] = dv.getInt16(p + 2, true) / 512;
      el[i] = dv.getUint8(p + 4);
      const f = dv.getUint8(p + 5); ch[i] = (f & 7) - 3; nh[i] = (f >> 3) & 3;
      p += 6;
    }
    const ba = new Uint8Array(nb), bb = new Uint8Array(nb), bo = new Uint8Array(nb),
          bw = new Uint8Array(nb), br = new Uint8Array(nb);
    for (let i = 0; i < nb; i++) {
      ba[i] = dv.getUint8(p); bb[i] = dv.getUint8(p + 1);
      const f = dv.getUint8(p + 2); bo[i] = f & 3; bw[i] = (f >> 2) & 3; br[i] = (f >> 4) & 1;
      p += 3;
    }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < na; i++) { if (x[i] < x0) x0 = x[i]; if (x[i] > x1) x1 = x[i]; if (y[i] < y0) y0 = y[i]; if (y[i] > y1) y1 = y[i]; }
    /* 每个原子的邻居，画双键时要用 */
    const nb2 = Array.from({ length: na }, () => []);
    for (let i = 0; i < nb; i++) { nb2[ba[i]].push(bb[i]); nb2[bb[i]].push(ba[i]); }
    const m = { na, nb, x, y, el, ch, nh, ba, bb, bo, bw, br, nb2, x0, x1, y0, y1,
                w: x1 - x0, h: y1 - y0, r: Math.max(x1 - x0, y1 - y0) / 2 || 1 };
    cache.set(id, m);
    return m;
  }

  const has = id => init() && IX.has(id);

  /* 写不写字：C 不写；其余看够不够大 */
  const LAB = 0;   // 碳的编码

  /**
   * 画一个分子。
   * g 画布、id 药的编号、cx cy 中心、u 一根键多少像素、
   * o: {color, lw, label（写不写杂原子）, rot（转多少弧度）, alpha}
   */
  function draw(g, id, cx, cy, u, o = {}) {
    const m = get(id);
    if (!m) return false;
    const col = o.color || "#221e19";
    const lw = o.lw != null ? o.lw : Math.max(.5, u * .085);
    const lab = o.label != null ? o.label : u >= 13;
    const rot = o.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot);
    const X = i => cx + (m.x[i] * cs - m.y[i] * sn) * u;
    const Y = i => cy + (m.x[i] * sn + m.y[i] * cs) * u;
    const fs = u * .78;

    g.save();
    g.strokeStyle = col; g.fillStyle = col;
    g.lineWidth = lw; g.lineCap = "round"; g.lineJoin = "round";
    if (o.alpha != null) g.globalAlpha = o.alpha;

    /* 哪些原子要写字 */
    const show = new Uint8Array(m.na);
    if (lab) for (let i = 0; i < m.na; i++) if (m.el[i] !== LAB) show[i] = 1;

    /* 键 */
    const gap = u * .19, trim = fs * .40;
    g.beginPath();
    for (let k = 0; k < m.nb; k++) {
      const a = m.ba[k], b = m.bb[k];
      let ax = X(a), ay = Y(a), bx = X(b), by = Y(b);
      let dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      if (show[a]) { ax += ux * trim; ay += uy * trim; }
      if (show[b]) { bx -= ux * trim; by -= uy * trim; }
      const px = -uy, py = ux;
      if (m.bw[k] === 1 && m.bo[k] === 1) {        // 实楔形
        g.moveTo(ax, ay);
        g.lineTo(bx + px * gap * .55, by + py * gap * .55);
        g.lineTo(bx - px * gap * .55, by - py * gap * .55);
        g.closePath();
        continue;
      }
      if (m.bw[k] === 2 && m.bo[k] === 1) {        // 虚楔形
        const n = Math.max(3, Math.round(L / (u * .16)));
        for (let t = 1; t <= n; t++) {
          const s = t / n, w = gap * .55 * s;
          const mx = ax + (bx - ax) * s, my = ay + (by - ay) * s;
          g.moveTo(mx + px * w, my + py * w); g.lineTo(mx - px * w, my - py * w);
        }
        continue;
      }
      if (m.bo[k] === 2) {
        /* 第二根线画在邻居多的那一侧；两边一样就对称画 */
        let side = 0;
        for (const q of m.nb2[a]) if (q !== b) side += ((X(q) - ax) * px + (Y(q) - ay) * py);
        for (const q of m.nb2[b]) if (q !== a) side += ((X(q) - bx) * px + (Y(q) - by) * py);
        if (m.br[k] || Math.abs(side) > u * .12) {
          const s = side >= 0 ? 1 : -1, c = gap * s, sh = L * .14;
          g.moveTo(ax, ay); g.lineTo(bx, by);
          g.moveTo(ax + px * c + ux * sh, ay + py * c + uy * sh);
          g.lineTo(bx + px * c - ux * sh, by + py * c - uy * sh);
        } else {
          const c = gap * .52;
          g.moveTo(ax + px * c, ay + py * c); g.lineTo(bx + px * c, by + py * c);
          g.moveTo(ax - px * c, ay - py * c); g.lineTo(bx - px * c, by - py * c);
        }
        continue;
      }
      if (m.bo[k] === 3) {
        const c = gap * .78;
        g.moveTo(ax, ay); g.lineTo(bx, by);
        g.moveTo(ax + px * c, ay + py * c); g.lineTo(bx + px * c, by + py * c);
        g.moveTo(ax - px * c, ay - py * c); g.lineTo(bx - px * c, by - py * c);
        continue;
      }
      g.moveTo(ax, ay); g.lineTo(bx, by);
    }
    g.stroke();
    /* 楔形是填出来的，上面 closePath 的那些这里补一刀 */
    for (let k = 0; k < m.nb; k++) {
      if (m.bw[k] === 1 && m.bo[k] === 1) {
        const a = m.ba[k], b = m.bb[k];
        let ax = X(a), ay = Y(a), bx = X(b), by = Y(b);
        const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        if (show[a]) { ax += ux * trim; ay += uy * trim; }
        if (show[b]) { bx -= ux * trim; by -= uy * trim; }
        const px = -uy, py = ux, w = u * .105;
        g.beginPath(); g.moveTo(ax, ay);
        g.lineTo(bx + px * w, by + py * w); g.lineTo(bx - px * w, by - py * w);
        g.closePath(); g.fill();
      }
    }

    /* 字 */
    if (lab) {
      g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `400 ${fs.toFixed(1)}px ${(window.S && S.HEI) || "sans-serif"}`;
      for (let i = 0; i < m.na; i++) {
        if (!show[i]) continue;
        const s = EL[m.el[i]] || "?";
        const x = X(i), y = Y(i);
        let t = s;
        if (m.nh[i] > 0 && u >= 15) t = s + "H" + (m.nh[i] > 1 ? m.nh[i] : "");
        if (m.ch[i] && u >= 14) t += m.ch[i] > 0 ? (m.ch[i] > 1 ? "+" + m.ch[i] : "+") : (m.ch[i] < -1 ? m.ch[i] : "−");
        const w = g.measureText(t).width;
        g.globalCompositeOperation = "destination-out";
        g.beginPath(); g.ellipse(x, y, w / 2 + fs * .11, fs * .56, 0, 0, 6.2832); g.fill();
        g.globalCompositeOperation = "source-over";
        g.fillText(t, x, y);
      }
    }
    g.restore();
    return true;
  }

  /* 画不出结构式的（多肽、抗体、无机物）：画一个代表它的符号 */
  function blob(g, cx, cy, r, kind, color) {
    g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = Math.max(.6, r * .09);
    g.lineJoin = "round"; g.lineCap = "round";
    if (kind === "抗体") {                       // Y 形
      g.beginPath();
      g.moveTo(cx, cy + r * .9); g.lineTo(cx, cy);
      g.moveTo(cx, cy); g.lineTo(cx - r * .8, cy - r * .85);
      g.moveTo(cx, cy); g.lineTo(cx + r * .8, cy - r * .85);
      g.stroke();
    } else if (kind === "蛋白" || kind === "多肽") {   // 螺旋带
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, a = t * 10.5;
        const x = cx + Math.sin(a) * r * .62, y = cy - r * .92 + t * r * 1.84;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    } else if (kind === "核酸") {                 // 双股
      g.beginPath();
      for (const ph of [0, Math.PI]) {
        for (let i = 0; i <= 40; i++) {
          const t = i / 40, x = cx + Math.sin(t * 9.4 + ph) * r * .55, y = cy - r * .92 + t * r * 1.84;
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
      }
      g.stroke();
    } else {                                      // 其他：一个空心圈
      g.beginPath(); g.arc(cx, cy, r * .62, 0, 6.2832); g.stroke();
    }
    g.restore();
  }

  return { init, get, has, draw, blob };
})();
