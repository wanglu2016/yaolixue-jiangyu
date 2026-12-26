"use strict";
/* 【药理毒理】疆域
   土地是被药打中的那些蛋白。一块地一个靶点，面积按打中它的已上市药有多少。
   地里的一粒粒是药本身，放大了就看得见它真实的结构式。
   拖年份，看这片土地是怎样一块块被占下来的。 */
(() => {
const J = window.JY, CL = J.cell, DR = J.drug;
const NC = CL.t.length, ND = DR.en.length;
const I = S.INK;
const cv = document.getElementById("map"), stage = document.getElementById("stage");
const ax = document.getElementById("axis"), pages = document.getElementById("pages");

/* 大区的墨色 */
const NINK = {
  kin: I.zhu, pro: I.jiang, oxi: I.zhe, hyd: I.zhe, pde: I.jiang,
  gpa: I.dian, gpp: I.dian, gpo: I.dian, ivg: I.qing, ilg: I.qing,
  slc: I.tai, nr: I.zi, epi: I.zi, tf: I.zi, cyt: I.tai, sur: I.tai,
  oth: I.hui, bac: I.mo, vir: I.dian, fun: I.zhe, unk: I.hui,
};
const NSH = { kin: .95, pro: .78, oxi: 1, hyd: .62, pde: .5,
  gpa: 1, gpp: .76, gpo: .52, ivg: .95, ilg: .62,
  slc: 1, nr: .95, epi: .72, tf: .5, cyt: .72, sur: .5,
  oth: .5, bac: .62, vir: .45, fun: .4, unk: .26 };
const natCol = n => S.tint(NINK[J.nat[n].k], NSH[J.nat[n].k]);

const Y0 = 1890, Y1 = 2026;
let year = Y1, all = true, se = "nat", sz = "n", wantFz = true, markWd = false, withUnk = false;
let sel = -1, selDrug = -1, tab = 0, playing = false, fzReady = false;

/* 每个药的年份：没有批准年的按 0（算作「很早就有」） */
const DY = DR.y;

/* ── 画布 ── */
let W = 0, H = 0;
const C = S.fit(cv, (w, h) => { W = w; H = h; build(); });
W = cv.clientWidth; H = cv.clientHeight;
const AC = S.fit(ax, () => drawAxis());
const tip = S.tip(stage);
let atlas = null;

/* 地块当前的值（药数） */
const val = new Float64Array(NC);
function compute() {
  for (let i = 0; i < NC; i++) {
    if (!withUnk && J.nat[CL.nat[i]].k === "unk") { val[i] = 0; continue; }
    if (sz === "1") {
      let any = 0;
      for (const d of CL.m[i]) if (all || !DY[d] || DY[d] <= year) { any = 1; break; }
      val[i] = any;
      continue;
    }
    let c = 0;
    for (const d of CL.m[i]) if (all || !DY[d] || DY[d] <= year) c++;
    val[i] = c;
  }
}

function build() {
  if (W < 20 || H < 20) return;
  const nations = J.nat.map((n, i) => ({ id: i, x: n.x, y: n.y }));
  const cells = [];
  for (let i = 0; i < NC; i++) cells.push({ g: CL.nat[i] });
  atlas = Atlas.make(W, H, nations, cells, { exp: 2.7, amp: 10, seed: 7 });
  compute();
  atlas.set(Array.from(val), 0);
  draw();
}

function update(ms) {
  if (!atlas) return;
  compute();
  atlas.set(Array.from(val), ms);
  loop();
}
let raf = 0;
function loop() {
  cancelAnimationFrame(raf);
  const step = now => {
    const more = atlas.tick(now);
    draw();
    if (more) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}

const pz = S.pz(cv, () => draw(), { min: 1, max: 60, tap: (x, y) => {
  const c = pick(x, y);
  if (c) { sel = c.i; selDrug = nearestDrug(c, x, y); tab = 0; syncTabs(); render(); draw(); save(); }
} });

function pick(sx, sy) {
  if (!atlas) return null;
  const [x, y] = pz.inv(sx, sy);
  const c = atlas.at(x, y);
  return c ? { i: c.i, c } : null;
}

/* ── 药粒的位置：在地块里用向日葵排布 ── */
function seedsOf(c, n) {
  const P = c.poly;
  if (!P || P.length < 3 || n <= 0) return [];
  const p = Atlas.pole(P), R = p.r;
  const out = [];
  const g = 2.39996;
  let k = 0, tries = 0;
  const step = R / Math.sqrt(n + 1);
  while (out.length < n && tries < n * 9) {
    const a = k * g, r = step * Math.sqrt(k) * 1.02;
    const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
    k++; tries++;
    if (Atlas.inside(P, x, y)) out.push([x, y, Atlas.inr(P, x, y)]);
  }
  return out;
}

/* ── 画 ── */
function draw() {
  if (!atlas) return;
  const g = C.g, r = C.r, k = pz.st.k, Wp = atlas.W;
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save(); g.translate(pz.st.x, pz.st.y); g.scale(k, k);

  const vis = (x, y, m) => x * k + pz.st.x > -m && x * k + pz.st.x < W + m &&
                           y * k + pz.st.y > -m && y * k + pz.st.y < H + m;

  /* 地块 */
  const seg = Math.max(3, 9 / k);
  for (const c of atlas.C) {
    if (!c.on || !c.poly.length) continue;
    const i = c.i;
    const pt = Atlas.path(c.poly, Wp, Math.min(3, 1.4 / k + .6), seg);
    g.beginPath();
    g.moveTo(pt[0], pt[1]);
    for (let j = 2; j < pt.length; j += 2) g.lineTo(pt[j], pt[j + 1]);
    g.closePath();
    g.fillStyle = fillOf(i);
    g.fill();
    g.strokeStyle = S.tint(I.mo, .30); g.lineWidth = .55 / k; g.stroke();
  }
  /* 大区的界 */
  for (const n of atlas.N) {
    if (!n.on || !n.poly || !n.poly.length) continue;
    const pt = Atlas.path(n.poly, Wp, Math.min(5, 2.5 / k + 1), seg);
    g.beginPath(); g.moveTo(pt[0], pt[1]);
    for (let j = 2; j < pt.length; j += 2) g.lineTo(pt[j], pt[j + 1]);
    g.closePath();
    g.strokeStyle = S.tint(I.mo, .78); g.lineWidth = 1.5 / k; g.stroke();
  }

  /* 药粒 */
  const showFz = wantFz && fzReady && k > 2.2;
  for (const c of atlas.C) {
    if (!c.on || !c.poly.length) continue;
    const i = c.i;
    const a = c.a;
    const n = Math.round(val[i]);
    if (!n) continue;
    const p0 = Atlas.pole(c.poly);
    if (!vis(p0.x, p0.y, 80 / k + p0.r)) continue;
    const grain = Math.sqrt(a / Math.max(1, n)) * .40;
    if (grain * k < 1.15) continue;                       // 太小就不画
    const list = [];
    for (const d of CL.m[i]) if (all || !DY[d] || DY[d] <= year) list.push(d);
    const pts = seedsOf(c, list.length);
    for (let j = 0; j < pts.length; j++) {
      const d = list[j], [x, y, inr] = pts[j];
      const q = Wp.f(x, y);
      const col = grainCol(d, i);
      const rad = Math.min(grain, inr * .9);
      if (showFz && rad * k > 3.4 && FZ.has(d)) {
        const m = FZ.get(d);
        const u = rad * 2 / Math.max(1.6, m.r + .9);
        FZ.draw(g, d, q[0], q[1], u, { color: col, lw: Math.max(.09, .55 / k), label: u > 11, rot: (d % 7) * .4 });
      } else if (rad * k > 7) {
        FZ.blob(g, q[0], q[1], rad * .92, J.type[DR.ty[d]], col);
      } else {
        g.fillStyle = col;
        g.beginPath(); g.arc(q[0], q[1], Math.min(3.4 / k, Math.max(.35 / k, rad * .52)), 0, 6.2832); g.fill();
      }
      if (markWd && DR.wd[d]) {
        g.strokeStyle = I.zhu; g.lineWidth = Math.max(.25, 1 / k);
        const s = rad * .9;
        g.beginPath(); g.moveTo(q[0] - s, q[1] - s); g.lineTo(q[0] + s, q[1] + s);
        g.moveTo(q[0] + s, q[1] - s); g.lineTo(q[0] - s, q[1] + s); g.stroke();
      }
    }
  }

  /* 选中的地块 */
  if (sel >= 0) {
    const c = atlas.C[sel];
    if (c && c.on && c.poly.length) {
      const pt = Atlas.path(c.poly, Wp, Math.min(3, 1.4 / k + .6), seg);
      g.beginPath(); g.moveTo(pt[0], pt[1]);
      for (let j = 2; j < pt.length; j += 2) g.lineTo(pt[j], pt[j + 1]);
      g.closePath();
      g.strokeStyle = I.mo; g.lineWidth = 2.2 / k; g.stroke();
    }
  }
  g.restore();

  /* 字（不随缩放变形） */
  labels();
}

function fillOf(i) {
  if (se === "nat") return S.tint(natCol(CL.nat[i]), .12);
  if (se === "y0") {
    const y = CL.y0[i];
    if (!y) return S.tint(I.hui, .07);
    const t = Math.max(0, Math.min(1, (y - 1930) / 95));
    return S.tint(I.dian, .06 + (1 - t) * .20);
  }
  if (se === "wd") {
    let w = 0, n = 0;
    for (const d of CL.m[i]) { if (!all && DY[d] && DY[d] > year) continue; n++; if (DR.wd[d]) w++; }
    return n && w ? S.tint(I.zhu, .08 + Math.min(1, w / n) * .30) : S.tint(I.hui, .06);
  }
  return S.tint(I.hui, .07);
}

const ATCINK = [I.tai, I.jiang, I.zhu, I.zhe, I.zi, I.dian, I.mo, I.qing, I.hui, I.dian, I.tai, I.qing, I.zi, I.hui, I.dan];
const TYINK = [I.mo, I.zhu, I.tai, I.qing, I.zi, I.zhe, I.jiang, I.hui, I.dan];
function grainCol(d, i) {
  if (se === "atc") return S.tint(ATCINK[DR.atc[d]] || I.hui, DR.atc[d] === 14 ? .35 : .95);
  if (se === "ty") return S.tint(TYINK[DR.ty[d]], .95);
  if (se === "wd") return DR.wd[d] ? I.zhu : S.tint(I.mo, .5);
  if (se === "y0") {
    const y = DY[d] || 1900;
    return S.tint(I.dian, .3 + Math.max(0, Math.min(1, (y - 1930) / 95)) * .7);
  }
  return S.tint(natCol(CL.nat[i]), .92);
}

function labels() {
  const g = C.g, k = pz.st.k, Wp = atlas.W;
  g.save();
  g.textAlign = "center"; g.textBaseline = "middle";
  const used = [];
  /* 大区名先占位，字大、淡、拉开 */
  if (k < 3.5) for (const n of atlas.N) {
    if (!n.on || !n.poly || !n.poly.length) continue;
    const p = Atlas.pole(n.poly);
    const q = Wp.f(p.x, p.y);
    const X = q[0] * k + pz.st.x, Y = q[1] * k + pz.st.y;
    if (X < -120 || X > W + 120 || Y < -40 || Y > H + 40) continue;
    const narrow = W < 700;
    const fs = Math.min(narrow ? 24 : 34, Math.max(11, p.r * k * .26));
    if (p.r * k < (narrow ? 58 : 42)) continue;
    if (g.letterSpacing !== undefined) g.letterSpacing = (fs * .14).toFixed(1) + "px";
    g.font = `${fs.toFixed(1)}px ${S.SONG}`;
    const name = J.nat[n.id].n;
    const w = g.measureText(name).width;
    g.fillStyle = S.tint(I.mo, k > 3.5 ? .20 : .34);
    g.shadowColor = S.PAPER; g.shadowBlur = 9;
    g.fillText(name, X, Y);
    g.shadowBlur = 0;
    if (g.letterSpacing !== undefined) g.letterSpacing = "0px";
    used.push([X, Y, w * .5, fs * 1.05]);
  }
  /* 地块名：够大的才写，避开已占的位置 */
  const order = [...atlas.C].filter(c => c.on && c.poly.length).sort((a, b) => b.a - a.a);
  for (const c of order) {
    const i = c.i;
    const p = Atlas.pole(c.poly);
    const q = Wp.f(p.x, p.y);
    const X = q[0] * k + pz.st.x, Y = q[1] * k + pz.st.y;
    if (X < 0 || X > W || Y < 0 || Y > H) continue;
    const rr = p.r * k;
    if (rr < (W < 700 ? 28 : 15)) continue;
    const name = CL.zh[i] || CL.g[i] || CL.en[i];
    const fs = Math.max(10, Math.min(19, rr * .34));
    g.font = `${fs.toFixed(1)}px ${S.SONG}`;
    const w = g.measureText(name).width;
    if (w > rr * 3.1) continue;
    let bad = false;
    for (const u of used) if (Math.abs(u[0] - X) < (u[2] + w) / 2 + 5 && Math.abs(u[1] - Y) < (u[3] + fs) / 2 + 2) { bad = true; break; }
    if (bad) continue;
    used.push([X, Y, w, fs * 1.4]);
    g.fillStyle = I.mo;
    g.shadowColor = S.PAPER; g.shadowBlur = 6;
    g.fillText(name, X, Y);
    if (rr > 52) {
      g.font = `${(fs * .6).toFixed(1)}px ${S.HEI}`;
      g.fillStyle = S.tint(I.mo, .52);
      g.fillText(S.n0(val[i]) + " 个药", X, Y + fs * .92);
    }
    g.shadowBlur = 0;
  }
  g.restore();
}

/* ── 悬停 ── */
cv.addEventListener("pointermove", e => {
  if (cv.classList.contains("drag")) { tip.hide(); return; }
  const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  const c = pick(x, y);
  cv.classList.toggle("on", !!c);
  if (!c) { tip.hide(); return; }
  const i = c.i;
  const d = nearestDrug(c, x, y);
  let h = `<b>${S.esc(CL.zh[i] || CL.en[i])}</b>`;
  if (CL.g[i]) h += `<s>${S.esc(CL.g[i])}　${S.esc(CL.en[i])}</s>`;
  h += `<s>${S.n0(val[i])} 个上市药${CL.y0[i] ? "，最早 " + CL.y0[i] : ""}</s>`;
  if (d >= 0) h += `<s>· ${S.esc(DR.zh[d] || DR.en[d])}</s>`;
  tip.show(x, y, h);
});
cv.addEventListener("pointerleave", () => tip.hide());

function nearestDrug(c, sx, sy) {
  const cell = c.c;
  if (!cell.poly || !cell.poly.length) return -1;
  const list = [];
  for (const d of CL.m[c.i]) if (all || !DY[d] || DY[d] <= year) list.push(d);
  if (!list.length) return -1;
  const pts = seedsOf(cell, list.length);
  const [x, y] = pz.inv(sx, sy);
  const inv = atlas.W.inv(x, y);
  let best = -1, bd = 1e18;
  for (let j = 0; j < pts.length; j++) {
    const dx = pts[j][0] - inv[0], dy = pts[j][1] - inv[1], dd = dx * dx + dy * dy;
    if (dd < bd) { bd = dd; best = list[j]; }
  }
  return best;
}

/* ── 年代轴 ── */
let hist = null;
function makeHist() {
  hist = {};
  for (const k of J.nat) hist[k.k] = new Float64Array(Y1 - Y0 + 1);
  for (let i = 0; i < NC; i++) {
    const nk = J.nat[CL.nat[i]].k;
    for (const d of CL.m[i]) {
      const y = DY[d];
      if (!y) continue;
      const j = Math.max(0, Math.min(Y1 - Y0, y - Y0));
      hist[nk][j]++;
    }
  }
}
function drawAxis() {
  if (!hist) makeHist();
  const g = AC.g, w = ax.clientWidth, h = ax.clientHeight;
  g.setTransform(AC.r, 0, 0, AC.r, 0, 0);
  g.clearRect(0, 0, w, h);
  const P = { l: 8, r: 8, t: 6, b: 18 };
  const n = Y1 - Y0 + 1;
  const bw = (w - P.l - P.r) / n;
  let mx = 0;
  const tot = new Float64Array(n);
  for (const k in hist) for (let j = 0; j < n; j++) tot[j] += hist[k][j];
  for (let j = 0; j < n; j++) mx = Math.max(mx, tot[j]);
  mx = mx || 1;
  const ks = J.nat.map(x => x.k);
  for (let j = 0; j < n; j++) {
    let acc = 0;
    const x = P.l + j * bw;
    const ht = Math.sqrt(tot[j] / mx) * (h - P.t - P.b);
    for (const k of ks) {
      const v = hist[k][j];
      if (!v) continue;
      const hh = tot[j] ? v / tot[j] * ht : 0;
      g.fillStyle = S.tint(NINK[k], (Y0 + j) <= year || all ? NSH[k] : NSH[k] * .22);
      g.fillRect(x, h - P.b - acc - hh, Math.max(.8, bw - .35), hh);
      acc += hh;
    }
  }
  /* 年份刻度 */
  g.fillStyle = I.mo3; g.font = "11px " + S.HEI; g.textAlign = "center"; g.textBaseline = "top";
  for (let y = 1900; y <= 2020; y += 20) {
    const x = P.l + (y - Y0) * bw;
    g.fillText(String(y), x, h - P.b + 3);
  }
  /* 1982：美国橙皮书从这一年开始记，更早的药很多一律记成这一年 */
  {
    const x = P.l + (1982 - Y0 + .5) * bw;
    g.strokeStyle = S.tint(I.mo, .5); g.setLineDash([2, 3]); g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, P.t); g.lineTo(x, h - P.b); g.stroke(); g.setLineDash([]);
    g.fillStyle = S.tint(I.mo, .62); g.font = "10.5px " + S.HEI;
    g.textAlign = "left"; g.textBaseline = "top";
    g.fillText("1982 这根是假的，见说明", x + 4, P.t);
  }
  /* 当前年 */
  if (!all) {
    const x = P.l + (year - Y0 + .5) * bw;
    g.strokeStyle = I.zhu; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x, P.t - 4); g.lineTo(x, h - P.b); g.stroke();
    g.fillStyle = I.zhu; g.textBaseline = "bottom";
    g.fillText(String(year), Math.max(18, Math.min(w - 18, x)), P.t + 8);
  }
}
function axisYear(clientX) {
  const b = ax.getBoundingClientRect();
  const P = { l: 8, r: 8 };
  const n = Y1 - Y0 + 1, bw = (b.width - P.l - P.r) / n;
  return Math.max(Y0, Math.min(Y1, Math.round(Y0 + (clientX - b.left - P.l) / bw)));
}
let axDrag = false;
ax.addEventListener("pointerdown", e => {
  axDrag = true; ax.setPointerCapture(e.pointerId);
  setYear(axisYear(e.clientX), false);
});
ax.addEventListener("pointermove", e => { if (axDrag) setYear(axisYear(e.clientX), false); });
ax.addEventListener("pointerup", () => { axDrag = false; save(); });
ax.addEventListener("pointercancel", () => { axDrag = false; });

function setYear(y, anim) {
  all = false;
  document.getElementById("lk-all").setAttribute("aria-pressed", "false");
  year = y;
  document.getElementById("yr").textContent = year;
  update(anim ? 420 : 170);
  drawAxis(); render();
}
function setAll() {
  all = true; year = Y1;
  document.getElementById("lk-all").setAttribute("aria-pressed", "true");
  document.getElementById("yr").textContent = "今";
  update(420); drawAxis(); render(); save();
}

/* ── 播放 ── */
let pt0 = 0;
function playStep(now) {
  if (!playing) return;
  const t = (now - pt0) / 26000;
  if (t >= 1) { playing = false; document.getElementById("play").setAttribute("aria-pressed", "false"); setAll(); return; }
  const y = Math.round(1900 + t * (Y1 - 1900));
  if (y !== year) { all = false; year = y; document.getElementById("yr").textContent = y;
    compute(); atlas.set(Array.from(val), 260); loop(); drawAxis(); }
  requestAnimationFrame(playStep);
}
document.getElementById("play").onclick = e => {
  playing = !playing;
  e.currentTarget.setAttribute("aria-pressed", String(playing));
  if (playing) { year = 1900; all = false; document.getElementById("lk-all").setAttribute("aria-pressed", "false"); pt0 = performance.now(); requestAnimationFrame(playStep); }
};
const lkAll = document.getElementById("lk-all");
lkAll.onclick = () => setAll();
lkAll.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setAll(); } };

