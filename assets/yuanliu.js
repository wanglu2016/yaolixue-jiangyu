"use strict";
/* 【成份】源流：药的家谱。
   横着是年代（古代压扁、近代拉开），竖着分十二条带，一条带一支源流。
   线从爹流到儿女，上游粗、下游细，像水系。 */
(() => {
const Y = window.YL, N = Y.n.length, NB = Y.band.length;
const I = S.INK;
const cv = document.getElementById("map"), stage = document.getElementById("stage");
const pages = document.getElementById("pages");

const KINK = [I.tai, I.qing, I.zhu, I.hui, I.zi, I.jiang, I.dian, I.zhe];  // 植菌动矿染毒合生
const BINK = [I.zhu, I.tai, I.zhe, I.qing, I.zi, I.dian, I.jiang, I.zhe, I.zhu, I.dian, I.tai, I.hui];

let se = "k", names = true, onlyLine = false, sel = -1, tab = 0;
let W = 0, H = 0;
const PAD = { l: 96, r: 30, t: 54, b: 34 };

/* 每条带按它有多少条分高度 */
const BN = new Array(NB).fill(0);
for (let i = 0; i < N; i++) BN[Y.b[i]]++;
const BOFF = [0];
for (let j = 0; j < NB; j++) BOFF.push(BOFF[j] + Math.max(.55, Math.sqrt(BN[j])));
const BTOT = BOFF[NB];

const C = S.fit(cv, (w, h) => { W = w; H = h; draw(); });
W = cv.clientWidth; H = cv.clientHeight;
const tip = S.tip(stage);

/* 带的高度 */
const inner = () => H - PAD.t - PAD.b;
const by0 = j => PAD.t + BOFF[j] / BTOT * inner();
const by1 = j => PAD.t + BOFF[j + 1] / BTOT * inner();
const fx = i => PAD.l + Y.x[i] * (W - PAD.l - PAD.r);
const fy = i => { const a = by0(Y.b[i]), b = by1(Y.b[i]); return a + (b - a) * (.10 + Y.p[i] * .80); };

const pz = S.pz(cv, () => draw(), { min: 1, max: 24, tap: (x, y) => {
  const i = hit(x, y); if (i >= 0) { sel = i; tab = 0; syncTabs(); render(); draw(); save(); }
} });

function hit(sx, sy) {
  const [x, y] = pz.inv(sx, sy);
  let best = -1, bd = (16 / pz.st.k) ** 2;
  for (let i = 0; i < N; i++) {
    const dx = fx(i) - x, dy = fy(i) - y, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/* 祖先与后代 */
function famOf(i) {
  const up = new Set(), dn = new Set();
  const qa = [i];
  while (qa.length) { const a = qa.pop(); for (const p of Y.par[a]) if (!up.has(p)) { up.add(p); qa.push(p); } }
  const qb = [i];
  while (qb.length) { const a = qb.pop(); for (const c of Y.kid[a]) if (!dn.has(c)) { dn.add(c); qb.push(c); } }
  return { up, dn };
}
let fam = null;

const col = i => se === "k" ? S.tint(KINK[Y.k[i]], .95)
  : se === "b" ? S.tint(BINK[Y.b[i] % BINK.length], .9)
  : S.tint(I.dian, .25 + Math.max(0, Math.min(1, (Y.y[i] + 200) / 2300)) * .75);

const rad = i => 2.4 + Math.sqrt(Y.kid[i].length) * 2.3;

function draw() {
  const g = C.g, k = pz.st.k;
  g.setTransform(C.r, 0, 0, C.r, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save(); g.translate(pz.st.x, pz.st.y); g.scale(k, k);

  /* 带 */
  for (let b = 0; b < NB; b++) {
    const y0 = by0(b), y1 = by1(b);
    if (b % 2) { g.fillStyle = S.tint(I.mo, .038); g.fillRect(PAD.l - 20, y0, W - PAD.l - PAD.r + 40, y1 - y0); }
    g.strokeStyle = S.tint(I.mo, .13); g.lineWidth = .6 / k;
    g.beginPath(); g.moveTo(PAD.l - 20, y0); g.lineTo(W - PAD.r + 20, y0); g.stroke();
  }

  /* 连线 */
  for (let i = 0; i < N; i++) {
    for (const p of Y.par[i]) {
      const x1 = fx(p), y1 = fy(p), x2 = fx(i), y2 = fy(i);
      let a = .42, w = 1.25;
      if (fam) {
        const on = (i === sel || p === sel || (fam.up.has(i) && fam.up.has(p)) ||
                    (fam.dn.has(i) && (fam.dn.has(p) || p === sel)) ||
                    (fam.up.has(p) && i === sel) || (fam.dn.has(i) && p === sel));
        if (!on) { if (onlyLine) continue; a = .07; w = .7; } else { a = .92; w = 2.1; }
      }
      g.strokeStyle = S.tint(col(p), Math.min(1, a * 1.5));
      g.lineWidth = w / k;
      g.beginPath();
      g.moveTo(x1, y1);
      const mx = (x1 + x2) / 2;
      g.bezierCurveTo(mx, y1, mx, y2, x2, y2);
      g.stroke();
    }
  }

  /* 点 */
  for (let i = 0; i < N; i++) {
    let a = 1;
    if (fam) {
      const on = i === sel || fam.up.has(i) || fam.dn.has(i);
      if (!on) { if (onlyLine) continue; a = .17; }
    }
    const rr = rad(i) / k;
    g.fillStyle = S.tint(col(i), a);
    g.beginPath(); g.arc(fx(i), fy(i), rr, 0, 6.2832); g.fill();
    if (Y.par[i].length === 0) {           // 源头：画成空心的泉
      g.strokeStyle = S.tint(col(i), a); g.lineWidth = 1.5 / k;
      g.beginPath(); g.arc(fx(i), fy(i), rr + 2.6 / k, 0, 6.2832); g.stroke();
    }
    if (i === sel) {
      g.strokeStyle = I.mo; g.lineWidth = 1.8 / k;
      g.beginPath(); g.arc(fx(i), fy(i), rr + 4.5 / k, 0, 6.2832); g.stroke();
    }
  }
  g.restore();

  /* 带名：钉在左边，不随缩放 */
  g.save();
  g.textAlign = "left"; g.textBaseline = "middle";
  for (let b = 0; b < NB; b++) {
    const y0 = by0(b) * k + pz.st.y, y1 = by1(b) * k + pz.st.y;
    if (y1 < 0 || y0 > H) continue;
    const yc = Math.max(10, Math.min(H - 10, (y0 + y1) / 2));
    const hh = y1 - y0;
    g.fillStyle = S.tint(I.mo, .72);
    g.font = `${Math.min(16, Math.max(11, hh * .3)).toFixed(1)}px ${S.SONG}`;
    g.shadowColor = S.PAPER; g.shadowBlur = 7;
    g.fillText(Y.band[b].n, 10, yc - (hh > 44 ? 8 : 0));
    if (hh > 44) {
      g.font = `10.5px ${S.HEI}`; g.fillStyle = S.tint(I.mo, .42);
      g.fillText(Y.band[b].s, 10, yc + 9);
    }
    g.shadowBlur = 0;
  }
  g.strokeStyle = S.tint(I.mo, .3); g.lineWidth = 1;
  g.beginPath(); g.moveTo(PAD.l - 22, PAD.t - 12); g.lineTo(PAD.l - 22, H - PAD.b + 4); g.stroke();
  g.restore();

  /* 名字 */
  if (names) {
    g.save();
    g.textBaseline = "middle"; g.textAlign = "left";
    const used = [];
    const ord = [...Array(N).keys()].sort((a, b) => (Y.kid[b].length - Y.kid[a].length) || (Y.y[a] - Y.y[b]));
    for (const i of ord) {
      if (fam && !(i === sel || fam.up.has(i) || fam.dn.has(i)) && onlyLine) continue;
      const X = fx(i) * k + pz.st.x, V = fy(i) * k + pz.st.y;
      if (X < -40 || X > W + 40 || V < 0 || V > H) continue;
      const big = fam && (i === sel || fam.up.has(i) || fam.dn.has(i));
      const fs = big ? 13 : Math.min(12.5, Math.max(9.5, 8 + Math.sqrt(Y.kid[i].length) * 2 + k * .5));
      if (!big && fs < 10.2 && k < 2.2 && Y.kid[i].length === 0) continue;
      g.font = `${fs.toFixed(1)}px ${S.SONG}`;
      const w = g.measureText(Y.n[i]).width;
      const px = X + rad(i) + 4, py = V;
      let bad = false;
      for (const u of used) if (px < u[0] + u[2] + 4 && px + w > u[0] - 4 && Math.abs(py - u[1]) < fs * .92) { bad = true; break; }
      if (bad) continue;
      used.push([px, py, w]);
      g.fillStyle = fam ? (big ? I.mo : S.tint(I.mo, .22)) : S.tint(I.mo, .88);
      g.shadowColor = S.PAPER; g.shadowBlur = 5;
      g.fillText(Y.n[i], px, py);
      g.shadowBlur = 0;
    }
    g.restore();
  }

  /* 年代刻度 */
  g.save();
  g.fillStyle = S.tint(I.mo, .5); g.font = "11.5px " + S.HEI;
  g.textAlign = "center"; g.textBaseline = "top";
  g.strokeStyle = S.tint(I.mo, .25); g.lineWidth = 1;
  for (const [y, lab] of [[-3400, "前 3400"], [-500, "前 500"], [1500, "1500"], [1700, "1700"],
                          [1800, "1800"], [1850, "1850"], [1900, "1900"], [1950, "1950"],
                          [1980, "1980"], [2000, "2000"], [2026, "今"]]) {
    const u = xs(y);
    const X = (PAD.l + u * (W - PAD.l - PAD.r)) * k + pz.st.x;
    if (X < PAD.l - 18 || X > W - 10) continue;
    g.beginPath(); g.moveTo(X, PAD.t - 10); g.lineTo(X, H - PAD.b + 4); g.stroke();
    g.fillText(lab, X, H - PAD.b + 7);
  }
  g.restore();
}
function xs(y) {
  const pts = [[-3500, 0], [-500, .05], [1000, .09], [1500, .13], [1700, .19],
               [1800, .26], [1850, .34], [1900, .45], [1950, .62], [1980, .76],
               [2000, .86], [2026, 1]];
  if (y <= pts[0][0]) return 0;
  for (let j = 0; j < pts.length - 1; j++) {
    const [a, u] = pts[j], [b, v] = pts[j + 1];
    if (y <= b) return u + (v - u) * (y - a) / (b - a);
  }
  return 1;
}

cv.addEventListener("pointermove", e => {
  if (cv.classList.contains("drag")) { tip.hide(); return; }
  const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  const i = hit(x, y);
  cv.classList.toggle("on", i >= 0);
  if (i < 0) { tip.hide(); return; }
  tip.show(x, y, `<b>${S.esc(Y.n[i])}</b><s>${Y.y[i] < 0 ? "前 " + (-Y.y[i]) : Y.y[i]} 年${Y.who[i] ? "　" + S.esc(Y.who[i]) : ""}</s>` +
    `<s>${S.esc(Y.kind[Y.k[i]])}${Y.kid[i].length ? "　后来从它分出 " + Y.kid[i].length + " 样" : ""}</s>`);
});
cv.addEventListener("pointerleave", () => tip.hide());

/* ── 右栏 ── */
function one() {
  if (sel < 0) return `<h2>还没选<small>点图上任一个点</small></h2>
    <p>这张图上的每一个点，是一样东西：一株植物、一团霉、一种染料，或者由它们变出来的一个药。
    线从爹流到儿女。空心的圈是源头——它不是从别的药来的。</p>
    <p>十二条带，十二支源流。横轴是年代：公元前压得很扁，近两百年拉得很开，因为事情都挤在那里。</p>`;
  const i = sel;
  const f = fam || famOf(i);
  let h = `<h2>${S.esc(Y.n[i])}<small>${S.esc(Y.en[i] || "")}</small></h2>`;
  h += `<p>${Y.y[i] < 0 ? "公元前 " + (-Y.y[i]) : Y.y[i] + " 年"}${Y.who[i] ? "　" + S.esc(Y.who[i]) : ""}
    <span class="chip" style="margin-left:8px">${S.esc(Y.kind[Y.k[i]])}</span>
    <span class="chip">${S.esc(Y.band[Y.b[i]].n)}</span></p>`;
  h += `<p>${S.esc(Y.t[i])}</p>`;
  if (Y.par[i].length) {
    h += `<div class="sec">从谁来</div><ul class="rows two">` + Y.par[i].map(p =>
      `<li><button data-i="${p}"><span class="n">${S.esc(Y.n[p])}</span><span class="v">${Y.y[p] < 0 ? "前" + (-Y.y[p]) : Y.y[p]}</span></button></li>`).join("") + `</ul>`;
  } else {
    h += `<p class="note">这是一个源头。</p>`;
  }
  if (Y.kid[i].length) {
    h += `<div class="sec">从它来<small>${Y.kid[i].length} 样</small></div><ul class="rows two">` +
      Y.kid[i].slice().sort((a, b) => Y.y[a] - Y.y[b]).map(c =>
      `<li><button data-i="${c}"><span class="n">${S.esc(Y.n[c])}</span><span class="v">${Y.y[c] < 0 ? "前" + (-Y.y[c]) : Y.y[c]}</span></button></li>`).join("") + `</ul>`;
  }
  const up = [...f.up].sort((a, b) => Y.y[a] - Y.y[b]);
  if (up.length > Y.par[i].length) {
    h += `<div class="sec">一路上溯<small>${up.length} 代</small></div><p>` +
      up.map(p => `<a href="#" data-i="${p}">${S.esc(Y.n[p])}</a>`).join(" → ") + ` → <b>${S.esc(Y.n[i])}</b></p>`;
  }
  if (f.dn.size) {
    h += `<div class="sec">往下一共牵出<small>${f.dn.size} 样</small></div>
      <p class="note">${[...f.dn].sort((a, b) => Y.y[a] - Y.y[b]).map(c => S.esc(Y.n[c])).join("、")}</p>`;
  }
  return h;
}

function bandsTab() {
  const rows = Y.band.map((b, j) => {
    const mem = [];
    for (let i = 0; i < N; i++) if (Y.b[i] === j) mem.push(i);
    return { j, n: b.n, s: b.s, c: mem.length, y0: Math.min(...mem.map(i => Y.y[i])) };
  });
  const mx = Math.max(...rows.map(r => r.c));
  return `<div class="sec">十二支<small>各有多少条</small></div><ul class="rows">` + rows.map(r =>
    `<li><div class="r"><span class="n"><i style="background:${S.tint(BINK[r.j % BINK.length], .9)}"></i>${S.esc(r.n)}</span>
    <span class="v">${r.c}</span><span class="b"><s style="width:${(r.c / mx * 100).toFixed(0)}%;background:${S.tint(BINK[r.j % BINK.length], .9)}"></s></span></div></li>`).join("")
    + `</ul>` +
    `<div class="sec">各是从什么东西来的</div><ul class="rows">` +
    Y.kind.map((n, j) => {
      let c = 0; for (let i = 0; i < N; i++) if (Y.k[i] === j) c++;
      return { n, j, c };
    }).sort((a, b) => b.c - a.c).map(r =>
      `<li><div class="r"><span class="n"><i style="background:${S.tint(KINK[r.j], .95)}"></i>${S.esc(r.n)}</span>
      <span class="v">${r.c}</span><span class="b"><s style="width:${(r.c / N * 260).toFixed(0)}%;background:${S.tint(KINK[r.j], .95)}"></s></span></div></li>`).join("")
    + `</ul>` +
    `<div class="sec">最能生的</div><ul class="rows two">` +
    [...Array(N).keys()].sort((a, b) => Y.kid[b].length - Y.kid[a].length).slice(0, 12).map(i =>
      `<li><button data-i="${i}"><span class="n">${S.esc(Y.n[i])}</span><span class="v">分出 ${Y.kid[i].length} 样</span></button></li>`).join("")
    + `</ul>`;
}

function help() {
  return `<div class="sec">这一页是什么</div>
  <p>说明书的【成份】一栏，只写这一个药是什么做的。这一页问的是另一个问题：
  这个分子，当初是从哪里来的。</p>
  <p>答案常常不体面。磺胺来自做衣服的染料，化疗来自一战的糜烂性毒气，
  降压药卡托普利来自巴西蝮蛇的毒液，减肥药来自一种几个月才吃一顿的蜥蜴的唾液，
  他汀来自一个日本人查过的六千多株霉菌。</p>
  <p>十二条带，十二支源流，一条带里的东西大体同源。线从爹流到儿女，粗细按它生出了多少后代。
  空心的圈是源头。点一个，它的上游和下游会亮起来；勾上「只看选中的那一支」，别的全都隐去。</p>
  <div class="sec">怎么读</div>
  <p>横轴是年代，公元前压得很扁，近两百年拉得很开。看上去前面几千年几乎空着，这不是错觉：
  在 1800 年以前，人类手里真正管用的药不超过十样。</p>
  <div class="jing"><b>这一份是手写的。</b>三百四十多条，查过关键年份和人物，但一定有错，也一定有偏心——
  漏掉的比收进来的多得多，尤其是非西方传统里的药。
  发现错了，欢迎直接改 <code>data/yuanliu/</code> 里的那一行，提 PR，或者开 issue。</div>
  <p class="note">「承」那一栏填的是「从谁来」，意思有宽有窄：有的是化学上的直接改造（海洛因从吗啡来），
  有的是思路上的承接（卡托普利从蛇毒肽来），有的只是用了同一个办法。这是一张思想的谱系，不是分子的谱系。</p>`;
}

function syncSu() {
  const b = document.getElementById("ck-su");
  const lab = b.closest("label");
  b.disabled = sel < 0;
  if (lab) lab.title = sel < 0 ? "先点一个点，才有「那一支」可看" : "";
}
function render() {
  syncSu();
  pages.innerHTML = tab === 0 ? one() : tab === 1 ? bandsTab() : help();
  pages.querySelectorAll("[data-i]").forEach(b => b.onclick = e => {
    e.preventDefault(); sel = +b.dataset.i; fam = famOf(sel); tab = 0; syncTabs(); render(); draw(); save();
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
  for (let i = 0; i < N && hits.length < 30; i++)
    if (Y.n[i].toLowerCase().includes(s) || (Y.en[i] || "").toLowerCase().includes(s) ||
        (Y.who[i] || "").includes(s)) hits.push(i);
  if (!hits.length) { acl.hidden = true; return; }
  acl.innerHTML = hits.map(i => `<li><button data-i="${i}">${S.esc(Y.n[i])}<span>${Y.y[i] < 0 ? "前" + (-Y.y[i]) : Y.y[i]}</span></button></li>`).join("");
  acl.hidden = false;
  acl.querySelectorAll("button").forEach(b => b.onclick = () => {
    acl.hidden = true; q.value = ""; sel = +b.dataset.i; fam = famOf(sel);
    pz.to(fx(sel), fy(sel), Math.max(pz.st.k, 2.4));
    tab = 0; syncTabs(); render(); draw(); save();
  });
});
document.addEventListener("click", e => { if (!e.target.closest("#find")) acl.hidden = true; });

document.getElementById("se-se").onchange = e => { se = e.target.value; legend(); draw(); save(); };
document.getElementById("ck-nm").onchange = e => { names = e.target.checked; draw(); save(); };
document.getElementById("ck-su").onchange = e => { onlyLine = e.target.checked; draw(); save(); };
document.getElementById("z-in").onclick = () => pz.zoom(1.5, W / 2, H / 2);
document.getElementById("z-out").onclick = () => pz.zoom(1 / 1.5, W / 2, H / 2);
document.getElementById("z-re").onclick = () => { pz.reset(); };

function legend() {
  const it = se === "k" ? Y.kind.map((n, j) => [S.tint(KINK[j], .95), n])
    : se === "b" ? Y.band.map((b, j) => [S.tint(BINK[j % BINK.length], .9), b.n])
    : [[S.tint(I.dian, .3), "古代"], [S.tint(I.dian, .62), "十九世纪"], [S.tint(I.dian, 1), "今天"]];
  document.getElementById("legend").innerHTML =
    it.map(([c, n]) => `<span><i style="background:${c}"></i>${S.esc(n)}</span>`).join("");
}

function save() {
  S.url.set({ i: sel >= 0 ? Y.n[sel] : "", c: se === "k" ? "" : se,
    nm: names ? "" : 0, su: onlyLine ? 1 : "" });
}
function load() {
  const o = S.url.get();
  if (o.c) { se = o.c; document.getElementById("se-se").value = se; }
  if (o.nm === "0") { names = false; document.getElementById("ck-nm").checked = false; }
  if (o.su) { onlyLine = true; document.getElementById("ck-su").checked = true; }
  if (o.i) { const i = Y.n.indexOf(o.i); if (i >= 0) { sel = i; fam = famOf(i); } }
}

document.getElementById("sub").innerHTML =
  `<b>${N}</b> 样东西，<b>${Y.par.reduce((a, p) => a + p.length, 0)}</b> 条承接。空心的圈是源头。`;
load(); legend(); syncTabs(); render();
S.ready.then(() => { W = cv.clientWidth; H = cv.clientHeight; draw(); });
})();
