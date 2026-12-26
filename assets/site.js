"use strict";
/* 各页公用：高分屏画布、平移缩放、提示框、网址记位、数字排版、油墨色。 */
const S = (() => {

  /* ── 油墨。说明书是便宜的胶印，颜色不多，叠在一起会变暗（页面用 multiply） ── */
  const INK = {
    mo: "#221e19", zhu: "#a8392a", dian: "#2a4a6e", tai: "#4e6440", zhe: "#8c6023",
    zi: "#63456f", qing: "#276260", jiang: "#78304a", hui: "#6b675b", dan: "#b7ad97",
  };
  const PAPER = "#f2eee3";
  /* 画布的 font 不认 CSS 变量，这里写死字体名 */
  const SONG = '"YSong","Noto Serif SC","Source Han Serif SC","Songti SC","SimSun",serif';
  const HEI = '"YHei","Noto Sans SC","Source Han Sans SC","PingFang SC","Microsoft YaHei",sans-serif';

  /* 认 #rrggbb，也认 rgb(r,g,b)，这样兑过一次的颜色还能再兑 */
  const hex = h => {
    if (h[0] === "#") return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const m = h.match(/-?\d+/g);
    return m ? [+m[0], +m[1], +m[2]] : [0, 0, 0];
  };
  /* 在纸上按比例兑淡：模拟网点百分比，而不是加透明度（透明度配 multiply 会发灰） */
  const tint = (c, t) => {
    const a = hex(c), b = hex(PAPER);
    return `rgb(${a.map((v, i) => Math.round(b[i] + (v - b[i]) * t)).join(",")})`;
  };
  const mix = (c1, c2, t) => {
    const a = hex(c1), b = hex(c2);
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  };

  /* ── 画布 ── */
  function fit(cv, cb) {
    const g = cv.getContext("2d", { alpha: true });
    let w = 0, h = 0, r = 1;
    const go = () => {
      const b = cv.getBoundingClientRect();
      r = Math.min(devicePixelRatio || 1, 2);
      const W = Math.max(1, Math.round(b.width)), H = Math.max(1, Math.round(b.height));
      if (W === w && H === h && cv.width === Math.round(W * r)) return false;
      w = W; h = H; cv.width = Math.round(W * r); cv.height = Math.round(H * r);
      return true;
    };
    go();
    const ro = new ResizeObserver(() => { if (go() && cb) cb(w, h); });
    ro.observe(cv);
    return { g, get w() { return w }, get h() { return h }, get r() { return r }, go };
  }

  /* ── 平移缩放：鼠标滚轮、拖拽、双指 ── */
  function pz(el, draw, o = {}) {
    const st = { k: 1, x: 0, y: 0 };
    const lo = o.min || 1, hi = o.max || 60;
    let drag = null, pts = new Map(), p0 = null;
    const clamp = () => {
      st.k = Math.max(lo, Math.min(hi, st.k));
      const b = el.getBoundingClientRect(), mx = b.width * (st.k - 1), my = b.height * (st.k - 1);
      st.x = Math.max(-mx, Math.min(0, st.x)); st.y = Math.max(-my, Math.min(0, st.y));
    };
    const zoom = (f, cx, cy) => {
      const k0 = st.k; st.k = Math.max(lo, Math.min(hi, st.k * f));
      const f2 = st.k / k0; st.x = cx - (cx - st.x) * f2; st.y = cy - (cy - st.y) * f2;
      clamp(); draw();
    };
    el.addEventListener("wheel", e => {
      e.preventDefault();
      const b = el.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY * (e.deltaMode === 1 ? .05 : .0016)), e.clientX - b.left, e.clientY - b.top);
    }, { passive: false });
    el.addEventListener("pointerdown", e => {
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) { drag = { x: e.clientX, y: e.clientY, ox: st.x, oy: st.y, m: 0 }; }
      else if (pts.size === 2) { const v = [...pts.values()]; p0 = { d: Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]), k: st.k, x: st.x, y: st.y, cx: (v[0][0] + v[1][0]) / 2, cy: (v[0][1] + v[1][1]) / 2 }; drag = null; }
    });
    el.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      const b = el.getBoundingClientRect();
      if (pts.size === 2 && p0) {
        const v = [...pts.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]);
        const f = d / (p0.d || 1), cx = p0.cx - b.left, cy = p0.cy - b.top;
        st.k = Math.max(lo, Math.min(hi, p0.k * f));
        const f2 = st.k / p0.k; st.x = cx - (cx - p0.x) * f2; st.y = cy - (cy - p0.y) * f2;
        clamp(); draw(); return;
      }
      if (drag) {
        drag.m += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
        st.x = drag.ox + e.clientX - drag.x; st.y = drag.oy + e.clientY - drag.y;
        if (drag.m > 5) el.classList.add("drag");
        clamp(); draw();
      }
    });
    const up = e => {
      pts.delete(e.pointerId); el.classList.remove("drag");
      if (pts.size < 2) p0 = null;
      if (drag && drag.m <= 5 && o.tap) { const b = el.getBoundingClientRect(); o.tap(e.clientX - b.left, e.clientY - b.top); }
      if (pts.size === 0) drag = null;
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return {
      st, zoom, clamp, draw,
      reset() { st.k = 1; st.x = 0; st.y = 0; draw(); },
      to(x, y, k) {
        const b = el.getBoundingClientRect();
        st.k = Math.max(lo, Math.min(hi, k));
        st.x = b.width / 2 - x * st.k; st.y = b.height / 2 - y * st.k; clamp(); draw();
      },
      /* 屏幕坐标 → 图上坐标 */
      inv(x, y) { return [(x - st.x) / st.k, (y - st.y) / st.k]; },
    };
  }

  /* ── 提示框 ── */
  function tip(stage) {
    const el = document.createElement("div");
    el.id = "tip"; el.hidden = true; stage.appendChild(el);
    return {
      show(x, y, html) {
        el.innerHTML = html; el.hidden = false;
        const b = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
        el.style.left = Math.max(4, Math.min(b.width - r.width - 4, x + 14)) + "px";
        el.style.top = Math.max(4, Math.min(b.height - r.height - 4, y + 16)) + "px";
      },
      hide() { el.hidden = true; },
    };
  }

  /* ── 网址记位 ── */
  const url = {
    get() {
      const o = {};
      for (const [k, v] of new URLSearchParams(location.hash.slice(1))) o[k] = v;
      return o;
    },
    set(o) {
      const p = new URLSearchParams();
      for (const k in o) if (o[k] !== undefined && o[k] !== null && o[k] !== "") p.set(k, o[k]);
      const s = p.toString();
      history.replaceState(null, "", s ? "#" + s : location.pathname);
    },
  };

  /* ── 数字 ── */
  const nf = new Intl.NumberFormat("zh-CN");
  const n0 = v => nf.format(Math.round(v));
  const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
                "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  const trim = s => s.indexOf(".") < 0 ? s : s.replace(/0+$/, "").replace(/\.$/, "");
  const sig = (v, d = 3) => {
    if (v === 0) return "0";
    if (!isFinite(v)) return "—";
    const a = Math.abs(v);
    if (a >= 1e5 || a < 1e-3) {
      const e = Math.floor(Math.log10(a)), m = v / 10 ** e;
      return trim(m.toFixed(Math.max(0, d - 1))) + "×10" + String(e).split("").map(c => SUP[c]).join("");
    }
    const k = Math.max(0, d - 1 - Math.floor(Math.log10(a)));
    return trim(v.toFixed(Math.min(6, k)));
  };
  /* 中文的万、亿 */
  const wan = v => v >= 1e8 ? sig(v / 1e8, 3) + " 亿" : v >= 1e4 ? sig(v / 1e4, 3) + " 万" : n0(v);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ── 印刷味：给一条路径加极轻的油墨扩散 ── */
  function inked(g, fn, color, spread = .35) {
    g.save(); g.strokeStyle = color; g.fillStyle = color;
    g.lineJoin = "round"; g.lineCap = "round"; g.lineWidth = spread;
    fn(); g.restore();
  }

  /* ── 等待字体，免得先画了再跳 ── */
  const ready = (document.fonts && document.fonts.ready) || Promise.resolve();

  return { INK, PAPER, SONG, HEI, trim, tint, mix, fit, pz, tip, url, n0, sig, wan, esc, inked, ready };
})();
