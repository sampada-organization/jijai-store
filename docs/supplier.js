(function (J) {
  var ITEMS = [], OID = "", LAN = "";

  function paint() {
    var main = document.getElementById("main");
    var send = document.getElementById("send");
    if (!ITEMS.length) {
      main.innerHTML = "<div class='ok'><b>All prices are filled.</b></div>";
      send.disabled = true;
      return;
    }
    main.innerHTML = ITEMS.map(function (it) {
      var src = it.thumbUrl || it.imageUrl || (it.image ? J.BASE + "/" + it.image : "");
      if (LAN && it.wifiUrl) src = LAN + it.wifiUrl;
      return '<article class="card" style="display:grid;grid-template-columns:96px 1fr;align-items:center;padding:8px">' +
        (src ? '<img src="' + J.esc(src) + '" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:10px"/>' : "<div></div>") +
        "<div><b>" + J.esc(it.name) + "</b><div class='meta'>" + J.esc(it.category || "") + "</div>" +
        '<label class="hint">₹ / piece</label>' +
        '<input inputmode="decimal" data-price="' + J.esc(it.id) + '" placeholder="e.g. 120"/></div></article>';
    }).join("");
    send.disabled = false;
    send.textContent = "Send " + ITEMS.length + " price" + (ITEMS.length === 1 ? "" : "s");
  }

  document.getElementById("send").onclick = function () {
    var payload = [];
    document.querySelectorAll("[data-price]").forEach(function (inp) {
      var n = parseFloat(String(inp.value || "").replace(/,/g, ""));
      if (n > 0) payload.push({ id: inp.getAttribute("data-price"), price: String(n) });
    });
    if (!payload.length) { alert("Type at least one ₹ / piece."); return; }
    var btn = document.getElementById("send");
    btn.disabled = true;
    if (LAN && OID) {
      fetch(LAN + "/api/orders/" + OID + "/missing-prices", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: payload })
      }).then(function (r) { return r.json(); }).then(function () {
        location.reload();
      }).catch(function (e) {
        document.getElementById("main").innerHTML = "<div class='err'>" + J.esc(e.message || e) + "</div>";
      });
      return;
    }
    var blob = new Blob([JSON.stringify({ items: payload }, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "supplier-prices.json";
    a.click();
    document.getElementById("main").innerHTML = "<div class='ok'>Saved a JSON file to send the merchant (Wi‑Fi API was offline).</div>";
  };

  J.ready.then(function (cfg) {
    var base = (cfg.lan && cfg.lan[0] || "").replace(/\/$/, "");
    return fetch(base + "/api/catalog/wifi").then(function (r) {
      if (!r.ok) throw new Error("offline");
      return r.json();
    }).then(function (p) {
      LAN = base; OID = p.orderId;
      ITEMS = (p.items || []).filter(function (i) { return !J.num(i.effectivePrice); });
      paint();
    }).catch(function () {
      return J.loadJSON(J.BASE + "/data/products.json").then(function (p) {
        OID = p.orderId || "";
        ITEMS = (p.items || []).filter(function (i) { return !J.num(i.effectivePrice); });
        paint();
      });
    });
  }).catch(function (e) {
    document.getElementById("main").innerHTML = "<div class='err'>" + J.esc(e.message || e) + "</div>";
  });
})(window.JIJAI);