/* ── 右栏 ── */
function here() {
  if (sel < 0) {
    return `<h2>还没选地方<small>点地图上任何一块</small></h2>
      <p>这张图上的每一块地，是一个被药打中的分子——多半是人身上的一个蛋白，
      也可能是细菌、病毒、真菌身上的。地块的面积，就是打中它的已上市药有多少个。</p>
      <p>地里的一粒粒是药。放大看，每一粒就是那个药真实的结构式。</p>
      <p class="note">数据来自 ChEMBL 的作用机制表，只收已经获批上市的药（max_phase = 4）；
      盐型已经并到母体，所以盐酸氟西汀和氟西汀算同一个药。
      一个药打中几个靶，就在几块地里各出现一次。</p>`;
  }
  const i = sel;
  const list = [];
  for (const d of CL.m[i]) if (all || !DY[d] || DY[d] <= year) list.push(d);
  list.sort((a, b) => (DY[a] || 9999) - (DY[b] || 9999));
  let h = `<h2>${S.esc(CL.zh[i] || CL.en[i])}<small>${S.esc(CL.en[i])}${CL.g[i] ? " · " + S.esc(CL.g[i]) : ""}</small></h2>`;
  h += `<div class="kv">
    <div>打中它的上市药<b>${list.length}<small> 个</small></b></div>
    <div>最早的一个<b>${CL.y0[i] || "—"}</b></div>
  </div>`;
  h += `<p><span class="chip">${S.esc(J.nat[CL.nat[i]].n)}</span>${CL.act[i] ? `<span class="chip">${S.esc(ACTZ[CL.act[i]] || CL.act[i])}</span>` : ""}</p>`;
  if (selDrug >= 0) h += drugCard(selDrug);
  h += `<div class="sec">这块地上的药<small>${list.length} 个，按年代</small></div><ul class="rows two">`;
  h += list.map(d => `<li><button data-d="${d}"><span class="n">${DR.wd[d] ? "<s style='text-decoration:line-through'>" : ""}${S.esc(DR.zh[d] || DR.en[d])}${DR.wd[d] ? "</s>" : ""}</span><span class="v">${DY[d] || "—"}</span></button></li>`).join("");
  h += `</ul>`;
  return h;
}
const ACTZ = { INHIBITOR: "抑制", AGONIST: "激动", ANTAGONIST: "拮抗", BLOCKER: "阻滞",
  "BINDING AGENT": "结合", "POSITIVE ALLOSTERIC MODULATOR": "正向变构", MODULATOR: "调节",
  OPENER: "开放", "PARTIAL AGONIST": "部分激动", "INVERSE AGONIST": "反向激动",
  "NEGATIVE ALLOSTERIC MODULATOR": "负向变构", SUBSTRATE: "底物", ACTIVATOR: "激活",
  "SEQUESTERING AGENT": "螯合", "HYDROLYTIC ENZYME": "水解酶", "VACCINE ANTIGEN": "疫苗抗原",
  "EXOGENOUS PROTEIN": "外源蛋白", "RELEASING AGENT": "促释放", DISRUPTOR: "破坏", OTHER: "其他" };

