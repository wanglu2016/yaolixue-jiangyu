"use strict";
/* 【不良反应】脱靶
   一个药的全部已知结合对象，按强弱排开。给一个游离浓度 C，
   每个靶被占的比例就是 C/(C+Kd)，Kd = 10^(−pChEMBL) 摩尔。
   浓度一抬，右边那些本来够不着的靶一个个亮起来——那就是副作用的来处。 */
(() => {
const T = window.TB, D = T.d, ND = D.en.length, NT = T.tn.length;
const I = S.INK;
const cv = document.getElementById("map"), stage = document.getElementById("stage");
const ax = document.getElementById("axis"), pages = document.getElementById("pages");

const CINK = [I.zhe, I.dian, I.qing, I.tai, I.zi, I.jiang, I.hui, I.zhu, I.dan];

let sel = 0, conc = 1.3, byClass = false, markM = true, rel = false, tab = 0;
let playing = false, pt0 = 0;

/* 默认挑一个有名的 */
(() => {
  for (const want of ["fluoxetine", "chlorpromazine", "imatinib"]) {
    const i = D.en.indexOf(want);
    if (i >= 0) { sel = i; break; }
  }
})();

let W = 0, H = 0;
const PAD = { l: 14, r: 14, t: 126, b: 30 };
const C = S.fit(cv, (w, h) => { W = w; H = h; draw(); });
W = cv.clientWidth; H = cv.clientHeight;
const AC = S.fit(ax, () => drawAxis());
const tip = S.tip(stage);

/* nmol/L */
const cnm = () => {
  const base = 10 ** conc;
  return rel ? base * kd(sel, 0) : base;
};
const kd = (d, j) => 10 ** (9 - D.p[d][j]);        // nmol/L
const occ = (d, j, c) => c / (c + kd(d, j));

/* 当前药的顺序 */
function order(d) {
  const n = D.t[d].length;
  const ix = [...Array(n).keys()];
  if (byClass) ix.sort((a, b) => (T.tc[D.t[d][a]] - T.tc[D.t[d][b]]) || (D.p[d][b] - D.p[d][a]));
  return ix;
}

const pz = S.pz(cv, () => draw(), { min: 1, max: 14, tap: (x, y) => {
  const j = hit(x, y); if (j >= 0) { hilite = j; render(); draw(); }
} });
let hilite = -1;

let cellBox = [];
function hit(sx, sy) {
  for (const b of cellBox) if (sx >= b[0] && sx <= b[0] + b[2] && sy >= b[1] && sy <= b[1] + b[3]) return b[4];
  return -1;
}

function draw() {
  const g = C.g, k = pz.st.k;
  g.setTransform(C.r, 0, 0, C.r, 0, 0);
  g.clearRect(0, 0, W, H);
  cellBox = [];
  const d = sel, ix = order(d), n = ix.length;
  const c = cnm();
  const narrow = W < 700;

  /* 排成网格：一个靶一个小格，格子里的填充高度就是占领率 */
  const availW = W - PAD.l - PAD.r, availH = H - PAD.t - PAD.b;
  let cols = Math.max(2, Math.round(Math.sqrt(n * availW / Math.max(1, availH)) * (narrow ? .62 : .82)));
  cols = Math.min(cols, n);
  const rows = Math.ceil(n / cols);
  const cw = availW / cols, chh = availH / rows;
  const pad = Math.min(2.2, cw * .08);
  const bw = cw - pad, bh = chh - pad;

  g.save();
  g.translate(pz.st.x, pz.st.y); g.scale(k, k);
  for (let q = 0; q < n; q++) {
    const j = ix[q];
    const t = D.t[d][j];
    const x = PAD.l + (q % cols) * cw, y = PAD.t + Math.floor(q / cols) * chh;
    const o = occ(d, j, c);
    const col = CINK[T.tc[t]] || I.hui;
    /* 空格：画出边界，水位才看得出来 */
    g.fillStyle = S.tint(col, .10);
    g.fillRect(x, y, bw, bh);
    g.strokeStyle = S.tint(col, .34); g.lineWidth = .8 / k;
    g.strokeRect(x + .4 / k, y + .4 / k, bw - .8 / k, bh - .8 / k);
    /* 填到占领率 */
    if (o > .004) {
      g.fillStyle = S.tint(col, .22 + o * .78);
      g.fillRect(x, y + bh * (1 - o), bw, bh * o);
    }
    if (markM && D.m[d][j]) {
      g.strokeStyle = I.mo; g.lineWidth = 1.5 / k;
      g.strokeRect(x + .8 / k, y + .8 / k, bw - 1.6 / k, bh - 1.6 / k);
    }
    if (j === hilite) {
      g.strokeStyle = I.zhu; g.lineWidth = 2.2 / k;
      g.strokeRect(x - 1 / k, y - 1 / k, bw + 2 / k, bh + 2 / k);
    }
    cellBox.push([x * k + pz.st.x, y * k + pz.st.y, bw * k, bh * k, j]);
    /* 够大就写名字 */
    if (bw * k > 54 && bh * k > 15) {
      g.save();
      g.beginPath(); g.rect(x, y, bw, bh); g.clip();
      g.fillStyle = o > .55 ? S.PAPER : I.mo;
      const fs = Math.min(13, Math.max(8.5, bh * .34)) / k;
      g.font = `${(fs * k).toFixed(1)}px ${S.SONG}`;
      g.save(); g.scale(1 / k, 1 / k);
      g.textAlign = "left"; g.textBaseline = "top";
      g.fillText(T.tn[t], (x + 3 / k) * k, (y + 2.5 / k) * k);
      if (bh * k > 30) {
        g.font = `${(fs * k * .82).toFixed(1)}px ${S.HEI}`;
        g.fillStyle = o > .55 ? "#e8e2d4" : S.tint(I.mo, .55);
        g.fillText(fmtKd(kd(d, j)), (x + 3 / k) * k, (y + 2.5 / k) * k + fs * k * 1.25);
      }
      g.restore(); g.restore();
    }
  }
  g.restore();

  /* 顶上的话 */
  const hits = ix.filter(j => occ(d, j, c) >= .5).length;
  const h9 = ix.filter(j => occ(d, j, c) >= .9).length;
  g.fillStyle = I.mo; g.textAlign = "right"; g.textBaseline = "top";
  if (narrow) {
    g.font = `13.5px ${S.HEI}`;
    g.fillText(`${hits} / ${n} 个靶被占住一半以上`, W - PAD.r, PAD.t - 24);
  } else {
    g.font = `19px ${S.SONG}`;
    g.fillText(`${D.zh[d] || D.en[d]}：占住一半以上的靶 ${hits} / ${n}`, W - PAD.r, PAD.t - 56);
    g.font = `12.5px ${S.HEI}`; g.fillStyle = S.tint(I.mo, .6);
    g.fillText(`占到九成以上的 ${h9} 个　·　此刻游离浓度 ${fmtC(c)}`, W - PAD.r, PAD.t - 30);
  }
}

function fmtKd(v) {
  return v < 1 ? S.sig(v * 1000, 2) + " pM" : v < 1000 ? S.sig(v, 2) + " nM"
    : v < 1e6 ? S.sig(v / 1000, 2) + " µM" : S.sig(v / 1e6, 2) + " mM";
}
function fmtC(v) {
  return fmtKd(v);
}

/* ── 底下的曲线：浓度 → 占住多少个靶 ── */
function drawAxis() {
  const g = AC.g, w = ax.clientWidth, h = ax.clientHeight;
  g.setTransform(AC.r, 0, 0, AC.r, 0, 0);
  g.clearRect(0, 0, w, h);
  const nar = w < 620;
  const P = { l: 36, r: nar ? 12 : 112, t: 8, b: 17 };
  const d = sel, n = D.t[d].length;
  const LO = -1, HI = 5;
  const f = u => {
    const c = 10 ** (LO + u * (HI - LO)) * (rel ? kd(d, 0) : 1);
    let k = 0;
    for (let j = 0; j < n; j++) if (occ(d, j, c) >= .5) k++;
    return k / n;
  };
  g.strokeStyle = S.tint(I.mo, .5); g.lineWidth = 1;
  g.beginPath(); g.moveTo(P.l, P.t); g.lineTo(P.l, h - P.b); g.lineTo(w - P.r, h - P.b); g.stroke();
  /* 面积 */
  g.beginPath();
  g.moveTo(P.l, h - P.b);
  for (let i = 0; i <= 300; i++) {
    const u = i / 300;
    g.lineTo(P.l + u * (w - P.l - P.r), h - P.b - f(u) * (h - P.t - P.b));
  }
  g.lineTo(w - P.r, h - P.b); g.closePath();
  g.fillStyle = S.tint(I.zhu, .16); g.fill();
  g.strokeStyle = I.mo; g.lineWidth = 1.6;
  g.beginPath();
  for (let i = 0; i <= 300; i++) {
    const u = i / 300, x = P.l + u * (w - P.l - P.r), y = h - P.b - f(u) * (h - P.t - P.b);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
  /* 当前 */
  const u0 = (conc - LO) / (HI - LO);
  const x0 = P.l + u0 * (w - P.l - P.r);
  g.strokeStyle = I.zhu; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x0, P.t - 3); g.lineTo(x0, h - P.b); g.stroke();
  g.fillStyle = I.zhu; g.beginPath(); g.arc(x0, h - P.b - f(u0) * (h - P.t - P.b), 3.6, 0, 6.2832); g.fill();
  /* 刻度 */
  g.fillStyle = S.tint(I.mo, .6); g.font = "11px " + S.HEI;
  g.textAlign = "center"; g.textBaseline = "top";
  for (let e = LO; e <= HI; e++) {
    if (nar && (e - LO) % 2) continue;
    const u = (e - LO) / (HI - LO);
    const v = 10 ** e * (rel ? kd(d, 0) : 1);
    g.fillText(rel ? (e === 0 ? "主靶 Kd" : "×" + S.sig(10 ** e, 2)) : fmtKd(v), P.l + u * (w - P.l - P.r), h - P.b + 3);
  }
  g.textAlign = "right"; g.textBaseline = "middle";
  g.fillText("全部", P.l - 5, P.t + 2); g.fillText("0", P.l - 5, h - P.b);
  if (!nar) {
    g.textAlign = "left"; g.textBaseline = "top";
    g.fillStyle = I.mo; g.font = "12.5px " + S.SONG;
    g.fillText("浓度一抬，", w - P.r + 8, P.t + 1);
    g.fillText("占住的靶就多", w - P.r + 8, P.t + 17);
    g.font = "11.5px " + S.HEI; g.fillStyle = S.tint(I.mo, .6);
    g.fillText("拖这条线", w - P.r + 8, P.t + 36);
  }
}
let axDrag = false;
function axSet(clientX) {
  const b = ax.getBoundingClientRect();
  const P = { l: 36, r: b.width < 620 ? 12 : 112 };
  const u = (clientX - b.left - P.l) / (b.width - P.l - P.r);
  conc = Math.max(-1, Math.min(5, -1 + u * 6));
  document.getElementById("in-c").value = conc;
  lab(); draw(); drawAxis(); render(); save();
}
ax.addEventListener("pointerdown", e => { axDrag = true; ax.setPointerCapture(e.pointerId); axSet(e.clientX); });
ax.addEventListener("pointermove", e => { if (axDrag) axSet(e.clientX); });
ax.addEventListener("pointerup", () => { axDrag = false; });
ax.addEventListener("pointercancel", () => { axDrag = false; });

/* ── 悬停 ── */
cv.addEventListener("pointermove", e => {
  const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  const j = hit(x, y);
  cv.classList.toggle("on", j >= 0);
  if (j < 0) { tip.hide(); return; }
  const t = D.t[sel][j], o = occ(sel, j, cnm());
  tip.show(x, y, `<b>${S.esc(T.tn[t])}</b>${T.tg[t] ? `<s>${S.esc(T.tg[t])}</s>` : ""}` +
    `<s>Kd ${fmtKd(kd(sel, j))}　pChEMBL ${D.p[sel][j]}（${D.n[sel][j]} 条记录）</s>` +
    `<s>此刻占领 ${(o * 100).toFixed(o < 1 ? 1 : 0)}%${D.m[sel][j] ? "　· 作用机制靶" : ""}</s>`);
});
cv.addEventListener("pointerleave", () => tip.hide());

/* ── 右栏 ── */
function card() {
  const d = sel, n = D.t[d].length, c = cnm();
  const ix = order(d);
  const on = ix.filter(j => occ(d, j, c) >= .5);
  let h = `<h2>${S.esc(D.zh[d] || D.en[d])}<small>${S.esc(D.en[d])}${D.y[d] ? " · " + D.y[d] : ""}</small></h2>`;
  const g1 = D.p[d][0], g2 = D.p[d][1];
  h += `<div class="kv">
    <div>已知会结合的人体蛋白<b>${n}<small> 个</small></b></div>
    <div>最强的那个<b>${fmtKd(kd(d, 0))}</b></div>
    <div>此刻占住一半以上<b>${on.length}<small> 个</small></b></div>
    <div>主靶比第二名强<b>${g2 != null ? S.sig(10 ** (g1 - g2), 2) + "<small> 倍</small>" : "—"}</b></div>
  </div>`;
  h += `<p class="note">现在的游离浓度是 <b>${fmtC(c)}</b>。真实的治疗浓度因药而异，这里不替任何药设定，
    请自己拖滑块看。</p>`;
  h += `<div class="sec">被占住的<small>占领率从高到低</small></div><ul class="rows">`;
  const sorted = [...Array(n).keys()].sort((a, b) => D.p[d][b] - D.p[d][a]).slice(0, 40);
  h += sorted.map(j => {
    const t = D.t[d][j], o = occ(d, j, c);
    return `<li><button data-j="${j}"><span class="n"><i style="background:${S.tint(CINK[T.tc[t]] || I.hui, .9)}"></i>${D.m[d][j] ? "<b>" : ""}${S.esc(T.tn[t])}${D.m[d][j] ? "</b>" : ""}</span>` +
      `<span class="v">${(o * 100).toFixed(o < 10 ? 1 : 0)}%</span>` +
      `<span class="b"><s style="width:${(o * 100).toFixed(1)}%;background:${S.tint(CINK[T.tc[t]] || I.hui, .9)}"></s></span></button></li>`;
  }).join("");
  h += `</ul>`;
  if (n > 40) h += `<p class="note">只列了结合最强的 40 个，其余 ${n - 40} 个在图上。</p>`;
  return h;
}

function board() {
  const sel2 = [];
  for (let d = 0; d < ND; d++) if (D.p[d].length > 1) sel2.push(d);
  const gap = d => D.p[d][0] - D.p[d][1];
  const strong = d => D.p[d].filter(p => p >= 7).length;
  const row = (title, ix, fmt) => `<div class="sec">${title}</div><ul class="rows two">` +
    ix.map(d => `<li><button data-d="${d}"><span class="n">${S.esc(D.zh[d] || D.en[d])}</span><span class="v">${fmt(d)}</span></button></li>`).join("") + `</ul>`;
  const byN = [...Array(ND).keys()].sort((a, b) => D.t[b].length - D.t[a].length).slice(0, 12);
  const byS = sel2.slice().sort((a, b) => gap(b) - gap(a)).slice(0, 12);
  const byStrong = [...Array(ND).keys()].sort((a, b) => strong(b) - strong(a)).slice(0, 12);
  return row("碰的东西最多", byN, d => D.t[d].length + " 个")
    + row("最挑剔<small>主靶比第二名强多少</small>", byS, d => S.sig(10 ** gap(d), 2) + " 倍")
    + row("强结合最多<small>Kd 在 100 nM 以内的靶</small>", byStrong, d => strong(d) + " 个")
    + `<p class="note">「碰的东西多」不等于「脏」。被研究得多的药，自然被测过的靶也多：
      抗肿瘤的激酶抑制剂几乎都被拿去筛过全套激酶组，所以名单特别长；
      一个 1950 年代的老药可能只有三五条记录，不是因为它干净，是因为没人测过。</p>`;
}

function help() {
  return `<div class="sec">这一页在说什么</div>
  <p>说明书上的【不良反应】是一串症状。症状从哪里来？多数时候，是这个药在它该打的靶之外，
  还碰到了别的蛋白。</p>
  <p>图上一个方格是一个它会结合的人体蛋白，格子里的水位就是<b>占领率</b>：
  <span class="num">占领 = C ÷ (C + Kd)</span>。黑框标出的是它的<b>作用机制靶</b>——说明书上写的那个。</p>
  <p>把上面的浓度滑块往右拖。一开始只有最强的那几个被占住；浓度一高，后面的格子一个个涨上来。
  那些涨上来的，就是副作用的物质基础。抗组胺药让人困，是因为它在脑子里也碰 H1；
  氯丙嗪让人口干、体位性低血压、月经停了，是因为它同时碰 M 受体、α1 受体和 D2。</p>
  <div class="sec">怎么读下面那条曲线</div>
  <p>横轴是浓度，纵轴是「被占住一半以上的靶占全部的几成」。曲线越陡越靠右，这个药越挑剔；
  越早爬起来、越平缓，它碰的东西越杂。切换成「按主靶折算」，横轴就变成「主靶 Kd 的多少倍」，
  不同的药可以直接比。</p>
  <div class="jing"><b>要当心的地方。</b>
  这里的数字是体外实验测出来的结合强度，不是体内的事实。<br>
  一个靶被占住，不等于就有后果：有的占了没反应，有的占一成就够了。<br>
  名单的长短首先反映<b>有没有人去测</b>。新药、尤其是激酶抑制剂，被成套地筛过，名单长；
  老药没人测，名单短。<b>不能拿名单长短当「脏不脏」的证据。</b><br>
  这里用的浓度是游离浓度，而血里大部分药是被蛋白结合着的。</div>
  <div class="sec">数据</div>
  <p class="note">ChEMBL 的活性数据，取人的靶点、结合或功能试验、有 pChEMBL 值的记录，
  同一对药—靶的多条记录取中位数。收录了 ${S.n0(ND)} 个上市药、${S.n0(NT)} 个蛋白、
  共 ${S.n0(D.t.reduce((a, x) => a + x.length, 0))} 对。</p>`;
}

function render() {
  pages.innerHTML = tab === 0 ? card() : tab === 1 ? board() : help();
  pages.querySelectorAll("button[data-j]").forEach(b => b.onclick = () => { hilite = +b.dataset.j; draw(); });
  pages.querySelectorAll("button[data-d]").forEach(b => b.onclick = () => {
    sel = +b.dataset.d; hilite = -1; tab = 0; syncTabs(); render(); draw(); drawAxis(); save();
  });
}
function syncTabs() {
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute("aria-selected", String(+b.dataset.t === tab)));
}
document.querySelectorAll('#tabs button').forEach(b =>
  b.onclick = () => { tab = +b.dataset.t; syncTabs(); render(); });

/* 搜索 */
const q = document.getElementById("q"), acl = document.getElementById("ac");
q.addEventListener("input", () => {
  const s = q.value.trim().toLowerCase();
  if (!s) { acl.hidden = true; return; }
  const hits = [];
  for (let d = 0; d < ND && hits.length < 36; d++)
    if ((D.zh[d] && D.zh[d].includes(s)) || D.en[d].includes(s)) hits.push(d);
  if (!hits.length) { acl.hidden = true; return; }
  acl.innerHTML = hits.map(d => `<li><button data-d="${d}">${S.esc(D.zh[d] || D.en[d])}<span>${D.t[d].length} 个靶</span></button></li>`).join("");
  acl.hidden = false;
  acl.querySelectorAll("button").forEach(b => b.onclick = () => {
    acl.hidden = true; q.value = ""; sel = +b.dataset.d; hilite = -1;
    pz.reset(); tab = 0; syncTabs(); render(); draw(); drawAxis(); save();
  });
});
document.addEventListener("click", e => { if (!e.target.closest("#find")) acl.hidden = true; });

/* 控件 */
const inC = document.getElementById("in-c"), lbC = document.getElementById("lb-c");
function lab() { lbC.textContent = rel ? "×" + S.sig(10 ** conc, 2) + " 主靶Kd" : fmtC(10 ** conc); }
inC.oninput = () => { conc = +inC.value; lab(); draw(); drawAxis(); render(); save(); };
document.querySelectorAll("#sg-x button").forEach(b => b.onclick = () => {
  byClass = b.dataset.v === "c";
  document.querySelectorAll("#sg-x button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
  draw(); save();
});
document.getElementById("ck-mk").onchange = e => { markM = e.target.checked; draw(); save(); };
const lkR = document.getElementById("lk-rel");
lkR.onclick = () => { rel = !rel; lkR.setAttribute("aria-pressed", String(rel)); lab(); draw(); drawAxis(); render(); save(); };
lkR.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lkR.click(); } };
document.getElementById("z-in").onclick = () => pz.zoom(1.5, W / 2, H / 2);
document.getElementById("z-out").onclick = () => pz.zoom(1 / 1.5, W / 2, H / 2);
document.getElementById("z-re").onclick = () => pz.reset();
document.getElementById("play").onclick = e => {
  playing = !playing; e.currentTarget.setAttribute("aria-pressed", String(playing));
  if (playing) { pt0 = performance.now(); conc = -1; step(); }
};
function step() {
  if (!playing) return;
  const t = (performance.now() - pt0) / 9000;
  conc = -1 + Math.min(1, t) * 6;
  inC.value = conc; lab(); draw(); drawAxis();
  if (t >= 1) { playing = false; document.getElementById("play").setAttribute("aria-pressed", "false"); render(); return; }
  requestAnimationFrame(step);
}

