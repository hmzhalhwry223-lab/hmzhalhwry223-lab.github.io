/* PiPrime: تصميم جديد لصفحة المنتج */
(function () {
  var st = document.createElement("style");
  st.textContent =
    ".detail{padding:14px}" +
    ".dhero{aspect-ratio:1/1;max-height:460px;width:100%;border-radius:18px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:var(--gold);margin:12px 0}" +
    ".dhero img{width:100%;height:100%;object-fit:cover}" +
    ".dhero svg{width:34%;height:34%}" +
    ".dtitle{font-size:20px;font-weight:800;line-height:1.35}" +
    ".dprice{font-size:22px;font-weight:800;color:var(--tx);margin-top:4px}" +
    ".dchips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}" +
    ".dchip{background:var(--gray);border-radius:999px;padding:5px 11px;font-size:12px;font-weight:700;color:var(--sub)}" +
    ".dchip.ok{background:var(--soft);color:var(--tx);border:1px solid var(--softln)}" +
    ".dchip.out{background:#fee2e2;color:#991b1b}" +
    ".ddesc{font-size:14px;color:var(--sub);line-height:1.7;margin-top:6px}" +
    ".detail .vgrp b{font-size:14px}" +
    ".detail .vopt{min-height:44px;min-width:48px;padding:9px 16px;font-size:14px;border-radius:12px}" +
    ".buybar{position:sticky;bottom:calc(66px + env(safe-area-inset-bottom,0px));z-index:40;display:flex;align-items:center;gap:8px;margin:16px -6px 0;padding:10px;border-radius:16px;background:var(--card);border:1px solid var(--line);box-shadow:0 -6px 18px rgba(0,0,0,.18)}" +
    ".buybar .bp{flex:1;min-width:0}" +
    ".buybar .bp small{display:block;font-size:11px;color:var(--mut)}" +
    ".buybar .bp strong{font-size:16px;color:var(--tx)}" +
    ".buybar .pay,.buybar .gold{padding:12px 14px;border-radius:13px;font-size:14px}";
  document.head.appendChild(st);

  showDetail = function (id, keepScroll) {
    var p = products.find(function (x) { return x.id === id; });
    if (!p) { closeDetail(); return; }
    openId = id;
    $("home").hidden = true; $("detail").hidden = false;
    var needOpt = p.variants && !comboOf(p) ? " dis" : "";
    var chips =
      '<span class="dchip ' + (p.stock > 0 ? "ok" : "out") + '">' + esc(p.stock > 0 ? t("stock") + ": " + p.stock : t("soldOut")) + "</span>" +
      '<span class="dchip">' + esc(catLabel(p.cat)) + "</span>" +
      (p.sub ? '<span class="dchip">' + esc(t("sc_" + p.sub)) + "</span>" : "") +
      '<span class="dchip">' + esc(t("seller")) + ": <bdi>" + esc(p.owner) + "</bdi></span>";
    var bar = isMine(p) || p.stock <= 0 ? "" :
      '<div class="buybar"><div class="bp"><small>' + esc(t("price")) + "</small><strong>" + p.amount + " " + unit() + "</strong></div>" +
      '<button class="pay' + needOpt + '" data-pay="' + esc(p.id) + '">' + esc(t("payPi")) + "</button>" +
      '<button class="gold' + needOpt + '" data-cart="' + esc(p.id) + '">' + esc(t("addCartFull")) + "</button></div>";
    $("detail").innerHTML = '<div class="detail">' +
      '<button class="back" data-act="closeDetail">' + esc(t("back")) + "</button>" +
      '<div class="dhero"' + bg(p.cat) + ">" + visual(p) + "</div>" +
      '<h2 class="dtitle">' + esc(p.title) + "</h2>" +
      '<div class="dprice">' + p.amount + " " + unit() + "</div>" +
      '<div class="dchips">' + chips + "</div>" +
      '<p class="ddesc">' + esc(p.desc) + "</p>" +
      (p.variants ? optsHtml(p) : "") + bar +
      (isMine(p)
        ? '<button class="del" data-del="' + esc(p.id) + '">' + esc(t("del")) + "</button>"
        : '<button class="rep" data-report="' + esc(p.id) + '">' + esc(t("report")) + "</button>") +
      "</div>";
    if (!keepScroll) window.scrollTo({ top: 0, behavior: "smooth" });
  };
  if (openId) showDetail(openId, true);
})();