function drugCard(d) {
  const ts = [];
  for (let i = 0; i < NC; i++) if (CL.m[i].includes(d)) ts.push(i);
  let h = `<div class="sec">${S.esc(DR.zh[d] || DR.en[d])}<small>${S.esc(DR.en[d])}</small></div>`;
  h += `<canvas id="fzc" width="360" height="170" style="width:100%;height:auto;display:block;margin:4px 0 6px"></canvas>`;
  const bits = [];
  if (DY[d]) bits.push((DR.ya[d] ? "" : "约 ") + DY[d] + " 年");
  bits.push(J.type[DR.ty[d]]);
  if (DR.atc[d] < 14) bits.push(J.atcn[DR.atc[d]]);
  if (DR.np[d]) bits.push("天然产物");
  if (DR.or[d]) bits.push("可口服");
  if (DR.wd[d]) bits.push("撤过市");
  if (DR.bb[d]) bits.push("黑框警告");
  h += `<p>${bits.map(b => `<span class="chip">${S.esc(b)}</span>`).join("")}</p>`;
  if (DR.stem[d]) h += `<p class="note">名字里的「${S.esc(DR.stem[d])}」是这一族的词尾。</p>`;
  if (DR.moa[d]) h += `<p class="note">${S.esc(DR.moa[d])}</p>`;
  if (DR.ind[d]) h += `<p class="note">用于：${S.esc(DR.ind[d])}</p>`;
  if (ts.length > 1) {
    h += `<p class="note">它还打中：` + ts.filter(t => t !== sel)
      .map(t => `<a href="#" data-t="${t}">${S.esc(CL.zh[t] || CL.en[t])}</a>`).join("、") + `。</p>`;
  }
  return h;
}

