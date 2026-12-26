"use strict";
/* 【药代动力学】去留
   横轴清除率，纵轴稳态分布容积，都取对数。斜着的灰线是半衰期等值线：
   t½ = ln2 · Vdss / CL，所以在双对数图上它是一族 45 度的平行线。
   点一个药，下面按单室模型算出血药浓度随时间的样子。 */
(() => {
const D = window.QULIU, N = D.n.length;
const cv = document.getElementById("map"), stage = document.getElementById("stage");
const ax = document.getElementById("axis");
const pages = document.getElementById("pages");
const I = S.INK;

/* ── 坐标：双对数 ── */
const PAD = { l: 62, r: 26, t: 26, b: 46 };
const X0 = Math.log10(0.003), X1 = Math.log10(1200);    // CL mL/min/kg
const Y0 = Math.log10(0.025), Y1 = Math.log10(800);     // Vdss L/kg

let W = 0, H = 0;
const fx = v => PAD.l + (Math.log10(v) - X0) / (X1 - X0) * (W - PAD.l - PAD.r);
const fy = v => H - PAD.b - (Math.log10(v) - Y0) / (Y1 - Y0) * (H - PAD.t - PAD.b);
const ix = p => 10 ** (X0 + (p - PAD.l) / (W - PAD.l - PAD.r) * (X1 - X0));
const iy = p => 10 ** (Y0 + (H - PAD.b - p) / (H - PAD.t - PAD.b) * (Y1 - Y0));

/* ── 导出的量 ── */
const kel = i => D.cl[i] * 0.06 / D.vd[i];             // 1/h
const thalf = i => Math.LN2 / kel(i);                  // h，按单室算
const mrt = i => D.vd[i] / (D.cl[i] * 0.06);           // h

/* ── 着色 ── */
const IONC = [I.hui, I.dian, I.zhu, I.tai, I.dan];
const IONN = ["中性", "酸性", "碱性", "两性", "未注明"];
function ramp(v, lo, hi, c) {           // 在纸上由淡到浓
  if (v == null || !isFinite(v)) return I.dan;
  const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  return S.tint(c, .18 + t * .82);
}
const SE = {
  ion: { name: "酸碱", col: i => IONC[D.ion[i]],
         legend: () => IONN.map((n, k) => [IONC[k], n]) },
  logd: { name: "脂溶性 logD", col: i => D.logd[i] == null ? I.dan
            : (D.logd[i] < 0 ? S.tint(I.qing, .25 + Math.min(1, -D.logd[i] / 4) * .75)
                             : S.tint(I.zhe, .25 + Math.min(1, D.logd[i] / 5) * .75)),
         legend: () => [[S.tint(I.qing, .9), "亲水 −4"], [S.tint(I.qing, .3), "0"], [S.tint(I.zhe, .55), "2.5"], [S.tint(I.zhe, 1), "亲脂 5"]] },
  mw: { name: "分子量", col: i => ramp(D.mw[i], 120, 900, I.zi),
        legend: () => [[S.tint(I.zi, .22), "120"], [S.tint(I.zi, .5), "400"], [S.tint(I.zi, .78), "650"], [S.tint(I.zi, 1), "900+"]] },
  fu: { name: "血浆游离分数", col: i => ramp(D.fu[i] == null ? null : Math.log10(Math.max(1e-3, D.fu[i])), -3, 0, I.zhu),
        legend: () => [[S.tint(I.zhu, .22), "0.1%"], [S.tint(I.zhu, .5), "1%"], [S.tint(I.zhu, .78), "10%"], [S.tint(I.zhu, 1), "100%"], [I.dan, "没测"]] },
  y: { name: "首次披露年", col: i => ramp(D.y[i], 1940, 2015, I.dian),
       legend: () => [[S.tint(I.dian, .22), "1940"], [S.tint(I.dian, .5), "1970"], [S.tint(I.dian, .78), "1995"], [S.tint(I.dian, 1), "2015+"], [I.dan, "不详"]] },
  t: { name: "终末半衰期", col: i => ramp(D.t[i] == null ? null : Math.log10(Math.max(.05, D.t[i])), -1, 2.4, I.jiang),
       legend: () => [[S.tint(I.jiang, .22), "6 分钟"], [S.tint(I.jiang, .5), "1 小时"], [S.tint(I.jiang, .78), "10 小时"], [S.tint(I.jiang, 1), "10 天"]] },
};
let se = "ion";

/* ── 状态 ── */
let sel = -1, mode = 1, dose = 2, tau = 12, onlyFree = false, showFz = false, logY = false;
/* 默认先替读者选一个大家都认得的药，否则下面那张图是空的，旁边几个开关点了也看不出变化 */
for (const want of ["diazepam", "digoxin", "caffeine", "paracetamol"]) {
  const i = D.n.findIndex(n => n.toLowerCase() === want);
  if (i >= 0) { sel = i; break; }
}
let anim = 0, animT0 = 0;

const C = S.fit(cv, () => { W = cv.clientWidth; H = cv.clientHeight; draw(); });
W = cv.clientWidth; H = cv.clientHeight;
const AC = S.fit(ax, () => drawCurve());
const tip = S.tip(stage);

const pz = S.pz(cv, draw, { min: 1, max: 42, tap: (x, y) => { const i = hit(x, y); pick(i); } });

/* ── 命中 ── */
function hit(sx, sy) {
  const [x, y] = pz.inv(sx, sy);
  let best = -1, bd = 14 * 14 / (pz.st.k * pz.st.k);
  for (let i = 0; i < N; i++) {
    const dx = fx(D.cl[i]) - x, dy = fy(D.vd[i]) - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

cv.addEventListener("pointermove", e => {
  if (cv.classList.contains("drag")) { tip.hide(); return; }
  const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  const i = hit(x, y);
  cv.classList.toggle("on", i >= 0);
  if (i < 0) { tip.hide(); return; }
  tip.show(x, y, `<b>${S.esc(D.zh[i] || D.n[i])}</b>` +
    (D.zh[i] ? `<s>${S.esc(D.n[i])}</s>` : "") +
    `<s>清除 ${S.sig(D.cl[i])} mL/min/kg　分布 ${S.sig(D.vd[i])} L/kg</s>` +
    `<s>半衰期 ${hrs(thalf(i))}${D.t[i] ? "（报告的末端相 " + hrs(D.t[i]) + "）" : ""}</s>`);
});
cv.addEventListener("pointerleave", () => tip.hide());

function hrs(h) {
  if (h == null || !isFinite(h)) return "—";
  if (h < 1 / 60) return S.sig(h * 3600, 2) + " 秒";
  if (h < 1) return S.sig(h * 60, 2) + " 分";
  if (h < 48) return S.sig(h, 3) + " 小时";
  return S.sig(h / 24, 3) + " 天";
}

/* ── 主图 ── */
function draw() {
  const g = C.g, r = C.r, k = pz.st.k;
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save();
  g.translate(pz.st.x, pz.st.y); g.scale(k, k);

  /* 半衰期等值线 */
  g.lineWidth = 1 / k;
  g.font = `${(11 / k).toFixed(2)}px ${S.HEI}`;
  g.textAlign = "left"; g.textBaseline = "bottom";
  for (const th of [1 / 60, .1, .5, 1, 4, 12, 24, 24 * 3, 24 * 14, 24 * 60, 24 * 300]) {
    // Vd = th * CL * 0.06 / ln2
    const f = th * 0.06 / Math.LN2;
    const pts = [];
    for (const cl of [10 ** X0, 10 ** X1]) { pts.push([fx(cl), fy(cl * f)]); }
    g.strokeStyle = S.tint(I.mo, .16);
    g.setLineDash([5 / k, 4 / k]);
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.stroke();
    g.setLineDash([]);
  }
  /* 半衰期的标注：线从哪条边出去就标在哪条边上 */
  {
    const used = [];
    for (const th of [1 / 60, .1, .5, 1, 4, 12, 24, 24 * 3, 24 * 14, 24 * 60, 24 * 300]) {
      const f = th * 0.06 / Math.LN2;
      // 线是 Vd = CL * f。先看它在上边界（Vd = 10^Y1）对应的 CL
      let cl = 10 ** Y1 / f, vd = 10 ** Y1;
      if (cl > 10 ** X1) { cl = 10 ** X1; vd = cl * f; }      // 从右边界出去
      if (vd < 10 ** Y0 * 1.05) continue;
      const X = fx(cl), Y = fy(vd);
      const sx = X * k + pz.st.x, sy = Y * k + pz.st.y;
      if (sx < PAD.l || sx > W - PAD.r || sy < PAD.t - 6 || sy > H - PAD.b) continue;
      let bad = false;
      for (const u of used) if (Math.hypot(u[0] - sx, u[1] - sy) < 58) { bad = true; break; }
      if (bad) continue;
      used.push([sx, sy]);
      const a = Math.atan2(fy(100 * f) - fy(f), fx(100) - fx(1));
      g.save();
      g.setTransform(C.r, 0, 0, C.r, 0, 0);
      g.translate(sx, sy); g.rotate(a);
      g.fillStyle = S.tint(I.mo, .52);
      g.font = "11px " + S.HEI;
      g.textAlign = "right"; g.textBaseline = "bottom";
      g.shadowColor = S.PAPER; g.shadowBlur = 5;
      g.fillText("t½ " + hrs(th), -3, -2);
      g.restore();
      g.setTransform(C.r, 0, 0, C.r, 0, 0);
      g.translate(pz.st.x, pz.st.y); g.scale(k, k);
      g.lineWidth = 1 / k;
    }
  }
  /* 坐标网格 */
  g.strokeStyle = S.tint(I.mo, .1); g.lineWidth = .7 / k;
  for (let e = -2; e <= 3; e++) for (const m of [1, 2, 5]) {
    const v = m * 10 ** e;
    if (v >= 10 ** X0 && v <= 10 ** X1) { g.beginPath(); g.moveTo(fx(v), fy(10 ** Y0)); g.lineTo(fx(v), fy(10 ** Y1)); g.stroke(); }
    if (v >= 10 ** Y0 && v <= 10 ** Y1) { g.beginPath(); g.moveTo(fx(10 ** X0), fy(v)); g.lineTo(fx(10 ** X1), fy(v)); g.stroke(); }
  }

  /* 点 */
  const col = SE[se].col;
  const R = (3.1 + Math.min(2.4, k * .16)) / k;
  if (showFz && k > 5) {
    for (let i = 0; i < N; i++) {
      const x = fx(D.cl[i]), y = fy(D.vd[i]);
      if (x * k + pz.st.x < -60 || x * k + pz.st.x > W + 60 || y * k + pz.st.y < -60 || y * k + pz.st.y > H + 60) continue;
      const u = 3.6 / k * Math.min(3, Math.sqrt(k) / 1.6) * 2.4;
      if (!FZ.draw(C.g, i, x, y, u, { color: col(i), lw: .5 / k, label: false })) {
        g.fillStyle = col(i); g.beginPath(); g.arc(x, y, R, 0, 6.2832); g.fill();
      }
    }
  } else {
    for (let i = 0; i < N; i++) {
      g.fillStyle = col(i);
      g.beginPath(); g.arc(fx(D.cl[i]), fy(D.vd[i]), R, 0, 6.2832); g.fill();
    }
  }

  /* 选中的那个 */
  if (sel >= 0) {
    const x = fx(D.cl[sel]), y = fy(D.vd[sel]);
    g.strokeStyle = I.mo; g.lineWidth = 1.4 / k;
    g.beginPath(); g.arc(x, y, 9 / k, 0, 6.2832); g.stroke();
    g.beginPath();
    g.moveTo(x - 15 / k, y); g.lineTo(x - 10 / k, y); g.moveTo(x + 10 / k, y); g.lineTo(x + 15 / k, y);
    g.moveTo(x, y - 15 / k); g.lineTo(x, y - 10 / k); g.moveTo(x, y + 10 / k); g.lineTo(x, y + 15 / k);
    g.stroke();
    g.fillStyle = I.mo;
    g.font = `${(13 / k).toFixed(2)}px ${S.SONG}`;
    g.textAlign = "center"; g.textBaseline = "bottom";
    g.fillText(D.zh[sel] || D.n[sel], x, y - 12 / k);
  }
  g.restore();

  /* 勾了结构式却还没放大，说一句，别让开关看起来没反应 */
  if (showFz && pz.st.k <= 5) {
    g.fillStyle = S.tint(I.mo, .55); g.font = "12.5px " + S.HEI;
    g.textAlign = "center"; g.textBaseline = "top";
    g.fillText("放大到五倍以上才画得下结构式——滚轮、双指，或者点右下角的 ＋", W / 2, PAD.t + 2);
  }

  /* 轴（不随缩放） */
  g.fillStyle = I.mo2; g.strokeStyle = S.tint(I.mo, .55); g.lineWidth = 1;
  g.font = "12px " + S.HEI;
  g.textAlign = "center"; g.textBaseline = "top";
  g.beginPath(); g.moveTo(PAD.l, H - PAD.b); g.lineTo(W - PAD.r, H - PAD.b);
  g.moveTo(PAD.l, H - PAD.b); g.lineTo(PAD.l, PAD.t); g.stroke();
  const TK = [0.003, 0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100, 300, 1000];
  for (const v of TK) {
    const p = fx(v) * pz.st.k + pz.st.x;
    if (p > PAD.l - 2 && p < W - PAD.r + 2) {
      g.beginPath(); g.moveTo(p, H - PAD.b); g.lineTo(p, H - PAD.b + 4); g.stroke();
      g.fillText(String(v), p, H - PAD.b + 6);
    }
  }
  g.save(); g.textAlign = "right"; g.textBaseline = "middle";
  for (const v of TK) {
    const p = fy(v) * pz.st.k + pz.st.y;
    if (p > PAD.t - 2 && p < H - PAD.b + 2) {
      g.beginPath(); g.moveTo(PAD.l - 4, p); g.lineTo(PAD.l, p); g.stroke();
      g.fillText(String(v), PAD.l - 7, p);
    }
  }
  g.restore();
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.fillStyle = I.mo;
  g.font = "12.5px " + S.HEI;
  g.fillText("清除率 CL（mL/min/kg）→ 走得越快", (PAD.l + W - PAD.r) / 2, H - 10);
  g.save(); g.translate(14, (PAD.t + H - PAD.b) / 2); g.rotate(-Math.PI / 2);
  g.fillText("分布容积 Vdss（L/kg）→ 藏得越深", 0, 0); g.restore();
}

/* ── 浓度曲线 ── */
function conc(i, t) {         // mg/L，单室
  const k = kel(i), V = D.vd[i];
  if (mode === 3) {           // 恒速输注，速率 = dose mg/kg/h
    return dose / (D.cl[i] * 0.06) * (1 - Math.exp(-k * t));
  }
  if (mode === 2) {           // 每 tau 小时一次
    const n = Math.floor(t / tau + 1e-9);
    const q = Math.exp(-k * tau);
    const acc = q === 1 ? (n + 1) : (1 - q ** (n + 1)) / (1 - q);
    return dose / V * acc * Math.exp(-k * (t - n * tau));
  }
  return dose / V * Math.exp(-k * t);
}

function span(i) {            // 画多长时间
  if (mode === 2) return tau * 7;
  if (mode === 3) return Math.min(240, Math.max(6, thalf(i) * 6));
  return Math.min(24 * 30, Math.max(.5, thalf(i) * 6));
}

function drawCurve() {
  const g = AC.g, w = ax.clientWidth, h = ax.clientHeight;
  g.setTransform(AC.r, 0, 0, AC.r, 0, 0);
  g.clearRect(0, 0, w, h);
  const P = { l: 56, r: 118, t: 12, b: 24 };
  g.font = "11.5px " + S.HEI; g.fillStyle = I.mo3;
  if (sel < 0) {
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = S.tint(I.mo, .45);
    g.font = "13px " + S.SONG;
    g.fillText("点图上任一个药，这里算出它在血里怎样升起来、又怎样退下去", w / 2, h / 2);
    return;
  }
  const T = span(sel) * (anim ? Math.min(1, (performance.now() - animT0) / 1600) : 1);
  const TT = span(sel);
  const fuv = (onlyFree && D.fu[sel]) ? D.fu[sel] : 1;
  const nps = 480;
  let peak = 0;
  for (let j = 0; j <= nps; j++) peak = Math.max(peak, conc(sel, TT * j / nps));
  peak *= fuv;
  if (!(peak > 0)) peak = 1;
  const lo = logY ? peak / 3000 : 0;
  const px = t => P.l + t / TT * (w - P.l - P.r);
  const py = c => {
    const v = Math.max(c * fuv, lo);
    const u = logY ? (Math.log10(v) - Math.log10(lo)) / (Math.log10(peak * 1.12) - Math.log10(lo))
                   : v / (peak * 1.12);
    return h - P.b - u * (h - P.t - P.b);
  };

  /* 框与刻度 */
  g.strokeStyle = S.tint(I.mo, .5); g.lineWidth = 1;
  g.beginPath(); g.moveTo(P.l, P.t - 2); g.lineTo(P.l, h - P.b); g.lineTo(w - P.r, h - P.b); g.stroke();
  g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = I.mo3;
  const ticks = logY ? [peak, peak / 10, peak / 100, peak / 1000] : [peak, peak / 2, 0];
  for (const v of ticks) {
    const y = py(v / fuv);
    if (y > P.t - 4 && y < h - P.b + 4) {
      g.fillText(S.sig(v, 2), P.l - 6, y);
      g.strokeStyle = S.tint(I.mo, .12); g.beginPath(); g.moveTo(P.l, y); g.lineTo(w - P.r, y); g.stroke();
    }
  }
  g.textAlign = "center"; g.textBaseline = "top";
  const nt = 6;
  for (let j = 0; j <= nt; j++) {
    const t = TT * j / nt;
    g.fillText(t === 0 ? "0" : hrs(t), px(t), h - P.b + 5);
  }

  /* 半衰期的竖线 */
  const th = thalf(sel);
  g.strokeStyle = S.tint(I.zhu, .45); g.setLineDash([3, 3]);
  for (let m = 1; m <= 6; m++) {
    const t = th * m;
    if (t > TT) break;
    g.beginPath(); g.moveTo(px(t), P.t); g.lineTo(px(t), h - P.b); g.stroke();
  }
  g.setLineDash([]);

  /* 曲线 */
  g.strokeStyle = I.mo; g.lineWidth = 1.7; g.lineJoin = "round";
  g.beginPath();
  const np = 700;
  for (let j = 0; j <= np; j++) {
    const t = T * j / np, c = conc(sel, t);
    const X = px(t), Y = py(c);
    j ? g.lineTo(X, Y) : g.moveTo(X, Y);
  }
  g.stroke();

  /* 稳态线 */
  if (mode === 2 || mode === 3) {
    const css = mode === 3 ? dose / (D.cl[sel] * 0.06) : dose / (D.cl[sel] * 0.06 * tau);
    const y = py(css);
    if (y > P.t && y < h - P.b) {
      g.strokeStyle = S.tint(I.dian, .7); g.setLineDash([7, 4]); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(P.l, y); g.lineTo(w - P.r, y); g.stroke(); g.setLineDash([]);
      g.fillStyle = I.dian; g.textAlign = "left"; g.textBaseline = "middle";
      g.fillText(mode === 3 ? "稳态 " + S.sig(css * fuv, 3) : "稳态平均 " + S.sig(css * fuv, 3), w - P.r + 6, y);
    }
  }

  /* 右边的说明 */
  g.fillStyle = I.mo; g.textAlign = "left"; g.textBaseline = "top";
  g.font = "13px " + S.SONG;
  g.fillText(D.zh[sel] || D.n[sel], w - P.r + 6, P.t);
  g.font = "11.5px " + S.HEI; g.fillStyle = I.mo3;
  const lines = [
    "半衰期 " + hrs(th),
    mode === 2 ? "蓄积 ×" + S.sig(1 / (1 - Math.exp(-kel(sel) * tau)), 2) : "峰 " + S.sig(peak, 3) + " mg/L",
    onlyFree && D.fu[sel] ? "游离 " + (D.fu[sel] * 100).toFixed(D.fu[sel] < .01 ? 2 : 1) + "%" :
      (D.fu[sel] ? "结合 " + ((1 - D.fu[sel]) * 100).toFixed(1) + "%" : "蛋白结合未测"),
  ];
  lines.forEach((s, j) => g.fillText(s, w - P.r + 6, P.t + 20 + j * 16));
  g.fillStyle = S.tint(I.mo, .45);
  g.save(); g.translate(13, (P.t + h - P.b) / 2); g.rotate(-Math.PI / 2);
  g.textAlign = "center"; g.fillText("mg/L", 0, 0); g.restore();

  if (anim && performance.now() - animT0 < 1700) requestAnimationFrame(drawCurve);
  else if (anim) { anim = 0; document.getElementById("play").setAttribute("aria-pressed", "false"); drawCurve(); }
}

/* ── 右栏 ── */
let tab = 0;
function card() {
  if (sel < 0) return `<h2>还没选药<small>点图上任一个点，或者在上面搜一个名字</small></h2>
    <p class="note">这张图上每个点是一个药在人身上真实测到的两个数：<br>
    横着看，是肝和肾把它清掉的速度（清除率）；<br>
    竖着看，是它跑出血液、藏进组织的程度（分布容积）。<br>
    两者之比决定它在体内留多久。</p>`;
  const i = sel, th = thalf(i);
  const tRep = D.t[i], ratio = (tRep && th) ? tRep / th : null;
  let h = `<h2>${S.esc(D.zh[i] || D.n[i])}<small>${S.esc(D.n[i])}${D.y[i] ? " · " + D.y[i] + " 年首次披露" : ""}</small></h2>`;
  h += `<canvas id="fzc" width="360" height="190" style="width:100%;height:auto;display:block;margin:6px 0 2px"></canvas>`;
  h += `<div class="kv">
    <div>清除率<b>${S.sig(D.cl[i])}<small> mL/min/kg</small></b></div>
    <div>分布容积<b>${S.sig(D.vd[i])}<small> L/kg</small></b></div>
    <div>半衰期（单室算）<b>${hrs(th)}</b></div>
    <div>平均滞留时间<b>${hrs(mrt(i))}</b></div>
    <div>报告的末端半衰期<b>${tRep ? hrs(tRep) : "—"}</b></div>
    <div>血浆游离分数<b>${D.fu[i] != null ? (D.fu[i] * 100).toFixed(D.fu[i] < .01 ? 2 : 1) + "<small>%</small>" : "—"}</b></div>
  </div>`;
  h += `<div class="sec">这两个数说明什么</div><p>`;
  const vd = D.vd[i];
  h += vd < 0.1 ? "分布容积比血浆的体积（约 0.04 L/kg）大不了多少：它几乎全待在血管里，多半是因为被血浆蛋白牢牢抓住，或者个头太大出不去。"
     : vd < 0.3 ? "分布容积接近细胞外液（约 0.2 L/kg）：它出得了血管，但进不了细胞。"
     : vd < 0.7 ? "分布容积接近全身水（约 0.6 L/kg）：它在体液里大致均匀分布。"
     : vd < 4 ? "分布容积明显大于全身水：它往组织里钻，血里量到的只是一小部分。"
     : vd < 20 ? "分布容积远远超过全身的液体量。这个数不是真的体积，只是说它大部分时间待在组织里，血里剩得很少。"
     : "分布容积大到了荒唐的地步——身体里根本没有这么多液体。它极度偏爱某些组织（脂肪、溶酶体、或某个器官），血里几乎留不住。";
  h += "</p><p>";
  const cl = D.cl[i];
  h += cl < 1 ? "清除得很慢，比肾小球滤过（成人约 1.8 mL/min/kg）还慢得多。"
     : cl < 3 ? "清除率在肾小球滤过这个量级上。"
     : cl < 20 ? "清除得不慢，多半靠肝代谢。"
     : "清除率超过了肝血流（约 21 mL/min/kg），说明除了肝，别处也在清它——血里的酶、肺、肾，或者组织本身。";
  h += "</p>";
  if (ratio && ratio > 2.2) {
    h += `<p>报告的末端半衰期（${hrs(tRep)}）是单室模型算出来的（${hrs(th)}）的 <b>${S.sig(ratio, 2)}</b> 倍。
      这个差距说明它不是一个单纯的「一个水池」：药先很快分布到组织，之后再慢慢从组织回到血里。
      末端那条长长的尾巴，决定的是停药后多久才真正干净，但对每天的浓度高低影响不大。</p>`;
  }
  if (D.fu[i] != null && D.fu[i] < 0.02) {
    h += `<p>它在血浆里 ${((1 - D.fu[i]) * 100).toFixed(1)}% 被蛋白结合着，只有 ${(D.fu[i] * 100).toFixed(2)}% 是游离的。
      起作用的只是游离那部分。勾上「只画游离的」，下面的曲线会按游离浓度重画。</p>`;
  }
  h += `<div class="sec">同类里的位置</div>`;
  const rk = (arr, up) => {
    const v = arr[i]; if (v == null) return null;
    let c = 0, n = 0;
    for (let j = 0; j < N; j++) if (arr[j] != null) { n++; if (up ? arr[j] > v : arr[j] < v) c++; }
    return [c + 1, n];
  };
  const r1 = rk(D.cl, true), r2 = rk(D.vd, true);
  h += `<p class="note">清除率第 ${r1 ? r1[0] : "—"} 快（共 ${r1 ? r1[1] : N} 个）；分布容积第 ${r2 ? r2[0] : "—"} 大。</p>`;
  h += `<p class="note">数据：Lombardo 等 2018，人体静脉给药的文献汇总。这些是群体的典型值，
    同一个人、同一天都未必是这个数。</p>`;
  return h;
}

function board() {
  const rows = (title, arr, cmp, fmt, n = 10) => {
    const ix = [...Array(N).keys()].filter(i => arr[i] != null).sort(cmp).slice(0, n);
    const mx = Math.abs(arr[ix[0]]);
    return `<div class="sec">${title}</div><ul class="rows">` + ix.map(i =>
      `<li><button data-i="${i}"><span class="n">${S.esc(D.zh[i] || D.n[i])}</span>` +
      `<span class="v">${fmt(i)}</span><span class="b"><s style="width:${Math.min(100, Math.abs(arr[i]) / mx * 100)}%;background:${SE[se].col(i)}"></s></span></button></li>`).join("") + "</ul>";
  };
  const th = [...Array(N).keys()].map(i => thalf(i));
  return rows("留得最久", th, (a, b) => th[b] - th[a], i => hrs(th[i]))
    + rows("走得最快", th, (a, b) => th[a] - th[b], i => hrs(th[i]))
    + rows("藏得最深", D.vd, (a, b) => D.vd[b] - D.vd[a], i => S.sig(D.vd[i]) + " L/kg")
    + rows("几乎不出血管", D.vd, (a, b) => D.vd[a] - D.vd[b], i => S.sig(D.vd[i]) + " L/kg")
    + rows("被蛋白抓得最紧", D.fu, (a, b) => (D.fu[a] ?? 9) - (D.fu[b] ?? 9), i => (D.fu[i] * 100).toFixed(2) + "%");
}

function howto() {
  return `<div class="sec">这张图怎么读</div>
  <p>横轴是<b>清除率</b>：每分钟有多少毫升血被彻底清干净，按体重折算。越往右，身体处理得越快。
  作个参照：肾小球滤过大约 1.8，整个肝脏的血流大约 21 mL/min/kg。超过 21 的，说明肝以外还有别的地方在清它。</p>
  <p>纵轴是<b>稳态分布容积</b>：假装药在全身均匀分布，需要多大体积才解释得了血里量到的浓度。
  血浆约 0.04 L/kg，细胞外液约 0.2，全身水约 0.6。比 0.6 大很多的，是钻进组织里去了；
  有些药能到几十甚至几百 L/kg——那当然不是真的体积，只是说血里几乎留不住。</p>
  <p>斜着的虚线是<b>半衰期等值线</b>。半衰期不是药自己的性质，而是这两个数的比值：
  <span class="num">t½ = ln2 · Vdss / CL</span>。所以一个药留得久，可能是因为清得慢，也可能是因为藏得深，
  两条完全不同的原因，在图上是两个方向。</p>
  <div class="sec">下面那条曲线</div>
  <p>按最简单的单室模型算：给一个剂量，血里的浓度立刻升到 剂量÷分布容积，然后按指数退下去，
  每过一个半衰期减一半。竖的虚线就是一个个半衰期。</p>
  <p>换成「多次」，可以看到<b>蓄积</b>：如果间隔比半衰期短，下一剂来的时候上一剂还没走完，浓度就一层层垒高，
  直到每个周期进去多少、出来多少持平，这就是稳态。到稳态要大约四到五个半衰期，和剂量多大无关。</p>
  <p>换成「恒速输注」，浓度从零慢慢爬到稳态，同样是四到五个半衰期。想快一点，就得先给一个负荷剂量。</p>
  <div class="jing"><b>这不是用药指导。</b>这里算的是群体的典型值，用的是最简单的模型，
  没有考虑口服吸收、首过效应、肝肾功能、年龄、体重、基因型、合并用药，也没有考虑药效。
  真实的用药剂量必须按说明书和医生的判断来。</div>
  <div class="sec">数据从哪来</div>
  <p class="note">Lombardo F, Berellini G, Obach RS.《1352 个化合物人体静脉药代动力学参数数据库的趋势分析》，
  <i>Drug Metabolism and Disposition</i> 2018; 46:1466–1477。其中同时报告了清除率和稳态分布容积的有 ${N} 个。
  中文名是手写对照的，没有对照上的显示英文名。</p>`;
}

function render() {
  pages.innerHTML = tab === 0 ? card() : tab === 1 ? board() : howto();
  if (tab === 0 && sel >= 0) {
    const c = document.getElementById("fzc");
    if (c) {
      const r = Math.min(devicePixelRatio || 1, 2);
      const w = c.clientWidth || 360, h = 190;
      c.width = w * r; c.height = h * r;
      const g = c.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
      const m = FZ.get(sel);
      if (m) {
        const u = Math.max(6, Math.min(34, Math.min((w - 34) / (m.w + 2.4), (h - 26) / (m.h + 2.4))));
        FZ.draw(g, sel, w / 2, h / 2, u, { color: I.mo });
      } else {
        g.fillStyle = I.mo3; g.font = "13px " + S.HEI; g.textAlign = "center";
        g.fillText("这一个画不出结构式", w / 2, h / 2);
      }
    }
  }
  pages.querySelectorAll("button[data-i]").forEach(b =>
    b.onclick = () => { pick(+b.dataset.i); tab = 0; syncTabs(); render(); });
}
function syncTabs() {
  document.querySelectorAll('#tabs button').forEach(b =>
    b.setAttribute("aria-selected", String(+b.dataset.t === tab)));
}
document.querySelectorAll('#tabs button').forEach(b =>
  b.onclick = () => { tab = +b.dataset.t; syncTabs(); render(); });

/* ── 选中 ── */
function pick(i, nozoom) {
  sel = i;
  if (i >= 0 && !nozoom && pz.st.k > 1.6) pz.to(fx(D.cl[i]), fy(D.vd[i]), pz.st.k);
  draw(); drawCurve(); tab = 0; syncTabs(); render(); save();
}

/* ── 搜索 ── */
const q = document.getElementById("q"), acl = document.getElementById("ac");
q.addEventListener("input", () => {
  const s = q.value.trim().toLowerCase();
  if (!s) { acl.hidden = true; return; }
  const hits = [];
  for (let i = 0; i < N && hits.length < 40; i++)
    if ((D.zh[i] && D.zh[i].includes(s)) || D.n[i].toLowerCase().includes(s)) hits.push(i);
  if (!hits.length) { acl.hidden = true; return; }
  acl.innerHTML = hits.map(i =>
    `<li><button data-i="${i}">${S.esc(D.zh[i] || D.n[i])}<span>${S.esc(D.zh[i] ? D.n[i] : hrs(thalf(i)))}</span></button></li>`).join("");
  acl.hidden = false;
  acl.querySelectorAll("button").forEach(b => b.onclick = () => {
    acl.hidden = true; q.value = "";
    const i = +b.dataset.i;
    pz.to(fx(D.cl[i]), fy(D.vd[i]), Math.max(pz.st.k, 3)); pick(i, true);
  });
});
document.addEventListener("click", e => { if (!e.target.closest("#find")) acl.hidden = true; });

/* ── 控件 ── */
document.getElementById("se-se").onchange = e => { se = e.target.value; legend(); draw(); if (tab === 1) render(); save(); };
document.querySelectorAll("#sg-mo button").forEach(b => b.onclick = () => {
  mode = +b.dataset.v;
  document.querySelectorAll("#sg-mo button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  document.getElementById("f-tau").hidden = mode !== 2;
  doseLabel(); drawCurve(); save();
});
const inD = document.getElementById("in-dose"), lbD = document.getElementById("lb-dose");
function doseLabel() {
  dose = 10 ** (+inD.value);
  lbD.textContent = S.sig(dose, 2) + (mode === 3 ? " mg/kg/h" : " mg/kg");
}
inD.oninput = () => { doseLabel(); drawCurve(); save(); };
const inT = document.getElementById("in-tau"), lbT = document.getElementById("lb-tau");
inT.oninput = () => { tau = +inT.value; lbT.textContent = tau + " h"; drawCurve(); save(); };
document.getElementById("ck-fu").onchange = e => { onlyFree = e.target.checked; drawCurve(); save(); };
document.getElementById("ck-jie").onchange = e => { showFz = e.target.checked; draw(); save(); };
document.getElementById("lk-log").onclick = e => {
  logY = !logY; e.target.setAttribute("aria-pressed", String(logY)); drawCurve(); save();
};
document.getElementById("lk-log").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.target.click(); } };
document.getElementById("play").onclick = e => {
  if (sel < 0) return;
  anim = 1; animT0 = performance.now(); e.currentTarget.setAttribute("aria-pressed", "true"); drawCurve();
};
document.getElementById("z-in").onclick = () => pz.zoom(1.5, W / 2, H / 2);
document.getElementById("z-out").onclick = () => pz.zoom(1 / 1.5, W / 2, H / 2);
document.getElementById("z-re").onclick = () => pz.reset();

function legend() {
  document.getElementById("legend").innerHTML =
    SE[se].legend().map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join("");
}

/* ── 网址 ── */
function save() {
  S.url.set({ d: sel >= 0 ? D.n[sel] : "", c: se === "ion" ? "" : se, m: mode === 1 ? "" : mode,
    dose: (+inD.value).toFixed(2) === "0.30" ? "" : (+inD.value).toFixed(2),
    tau: tau === 12 ? "" : tau, fu: onlyFree ? 1 : "", fz: showFz ? 1 : "", log: logY ? 1 : "" });
}
function load() {
  const o = S.url.get();
  if (o.c && SE[o.c]) { se = o.c; document.getElementById("se-se").value = se; }
  if (o.m) { mode = +o.m; document.querySelectorAll("#sg-mo button").forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.v === mode))); document.getElementById("f-tau").hidden = mode !== 2; }
  if (o.dose) inD.value = o.dose;
  if (o.tau) { inT.value = o.tau; tau = +o.tau; lbT.textContent = tau + " h"; }
  if (o.fu) { onlyFree = true; document.getElementById("ck-fu").checked = true; }
  if (o.fz) { showFz = true; document.getElementById("ck-jie").checked = true; }
  if (o.log) { logY = true; document.getElementById("lk-log").setAttribute("aria-pressed", "true"); }
  if (o.d) { const i = D.n.indexOf(o.d); if (i >= 0) sel = i; }
}

document.getElementById("sub").innerHTML =
  `<b>${N}</b> 个药在人身上实测的清除率与分布容积。横着是走得快慢，竖着是藏得深浅，斜线是半衰期。`;

load(); doseLabel(); legend();
S.ready.then(() => { W = cv.clientWidth; H = cv.clientHeight; FZ.init(); draw(); drawCurve(); render(); });
render();
})();
