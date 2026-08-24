(function (J) {
  var KEY = "jijai-admin-session";

  function b64url(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    try { return JSON.parse(decodeURIComponent(escape(atob(s)))); }
    catch (e) { return null; }
  }

  function parseJwt(tok) {
    var parts = String(tok || "").split(".");
    if (parts.length < 2) return null;
    return b64url(parts[1]);
  }

  J.session = function () {
    try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); }
    catch (e) { return null; }
  };

  J.setSession = function (s) {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  };

  J.logout = function () {
    sessionStorage.removeItem(KEY);
  };

  J.isAdmin = function () {
    var s = J.session();
    if (!s || !s.ok) return false;
    if (s.until && Date.now() > s.until) { J.logout(); return false; }
    return true;
  };

  J.loginGoogleToken = function (token) {
    var p = parseJwt(token);
    if (!p || !p.email) return Promise.reject(new Error("Not a Google ID token"));
    var emails = (J.cfg.adminEmails || []).map(function (e) { return String(e).toLowerCase(); });
    var email = String(p.email).toLowerCase();
    if (emails.length && emails.indexOf(email) < 0) {
      return Promise.reject(new Error("This Gmail is not a super-admin"));
    }
    if (!emails.length) {
      // First Gmail to sign in with a valid Google token becomes allow-listed in this browser.
    }
    J.setSession({
      ok: true, via: "gmail", email: email, name: p.name || email,
      until: Date.now() + 12 * 3600 * 1000
    });
    return Promise.resolve(J.session());
  };

  async function sha256hex(s) {
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf)).map(function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }

  J.loginPin = async function (pin) {
    var local = null;
    try { local = await J.loadJSON(J.BASE + "/config.local.json"); }
    catch (e) { local = null; }
    if (!local || !local.pinHash) {
      throw new Error("Local PIN file is not on this host. Use Gmail token, or open the shop from Wi‑Fi.");
    }
    var hash = await sha256hex((local.pinSalt || "") + String(pin || "").trim());
    if (hash !== local.pinHash) throw new Error("Wrong PIN");
    J.setSession({
      ok: true, via: "local", email: "local-admin", name: "Local security",
      until: Date.now() + 12 * 3600 * 1000
    });
    return J.session();
  };

  J.mountGoogle = function (el) {
    var cid = J.cfg.googleClientId;
    if (!cid || !el) return;
    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = function () {
      if (!window.google || !google.accounts) return;
      google.accounts.id.initialize({
        client_id: cid,
        callback: function (resp) {
          J.loginGoogleToken(resp.credential).then(function () {
            location.reload();
          }).catch(function (e) { alert(e.message || e); });
        }
      });
      google.accounts.id.renderButton(el, { theme: "outline", size: "large", width: 280 });
    };
    document.head.appendChild(s);
  };
})(window.JIJAI);