function natsTab() {
  const rows = J.nat.map((n, i) => {
    let c = 0, cells = 0;
    for (let j = 0; j < NC; j++) if (CL.nat[j] === i) { cells++; c += val[j]; }
    return { i, n: n.n, c, cells };
  }).filter(r => r.cells).sort((a, b) => b.c - a.c);
  const mx = rows[0] ? rows[0].c : 1;
  return `<div class="sec">各大区${all ? "" : "（到 " + year + " 年）"}<small>药次数 / 地块数</small></div>
  <ul class="rows">` + rows.map(r =>
    `<li><div class="r"><span class="n"><i style="background:${natCol(r.i)}"></i>${S.esc(r.n)}</span>
    <span class="v">${S.n0(r.c)} / ${r.cells}</span>
    <span class="b"><s style="width:${(r.c / mx * 100).toFixed(1)}%;background:${natCol(r.i)}"></s></span></div></li>`).join("")
    + `</ul><p class="note">一个药打中几个靶就算几次，所以加起来比药的总数多。</p>`;
}

function help() {
  return `<div class="sec">这张图是什么</div>
  <p>药不是作用在「病」上的，是作用在某一个分子上的——多半是人身上的一个蛋白。
  这张图把这些分子当作土地：一块地一个靶点，面积是打中它的已上市药有多少个。</p>
  <p>大区按蛋白的种类分：激酶、蛋白酶、各种受体、离子通道、转运体、核受体……
  右下角三块是<b>外敌</b>：细菌、病毒、真菌与寄生虫身上的靶点。</p>
  <p>勾上「含没记到靶点」，会多出一块<b>「没有记到靶点」</b>。${S.n0(ND)} 个上市药里，
  有 ${S.n0(ND - new Set([].concat(...CL.m.filter((_m, i) => J.nat[CL.nat[i]].k !== "unk"))).size)} 个
  没有写明它打的是哪个分子。有的是年代太老没人补，有的是本来就不清楚，
  还有的（比如造影剂、电解质、疫苗）本来就不按这个路子起作用。地图的边缘，是没有画出来的部分。</p>
  <div class="sec">怎么用</div>
  <p>拖最下面那条年代轴，或者按播放，看这片土地是怎样一块块被占下来的。
  滚轮或双指放大。放大到一定程度，每一粒药会变成它真实的结构式。</p>
  <p>点一块地，右边列出这块地上的所有药；点其中一个，看它的结构和别的去处。</p>
  <div class="jing"><b>要当心的地方。</b>
  面积只反映「有多少个药打这里」，不反映这块地有多重要、这些药有多常用、卖得多好。
  一个只有一个药的靶点，可能救的人比一片密密麻麻的地方还多。<br>
  ChEMBL 的机制表是人工整理的，有漏有错。<br>
  年份用的是美国首次获批。<b>1982 年那根柱子是假的</b>：美国橙皮书从 1982 年开始登记，
  在那以前就上市的药，很多被一律记成 1982 年。所以拖年代的时候，1982 会突然冒出一大片，
  那不是真的在那一年发生的。</p></div>
  <div class="sec">数据</div>
  <p class="note">ChEMBL（欧洲生物信息研究所），2026 年 12 月取。
  靶点中文名与药名中文对照是手写的，没写到的显示英文。</p>`;
}

