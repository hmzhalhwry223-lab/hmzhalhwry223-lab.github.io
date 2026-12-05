/* Sign in with Pi للمتصفحات العادية. داخل Pi Browser لا يغيّر شيئاً. */
(function () {
  "use strict";

  // Shopra لا يستعمل wallet_address (التحويلات تتم عبر uid)، فنشيله من صلاحيات تسجيل الدخول.
  // يعمل داخل Pi Browser وخارجه، لذلك هو قبل الخروج المبكر تحته.
  try {
    if (window.Pi && typeof Pi.authenticate === "function" && !Pi.authenticate.__noWallet) {
      var origAuth = Pi.authenticate.bind(Pi);
      var wrapped = function (scopes, onIncomplete) {
        var s = (Array.isArray(scopes) ? scopes : []).filter(function (x) { return x !== "wallet_address"; });
        return origAuth(s, onIncomplete);
      };
      wrapped.__noWallet = true;
      Pi.authenticate = wrapped;
    }
  } catch (e) { /* إذا ما انسمح بالتعديل، يضل السلوك القديم ولا يتأثر شي */ }

  if (/PiBrowser|Pi Browser/i.test(navigator.userAgent)) return;

  const CLIENT_ID = "qIlsJdtifkFY1YIHWGCNOvjaE_y4nd22mrFrkWOAsAI";
  const REDIRECT_URI = "https://hmzhalhwry223-lab.github.io/index.html"; // لازم يطابق البوابة حرفياً
  const STATE_KEY = "shopra_oauth_state", TOKEN_KEY = "shopra_web_token";

  const TXT = {
    ar: { btn: "Sign in with Pi", info: "سجّل دخولك بحساب Pi. الشراء متاح من داخل Pi Browser فقط.", buy: "الشراء متاح من داخل Pi Browser فقط. افتح Shopra هناك لإتمام الدفع.", fail: "تعذّر تسجيل الدخول، جرّب مرة ثانية." },
    en: { btn: "Sign in with Pi", info: "Sign in with your Pi account. Buying works only inside Pi Browser.", buy: "Buying works only inside Pi Browser. Open Shopra there to pay.", fail: "Sign-in failed, please try again." }
  };
  const tx = k => (TXT[lang] || TXT.ar)[k];

  let clicked = false;
  document.addEventListener("click", () => { clicked = true; }, true);

  async function go() {
    const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(STATE_KEY, state);
    // الطريقة الرسمية: Pi.signIn من الـ SDK، وإذا فشلت نرجع للرابط اليدوي
    try {
      if (!window.Pi) {
        await new Promise((ok, no) => {
          const s = document.createElement("script");
          s.src = "https://sdk.minepi.com/pi-sdk.js";
          s.onload = ok; s.onerror = no;
          document.head.appendChild(s);
        });
      }
      try { Pi.init({ version: "2.0" }); } catch (e) {}
      if (typeof Pi.signIn === "function") {
        Pi.signIn({ clientId: CLIENT_ID, redirectUri: REDIRECT_URI, scopes: ["username"], state: state });
        return;
      }
    } catch (e) {}
    const u = new URL("https://accounts.pinet.com/oauth/authorize");
    u.searchParams.set("response_type", "token");
    u.searchParams.set("client_id", CLIENT_ID);
    u.searchParams.set("redirect_uri", REDIRECT_URI);
    u.searchParams.set("scope", "username");
    u.searchParams.set("state", state);
    location.assign(u.toString());
  }

  // يحل محل تسجيل الدخول العادي خارج Pi Browser
  connect = async function () {
    if (user) return true;
    if (!clicked) return false; // لا نفتح نافذة تلقائياً عند تحميل الصفحة
    modal(tx("btn"), `<p style="margin-bottom:12px">${esc(tx("info"))}</p><button class="full" id="piWebGo">${esc(tx("btn"))}</button>`);
    document.getElementById("piWebGo").onclick = go;
    return false;
  };

  // الدفع غير متاح عبر Sign in with Pi
  askShip = async function () {
    modal(t("cart"), `<p>${esc(tx("buy"))}</p>`);
  };

  async function login(accessToken) {
    const r = await fetch("https://api.minepi.com/v2/me", { headers: { Authorization: "Bearer " + accessToken } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const me_ = await r.json();
    if (!me_.username) throw new Error("no username");
    user = me_; token = accessToken;
    sessionStorage.setItem(TOKEN_KEY, accessToken);
    const b = document.getElementById("authBtn");
    b.classList.add("on");
    b.textContent = "✓ @" + user.username;
    render();
    refreshBadge();
  }

  async function start() {
    const p = new URLSearchParams(location.hash.slice(1));
    try {
      if (p.has("access_token") || p.has("error")) {
        const expected = localStorage.getItem(STATE_KEY);
        localStorage.removeItem(STATE_KEY);
        history.replaceState(null, "", location.pathname + location.search); // نمسح الرمز من الرابط
        if (!expected || p.get("state") !== expected || p.has("error")) throw new Error(p.get("error") || "state");
        await login(p.get("access_token"));
      } else {
        const saved = sessionStorage.getItem(TOKEN_KEY);
        if (saved) await login(saved).catch(() => sessionStorage.removeItem(TOKEN_KEY));
      }
    } catch (e) {
      setStatus(tx("fail") + " (" + e.message + ")");
    }
  }
  start();
})();
