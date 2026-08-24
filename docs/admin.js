(function (J) {
  var main = document.getElementById("main");

  function gate() {
    main.innerHTML =
      '<div class="login"><h2>Super admin</h2>' +
      '<p class="hint">Sign in with a Google ID token (Gmail) or the local security PIN on this Wi‑Fi PC.</p>' +
      '<div id="gbtn"></div>' +
      '<label class="hint">Paste Google ID token</label>' +
      '<input id="tok" placeholder="eyJ… (Google credential JWT)"/>' +
      '<button class="btn acc" id="tokGo" type="button">Login with token</button>' +
      '<hr style="border:0;border-top:1px solid var(--line);margin:16px 0"/>' +
      '<label class="hint">Local security PIN</label>' +
      '<input id="pin" type="password" inputmode="numeric" placeholder="PIN from .local-admin"/>' +
      '<button class="btn ink" id="pinGo" type="button">Local login</button>' +
      '<p class="hint" id="err"></p></div>';
    J.mountGoogle(document.getElementById("gbtn"));
    document.getElementById("tokGo").onclick = function () {
      J.loginGoogleToken(document.getElementById("tok").value.trim())
        .then(dash).catch(function (e) { document.getElementById("err").textContent = e.message || e; });
    };
    document.getElementById("pinGo").onclick = function () {
      J.loginPin(document.getElementById("pin").value)
        .then(dash).catch(function (e) { document.getElementById("err").textContent = e.message || e; });
    };
  }

  function dash() {
    var s = J.session();
    Promise.all([
      J.loadJSON(J.BASE + "/data/products.json").catch(function () { return { items: [], missing: 0, count: 0 }; }),
      fetch((J.cfg.lan[0] || "") + "/api/health").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (pair) {
      var p = pair[0], health = pair[1];
      var miss = (p.items || []).filter(function (i) { return !J.num(i.effectivePrice); });
      var low = (p.items || []).filter(function (i) { return i.priceSource === "lowest"; });
      main.innerHTML =
        '<p class="ok">Hello ' + J.esc(s.name || s.email) + " · via " + J.esc(s.via) + "</p>" +
        '<p class="hint">Wi‑Fi order API: ' + (health ? "up · " + J.esc((health.lan || [])[0] || "") : "offline — using GitHub snapshot") + "</p>" +
        "<p><b>" + (p.count || (p.items || []).length) + "</b> products · <b>" + miss.length + "</b> missing ₹ · <b>" + low.length + "</b> using lowest of local/supplier</p>" +
        '<p><a class="btn ink" href="supplier.html">Open missing-₹ form</a> ' +
        '<a class="btn ink" href="' + J.esc((J.cfg.lan[0] || "") + "/") + '">Live order sheet</a></p>' +
        "<h3>Missing prices</h3><table><tr><th>Name</th><th>Cat</th></tr>" +
        miss.slice(0, 40).map(function (i) {
          return "<tr><td>" + J.esc(i.name) + "</td><td>" + J.esc(i.category) + "</td></tr>";
        }).join("") + "</table>" +
        "<h3>Lowest-rate SKUs</h3><table><tr><th>Name</th><th>Local</th><th>Supplier</th><th>Use</th></tr>" +
        low.map(function (i) {
          return "<tr><td>" + J.esc(i.name) + "</td><td>" + J.esc(i.localPrice) + "</td><td>" +
            J.esc(i.supplierPrice) + "</td><td>₹" + J.esc(i.effectivePrice) + "</td></tr>";
        }).join("") + "</table>";
    });
  }

  document.getElementById("logout").onclick = function () { J.logout(); gate(); };
  J.ready.then(function () {
    if (J.isAdmin()) dash(); else gate();
  });
})(window.JIJAI);