document.getElementById("legend").innerHTML =
  T.cls.map((n, i) => `<span><i style="background:${S.tint(CINK[i], .85)}"></i>${S.esc(n)}</span>`).join("") +
  `<span><i style="background:transparent;box-shadow:inset 0 0 0 1.5px ${I.mo}"></i>作用机制靶</span>`;

function save() {
  S.url.set({ d: D.id[sel], c: conc.toFixed(2), x: byClass ? "c" : "", mk: markM ? "" : 0, rel: rel ? 1 : "" });
}
function load() {
  const o = S.url.get();
  if (o.d) { const i = D.id.indexOf(o.d); if (i >= 0) sel = i; }
  if (o.c) { conc = +o.c; inC.value = conc; }
  if (o.x === "c") { byClass = true; document.querySelectorAll("#sg-x button").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.v === "c"))); }
  if (o.mk === "0") { markM = false; document.getElementById("ck-mk").checked = false; }
  if (o.rel) { rel = true; lkR.setAttribute("aria-pressed", "true"); }
}

document.getElementById("sub").innerHTML =
  `没有一个药只打一个靶。方格是它会结合的蛋白，水位是被占的比例。`;
load(); lab(); syncTabs(); render();
S.ready.then(() => { W = cv.clientWidth; H = cv.clientHeight; draw(); drawAxis(); });
})();
