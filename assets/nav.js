"use strict";
/* 页头、折痕、背面透印。每页只要写 <body data-p="疆域">，其余由这里补齐。 */
(() => {
  const P = [["疆域", "index.html"], ["去留", "quliu.html"], ["脱靶", "tuoba.html"],
             ["源流", "yuanliu.html"], ["推演", "tuiyan.html"], ["读图", "dutu.html"]];
  const here = document.body.dataset.p || "";
  const nav = document.createElement("header");
  nav.id = "nav";
  nav.innerHTML =
    `<a class="brand" href="index.html">药理学疆域图</a><nav>` +
    P.map(([n, h]) => `<a href="${h}"${n === here ? " aria-current=page" : ""}>${n}</a>`).join("") +
    `</nav><a class="src" href="guanyu.html">源码与数据</a>`;
  const sheet = document.getElementById("sheet") || document.body;
  sheet.insertBefore(nav, sheet.firstChild);

  if (document.querySelector(".app")) document.body.classList.add("fit");
  const zhe = document.createElement("div"); zhe.id = "zhe"; zhe.setAttribute("aria-hidden", "true");
  const tou = document.createElement("div"); tou.id = "tou"; tou.setAttribute("aria-hidden", "true");
  // 背面透过来的字：说明书末尾那些没人看的部分
  tou.textContent = ("【贮藏】遮光，密封，在阴凉干燥处保存。【包装】铝塑泡罩包装。【有效期】三十六个月。" +
    "【执行标准】《中华人民共和国药典》二〇二六年版二部。【批准文号】国药准字 H00000000。" +
    "【注意事项】请将本品放在儿童不能接触的地方。如有疑问请咨询医师或药师。本品性状发生改变时禁止使用。" +
    "【药物相互作用】如与其他药物同时使用可能会发生药物相互作用，详情请咨询医师或药师。").repeat(14);
  document.body.appendChild(zhe);
  sheet.insertBefore(tou, sheet.firstChild);
})();