function render() {
  pages.innerHTML = tab === 0 ? here() : tab === 1 ? natsTab() : help();
  const fc = document.getElementById("fzc");
  if (fc && selDrug >= 0) {
    const r = Math.min(devicePixelRatio || 1, 2), w = fc.clientWidth || 360, h = 170;
    fc.width = w * r; fc.height = h * r;
    const g = fc.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0);
    const m = fzReady && FZ.get(selDrug);
    if (m) {
      const u = Math.max(5, Math.min(32, Math.min((w - 30) / (m.w + 2.4), (h - 24) / (m.h + 2.4))));
      FZ.draw(g, selDrug, w / 2, h / 2, u, { color: I.mo });
    } else {
      g.fillStyle = I.mo3; g.font = "13px " + S.HEI; g.textAlign = "center";
      FZ.blob(g, w / 2, h / 2, 42, J.type[DR.ty[selDrug]], S.tint(I.mo, .7));
    }
  }
  pages.querySelectorAll("button[data-d]").forEach(b => b.onclick = () => {
    selDrug = +b.dataset.d; render(); save();
  });
  pages.querySelectorAll("a[data-t]").forEach(a => a.onclick = e => {
    e.preventDefault(); const t = +a.dataset.t; sel = t; focusCell(t); render(); draw(); save();
  });
}
function syncTabs() {
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute("aria-selected", String(+b.dataset.t === tab)));
}
document.querySelectorAll('#tabs button').forEach(b =>
  b.onclick = () => { tab = +b.dataset.t; syncTabs(); render(); });

