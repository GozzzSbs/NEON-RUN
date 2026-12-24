/* pass.js — passe de combat en 30 niveaux (remplace l'ancien passe à 100 niveaux) */
(function () {
  "use strict";
  var MAX = 30;
  var SPECIAL = {
    5: { box: "big" }, 15: { box: "big" }, 25: { box: "mega" },
    10: { cape: "encre" }, 20: { soon: "TRAÎNÉE", icon: "✨" }, 30: { soon: "SKIN", icon: "👑" }
  };
  function reward(n) { return SPECIAL[n] || { gems: n < 10 ? 5 : n < 20 ? 8 : 12 }; }
  function num(key, def) { return Number(localStorage.getItem(key) || def); }
  function level() { return num("neonPass30Level", 1); }
  function claimed() { try { return JSON.parse(localStorage.getItem("neonPass30Claimed")) || []; } catch (e) { return []; } }

  var css = document.createElement("style");
  css.textContent =
    "#np30{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;justify-content:center;gap:22px;color:#fff;font-family:'Lilita One',system-ui,sans-serif;text-align:center;background:radial-gradient(circle at 50% 30%,#3a2a9e,#0d0930 75%)}" +
    "#np30 h1{margin:0;font-size:44px;color:#ffd21f;text-shadow:0 4px 0 #000}#np30 .bar{width:min(520px,80vw);height:22px;margin:8px auto;border:3px solid #000;border-radius:12px;background:#1b1650;overflow:hidden}#np30 .bar i{display:block;height:100%;background:#35e06a}" +
    "#np30 .track{display:flex;gap:14px;overflow-x:auto;padding:14px 24px 22px;flex-shrink:0}" +
    "#np30 .lv{flex:0 0 140px;height:210px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:10px;box-sizing:border-box;border:4px solid #07051c;border-radius:16px;background:#2753b8;box-shadow:0 7px 0 #07051c}" +
    "#np30 .lv.box{background:#8b3fd1}#np30 .lv.big{background:linear-gradient(#ffd21f,#e07b00);flex-basis:170px}#np30 .lv.lock{filter:brightness(.55)}" +
    "#np30 .lv span{font-size:52px}#np30 .lv b{font-weight:400;font-size:20px;text-shadow:0 2px 0 #000}" +
    "#np30 button{width:auto;margin:0;padding:8px 14px;border:3px solid #07051c;border-radius:10px;box-shadow:none;background:#18a558;color:#fff;font:17px 'Lilita One',system-ui,sans-serif;cursor:pointer}" +
    "#np30 button.red{background:#e23b4e;align-self:center}";
  document.head.appendChild(css);

  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }

  function render() {
    var screen = document.getElementById("np30");
    if (!screen) return;
    var old = screen.querySelector(".track"), scroll = old ? old.scrollLeft : null;
    screen.textContent = "";
    var lv = level(), xp = num("neonPass30XP", 0), done = claimed();
    var head = el("div"), bar = el("div", "", "bar"), fill = el("i");
    fill.style.width = (lv >= MAX ? 100 : Math.min(xp, 100)) + "%";
    bar.appendChild(fill);
    head.append(el("h1", "NEON PASS"), el("div", "Niveau " + lv + " / " + MAX), bar);
    var track = el("div", "", "track");
    for (var n = 1; n <= MAX; n++) (function (n) {
      var r = reward(n), open = n <= lv;
      var card = el("div", "", "lv" + (r.soon || r.cape ? " big" : r.box ? " box" : "") + (open ? "" : " lock"));
      card.append(el("b", "NIVEAU " + n), r.cape ? Object.assign(el("img"), { src: "anim-encre-00.jpg", height: 90 }) : el("span", r.soon ? r.icon : r.box ? "📦" : "💎"),
        el("b", r.cape ? "CAPE" : r.soon || (r.box === "mega" ? "MÉGA BOÎTE" : r.box ? "BOÎTE" : "x " + r.gems)));
      if (done.indexOf(n) >= 0) card.appendChild(el("small", "✔ RÉCUPÉRÉ"));
      else if (r.soon) card.appendChild(el("small", "BIENTÔT"));   // non récupérable tant que l'objet n'existe pas
      else if (open) { var b = el("button", "RÉCUPÉRER"); b.onclick = function () { claim(n); }; card.appendChild(b); }
      else card.appendChild(el("small", "🔒"));
      track.appendChild(card);
    })(n);
    track.onwheel = function (e) { track.scrollLeft += e.deltaY; e.preventDefault(); };
    var close = el("button", "Fermer", "red");
    close.onclick = window.closePass;
    screen.append(head, track, close);
    if (document.getElementById("neonDeveloperBadge")) {   // test développeur
      var test = el("button", "+1 niveau (test)");
      test.style.alignSelf = "center";
      test.onclick = function () { window.addPassXP(100); };
      screen.appendChild(test);
    }
    track.scrollLeft = scroll !== null ? scroll : (lv - 2) * 154;
  }

  function claim(n) {
    var r = reward(n), done = claimed();
    if (n > level() || r.soon || done.indexOf(n) >= 0 || (r.box && !window.neonFreeBox)) return;
    done.push(n);
    localStorage.setItem("neonPass30Claimed", JSON.stringify(done));
    if (r.box) window.neonFreeBox(r.box, render);
    else if (r.cape) { if (ownedCapes.indexOf(r.cape) < 0) ownedCapes.push(r.cape); saveShop(); }
    else { updateShopWallet(); shopDiamonds += r.gems; saveShop(); updateShopWallet(); }
    render();
  }

  window.openPass = function () {
    if (!document.getElementById("np30")) { var s = el("div"); s.id = "np30"; document.body.appendChild(s); }
    render();
  };
  window.closePass = function () { var s = document.getElementById("np30"); if (s) s.remove(); };
  window.claimPassReward = claim;
  window.renderPass = render;
  window.addPassXP = function (amount) {   // XP provisoire : 100 XP = 1 niveau
    var lv = level(), xp = num("neonPass30XP", 0) + amount;
    while (xp >= 100 && lv < MAX) { xp -= 100; lv++; }
    localStorage.setItem("neonPass30Level", lv);
    localStorage.setItem("neonPass30XP", lv >= MAX ? 0 : xp);
    render();
  };
})();
