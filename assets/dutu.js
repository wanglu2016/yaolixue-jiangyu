"use strict";
/* 【注意事项】读图：从数据里算出来的几件事。
   每条一张小图，图下一段话。数字全部由 d-dutu.js 带来，不写死。 */
(() => {
const D = window.DT, I = S.INK;
const n0 = S.n0, sig = S.sig;
const P = { l: 46, r: 14, t: 12, b: 26 };

function frame(g, w, h, xt, yt, xl, yl) {
  g.strokeStyle = S.tint(I.mo, .5); g.lineWidth = 1;
  g.beginPath(); g.moveTo(P.l, P.t); g.lineTo(P.l, h - P.b); g.lineTo(w - P.r, h - P.b); g.stroke();
  g.font = "11px " + S.HEI; g.textAlign = "center"; g.textBaseline = "top";
  for (const [u, lab] of xt) {
    const x = P.l + u * (w - P.l - P.r);
    g.strokeStyle = S.tint(I.mo, .1); g.beginPath(); g.moveTo(x, P.t); g.lineTo(x, h - P.b); g.stroke();
    g.fillStyle = S.tint(I.mo, .62); g.fillText(lab, x, h - P.b + 4);
  }
  g.textAlign = "right"; g.textBaseline = "middle";
  for (const [u, lab] of yt) {
    const y = h - P.b - u * (h - P.t - P.b);
    g.strokeStyle = S.tint(I.mo, .1); g.beginPath(); g.moveTo(P.l, y); g.lineTo(w - P.r, y); g.stroke();
    g.fillStyle = S.tint(I.mo, .62); g.fillText(lab, P.l - 5, y);
  }
  if (xl) { g.textAlign = "center"; g.textBaseline = "bottom"; g.fillStyle = S.tint(I.mo, .7); g.fillText(xl, (P.l + w - P.r) / 2, h - 1); }
  if (yl) { g.save(); g.translate(10, (P.t + h - P.b) / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.textBaseline = "top"; g.fillStyle = S.tint(I.mo, .7); g.fillText(yl, 0, 0); g.restore(); }
}
const PX = (w, u) => P.l + u * (w - P.l - P.r);
const PY = (h, v) => h - P.b - v * (h - P.t - P.b);
function bars(g, w, h, data, max, col, lab) {
  const n = data.length, bw = (w - P.l - P.r) / n;
  for (let i = 0; i < n; i++) {
    const v = data[i][1] / max;
    g.fillStyle = typeof col === "function" ? col(i, data[i]) : col;
    g.fillRect(P.l + i * bw, PY(h, v), Math.max(.8, bw - .4), v * (h - P.t - P.b));
  }
}
function poly(g, w, h, pts, col, lw, dash) {
  g.strokeStyle = col; g.lineWidth = lw || 2; g.lineJoin = "round";
  if (dash) g.setLineDash(dash);
  g.beginPath();
  pts.forEach(([u, v], i) => i ? g.lineTo(PX(w, u), PY(h, v)) : g.moveTo(PX(w, u), PY(h, v)));
  g.stroke(); g.setLineDash([]);
}

const C = [];

/* 1 */
C.push({ t: "土地分得极不均", h: 230, draw(g, w, h) {
  const J = D.jizhong;
  frame(g, w, h, [[0, "0"], [.25, "25%"], [.5, "50%"], [.75, "75%"], [1, "全部靶点"]],
    [[0, "0"], [.5, "50%"], [1, "全部药"]], "靶点（按药多少排，从多到少）", "累计的药");
  poly(g, w, h, [[0, 0], [1, 1]], S.tint(I.mo, .3), 1.4, [5, 4]);
  g.fillStyle = S.tint(I.zhu, .16);
  g.beginPath(); g.moveTo(PX(w, 0), PY(h, 0));
  J.lorenz.forEach(([u, v]) => g.lineTo(PX(w, u), PY(h, v)));
  g.lineTo(PX(w, 1), PY(h, 0)); g.closePath(); g.fill();
  poly(g, w, h, J.lorenz, I.mo, 2);
  const u = J.half / J.n;
  g.strokeStyle = I.zhu; g.setLineDash([3, 3]); g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(PX(w, u), PY(h, 0)); g.lineTo(PX(w, u), PY(h, .5)); g.lineTo(PX(w, 0), PY(h, .5)); g.stroke(); g.setLineDash([]);
  g.fillStyle = I.zhu; g.font = "12px " + S.HEI; g.textAlign = "left"; g.textBaseline = "bottom";
  g.fillText(`最靠前的 ${J.half} 个靶（${J.halfpct}%）就占了一半的药`, PX(w, u) + 6, PY(h, .5) - 4);
}, say(){ const J = D.jizhong;
  return `<p>有药打中的人体与病原体蛋白一共 <b>${n0(J.n)}</b> 个，药—靶关系 <b>${n0(J.tot)}</b> 条。
  排在最前面的 <b>${J.half}</b> 个靶点，也就是全部的 <b>${J.halfpct}%</b>，吃掉了一半的药；基尼系数 <b>${J.gini}</b>。</p>
  <p>最拥挤的几块地是：${J.top.map(x => `${x.n}（${x.c}）`).join("、")}。</p>
  <p>这不是说别的靶点不重要。它说明的是：药一旦在某个靶上成了，后面就会有一大批跟着来。
  五十一个药打环氧合酶，不是因为人需要五十一种消炎药，是因为那条路走得通。</p>`; } });

/* 2 */
C.push({ t: "有两成多的药，没人写下它打哪里", h: 150, draw(g, w, h) {
  const W = D.weizhi;
  const y = h / 2 - 26, bh = 52;
  const u = W.known / W.all;
  g.fillStyle = S.tint(I.dian, .55); g.fillRect(P.l, y, (w - P.l - P.r) * u, bh);
  g.fillStyle = S.tint(I.hui, .22); g.fillRect(P.l + (w - P.l - P.r) * u, y, (w - P.l - P.r) * (1 - u), bh);
  g.font = "13px " + S.SONG; g.textBaseline = "middle";
  g.fillStyle = S.PAPER; g.textAlign = "left";
  g.fillText(`记到靶点　${n0(W.known)}`, P.l + 10, y + bh / 2);
  g.fillStyle = I.mo; g.textAlign = "right";
  g.fillText(`${n0(W.unk)}　没有记到`, w - P.r - 10, y + bh / 2);
}, say(){ const W = D.weizhi;
  return `<p>ChEMBL 收录了 4,225 条已上市的「分子」，但其中 1,229 条是别的药的盐型
  （盐酸氟西汀和氟西汀算两条）。按母体合并之后，真正不同的药是 <b>${n0(W.all)}</b> 个。
  其中 <b>${n0(W.unk)}</b> 个（<b>${W.pct}%</b>）没有写明它作用在哪个分子上。</p>
  <p>原因不止一种：造影剂、电解质、肠外营养本来就不按「打靶」的方式起作用；
  疫苗和血液制品另有一套；很多 1950 年代以前的老药，没人回头去补这一课；
  还有一些，是真的不知道——比如全身麻醉药，一百八十年了，机理至今没有定论。</p>
  <p>主图默认把这一块藏起来了。勾上「含没记到靶点」能看到它。一张诚实的地图应该留出空白。</p>
  <p class="note">这个比例一度被我算成四成——因为没有把盐型并到母体，许多药的作用机制
  只记在盐型那一条上，母体那一条看上去就成了「不知道打哪里」。合并之后才是这个数。</p>`; } });

/* 3 */
C.push({ t: "1982 年那根柱子是假的", h: 230, draw(g, w, h) {
  const N = D.nian, mx = Math.max(...N.hist.map(x => x[1]));
  frame(g, w, h, [[0, "1900"], [(1950 - 1900) / 126, "1950"], [(1982 - 1900) / 126, "1982"], [(2000 - 1900) / 126, "2000"], [1, "今"]],
    [[0, "0"], [1, String(mx)]], "首次获批年", "当年的药数");
  bars(g, w, h, N.hist, mx, (i, d) => d[0] === 1982 ? I.zhu : S.tint(I.dian, .7));
  const u = (1982 - 1900) / 126;
  g.fillStyle = I.zhu; g.font = "12px " + S.HEI; g.textAlign = "left"; g.textBaseline = "top";
  g.fillText(`${N.spike} 个`, PX(w, u) + 5, P.t + 2);
}, say(){ const N = D.nian;
  return `<p>按 ChEMBL 的首次获批年画出来，1982 年有 <b>${N.spike}</b> 个药，是别的年份的好几倍。</p>
  <p>那一年没有发生任何事。美国 FDA 的「橙皮书」从 1982 年开始系统登记，更早就上市的药，
  很多被一律记成了那一年。所以在主图上拖年代的时候，1982 会突然冒出一大片——那是档案的起点，不是历史的事件。</p>
  <p>另外还有 <b>${n0(N.noyear)}</b> 个药根本没有年份。年代这一维，是这些图里最不牢靠的一维。</p>`; } });

/* 4 */
C.push({ t: "新靶点越来越难开", h: 230, draw(g, w, h) {
  const X = D.xinba, mx = Math.max(...X.hist.map(x => x[1]));
  frame(g, w, h, [[0, "1930"], [(1960 - 1930) / 96, "1960"], [(1990 - 1930) / 96, "1990"], [1, "今"]],
    [[0, "0"], [1, String(mx)]], "年", "这一年第一次被药打中的靶点数");
  bars(g, w, h, X.hist, mx, (i, d) => d[0] === 1982 ? I.zhu : S.tint(I.tai, .75));
}, say(){ const X = D.xinba;
  return `<p>每一年，有多少个蛋白是<b>第一次</b>被一个上市药打中的。高峰在 <b>${X.peak}</b> 年（${X.peakn} 个，
  其中大部分是上一条说的档案假象）。</p>
  <p>最近十年（2016–2026）一共开出 <b>${X.last10}</b> 块新地，上一个十年是 <b>${X.prev10}</b> 块。
  绝大多数新药，落在已经有人住的地方。</p>
  <p>这既是坏消息也是好消息：坏消息是真正的新机理越来越稀少；
  好消息是，在一块已知的地上做得更准、更安全、更便宜，本身就能救很多人——
  第三代的奥希替尼比第一代的吉非替尼晚了近二十年，靶点是同一个。</p>`; } });

/* 5 */
C.push({ t: "药正在从小分子变成大分子", h: 250, draw(g, w, h) {
  const L = D.leixing, ink = [I.mo, I.zhu, I.tai, I.qing, I.zi, I.zhe, I.jiang, I.hui, I.dan];
  const n = L.b.length, bw = (w - P.l - P.r) / n;
  frame(g, w, h, L.b.map((b, i) => [(i + .5) / n, b.lab]), [[0, "0"], [.5, "50%"], [1, "100%"]], "", "占当期获批的比例");
  L.b.forEach((b, i) => {
    let acc = 0;
    b.p.forEach((v, j) => {
      if (v <= 0) return;
      const y0 = PY(h, (acc + v) / 100), y1 = PY(h, acc / 100);
      g.fillStyle = S.tint(ink[j], .25 + j * .09);
      g.fillRect(P.l + i * bw + bw * .12, y0, bw * .76, y1 - y0);
      if (v > 7) {
        g.fillStyle = j === 0 ? S.PAPER : I.mo;
        g.font = "11px " + S.HEI; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(L.ty[j] + " " + v + "%", P.l + i * bw + bw * .5, (y0 + y1) / 2);
      }
      acc += v;
    });
  });
}, say(){ const L = D.leixing, a = L.b[0], z = L.b[L.b.length - 1];
  const ab = a.p[1] + a.p[2] + a.p[3] + a.p[4], zb = z.p[1] + z.p[2] + z.p[3] + z.p[4];
  return `<p>1979 年以前获批的药里，小分子占 <b>${a.p[0]}%</b>；2015 年以后这一批，小分子降到 <b>${z.p[0]}%</b>，
  抗体占到 <b>${z.p[1]}%</b>，加上蛋白、多肽、寡核苷酸，大分子一共 <b>${zb.toFixed(1)}%</b>（当初是 ${ab.toFixed(1)}%）。</p>
  <p>这不只是技术变了，是能打的东西变了。小分子要钻进口袋，所以只能打有口袋的蛋白；
  抗体不钻口袋，它糊在表面，于是细胞因子、受体外段这些「光滑」的靶点才成为可能。
  反过来，抗体进不了细胞，也吃不了——所以两边各有各的疆域。</p>`; } });

/* 6 */
C.push({ t: "碱性的药藏在组织里，酸性的药留在血里", h: 230, draw(g, w, h) {
  const G = D.suanjian.g;
  const lo = -1.4, hi = 1.6;
  const u = v => (Math.log10(v) - lo) / (hi - lo);
  frame(g, w, h, [[u(0.04), "血浆 0.04"], [u(0.2), "0.2"], [u(0.6), "全身水 0.6"], [u(5), "5"], [u(30), "30"]],
    G.map((x, i) => [(G.length - i - .5) / G.length, ""]), "稳态分布容积 L/kg（对数）", "");
  const bh = (h - P.t - P.b) / G.length;
  G.forEach((x, i) => {
    const y = P.t + (i + .5) * bh;
    const c = [I.zhu, I.hui, I.tai, I.dian, I.dan][i % 5];
    g.strokeStyle = S.tint(c, .8); g.lineWidth = 7; g.lineCap = "round";
    g.beginPath(); g.moveTo(PX(w, u(x.q1)), y); g.lineTo(PX(w, u(x.q3)), y); g.stroke();
    g.fillStyle = I.mo; g.beginPath(); g.arc(PX(w, u(x.med)), y, 4.2, 0, 6.2832); g.fill();
    g.font = "12.5px " + S.SONG; g.fillStyle = I.mo; g.textAlign = "right"; g.textBaseline = "middle";
    g.fillText(x.n, P.l - 6, y);
    g.font = "11px " + S.HEI; g.fillStyle = S.tint(I.mo, .55); g.textAlign = "left";
    g.fillText(`${x.med} L/kg（${x.n2} 个）`, PX(w, u(x.q3)) + 8, y);
  });
}, say(){ const G = D.suanjian.g, b = G.find(x => x.n === "碱性"), a = G.find(x => x.n === "酸性");
  return `<p>按酸碱分开看稳态分布容积的中位数：${G.map(x => `${x.n} <b>${x.med}</b>`).join("，")} L/kg。
  ${b && a ? `碱性药是酸性药的 <b>${sig(b.med / a.med, 2)}</b> 倍。` : ""}</p>
  <p>原因在【推演】那一页的最后几条里：血浆 pH 7.4，细胞内和溶酶体更酸。碱性药进了酸性的隔间就带上电，出不来，于是越积越多；
  酸性药则相反，还常常被白蛋白牢牢抓在血里。</p>
  <p>所以同样是「半衰期长」，可以有两个完全不同的原因：清得慢，或者藏得深。
  在【去留】那一页上，这是两个方向。</p>`; } });

/* 7 */
C.push({ t: "半衰期跨了五个数量级", h: 230, draw(g, w, h) {
  const B = D.banshuai, mx = Math.max(...B.hist.map(x => x[1]));
  const lo = B.hist[0][0], hi = B.hist[B.hist.length - 1][0];
  const u = l => (l - lo) / (hi - lo);
  frame(g, w, h, [[u(-1.5), "2 分钟"], [u(0), "1 小时"], [u(1), "10 小时"], [u(Math.log10(24)), "1 天"], [u(Math.log10(24 * 30)), "1 个月"]],
    [[0, "0"], [1, String(mx)]], "单室模型算出的半衰期（对数）", "药数");
  const n = B.hist.length, bw = (w - P.l - P.r) / n;
  B.hist.forEach((d, i) => {
    const v = d[1] / mx;
    g.fillStyle = S.tint(I.jiang, .72);
    g.fillRect(P.l + i * bw, PY(h, v), Math.max(1, bw - 1), v * (h - P.t - P.b));
  });
  g.strokeStyle = I.mo; g.setLineDash([3, 3]); g.lineWidth = 1.2;
  const um = u(Math.log10(B.med));
  g.beginPath(); g.moveTo(PX(w, um), P.t); g.lineTo(PX(w, um), PY(h, 0)); g.stroke(); g.setLineDash([]);
  g.fillStyle = I.mo; g.font = "12px " + S.HEI; g.textAlign = "left"; g.textBaseline = "top";
  g.fillText(`中位 ${B.med} 小时`, PX(w, um) + 5, P.t + 2);
}, say(){ const B = D.banshuai, G = D.ganxueliu;
  return `<p>${n0(B.n)} 个药里，最短的 <b>${B.min[1]}</b>（${sig(B.min[0] * 60, 2)} 分钟），
  最长的 <b>${B.max[1]}</b>（${sig(B.max[0] / 24, 2)} 天）。两头差 <b>${B.span}</b> 个数量级。中位数只有 <b>${B.med}</b> 小时。</p>
  <p>另有 <b>${G.n}</b> 个药（占 ${(G.n / G.all * 100).toFixed(1)}%）的清除率超过了整个肝脏的血流量（约 21 mL/min/kg）。
  肝再怎么卖力也清不了这么快，所以一定还有别处在清：血浆里的酯酶、肺、肾、或者组织本身。
  清得最快的几个是 ${G.top.slice(0, 4).map(x => `${x.n}（${x.v}）`).join("、")}。</p>`; } });

/* 8 */
C.push({ t: "「专一」这件事，比想象的稀少", h: 230, draw(g, w, h) {
  const T = D.tuoba, mx = Math.max(...T.hist.map(x => x[1]));
  const lo = T.hist[0][0], hi = T.hist[T.hist.length - 1][0];
  const u = l => (l - lo) / (hi - lo);
  frame(g, w, h, [[u(0), "一样强"], [u(1), "强 10 倍"], [u(2), "100 倍"], [u(3), "1000 倍"], [u(4), "1 万倍"]],
    [[0, "0"], [1, String(mx)]], "主靶比第二名强多少", "药数");
  const n = T.hist.length, bw = (w - P.l - P.r) / n;
  T.hist.forEach((d, i) => {
    const v = d[1] / mx;
    g.fillStyle = d[0] < 1 ? S.tint(I.zhu, .78) : S.tint(I.dian, .66);
    g.fillRect(P.l + i * bw, PY(h, v), Math.max(1, bw - 1.2), v * (h - P.t - P.b));
  });
  g.fillStyle = I.zhu; g.font = "12px " + S.HEI; g.textAlign = "left"; g.textBaseline = "top";
  g.fillText(`红的这一段：主靶比第二名强不到十倍，占 ${T.lt10}%`, P.l + 8, P.t + 2);
}, say(){ const T = D.tuoba;
  return `<p>${n0(T.ndrug)} 个有结合数据的上市药，一共 ${n0(T.pairs)} 对药—蛋白关系，涉及 ${n0(T.ntgt)} 个人体蛋白。
  一个药结合的蛋白数，中位是 <b>${T.nt.med}</b> 个，最多的到 <b>${T.nt.max}</b> 个。</p>
  <p>更要紧的是「主靶比第二名强多少」：中位数只有 <b>${T.med}</b> 倍，
  有 <b>${T.lt10}%</b> 的药不到十倍。十倍是什么概念——在【推演】的第一条里，
  浓度差十倍，占领率从 9% 到 50%。也就是说，大多数药在起效的那个浓度上，第二个靶已经被占住不少了。</p>
  <p>「选择性抑制剂」这个说法，多数时候是相对的。</p>`; } });

/* 9 */
C.push({ t: "药名的词尾，就是它的族徽", h: 300, draw(g, w, h) {
  const CW = D.ciwei, top = CW.top.slice(0, 12);
  const mx = Math.max(...top.map(x => x.c));
  const bh = (h - P.t - P.b) / top.length;
  g.strokeStyle = S.tint(I.mo, .5); g.lineWidth = 1;
  g.beginPath(); g.moveTo(P.l, P.t); g.lineTo(P.l, h - P.b); g.stroke();
  top.forEach((x, i) => {
    const y = P.t + i * bh;
    g.fillStyle = S.tint(I.zhe, .72);
    g.fillRect(P.l, y + bh * .18, (w - P.l - P.r) * (x.c / mx) * .55, bh * .64);
    g.font = "12.5px " + S.HEI; g.fillStyle = I.mo; g.textAlign = "right"; g.textBaseline = "middle";
    g.fillText(x.s, P.l - 6, y + bh / 2);
    g.textAlign = "left"; g.font = "11.5px " + S.HEI; g.fillStyle = S.tint(I.mo, .62);
    g.fillText(`${x.c} 个　${x.t.map(t => t[0]).join("、")}`,
      P.l + (w - P.l - P.r) * (x.c / mx) * .55 + 8, y + bh / 2);
  });
}, say(){ const CW = D.ciwei;
  return `<p>${n0(CW.all)} 个上市药里，有 <b>${n0(CW.n)}</b> 个的名字带着一个约定好的词尾。
  这不是巧合：世界卫生组织给国际非专利药名定了规矩，同一类药必须用同一个词尾。</p>
  <p>所以看见 <b>-tinib</b> 就知道是激酶抑制剂（中文作「替尼」），<b>-mab</b> 是单克隆抗体（「单抗」），
  <b>-prazole</b> 是质子泵抑制剂（「拉唑」），<b>-olol</b> 是 β 阻滞剂（「洛尔」），
  <b>-sartan</b> 是血管紧张素受体拮抗剂（「沙坦」）。中文译名把这套规矩完整地搬了过来。</p>
  <p>换句话说，药名本身就是一张压缩过的地图。知道了词尾，就知道它住在【药理毒理】那张图的哪一片。</p>`; } });

/* 10 */
C.push({ t: "八分之一的地在身体之外", h: 300, draw(g, w, h) {
  const R = D.diren, by = R.bynat.filter(x => x.c > 0);
  const mx = by[0].c;
  const bh = (h - P.t - P.b) / by.length;
  g.strokeStyle = S.tint(I.mo, .5); g.lineWidth = 1;
  g.beginPath(); g.moveTo(P.l + 56, P.t); g.lineTo(P.l + 56, h - P.b); g.stroke();
  by.forEach((x, i) => {
    const y = P.t + i * bh;
    const foe = x.n.indexOf("外敌") === 0, unk = x.n.indexOf("没有") === 0;
    g.fillStyle = S.tint(foe ? I.mo : unk ? I.hui : I.dian, foe ? .62 : unk ? .3 : .6);
    g.fillRect(P.l + 56, y + bh * .2, (w - P.l - P.r - 56) * (x.c / mx) * .82, bh * .6);
    g.font = "11.5px " + S.SONG; g.fillStyle = I.mo; g.textAlign = "right"; g.textBaseline = "middle";
    g.fillText(x.n, P.l + 52, y + bh / 2);
    g.textAlign = "left"; g.font = "11px " + S.HEI; g.fillStyle = S.tint(I.mo, .6);
    g.fillText(`${x.c}　(${x.t} 块地)`, P.l + 56 + (w - P.l - P.r - 56) * (x.c / mx) * .82 + 7, y + bh / 2);
  });
}, say(){ const R = D.diren, tot = R.self + R.foe;
  return `<p>有记录的药—靶关系里，打在<b>人自己</b>身上的有 ${n0(R.self)} 条，打在<b>病原体</b>身上的有 ${n0(R.foe)} 条，
  后者占 <b>${(R.foe / tot * 100).toFixed(1)}%</b>。</p>
  <p>这一块是药理学里唯一可以追求「毒性」的地方：抗菌药的理想是对细菌剧毒、对人无毒，
  靠的是人和细菌之间真实存在的差异——细胞壁、70S 核糖体、二氢蝶酸合酶，人身上都没有。
  埃尔利希把这叫「魔弹」。</p>
  <p>抗病毒药难得多，因为病毒用的是人的机器。抗肿瘤药最难，因为癌细胞就是人的细胞——
  所以化疗的「选择性」靠的是分裂快慢，代价是头发、骨髓和肠黏膜。</p>`; } });

/* 11 */
C.push({ t: "撤下去的那些", h: 170, draw(g, w, h) {
  const W = D.chushi;
  const y = h / 2 - 24, bh = 48;
  const u = W.n / W.all;
  g.fillStyle = S.tint(I.zhu, .7); g.fillRect(P.l, y, Math.max(3, (w - P.l - P.r) * u), bh);
  g.fillStyle = S.tint(I.hui, .18); g.fillRect(P.l + (w - P.l - P.r) * u, y, (w - P.l - P.r) * (1 - u), bh);
  g.font = "13px " + S.SONG; g.textBaseline = "middle"; g.textAlign = "left";
  g.fillStyle = I.mo;
  g.fillText(`被撤过市的 ${W.n} 个（${W.pct}%）`, P.l + (w - P.l - P.r) * u + 10, y + bh / 2);
}, say(){ const W = D.chushi;
  return `<p>ChEMBL 标记为「在某个国家被撤出市场」的药有 <b>${W.n}</b> 个，占全部上市药的 <b>${W.pct}%</b>。
  在主图上勾「标出撤过市的」，它们会被打上叉。</p>
  <p>撤市的理由，历史上反复是同几样：肝毒性、心律失常（hERG 钾通道）、严重皮肤反应、再生障碍性贫血、
  心血管事件、致畸。其中好几样，在上市前的试验里按设计就看不出来——
  一个万分之一发生率的肝损伤，三千人的三期试验有很大概率一例都碰不上。</p>
  <p>所以「上市」不是终点。真正的大规模试验是上市之后那几年，受试者是所有吃药的人。</p>`; } });

/* 12 */
C.push({ t: "这些图读不出什么", h: 0, say(){
  return `<p>这一节是整张图最该读的部分。</p>
  <p><b>面积不是重要性。</b>一块地大，只说明打它的药多，不说明它救的人多。
  打青霉素结合蛋白的药有几十个，打胰岛素受体的只有几个，但后者让一型糖尿病从一年内死亡变成活一辈子。
  地图画的是「药的数量」，不是「价值」。</p>
  <p><b>没有画销量，也没有画用量。</b>一个靶上有五十个药，可能其中四十九个几乎没人用。
  这张图上看不到谁在真正被吃掉。</p>
  <p><b>没有画疗效，也没有画安全性。</b>两个药挨在一起，可能一个是救命的，一个是后来撤市的。</p>
  <p><b>数据本身有偏。</b>ChEMBL 的机制表由人工整理，新药补得勤，老药常常缺；
  结合数据来自公开发表的论文，所以热门靶点的记录多得多；
  年份以美国获批为准，对中国、日本、欧洲自己批的药不公平；
  中文名是我手写对照的，覆盖不到的地方只能显示英文。</p>
  <p><b>一个靶被占住，不等于有后果。</b>【不良反应】那一页算的是占领率，不是效应。
  有的受体占一成就够了（储备受体），有的占满了也什么都不发生。</p>
  <p><b>所有模型都是教学用的简化。</b>【推演】里用的是单室、线性、稳态的假设，
  真实的身体是多室的、非线性的、随时间变的，还有个体差异和合并用药。
  这些图可以帮人理解药理学，但不能用来决定任何一个人的剂量。</p>
  <p class="note" style="margin-top:18px">发现错了，欢迎开 issue 或者直接提 PR：
  <a href="https://github.com/wanglu2016/yaolixue-jiangyu/issues">github.com/wanglu2016/yaolixue-jiangyu/issues</a></p>`; } });

/* 渲染 */
const root = document.getElementById("cards");
C.forEach((c, k) => {
  const el = document.createElement("section");
  el.className = "card";
  el.innerHTML = `<h2><span class="no">其 ${k + 1 <= 10 ? "一二三四五六七八九十"[k] : "十" + "一二"[k - 10]}</span>${c.t}</h2>` +
    (c.h ? `<canvas></canvas>` : "") + `<div class="body">${c.say()}</div>`;
  root.appendChild(el);
  if (!c.h) return;
  const cvs = el.querySelector("canvas");
  function paint() {
    const w = cvs.clientWidth || 700, r = Math.min(devicePixelRatio || 1, 2);
    cvs.width = w * r; cvs.height = c.h * r; cvs.style.height = c.h + "px";
    const g = cvs.getContext("2d");
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, c.h);
    c.draw(g, w, c.h);
  }
  new ResizeObserver(paint).observe(cvs);
  S.ready.then(paint); paint();
});
})();
