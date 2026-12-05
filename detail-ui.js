/* Shopra: تصميم صفحة المنتج + زر تعديل المنتج (يُحمَّل بعد السكريبت الرئيسي).
   للتراجع: احذف سطر <script src="detail-ui.js"></script> من index.html
   زر التعديل يحتاج مسار /api/products/update بالـ Worker (يقبل img لتغيير الصورة) */
(function () {
  var X = function (ar, en) { return lang === "ar" ? ar : en; };
  var editId = null, esaving = false;
  var eImgBlob = null, eImgJob = Promise.resolve();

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
    ".buybar .pay,.buybar .gold{padding:12px 14px;border-radius:13px;font-size:14px}" +
    ".editbtn{width:100%;margin-top:14px;padding:12px;font-size:14px}" +
    ".qty{display:flex;align-items:center;gap:6px;direction:ltr}" +
    ".qty input{flex:1;min-width:0;text-align:center}" +
    ".qb{flex:none;width:46px;height:46px;border-radius:12px;background:var(--soft);color:var(--tx);border:1px solid var(--softln);font-size:22px;font-weight:800;line-height:1;cursor:pointer}" +
    ".qb:active{transform:scale(.94)}" +
    ".vst .qty input{flex:none;width:64px}" +
    ".vst .qb{width:40px;height:40px;font-size:20px}";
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
        ? '<button class="soft editbtn" data-edit="' + esc(p.id) + '">✏️ ' + esc(X("تعديل المنتج", "Edit product")) + "</button>" +
          '<button class="del" data-del="' + esc(p.id) + '">' + esc(t("del")) + "</button>"
        : '<button class="rep" data-report="' + esc(p.id) + '">' + esc(t("report")) + "</button>") +
      "</div>";
    if (!keepScroll) window.scrollTo({ top: 0, behavior: "smooth" });
  };
  if (openId) showDetail(openId, true);

  /* ---------- حقل كمية مع زري − و + ---------- */
  function stepper(inputHtml) {
    return '<div class="qty">' +
      '<button type="button" class="qb" data-qstep="-1" aria-label="-">−</button>' +
      inputHtml +
      '<button type="button" class="qb" data-qstep="1" aria-label="+">+</button>' +
      "</div>";
  }

  function stepQty(btn) {
    var inp = btn.parentNode.querySelector("input");
    if (!inp) return;
    var max = Number(inp.max) || 9999;
    var n = Math.floor(Number(inp.value) || 0) + Number(btn.dataset.qstep);
    inp.value = Math.min(max, Math.max(0, n));
  }

  /* ---------- نافذة تعديل المنتج ---------- */
  function openEdit(id) {
    var p = products.find(function (x) { return x.id === id; });
    if (!p || !isMine(p)) return;
    editId = id;
    eImgBlob = null; eImgJob = Promise.resolve();
    var stockHtml = p.variants
      ? '<div class="fg"><label>' + esc(t("vStockT")) + '</label><div id="pEVar">' +
        Object.keys(p.variants.stock).map(function (k) {
          return '<div class="vst"><span>' + esc(k.split("|").join(" / ")) + "</span>" +
            stepper('<input type="number" min="0" max="9999" step="1" inputmode="numeric" data-evk="' + esc(k) + '" value="' + (Number(p.variants.stock[k]) || 0) + '">') +
            "</div>";
        }).join("") + "</div></div>"
      : '<div class="fg"><label>' + esc(X("الكمية المتوفرة", "Available quantity")) + "</label>" +
        stepper('<input id="pEStock" type="number" step="1" min="0" max="9999" inputmode="numeric" value="' + p.stock + '">') + "</div>";
    var curImg = p.img ? '<img id="pEPrev" class="prev" alt="" src="' + esc(p.img) + '">' : '<img id="pEPrev" class="prev" alt="" hidden>';
    modal(X("تعديل المنتج", "Edit product"),
      '<div class="fg"><label>' + esc(t("name")) + '</label><input id="pETitle" maxlength="80" value="' + esc(p.title) + '"></div>' +
      '<div class="fg"><label>' + esc(t("price")) + " (" + unit() + ')</label><input id="pEAmount" type="number" step="0.005" min="0.005" max="1000" value="' + p.amount + '"></div>' +
      stockHtml +
      '<div class="fg"><label>' + esc(X("تغيير صورة المنتج (اختياري)", "Change product photo (optional)")) + '</label><input id="pEImg" type="file" accept="image/*">' + curImg + "</div>" +
      '<div class="fg"><label>' + esc(t("desc")) + '</label><textarea id="pEDesc" rows="3" maxlength="500">' + esc(p.desc) + "</textarea></div>" +
      '<div class="err" id="pEErr"></div>' +
      '<button class="full" data-esave="1">' + esc(X("حفظ التعديل", "Save changes")) + "</button>");
  }

  // اختيار صورة جديدة: نصغّرها بنفس دالة الإضافة (shrinkImage بالسكريبت الرئيسي)
  function pickEditImage(input) {
    var file = input.files && input.files[0], prev = $("pEPrev");
    eImgBlob = null;
    $("pEErr").textContent = "";
    if (!file) { eImgJob = Promise.resolve(); return; }
    eImgJob = shrinkImage(file).then(function (b) {
      if (input.files[0] !== file) return;
      eImgBlob = b; prev.src = URL.createObjectURL(b); prev.hidden = false;
    }).catch(function (e) { input.value = ""; $("pEErr").textContent = e.message; });
  }

  async function uploadEditImage() {
    if (!eImgBlob) return "";
    var r = await fetch(API + "/api/upload", { method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: "Bearer " + token }, body: eImgBlob });
    var d = await r.json().catch(function () { return null; });
    if (!r.ok || !d || !d.url) throw new Error((d && d.error) || "HTTP " + r.status);
    return d.url;
  }

  async function saveEdit() {
    if (esaving) return;
    var p = products.find(function (x) { return x.id === editId; });
    if (!p) return;
    var v = function (i) { return $(i).value.trim(); };
    var amount = Number(v("pEAmount"));
    var body = { id: p.id, title: v("pETitle"), description: v("pEDesc"), amount: amount };
    if (!body.title || !body.description || !(amount > 0 && amount <= 1000)) { $("pEErr").textContent = t("fill"); return; }
    if (p.variants) {
      var vs = {};
      document.querySelectorAll("#pEVar [data-evk]").forEach(function (i) { vs[i.dataset.evk] = Math.max(0, Math.floor(Number(i.value) || 0)); });
      body.variantStock = vs;
    } else {
      var s = Math.floor(Number(v("pEStock")));
      if (!(s >= 0)) { $("pEErr").textContent = t("fill"); return; }
      body.stock = s;
    }
    esaving = true; $("pEErr").textContent = t("saving");
    try {
      await eImgJob;
      if (eImgBlob) body.img = await uploadEditImage();
      await api("/api/products/update", body, true);
      selOpt[p.id] = [];
      await loadProducts();
      closeModal();
      showDetail(p.id, true);
    } catch (e) { $("pEErr").textContent = "Error: " + e.message; }
    esaving = false;
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-edit],[data-esave],[data-qstep]");
    if (!b) return;
    if (b.dataset.qstep) stepQty(b);
    else if (b.dataset.edit) openEdit(b.dataset.edit);
    else saveEdit();
  });
  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "pEImg") pickEditImage(e.target);
  });
})();
