window.JIJAI = window.JIJAI || {};
(function (J) {
  var path = location.pathname || "/";
  J.BASE = path.indexOf("/shop") === 0 ? "/shop" : "";
  J.host = (location.hostname || "").toLowerCase();
  if (J.host.indexOf("admin.") === 0 && path.indexOf("admin.html") < 0) {
    location.replace(J.BASE + "/admin.html" + location.search);
    return;
  }
  if (J.host.indexOf("supplier.") === 0 && path.indexOf("supplier.html") < 0) {
    location.replace(J.BASE + "/supplier.html" + location.search);
    return;
  }
  J.esc = function (s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };
  J.num = function (v) {
    var n = parseFloat(String(v || "").replace(/[^0-9.]/g, ""));
    return isFinite(n) ? n : 0;
  };
  J.money = function (n) {
    return (Math.round(n * 100) / 100).toLocaleString(undefined, {
      minimumFractionDigits: 2, maximumFractionDigits: 2
    });
  };
  J.loadJSON = function (url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.json();
    });
  };
  J.cfg = { lan: ["http://192.168.0.100:5000"], gst: 0.05, shop: "Jijai Ladies'", adminEmails: [] };
  J.ready = J.loadJSON(J.BASE + "/config.json").then(function (c) {
    J.cfg = Object.assign(J.cfg, c || {});
    return J.cfg;
  }).catch(function () { return J.cfg; });
})(window.JIJAI);