function focusCell(i) {
  const c = atlas && atlas.C[i];
  if (!c || !c.poly || !c.poly.length) return;
  const p = Atlas.pole(c.poly), q = atlas.W.f(p.x, p.y);
  const k = Math.max(2.2, Math.min(26, Math.min(W, H) * .30 / Math.max(6, p.r)));
  pz.to(q[0], q[1], k);
}

/* ── 搜索 ── */
const q = document.getElementById("q"), acl = document.getElementById("ac");
q.addEventListener("input", () => {
  const s = q.value.trim().toLowerCase();
  if (!s) { acl.hidden = true; return; }
  const hits = [];
  for (let i = 0; i < NC && hits.length < 24; i++) {
    if ((CL.zh[i] && CL.zh[i].toLowerCase().includes(s)) || CL.en[i].toLowerCase().includes(s) ||
        (CL.g[i] && CL.g[i].toLowerCase().includes(s)))
      hits.push({ t: "c", i, n: CL.zh[i] || CL.en[i], x: CL.g[i] || "靶点" });
  }
  for (let d = 0; d < ND && hits.length < 40; d++) {
    if ((DR.zh[d] && DR.zh[d].toLowerCase().includes(s)) || DR.en[d].includes(s))
      hits.push({ t: "d", i: d, n: DR.zh[d] || DR.en[d], x: DY[d] || "药" });
  }
  if (!hits.length) { acl.hidden = true; return; }
  acl.innerHTML = hits.map((h, j) => `<li><button data-j="${j}">${S.esc(h.n)}<span>${S.esc(String(h.x))}</span></button></li>`).join("");
  acl.hidden = false;
  acl.querySelectorAll("button").forEach(b => b.onclick = () => {
    const h = hits[+b.dataset.j];
    acl.hidden = true; q.value = "";
    if (h.t === "c") { sel = h.i; selDrug = -1; }
    else {
      selDrug = h.i;
      for (let i = 0; i < NC; i++) if (CL.m[i].includes(h.i)) { sel = i; break; }
    }
    if (!all && selDrug >= 0 && DY[selDrug] > year) setAll();
    focusCell(sel); tab = 0; syncTabs(); render(); draw(); save();
  });
});
document.addEventListener("click", e => { if (!e.target.closest("#find")) acl.hidden = true; });

