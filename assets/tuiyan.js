"use strict";
/* 【用法用量】推演：十条药理学方程，现场解。
   每一条写成一个卡片：几个滑块、一张图、一句算出来的话。
   都是教科书里的简化模型，参数挑过，为的是看清楚，不能拿去定剂量。 */
(() => {
const I = S.INK;
const P = { l: 52, r: 16, t: 14, b: 30 };

/* ── 画图的小工具 ── */
function axes(g, w, h, o) {
  g.strokeStyle = S.tint(I.mo, .55); g.lineWidth = 1;
  g.beginPath(); g.moveTo(P.l, P.t); g.lineTo(P.l, h - P.b); g.lineTo(w - P.r, h - P.b); g.stroke();
  g.fillStyle = S.tint(I.mo, .62); g.font = "11px " + S.HEI;
  g.textAlign = "center"; g.textBaseline = "top";
  for (const [u, lab] of o.xt) {
    const x = P.l + u * (w - P.l - P.r);
    g.strokeStyle = S.tint(I.mo, .1);
    g.beginPath(); g.moveTo(x, P.t); g.lineTo(x, h - P.b); g.stroke();
    g.fillStyle = S.tint(I.mo, .62);
    g.fillText(lab, x, h - P.b + 5);
  }
  g.textAlign = "right"; g.textBaseline = "middle";
  for (const [u, lab] of o.yt) {
    const y = h - P.b - u * (h - P.t - P.b);
    g.strokeStyle = S.tint(I.mo, .1);
    g.beginPath(); g.moveTo(P.l, y); g.lineTo(w - P.r, y); g.stroke();
    g.fillStyle = S.tint(I.mo, .62);
    g.fillText(lab, P.l - 6, y);
  }
  if (o.xl) { g.textAlign = "center"; g.textBaseline = "bottom"; g.fillStyle = S.tint(I.mo, .72); g.fillText(o.xl, (P.l + w - P.r) / 2, h - 2); }
  if (o.yl) { g.save(); g.translate(11, (P.t + h - P.b) / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.textBaseline = "top"; g.fillStyle = S.tint(I.mo, .72); g.fillText(o.yl, 0, 0); g.restore(); }
}
function line(g, w, h, f, col, lw, dash) {
  g.strokeStyle = col; g.lineWidth = lw || 1.9; g.lineJoin = "round";
  if (dash) g.setLineDash(dash);
  g.beginPath();
  const n = 420;
  let started = false;
  for (let i = 0; i <= n; i++) {
    const u = i / n, v = f(u);
    if (v == null || !isFinite(v)) { started = false; continue; }
    const x = P.l + u * (w - P.l - P.r), y = h - P.b - Math.max(-.08, Math.min(1.06, v)) * (h - P.t - P.b);
    if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
  }
  g.stroke(); g.setLineDash([]);
}
function tag(g, w, h, u, v, text, col) {
  const x = P.l + u * (w - P.l - P.r), y = h - P.b - v * (h - P.t - P.b);
  g.fillStyle = col; g.beginPath(); g.arc(x, y, 3.4, 0, 6.2832); g.fill();
  g.font = "11.5px " + S.HEI; g.textAlign = u > .72 ? "right" : "left"; g.textBaseline = "bottom";
  g.fillText(text, x + (u > .72 ? -6 : 6), y - 4);
}
const lg = v => Math.log10(v);

/* ── 十条 ── */
const M = [];

/* 1 占领 */
M.push({
  n: "占多少", s: "受体占领与希尔方程",
  eq: "占领率 = C<i>ⁿ</i> ÷ (C<i>ⁿ</i> + Kd<i>ⁿ</i>)",
  p: [
    { k: "kd", l: "解离常数 Kd", min: -3, max: 2, step: .05, v: 0, f: v => S.sig(10 ** v, 2) + " nmol/L" },
    { k: "n", l: "希尔系数 n", min: .5, max: 4, step: .1, v: 1, f: v => v.toFixed(1) },
    { k: "c", l: "药物浓度 C", min: -3, max: 2, step: .05, v: .5, f: v => S.sig(10 ** v, 2) + " nmol/L" },
  ],
  draw(g, w, h, p) {
    const kd = 10 ** p.kd, n = p.n, c = 10 ** p.c;
    const u2c = u => 10 ** (-4 + u * 7);
    axes(g, w, h, { xt: [[0, "0.1 pM"], [3 / 7, "1 nM"], [1, "10 µM"]], yt: [[0, "0"], [.5, "50%"], [1, "100%"]],
      xl: "浓度（对数）", yl: "受体被占的比例" });
    line(g, w, h, u => { const C = u2c(u); return C ** n / (C ** n + kd ** n); }, I.mo);
    line(g, w, h, u => (u2c(u) >= kd ? null : null), I.dan);
    const occ = c ** n / (c ** n + kd ** n);
    const uc = (lg(c) + 4) / 7;
    g.strokeStyle = S.tint(I.zhu, .5); g.setLineDash([3, 3]); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(P.l + uc * (w - P.l - P.r), P.t); g.lineTo(P.l + uc * (w - P.l - P.r), h - P.b); g.stroke(); g.setLineDash([]);
    tag(g, w, h, uc, occ, (occ * 100).toFixed(1) + "%", I.zhu);
    tag(g, w, h, (lg(kd) + 4) / 7, .5, "Kd 处正好一半", S.tint(I.mo, .6));
  },
  out(p) {
    const kd = 10 ** p.kd, n = p.n, c = 10 ** p.c;
    const occ = c ** n / (c ** n + kd ** n);
    const need = (f) => kd * (f / (1 - f)) ** (1 / n);
    return `此刻占领 <b>${(occ * 100).toFixed(1)}%</b>。
      要占到九成，浓度得是 Kd 的 <b>${S.sig((9) ** (1 / n), 3)}</b> 倍（${S.sig(need(.9), 3)} nmol/L）；
      从一成到九成，浓度要涨 <b>${S.sig(81 ** (1 / n), 3)}</b> 倍。`;
  },
  say: `这是药理学的第一条方程。n = 1 时，从占一成到占九成要把浓度提高八十一倍——所以剂量-反应曲线在半对数纸上总是那条懒洋洋的 S。
    n 越大曲线越陡，意味着几个分子要协同着一起上：血红蛋白结合氧的 n 约为 2.8，一点点氧分压的变化就能让它整体装卸。`,
});

/* 2 竞争性拮抗 */
M.push({
  n: "挡得住吗", s: "竞争性拮抗与 Schild 回归",
  eq: "曲线右移的倍数 = 1 + [B] ÷ K<i>B</i>",
  p: [
    { k: "b", l: "拮抗剂浓度 [B]", min: -2, max: 3, step: .05, v: 1, f: v => S.sig(10 ** v, 2) + " × K" },
    { k: "ir", l: "不可逆拮抗（占掉的受体）", min: 0, max: .95, step: .01, v: 0, f: v => (v * 100).toFixed(0) + "%" },
    { k: "rr", l: "储备受体（占几成就最大）", min: .05, max: 1, step: .01, v: 1, f: v => (v * 100).toFixed(0) + "%" },
  ],
  draw(g, w, h, p) {
    const dr = 1 + 10 ** p.b;
    const u2c = u => 10 ** (-2 + u * 6);
    axes(g, w, h, { xt: [[0, "0.01"], [1 / 3, "1"], [2 / 3, "100"], [1, "10⁴"]], yt: [[0, "0"], [.5, "50%"], [1, "100%"]],
      xl: "激动剂浓度（× Kd，对数）", yl: "反应" });
    const resp = (C, shift) => {
      const occ = (C / shift) / (C / shift + 1) * (1 - p.ir);
      return Math.min(1, occ / p.rr);
    };
    line(g, w, h, u => resp(u2c(u), 1), S.tint(I.mo, .45), 1.6, [5, 4]);
    line(g, w, h, u => resp(u2c(u), dr), I.mo);
    /* 半最大处 */
    for (const [sh, c] of [[1, S.tint(I.mo, .45)], [dr, I.zhu]]) {
      let lo = -2, hi = 4;
      for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (resp(10 ** m, sh) < .5) lo = m; else hi = m; }
      const u = (lo + 2) / 6;
      if (resp(10 ** lo, sh) > .45) tag(g, w, h, u, .5, sh === 1 ? "原来的 EC50" : "右移后", c);
    }
  },
  out(p) {
    const dr = 1 + 10 ** p.b;
    let s = `拮抗剂把曲线<b>平行右移 ${S.sig(dr, 3)} 倍</b>。`;
    s += p.ir > 0 ? `不可逆拮抗占掉 ${(p.ir * 100).toFixed(0)}% 的受体，` : "";
    if (p.rr < 1) s += `有储备受体：只要占到 ${(p.rr * 100).toFixed(0)}% 就能有最大反应，所以`;
    if (p.ir > 0 && p.ir < 1 - p.rr) s += `高峰<b>还没掉下来</b>，只是曲线又往右挪了一点。`;
    else if (p.ir > 0) s += `高峰已经压到 <b>${Math.min(100, (1 - p.ir) / p.rr * 100).toFixed(0)}%</b>。`;
    return s;
  },
  say: `纯粹的竞争性拮抗，只把曲线往右推，推不平——加够激动剂总能赢回来。右移的倍数减一，再除以拮抗剂浓度，就是它的亲和力倒数，这就是 Schild 回归。
    不可逆拮抗不一样：它把受体直接占死。但如果有储备受体，占掉一部分还看不出来，曲线只是继续右移；占过了那个点，高峰才开始塌。
    阿托品是前者，酚苄明是后者。`,
});

/* 3 部分激动剂 */
M.push({
  n: "半推半就", s: "部分激动剂：既是药，又是拮抗剂",
  eq: "反应 = <i>e</i> × 占领率，<i>e</i> 是内在活性",
  p: [
    { k: "e", l: "部分激动剂的内在活性 e", min: 0, max: 1, step: .02, v: .4, f: v => v.toFixed(2) },
    { k: "a", l: "环境里的全激动剂", min: -2, max: 2.5, step: .05, v: -2, f: v => v <= -1.99 ? "没有" : S.sig(10 ** v, 2) + " × Kd" },
  ],
  draw(g, w, h, p) {
    const u2c = u => 10 ** (-2 + u * 5);
    const A = p.a <= -1.99 ? 0 : 10 ** p.a;
    axes(g, w, h, { xt: [[0, "0.01"], [.4, "1"], [1, "1000"]], yt: [[0, "0"], [.5, "50%"], [1, "100%"]],
      xl: "部分激动剂的浓度（× Kd，对数）", yl: "反应" });
    /* 两药竞争同一受体：占领按比例分 */
    const f = u => {
      const Pc = u2c(u);
      const den = 1 + Pc + A;
      return (p.e * Pc + 1 * A) / den;
    };
    line(g, w, h, u => (A ? 1 * A / (1 + A) : null), S.tint(I.dian, .55), 1.5, [5, 4]);
    line(g, w, h, f, I.mo);
    line(g, w, h, u => p.e, S.tint(I.zhu, .4), 1.2, [2, 3]);
    tag(g, w, h, .97, p.e, "它自己的上限", S.tint(I.zhu, .8));
    if (A) tag(g, w, h, .04, 1 * A / (1 + A), "原来的反应", S.tint(I.dian, .9));
  },
  out(p) {
    const A = p.a <= -1.99 ? 0 : 10 ** p.a;
    const base = A ? A / (1 + A) : 0;
    const end = p.e;
    if (!A) return `没有别的药在场时，它是个<b>激动剂</b>，加到最后能达到 <b>${(p.e * 100).toFixed(0)}%</b> 的反应。`;
    return base > end
      ? `环境里的全激动剂已经把反应推到 <b>${(base * 100).toFixed(0)}%</b>。加入部分激动剂，反应反而<b>降到 ${(end * 100).toFixed(0)}%</b>——它在这里是个拮抗剂。`
      : `环境里反应只有 <b>${(base * 100).toFixed(0)}%</b>，加入部分激动剂把它<b>抬到 ${(end * 100).toFixed(0)}%</b>——它在这里是个激动剂。`;
  },
  say: `同一个分子，可以是激动剂，也可以是拮抗剂，看它遇到的是什么。
    丁丙诺啡就是这样：对一个没用过阿片的人，它镇痛；对一个刚打了海洛因的人，它会把海洛因挤下来，当场引发戒断。
    它的上限也是它的安全处——呼吸抑制到不了致死的程度。`,
});

/* 4 酶抑制 */
M.push({
  n: "堵住酶", s: "米氏方程与三种抑制",
  eq: "v = V<i>max</i> × S ÷ (K<i>m</i> + S)",
  p: [
    { k: "t", l: "抑制方式", type: "seg", opt: ["竞争性", "非竞争性", "反竞争性"], v: 0 },
    { k: "i", l: "抑制剂浓度", min: 0, max: 3, step: .05, v: 1, f: v => S.sig(10 ** v - 1, 2) + " × Ki" },
  ],
  draw(g, w, h, p) {
    const a = 10 ** p.i;          // 1 + [I]/Ki
    const u2s = u => 10 ** (-1 + u * 3);
    const Km = 1, Vm = 1;
    const v = (Sb) => {
      if (p.t === 0) return Vm * Sb / (Km * a + Sb);
      if (p.t === 1) return (Vm / a) * Sb / (Km + Sb);
      return (Vm / a) * Sb / (Km / a + Sb);
    };
    axes(g, w, h, { xt: [[0, "0.1"], [1 / 3, "1"], [2 / 3, "10"], [1, "100"]], yt: [[0, "0"], [.5, "½Vmax"], [1, "Vmax"]],
      xl: "底物浓度（× Km，对数）", yl: "反应速度" });
    line(g, w, h, u => Vm * u2s(u) / (Km + u2s(u)), S.tint(I.mo, .4), 1.6, [5, 4]);
    line(g, w, h, u => v(u2s(u)), I.mo);
    const names = ["竞争性：Km 变大，Vmax 不变", "非竞争性：Vmax 变小，Km 不变", "反竞争性：两个都变小"];
    g.fillStyle = S.tint(I.mo, .7); g.font = "12px " + S.HEI; g.textAlign = "right"; g.textBaseline = "top";
    g.fillText(names[p.t], w - P.r, P.t + 2);
  },
  out(p) {
    const a = 10 ** p.i;
    const KM = p.t === 0 ? a : p.t === 1 ? 1 : 1 / a;
    const VM = p.t === 0 ? 1 : 1 / a;
    return `现在表观 Km 是原来的 <b>${S.sig(KM, 3)}</b> 倍，表观 Vmax 是原来的 <b>${S.sig(VM, 3)}</b> 倍。` +
      (p.t === 0 ? "底物堆得够多，就能把抑制剂挤走——这是解救有机磷中毒和甲醇中毒的思路。"
        : p.t === 1 ? "加多少底物都没用，酶的数量等于被削掉了一块。"
        : "它只认酶-底物复合物，所以底物越多，它抓得越牢。");
  },
  say: `竞争性抑制可以被底物淹掉，别的两种不能。甲醇中毒给乙醇（后来给甲吡唑），就是让它们去抢同一个乙醇脱氢酶；
    阿司匹林把环氧合酶上的丝氨酸乙酰化，那是不可逆的，只能等细胞造新的酶——血小板不会造，所以阿司匹林一次就管七天。`,
});

/* 5 零级消除 */
M.push({
  n: "来不及清", s: "饱和消除：加一点剂量，涨一大截",
  eq: "清除速度 = V<i>max</i> × C ÷ (K<i>m</i> + C)",
  p: [
    { k: "d", l: "每天的剂量", min: .1, max: 1.35, step: .01, v: .7, f: v => (v * 100).toFixed(0) + " %Vmax" },
    { k: "km", l: "Km（酶半饱和的浓度）", min: -.7, max: 1, step: .02, v: .6, f: v => S.sig(10 ** v, 2) + " mg/L" },
  ],
  draw(g, w, h, p) {
    const Km = 10 ** p.km, Vm = 1;   // 任意单位：Vmax = 1 剂量单位/天
    const css = R => R >= Vm ? Infinity : Km * R / (Vm - R);
    axes(g, w, h, { xt: [[0, "0"], [.5, "½Vmax"], [1, "Vmax"]], yt: [[0, "0"], [.5, ""], [1, "很高"]],
      xl: "每天给的剂量（占最大清除能力的比例）", yl: "稳态血药浓度" });
    const top = css(.92);
    line(g, w, h, u => { const c = css(u * .98); return isFinite(c) ? c / top : null; }, I.mo);
    /* 一级消除的样子作对照 */
    line(g, w, h, u => (u * .98) * Km / Vm / top * 1, S.tint(I.mo, .35), 1.5, [5, 4]);
    const uc = p.d / 1.35 * (1.35 / 1) * 0 + p.d;          // 剂量占 Vmax 的比例
    const c = css(p.d);
    if (isFinite(c) && c / top <= 1.05) tag(g, w, h, Math.min(1, p.d), Math.min(1, c / top), S.sig(c, 3) + " mg/L", I.zhu);
    g.fillStyle = S.tint(I.mo, .5); g.font = "11.5px " + S.HEI; g.textAlign = "left"; g.textBaseline = "top";
    g.fillText("虚线是一级消除该有的样子：剂量加倍，浓度加倍", P.l + 6, P.t + 2);
  },
  out(p) {
    const Km = 10 ** p.km, Vm = 1;
    const css = R => R >= Vm ? Infinity : Km * R / (Vm - R);
    const c1 = css(p.d), c2 = css(Math.min(.995, p.d * 1.3));
    return `现在稳态浓度 <b>${isFinite(c1) ? S.sig(c1, 3) : "无上限"} mg/L</b>。
      把剂量只加三成，浓度会变成 <b>${isFinite(c2) ? S.sig(c2, 3) : "失控"} mg/L</b>
      （涨 <b>${isFinite(c2) && isFinite(c1) ? S.sig(c2 / c1, 3) : "∞"}</b> 倍）。`;
  },
  say: `大多数药的消除是一级的：剂量翻倍，浓度翻倍。但只要剂量逼近酶的最大处理能力，这条线就立起来。
    苯妥英是最有名的例子：成人每天 300 毫克可能刚好，加到 400 毫克就可能中毒。乙醇也是——所以喝到后来，血里的酒精几乎按固定速度往下掉，每小时约 0.15 g/L，和喝了多少无关。`,
});

/* 6 多次给药与负荷量 */
M.push({
  n: "垒起来", s: "多次给药、稳态与负荷剂量",
  eq: "到稳态要四到五个半衰期，与剂量无关",
  p: [
    { k: "th", l: "半衰期", min: 1, max: 48, step: .5, v: 12, f: v => v + " h" },
    { k: "tau", l: "给药间隔", min: 1, max: 48, step: .5, v: 8, f: v => v + " h" },
    { k: "ld", l: "先给一个负荷剂量", type: "seg", opt: ["不给", "给"], v: 0 },
  ],
  draw(g, w, h, p) {
    const k = Math.LN2 / p.th, tau = p.tau, T = Math.max(p.th * 6, tau * 6);
    const acc = 1 / (1 - Math.exp(-k * tau));
    const D = 1, LD = p.ld ? acc : 1;
    const C = t => {
      let c = 0;
      const n = Math.floor(t / tau + 1e-9);
      for (let j = 0; j <= n; j++) c += (j === 0 ? LD : D) * Math.exp(-k * (t - j * tau));
      return c;
    };
    const top = acc * 1.12;
    axes(g, w, h, { xt: [[0, "0"], [.5, S.sig(T / 2, 2) + " h"], [1, S.sig(T, 2) + " h"]],
      yt: [[0, "0"], [1 / 1.12 * .5, ""], [1 / 1.12, "稳态峰"]], xl: "时间", yl: "血药浓度" });
    g.strokeStyle = S.tint(I.dian, .6); g.setLineDash([6, 4]); g.lineWidth = 1.2;
    const ys = h - P.b - (acc / top) * (h - P.t - P.b);
    g.beginPath(); g.moveTo(P.l, ys); g.lineTo(w - P.r, ys); g.stroke(); g.setLineDash([]);
    line(g, w, h, u => C(u * T) / top, I.mo);
    const t95 = p.th * 4.32;
    if (t95 < T) {
      const u = t95 / T;
      g.strokeStyle = S.tint(I.zhu, .55); g.setLineDash([3, 3]);
      g.beginPath(); g.moveTo(P.l + u * (w - P.l - P.r), P.t); g.lineTo(P.l + u * (w - P.l - P.r), h - P.b); g.stroke(); g.setLineDash([]);
      g.fillStyle = I.zhu; g.font = "11.5px " + S.HEI; g.textAlign = "left"; g.textBaseline = "top";
      g.fillText("4.3 个半衰期：到稳态的 95%", P.l + u * (w - P.l - P.r) + 4, P.t + 2);
    }
  },
  out(p) {
    const k = Math.LN2 / p.th;
    const acc = 1 / (1 - Math.exp(-k * p.tau));
    return `蓄积到第一剂的 <b>${S.sig(acc, 3)}</b> 倍才停住。到稳态要 <b>${S.sig(p.th * 4.32, 3)} 小时</b>
      （约 ${S.sig(p.th * 4.32 / 24, 2)} 天），这个时间只由半衰期决定，给多大剂量都一样。` +
      (p.ld ? `负荷剂量 = 维持量 × ${S.sig(acc, 3)}，<b>第一针就到位</b>。` : `不给负荷剂量，就得等。`);
  },
  say: `这是临床上最常用的一条。想马上起效，就先给一个负荷剂量，把体内的「池子」一次灌满；之后每次只补漏掉的那部分。
    胺碘酮的半衰期是几十天，不给负荷量要等几个月才到稳态；反过来，停药以后它也要几个月才真正走干净。`,
});

/* 7 口服与首过 */
M.push({
  n: "进得来吗", s: "口服吸收、首过效应与翻转动力学",
  eq: "C = F·D·k<i>a</i>/V/(k<i>a</i>−k) × (e<sup>−kt</sup> − e<sup>−k<i>a</i>t</sup>)",
  p: [
    { k: "ka", l: "吸收速率 ka", min: -1.3, max: 1, step: .02, v: 0, f: v => S.sig(10 ** v, 2) + " /h" },
    { k: "k", l: "消除速率 k", min: -1.6, max: .4, step: .02, v: -.7, f: v => S.sig(10 ** v, 2) + " /h（t½ " + S.sig(Math.LN2 / 10 ** v, 2) + " h）" },
    { k: "f", l: "生物利用度 F", min: .02, max: 1, step: .01, v: .5, f: v => (v * 100).toFixed(0) + "%" },
  ],
  draw(g, w, h, p) {
    const ka = 10 ** p.ka, k = 10 ** p.k, F = p.f;
    const T = Math.min(72, Math.max(8, 5 / Math.min(ka, k)));
    const C = t => Math.abs(ka - k) < 1e-6
      ? F * ka * t * Math.exp(-k * t)
      : F * ka / (ka - k) * (Math.exp(-k * t) - Math.exp(-ka * t));
    const iv = t => F * Math.exp(-k * t) / F;         // 静注，同剂量，F=1
    let top = 0;
    for (let i = 0; i <= 400; i++) top = Math.max(top, C(T * i / 400), iv(T * i / 400));
    axes(g, w, h, { xt: [[0, "0"], [.5, S.sig(T / 2, 2) + " h"], [1, S.sig(T, 2) + " h"]],
      yt: [[0, "0"], [.5, ""], [1, ""]], xl: "时间", yl: "血药浓度" });
    line(g, w, h, u => iv(u * T) / top, S.tint(I.mo, .35), 1.5, [5, 4]);
    line(g, w, h, u => C(u * T) / top, I.mo);
    const tmax = Math.abs(ka - k) < 1e-6 ? 1 / k : Math.log(ka / k) / (ka - k);
    if (tmax > 0 && tmax < T) tag(g, w, h, tmax / T, C(tmax) / top, "Tmax " + S.sig(tmax, 2) + " h", I.zhu);
    g.fillStyle = S.tint(I.mo, .5); g.font = "11.5px " + S.HEI; g.textAlign = "right"; g.textBaseline = "top";
    g.fillText("虚线：同样剂量直接静注", w - P.r, P.t + 2);
  },
  out(p) {
    const ka = 10 ** p.ka, k = 10 ** p.k;
    const tmax = Math.abs(ka - k) < 1e-6 ? 1 / k : Math.log(ka / k) / (ka - k);
    const flip = ka < k;
    return `达峰时间 <b>${S.sig(tmax, 3)} 小时</b>，曲线下面积只有静注的 <b>${(p.f * 100).toFixed(0)}%</b>。` +
      (flip ? ` 吸收比消除还慢，<b>末端那段斜率反映的是吸收，不是消除</b>——这叫翻转动力学，看半衰期会看错。`
            : ` 末端斜率反映的是消除。`);
  },
  say: `口服的药先过肠壁，再过肝，剩下多少才进体循环，这就是生物利用度。硝酸甘油的首过几乎吃掉全部，所以要舌下含；
    普萘洛尔口服剂量比静脉大一个量级，也是这个缘故。
    把吸收调得比消除还慢，曲线末端的斜率就不再是消除速率了——长效注射剂就是故意这么做的。`,
});

/* 8 治疗窗 */
M.push({
  n: "窗有多宽", s: "治疗窗、个体差异与治疗指数",
  eq: "同一个剂量，落在每个人身上不是同一个浓度",
  p: [
    { k: "d", l: "剂量", min: -.6, max: 1.1, step: .01, v: 0, f: v => S.sig(10 ** v, 2) + " × 标准量" },
    { k: "cv", l: "人与人的差异（几何标准差）", min: 1.05, max: 3.2, step: .05, v: 1.6, f: v => "×÷ " + v.toFixed(2) },
    { k: "ti", l: "治疗指数（中毒线 ÷ 有效线）", min: 1.5, max: 40, step: .5, v: 8, f: v => v.toFixed(1) },
  ],
  draw(g, w, h, p) {
    const D = 10 ** p.d, sg = Math.log(p.cv), EC = 1, TC = p.ti;
    const u2c = u => 10 ** (-1.4 + u * 3.4);
    const pdf = c => Math.exp(-((Math.log(c) - Math.log(D)) ** 2) / (2 * sg * sg)) / (c * sg * 2.5066);
    let top = 0;
    for (let i = 0; i <= 400; i++) top = Math.max(top, pdf(u2c(i / 400)));
    axes(g, w, h, { xt: [[(lg(EC) + 1.4) / 3.4, "有效线"], [(lg(TC) + 1.4) / 3.4, "中毒线"]],
      yt: [], xl: "血药浓度（对数）", yl: "人数" });
    /* 区域 */
    const band = (a, b, col) => {
      const x1 = P.l + Math.max(0, (lg(a) + 1.4) / 3.4) * (w - P.l - P.r);
      const x2 = P.l + Math.min(1, (lg(b) + 1.4) / 3.4) * (w - P.l - P.r);
      g.fillStyle = col; g.fillRect(x1, P.t, Math.max(0, x2 - x1), h - P.t - P.b);
    };
    band(10 ** -1.4, EC, S.tint(I.hui, .10));
    band(EC, TC, S.tint(I.tai, .14));
    band(TC, 10 ** 2, S.tint(I.zhu, .14));
    line(g, w, h, u => pdf(u2c(u)) / top, I.mo);
    const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
    const cdf = c => .5 * (1 + erf((Math.log(c) - Math.log(D)) / (sg * 1.41421356)));
    g.font = "11.5px " + S.HEI; g.textBaseline = "top";
    g.fillStyle = S.tint(I.mo, .7); g.textAlign = "left";
    g.fillText("没到有效 " + (cdf(EC) * 100).toFixed(1) + "%", P.l + 5, P.t + 3);
    g.textAlign = "right"; g.fillStyle = I.zhu;
    g.fillText("过了中毒线 " + ((1 - cdf(TC)) * 100).toFixed(1) + "%", w - P.r - 5, P.t + 3);
  },
  out(p) {
    const D = 10 ** p.d, sg = Math.log(p.cv), TC = p.ti;
    const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
    const cdf = c => .5 * (1 + erf((Math.log(c) - Math.log(D)) / (sg * 1.41421356)));
    const under = cdf(1) * 100, over = (1 - cdf(TC)) * 100;
    return `这个剂量下，<b>${under.toFixed(1)}%</b> 的人没到有效浓度，<b>${over.toFixed(1)}%</b> 的人过了中毒线，
      其余 <b>${(100 - under - over).toFixed(1)}%</b> 落在窗里。`;
  },
  say: `剂量是一个数，浓度是一片分布。治疗指数大的药（青霉素）怎么给都在窗里；
    治疗指数小的（地高辛、华法林、锂、苯妥英、氨基糖苷），窗窄到必须验血定剂量。
    把滑块里的个体差异拉大，你会看到：同一个剂量，可以同时有人没效、有人中毒。`,
});

/* 9 离子捕获 */
M.push({
  n: "困在哪一边", s: "pH 分配与离子捕获",
  eq: "只有不带电的那一份穿得过膜；两边 pH 不同，总量就不同",
  p: [
    { k: "pka", l: "药的 pKa", min: 1, max: 12, step: .1, v: 3.5, f: v => v.toFixed(1) },
    { k: "t", l: "它是", type: "seg", opt: ["弱酸", "弱碱"], v: 0 },
    { k: "p2", l: "另一侧的 pH", min: 1, max: 8.5, step: .1, v: 1.5, f: v => v.toFixed(1) },
  ],
  draw(g, w, h, p) {
    const acid = p.t === 0;
    const frac = (ph) => acid ? 1 / (1 + 10 ** (ph - p.pka)) : 1 / (1 + 10 ** (p.pka - ph));  // 不带电的比例
    const ph1 = 7.4;
    const f1 = frac(ph1), f2 = frac(p.p2);
    const ratio = f2 > 0 ? f1 / f2 : 1e9;          // 总浓度之比 = 不带电比例的反比
    axes(g, w, h, { xt: [[0, "pH 1"], [(7.4 - 1) / 13, "7.4"], [1, "pH 14"]], yt: [[0, "0"], [.5, "50%"], [1, "100%"]],
      xl: "所在环境的 pH", yl: "不带电、穿得过膜的比例" });
    line(g, w, h, u => frac(1 + u * 13), I.mo);
    tag(g, w, h, (7.4 - 1) / 13, f1, "血浆 " + (f1 * 100).toFixed(1) + "%", I.dian);
    tag(g, w, h, (p.p2 - 1) / 13, f2, "另一侧 " + (f2 * 100).toFixed(1) + "%", I.zhu);
  },
  out(p) {
    const acid = p.t === 0;
    const frac = (ph) => acid ? 1 / (1 + 10 ** (ph - p.pka)) : 1 / (1 + 10 ** (p.pka - ph));
    const r = frac(7.4) / frac(p.p2);
    const side = r > 1 ? "另一侧" : "血浆";
    const v = r > 1 ? r : 1 / r;
    return `平衡以后，<b>${side}</b>的总浓度是另一边的 <b>${S.sig(v, 3)}</b> 倍。
      带电的那一份过不去，就被困在了那一边。`;
  },
  say: `这一条解释了好几件看起来不相干的事。阿司匹林是弱酸，在胃里几乎不带电，所以在胃就被吸收，也因此在胃黏膜细胞里被困住、积起来伤胃。
    水杨酸或苯巴比妥中毒时把尿碱化，是让它在尿里带上电、回不到血里。
    碱性药（比如局麻药）在发炎的酸性组织里带电多，穿不过神经膜——所以脓肿里打麻药常常打不麻。`,
});

/* 10 耐受 */
M.push({
  n: "越来越不管用", s: "受体下调与耐受",
  eq: "受体数随刺激下降，停药后慢慢回来",
  p: [
    { k: "d", l: "用药强度", min: 0, max: 1, step: .01, v: .7, f: v => (v * 100).toFixed(0) + "%" },
    { k: "tr", l: "受体回复的时间常数", min: 4, max: 200, step: 2, v: 48, f: v => v + " h" },
    { k: "stop", l: "第几天停药", min: 2, max: 20, step: 1, v: 8, f: v => "第 " + v + " 天" },
  ],
  draw(g, w, h, p) {
    const T = 28 * 24, dt = 2;
    const n = Math.floor(T / dt);
    const R = new Float64Array(n + 1); R[0] = 1;
    const E = new Float64Array(n + 1);
    const kr = 1 / p.tr;
    for (let i = 0; i < n; i++) {
      const t = i * dt;
      const on = t < p.stop * 24;
      const drive = on ? p.d : 0;
      /* 受体数：受刺激往下掉，自己往 1 回 */
      const dR = (kr * (1 - R[i]) - kr * 3.2 * drive * R[i]) * dt;
      R[i + 1] = Math.max(.02, Math.min(1, R[i] + dR));
      E[i] = drive * R[i];
    }
    E[n] = 0;
    axes(g, w, h, { xt: [[0, "0"], [p.stop * 24 / T, "停药"], [1, "28 天"]], yt: [[0, "0"], [.5, "50%"], [1, "100%"]],
      xl: "时间", yl: "受体数 / 实际效果" });
    const us = p.stop * 24 / T;
    g.strokeStyle = S.tint(I.zhu, .5); g.setLineDash([3, 3]); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(P.l + us * (w - P.l - P.r), P.t); g.lineTo(P.l + us * (w - P.l - P.r), h - P.b); g.stroke(); g.setLineDash([]);
    line(g, w, h, u => R[Math.round(u * n)], S.tint(I.dian, .9));
    line(g, w, h, u => E[Math.round(u * n)] / Math.max(1e-6, p.d), I.mo);
    g.font = "11.5px " + S.HEI; g.textAlign = "right"; g.textBaseline = "top";
    g.fillStyle = S.tint(I.dian, .9); g.fillText("受体数", w - P.r, P.t + 2);
    g.fillStyle = I.mo; g.fillText("实际效果", w - P.r, P.t + 16);
    return { R, E, n };
  },
  out(p) {
    const T = 28 * 24, dt = 2, n = Math.floor(T / dt), kr = 1 / p.tr;
    let R = 1, loss = 1;
    for (let i = 0; i < n; i++) {
      const t = i * dt, on = t < p.stop * 24, drive = on ? p.d : 0;
      R = Math.max(.02, Math.min(1, R + (kr * (1 - R) - kr * 3.2 * drive * R) * dt));
      if (Math.abs(t - (p.stop * 24 - dt)) < dt) loss = R;
    }
    const back = loss >= .9 ? 0 : p.tr * Math.log((1 - loss) / .1) / 24;
    return `停药那一刻，受体只剩 <b>${(loss * 100).toFixed(0)}%</b>——同样的剂量，效果也只剩这么多。
      停药后受体回到九成，还要大约 <b>${S.sig(back, 2)} 天</b>。`;
  },
  say: `耐受不是「意志变弱」，是受体真的变少了。阿片、苯二氮䓬、硝酸酯、β 激动剂都会这样。
    硝酸酯的办法是每天留一段空窗（比如夜里不用贴片），让受体有时间回来。
    这也是为什么突然停药会反跳：受体还在下调状态，内源的信号一下子不够用了。`,
});

/* ── 渲染 ── */
const root = document.getElementById("cards");
M.forEach((m, k) => {
  const el = document.createElement("section");
  el.className = "card";
  const pv = {};
  m.p.forEach(x => pv[x.k] = x.v);
  el.innerHTML = `<h2><span class="no">其 ${"一二三四五六七八九十"[k]}</span>${m.n}</h2>
    <div class="eq">${m.s}　·　${m.eq}</div>
    <div class="wrap">
      <div><canvas></canvas><div class="out"></div></div>
      <div class="ctrls">${m.p.map(x => x.type === "seg"
        ? `<div class="ctrl"><label>${x.l}</label><span class="seg" data-k="${x.k}">${x.opt.map((o, j) =>
            `<button data-v="${j}" aria-pressed="${j === x.v}">${o}</button>`).join("")}</span></div>`
        : `<div class="ctrl"><label>${x.l}<b data-o="${x.k}"></b></label>
           <input type="range" data-k="${x.k}" min="${x.min}" max="${x.max}" step="${x.step}" value="${x.v}" aria-label="${x.l}"></div>`
      ).join("")}</div>
    </div>
    <p class="say">${m.say}</p>`;
  root.appendChild(el);

  const cvs = el.querySelector("canvas");
  const out = el.querySelector(".out");
  const H = 270;
  function paint() {
    const w = cvs.clientWidth || 600;
    const r = Math.min(devicePixelRatio || 1, 2);
    cvs.width = w * r; cvs.height = H * r; cvs.style.height = H + "px";
    const g = cvs.getContext("2d");
    g.setTransform(r, 0, 0, r, 0, 0);
    g.clearRect(0, 0, w, H);
    m.draw(g, w, H, pv);
    out.innerHTML = m.out(pv);
    m.p.forEach(x => {
      const b = el.querySelector(`b[data-o="${x.k}"]`);
      if (b && x.f) b.textContent = x.f(pv[x.k]);
    });
  }
  el.querySelectorAll('input[type=range]').forEach(inp =>
    inp.addEventListener("input", () => { pv[inp.dataset.k] = +inp.value; paint(); }));
  el.querySelectorAll('.seg').forEach(sg =>
    sg.querySelectorAll("button").forEach(b => b.onclick = () => {
      pv[sg.dataset.k] = +b.dataset.v;
      sg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      paint();
    }));
  new ResizeObserver(() => paint()).observe(cvs);
  S.ready.then(paint);
  paint();
});
})();
