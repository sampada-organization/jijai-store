(function (J) {
  var S = { items: [], cat: "all", q: "", cart: {} };

  function rate(it) { return J.num(it.effectivePrice); }
  function img(it) {
    if (J.lanBase && it.wifiUrl) return J.lanBase + it.wifiUrl;
    if (it.image) return J.BASE + "/" + it.image.replace(/^\//, "");
    return "";
  }
  function saveCart() { localStorage.setItem("jijai-cart", JSON.stringify(S.cart)); }
  function loadCart() {
    try { S.cart = JSON.parse(localStorage.getItem("jijai-cart") || "{}") || {}; }
    catch (e) { S.cart = {}; }
  }
  function bill() {
    var sub = 0, pcs = 0, n = 0;
    S.items.forEach(function (it) {
      var q = J.num(S.cart[it.id]);
      if (q <= 0) return;
      n += 1; pcs += q; sub += rate(it) * q;
    });
    var gst = Math.round(sub * (J.cfg.gst || 0.05) * 100) / 100;
    return { n: n, pcs: pcs, sub: sub, gst: gst, grand: sub + gst };
  }
  function paintFab() {
    var b = bill();
    var el = document.getElementById("fab");
    if (el) el.textContent = "Cart · " + b.pcs + " pcs · ₹" + J.money(b.grand);
  }
  function vis() {
    return S.items.filter(function (it) {
      if (S.cat !== "all" && it.category !== S.cat) return false;
      if (S.cat === "missing" && rate(it) > 0) return false;
      var q = (S.q || "").trim().toLowerCase();
      if (q && (it.name + " " + it.sku + " " + it.effectivePrice).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function paint() {
    var grid = document.getElementById("grid");
    var L = vis();
    document.getElementById("count").textContent = L.length + " / " + S.items.length;
    grid.innerHTML = L.map(function (it) {
      var src = img(it);
      var miss = !(rate(it) > 0);
      return '<article class="card" data-id="' + J.esc(it.id) + '">' +
        (src ? '<img src="' + J.esc(src) + '" alt="" loading="lazy"/>' : "") +
        '<div class="b"><h3>' + J.esc(it.name) + '</h3>' +
        '<div class="price">' + (miss ? "₹ on request" : "₹ " + J.esc(it.effectivePrice)) + "</div>" +
        '<div class="meta">' + J.esc(it.category) +
        (it.priceSource === "lowest" ? " · lowest of local/supplier" : "") +
        (it.setSize > 1 ? " · set of " + it.setSize : "") + "</div>" +
        (miss ? "" : '<button class="btn ink" type="button" data-add="' + J.esc(it.id) + '">Add</button>') +
        "</div></article>";
    }).join("") || "<p class='hint'>No items.</p>";
    paintFab();
  }
  function openCart() {
    var b = bill();
    var el = document.createElement("div");
    el.className = "cart";
    var rows = S.items.filter(function (it) { return J.num(S.cart[it.id]) > 0; }).map(function (it) {
      var q = J.num(S.cart[it.id]);
      return "<article><img src='" + J.esc(img(it)) + "'/><div><b>" + J.esc(it.name) +
        "</b><div class='meta'>₹" + J.esc(it.effectivePrice) + " × " + q + "</div></div>" +
        "<div><div class='price'>₹" + J.money(rate(it) * q) + "</div>" +
        "<button class='btn ink' data-rm='" + J.esc(it.id) + "'>Remove</button></div></article>";
    }).join("") || "<p class='hint'>Cart is empty.</p>";
    el.innerHTML = "<button class='btn ink' data-back>✕ Close</button><h2>Cart</h2>" + rows +
      "<p>Sub ₹" + J.money(b.sub) + " · GST 5% ₹" + J.money(b.gst) +
      " · <b>₹" + J.money(b.grand) + "</b></p>" +
      "<p class='hint'>On Wi‑Fi this cart is interchangeable with the order sheet. PDF uses the same lowest rate.</p>" +
      "<a class='btn good' href='" + J.esc((J.lanBase || "") + "/") + "'>Open live order sheet</a>";
    document.body.appendChild(el);
    el.addEventListener("click", function (e) {
      if (e.target.getAttribute("data-back") != null) { el.remove(); return; }
      var id = e.target.getAttribute("data-rm");
      if (id) { delete S.cart[id]; saveCart(); el.remove(); openCart(); paintFab(); }
    });
  }

  function usePayload(p, from) {
    S.items = p.items || [];
    document.getElementById("source").textContent = from;
    paint();
  }

  function tryLan(cfg) {
    var lans = cfg.lan || [];
    function next(i) {
      if (i >= lans.length) return Promise.reject(new Error("no lan"));
      var base = String(lans[i] || "").replace(/\/$/, "");
      return fetch(base + "/api/catalog/wifi", { cache: "no-store" })
        .then(function (r) {
          if (!r.ok) throw new Error("lan");
          return r.json().then(function (j) { return { base: base, j: j }; });
        })
        .catch(function () { return next(i + 1); });
    }
    return next(0);
  }

  J.ready.then(function (cfg) {
    loadCart();
    document.getElementById("shopMr").textContent = cfg.shopMr || cfg.shop;
    document.getElementById("tag").textContent = cfg.tagline || "";
    document.querySelectorAll("[data-cat]").forEach(function (b) {
      b.onclick = function () { S.cat = b.getAttribute("data-cat"); paint(); };
    });
    document.getElementById("q").oninput = function (e) { S.q = e.target.value; paint(); };
    document.getElementById("grid").addEventListener("click", function (e) {
      var id = e.target.getAttribute("data-add");
      if (!id) return;
      var it = S.items.find(function (x) { return x.id === id; });
      var add = it && it.setSize > 1 ? it.setSize : 1;
      S.cart[id] = J.num(S.cart[id]) + add;
      saveCart(); paintFab();
    });
    document.getElementById("fab").onclick = openCart;
    return tryLan(cfg).then(function (hit) {
      J.lanBase = hit.base;
      usePayload(hit.j, "Wi‑Fi live · " + hit.base);
    }).catch(function () {
      return J.loadJSON(J.BASE + "/data/products.json").then(function (p) {
        usePayload(p, "GitHub snapshot");
      });
    });
  }).catch(function (e) {
    document.getElementById("grid").innerHTML = "<div class='err'>" + J.esc(e.message || e) + "</div>";
  });
})(window.JIJAI);