/* ── 控件 ── */
document.getElementById("se-se").onchange = e => { se = e.target.value; legend(); draw(); save(); };
document.querySelectorAll("#sg-sz button").forEach(b => b.onclick = () => {
  sz = b.dataset.v;
  document.querySelectorAll("#sg-sz button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  update(500); save();
});
document.getElementById("ck-fz").onchange = e => { wantFz = e.target.checked; draw(); save(); };
document.getElementById("ck-wd").onchange = e => { markWd = e.target.checked; draw(); save(); };
document.getElementById("ck-unk").onchange = e => { withUnk = e.target.checked; update(450); save(); };
document.getElementById("z-in").onclick = () => pz.zoom(1.6, W / 2, H / 2);
document.getElementById("z-out").onclick = () => pz.zoom(1 / 1.6, W / 2, H / 2);
document.getElementById("z-re").onclick = () => pz.reset();

function legend() {
  let items;
  if (se === "nat") items = J.nat.filter(n => n.s === 0).slice(0, 7).map(n => [natCol(J.nat.indexOf(n)), n.n])
    .concat([[S.tint(I.mo, .62), "外敌"], [S.tint(I.hui, .3), "没记到靶点"]]);
  else if (se === "atc") items = J.atcn.map((n, i) => [S.tint(ATCINK[i] || I.hui, .95), n]).slice(0, 14);
  else if (se === "ty") items = J.type.map((n, i) => [S.tint(TYINK[i], .95), n]);
  else if (se === "y0") items = [[S.tint(I.dian, .3), "1930 以前"], [S.tint(I.dian, .6), "1970"], [S.tint(I.dian, 1), "2020 以后"]];
  else items = [[I.zhu, "撤过市的药"], [S.tint(I.mo, .5), "还在市面上"]];
  document.getElementById("legend").innerHTML =
    items.map(([c, n]) => `<span><i style="background:${c}"></i>${S.esc(n)}</span>`).join("");
}

/* ── 网址 ── */
function save() {
  S.url.set({
    t: sel >= 0 ? CL.t[sel] : "", d: selDrug >= 0 ? DR.id[selDrug] : "",
    y: all ? "" : year, c: se === "nat" ? "" : se, sz: sz === "n" ? "" : sz,
    fz: wantFz ? "" : 0, wd: markWd ? 1 : "", unk: withUnk ? 1 : "",
  });
}
function load() {
  const o = S.url.get();
  if (o.c) { se = o.c; document.getElementById("se-se").value = se; }
  if (o.sz) { sz = o.sz; document.querySelectorAll("#sg-sz button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.v === sz))); }
  if (o.fz === "0") { wantFz = false; document.getElementById("ck-fz").checked = false; }
  if (o.wd) { markWd = true; document.getElementById("ck-wd").checked = true; }
  if (o.unk === "1") { withUnk = true; document.getElementById("ck-unk").checked = true; }
  if (o.y) { all = false; year = +o.y; lkAll.setAttribute("aria-pressed", "false"); document.getElementById("yr").textContent = year; }
  if (o.t) { const i = CL.t.indexOf(o.t); if (i >= 0) sel = i; }
  if (o.d) { const i = DR.id.indexOf(o.d); if (i >= 0) selDrug = i; }
}

document.getElementById("sub").innerHTML =
  `面积是打中它的药有多少个`;

load(); legend(); syncTabs();
S.ready.then(() => {
  W = cv.clientWidth; H = cv.clientHeight;
  build(); drawAxis(); render();
  if (sel >= 0) setTimeout(() => focusCell(sel), 60);
  /* 结构式晚一点再加载：一兆多，没它地图也能看 */
  const s = document.createElement("script");
  s.src = "assets/d-jiangyu-fz.js";
  s.onload = () => { FZ.init(); fzReady = true; draw(); render(); };
  setTimeout(() => document.head.appendChild(s), 120);
});
})();
