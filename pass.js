/* pass.js — passe de combat en 30 niveaux (remplace l'ancien passe à 100 niveaux) */
(function () {
  "use strict";
  var MAX = 30;
  var SPECIAL = {
    5: { box: "big" }, 15: { box: "big" }, 25: { box: "mega" },
    10: { cape: "encre" }, 20: { soon: "TRAÎNÉE", icon: "✨" }, 30: { skin: "skull" }
  };
  function reward(n) { return SPECIAL[n] || { gems: n < 10 ? 5 : n < 20 ? 8 : 12 }; }
  function num(key, def) { return Number(localStorage.getItem(key) || def); }
  function level() { return num("neonPassS2Level", 1); }
  function claimed() { try { return JSON.parse(localStorage.getItem("neonPassS2Claimed")) || []; } catch (e) { return []; } }

  // ----- XP -----
  // XP à gagner pour passer du niveau lv au suivant : 100, 115, 130... (environ 9000 pour tout le passe)
  function need(lv) { return 100 + (lv - 1) * 15; }
  // ajoute l'XP et fait monter les paliers ; renvoie de quoi afficher la progression
  function gain(amount) {
    var lv = level(), from = lv, xp = num("neonPassS2XP", 0), before = xp / need(lv);
    if (lv < MAX) xp += amount;
    while (lv < MAX && xp >= need(lv)) { xp -= need(lv); lv++; }
    if (lv >= MAX) xp = 0;
    localStorage.setItem("neonPassS2Level", lv);
    localStorage.setItem("neonPassS2XP", xp);
    badge();
    render();
    return { amount: amount, from: from, level: lv, xp: xp, before: before };
  }
  function claimable() {
    var done = claimed(), count = 0;
    for (var n = 1; n <= level(); n++) if (!reward(n).soon && done.indexOf(n) < 0) count++;
    return count;
  }
  // niveau et récompenses à récupérer, affichés sur le bouton « Passe » du lobby
  function badge() {
    var button = document.querySelector('[onclick="openPass()"]');
    if (!button) return;
    var tag = button.querySelector(".np-badge");
    if (!tag) { tag = el("small", "", "np-badge"); button.appendChild(tag); }
    var c = claimable();
    tag.textContent = " niv. " + level() + (c ? " · 🎁 " + c : "");
  }

  // temps réellement joué dans la partie (la pause ne compte pas)
  var played = 0, tick = Date.now();
  setInterval(function () {
    var now = Date.now();
    if (running && !paused && !gameEnded) played += Math.min(1, (now - tick) / 1000);
    tick = now;
  }, 250);

  // 10 XP par partie + 1 XP par seconde, +25 si record battu, +50 pour la 1re partie du jour
  function runXP(newRecord) {
    if (played < 5) return []; // pas d'XP pour une partie abandonnée tout de suite
    var lines = [["Partie", 10], ["Survie " + Math.floor(played) + " s", Math.min(600, Math.floor(played))]];
    if (newRecord) lines.push(["Nouveau record", 25]);
    var today = new Date().toDateString();
    if (localStorage.getItem("neonXpDay") !== today) {
      localStorage.setItem("neonXpDay", today);
      lines.push(["1re partie du jour", 50]);
    }
    return lines;
  }

  // petit panneau « +XP » sur l'écran de fin
  function hideXP() { var old = document.getElementById("npXp"); if (old) old.remove(); }
  function showXP(lines, r) {
    hideXP();
    var box = el("div"), bar = el("div", "", "bar"), fill = el("i");
    box.id = "npXp";
    box.appendChild(el("b", "+" + r.amount + " XP"));
    if (!r.amount) box.appendChild(el("small", "Survis au moins 5 secondes pour gagner de l'XP"));
    lines.forEach(function (l) { box.appendChild(el("small", l[0] + " : +" + l[1])); });
    if (r.level > r.from) box.appendChild(el("strong", "⬆ PALIER " + r.level + " !"));
    fill.style.width = (r.level > r.from ? 0 : r.before * 100) + "%";
    bar.appendChild(fill);
    box.append(bar, el("small", r.level >= MAX ? "Passe terminé !" : "Niveau " + r.level + " · " + r.xp + " / " + need(r.level) + " XP"));
    document.body.appendChild(box);
    setTimeout(function () { fill.style.width = (r.level >= MAX ? 100 : r.xp / need(r.level) * 100) + "%"; }, 80);
  }

  var oldStart = window.startGame;
  window.startGame = function () {
    hideXP();
    played = 0; tick = Date.now();
    return oldStart.apply(this, arguments);
  };
  var oldMenu = window.backToMenu;
  window.backToMenu = function () { hideXP(); return oldMenu.apply(this, arguments); };
  var oldEnd = window.endGame;
  window.endGame = function () {
    if (gameEnded) return;
    var previous = best;
    oldEnd.apply(this, arguments);
    var lines = runXP(score > previous && previous > 0);
    showXP(lines, gain(lines.reduce(function (sum, l) { return sum + l[1]; }, 0)));
  };

  var css = document.createElement("style");
  css.textContent =
    // ----- thème de la saison : nuit de Tokyo sous les cerisiers -----
    "#np30{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;overflow-y:auto;color:#fff;font-family:'Lilita One',system-ui,sans-serif;text-align:center;background:linear-gradient(180deg,rgba(20,8,48,.72),rgba(60,14,66,.35) 45%,rgba(14,6,34,.92)),url(rs-tokyo.svg) center/cover,#1a0b33}" +
    "#np30 .petals{position:fixed;inset:0;overflow:hidden;pointer-events:none}" +
    "#np30 .petals i{position:absolute;top:-20px;width:13px;height:9px;border-radius:100% 0 100% 0;background:#ffb3d1;animation:npFall linear infinite}" +
    "@keyframes npFall{to{transform:translate(160px,108vh) rotate(720deg)}}" +
    "#np30 .inner{position:relative;margin:auto 0;padding:18px 0;display:flex;flex-direction:column;gap:14px}" +
    "#np30 .season{font-size:18px;color:#ffc4dd;text-shadow:0 2px 0 #2a0719}" +
    "#np30 h1{margin:2px 0 6px;font-size:clamp(44px,8vw,78px);line-height:1;letter-spacing:3px;color:#fff;-webkit-text-stroke:8px #2a0719;paint-order:stroke fill;text-shadow:0 7px 0 #d6293e,0 0 34px #ff5fa2}" +
    "#np30 .rank{font-size:22px;text-shadow:0 2px 0 #000}" +
    "#np30 .bar{width:min(620px,84vw);height:24px;margin:8px auto;border:3px solid #2a0719;border-radius:4px;background:#1b0d2e;overflow:hidden;box-shadow:0 0 0 2px #ffd36b}#np30 .bar i{display:block;height:100%;background:linear-gradient(90deg,#d6293e,#ff5fa2,#ffc4dd)}" +
    "#np30 .track{display:flex;align-items:flex-end;gap:14px;overflow-x:auto;padding:30px 26px 24px;scrollbar-width:thin;scrollbar-color:#ff5fa2 transparent}" +
    // chaque palier est surmonté d'un toit de torii
    "#np30 .lv{position:relative;flex:0 0 140px;height:232px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:18px 8px 12px;box-sizing:border-box;border:3px solid #ff7fb0;border-radius:4px 4px 18px 18px;background:radial-gradient(circle at 50% 46%,rgba(255,95,162,.45),transparent 48%),linear-gradient(#35185c,#190b33);box-shadow:0 7px 0 #0b0418}" +
    "#np30 .lv:before{content:'';position:absolute;left:-9px;right:-9px;top:-13px;height:15px;background:#d6293e;border-top:6px solid #2a0719;border-radius:50% 50% 3px 3px/90% 90% 3px 3px}" +
    "#np30 .lv.box{border-color:#c79bff;background:radial-gradient(circle at 50% 46%,rgba(199,155,255,.6),transparent 52%),linear-gradient(#5b2a94,#24104a)}" +
    "#np30 .lv.big{flex-basis:170px;height:256px;border-color:#ffd36b;background:repeating-conic-gradient(from 0deg at 50% 46%,rgba(255,230,160,.28) 0 9deg,transparent 9deg 20deg),linear-gradient(#e83a4f,#7c1035);box-shadow:0 7px 0 #0b0418,0 0 26px rgba(255,211,107,.6)}" +
    "#np30 .lv.now{box-shadow:0 7px 0 #0b0418,0 0 0 4px #fff,0 0 30px #ff5fa2}" +
    "#np30 .lv.lock{filter:saturate(.45) brightness(.68)}" +
    "#np30 .lv span{font-size:54px;filter:drop-shadow(0 5px 3px rgba(0,0,0,.5))}#np30 .lv b{font-weight:400;font-size:20px;text-shadow:0 2px 0 #000}" +
    "#np30 .lv small{font-size:13px;color:#ffc4dd}" +
    "#np30 button{width:auto;margin:0;padding:8px 14px;border:3px solid #2a0719;border-radius:8px;box-shadow:0 4px 0 #2a0719;background:#ffd36b;color:#3a0d22;font:17px 'Lilita One',system-ui,sans-serif;cursor:pointer}" +
    "#np30 button:active{transform:translateY(3px);box-shadow:0 1px 0 #2a0719}#np30 button:focus-visible{outline:3px solid #fff}" +
    "#np30 button.red{background:#d6293e;color:#fff;align-self:center;padding:10px 34px}" +
    // rareté CHROMATIQUE : contour et nom arc-en-ciel qui défilent
    "#np30 .lv.chroma{flex-basis:180px;height:280px;border:4px solid transparent;background:linear-gradient(#24104a,#0f0624) padding-box,linear-gradient(110deg,#ff4a6e,#ffe94a,#3dff8a,#35dcff,#8a5cff,#ff4fc3,#ff4a6e) border-box;background-size:100% 100%,300% 100%;animation:npChroma 3s linear infinite}" +
    "#np30 .lv.chroma em{font-style:normal;font-size:19px;background:linear-gradient(90deg,#ff4a6e,#ffe94a,#3dff8a,#35dcff,#ff4fc3,#ff4a6e);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:npShine 2s linear infinite}" +
    "@keyframes npChroma{to{background-position:0 0,300% 0}}@keyframes npShine{to{background-position:200% 0}}" +
    "#np30 .lv.chroma>*{position:relative}#np30 .lv.chroma>.fx{position:absolute;inset:0;overflow:hidden;border-radius:1px 1px 14px 14px}" +
    "#np30 .lv.chroma .fx i{position:absolute;left:50%;top:40%;width:420px;height:420px;margin:-210px;background:repeating-conic-gradient(rgba(255,255,255,.3) 0 8deg,transparent 8deg 24deg),conic-gradient(#ff4a6e,#ffb02e,#ffe94a,#3dff8a,#35dcff,#8a5cff,#ff4fc3,#ff4a6e);animation:npSpin 5s linear infinite}" +
    "#np30 .lv.chroma .fx:after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(15,6,36,.92) 74%)}" +
    "#np30 .lv.chroma img{margin:-4px 0;filter:drop-shadow(0 4px 4px rgba(0,0,0,.55));animation:npFloat 2.4s ease-in-out infinite}" +
    "#np30 .lv.chroma.lock{filter:none}" +
    "@keyframes npSpin{to{transform:rotate(360deg)}}@keyframes npFloat{50%{transform:translateY(-5px)}}" +
    "@media (prefers-reduced-motion:reduce){#np30 .lv.chroma .fx i,#np30 .lv.chroma img{animation:none}}" +
    "@media (prefers-reduced-motion:reduce){#np30 .lv.chroma,#np30 .lv.chroma em{animation:none}}" +
    "@media (prefers-reduced-motion:reduce){#np30 .petals{display:none}}" +
    "#npXp{position:fixed;z-index:100002;right:20px;top:46%;transform:translateY(-50%);pointer-events:none;display:flex;flex-direction:column;gap:3px;padding:14px 18px;width:250px;box-sizing:border-box;border:3px solid #ffd36b;border-radius:16px;background:#14244d;color:#fff;font-family:'Lilita One',system-ui,sans-serif;text-align:center}" +
    "@media (max-width:700px){#npXp{top:auto;bottom:90px;right:8px;transform:none;width:190px}}" +
    "#npXp b{font-size:40px;font-weight:400;color:#35e06a}#npXp strong{font-size:20px;font-weight:400;color:#ffd21f}#npXp small{font-size:13px}" +
    "#npXp .bar{height:12px;margin:4px 0;border-radius:8px;background:#0a1230;overflow:hidden}#npXp .bar i{display:block;height:100%;background:#35e06a;transition:width 1.2s ease-out}" +
    ".np-badge{margin-left:6px;font-size:13px;color:#ffd21f}";
  document.head.appendChild(css);

  function el(tag, text, cls) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }

  function render() {
    var root = document.getElementById("np30");
    if (!root) return;
    var screen = root.querySelector(".inner");
    var old = screen.querySelector(".track"), scroll = old ? old.scrollLeft : null;
    screen.textContent = "";
    var lv = level(), xp = num("neonPassS2XP", 0), done = claimed();
    var head = el("div"), bar = el("div", "", "bar"), fill = el("i");
    fill.style.width = (lv >= MAX ? 100 : Math.min(xp / need(lv) * 100, 100)) + "%";
    bar.appendChild(fill);
    head.append(el("div", "🌸 Saison Japon · 桜の季節", "season"), el("h1", "RETRAC PASS"), el("div", "Niveau " + lv + " / " + MAX, "rank"), bar,
      el("div", lv >= MAX ? "Passe terminé !" : xp + " / " + need(lv) + " XP"),
      el("small", "Joue pour gagner de l'XP : 1 XP par seconde, bonus record et 1re partie du jour."));
    var track = el("div", "", "track");
    for (var n = 1; n <= MAX; n++) (function (n) {
      var r = reward(n), open = n <= lv;
      var card = el("div", "", "lv" + (r.skin ? " big chroma" : r.soon || r.cape ? " big" : r.box ? " box" : "") + (open ? "" : " lock") + (n === lv ? " now" : ""));
      card.append(el("b", "NIVEAU " + n), r.skin ? Object.assign(el("img"), { src: r.skin + "-perso.webp", height: 132, alt: "" }) : r.cape ? Object.assign(el("img"), { src: "anim-encre-00.jpg", height: 90 }) : el("span", r.soon ? r.icon : r.box ? "📦" : "💎"),
        el("b", r.skin ? r.skin.toUpperCase() : r.cape ? "CAPE" : r.soon || (r.box === "mega" ? "MÉGA BOÎTE" : r.box ? "BOÎTE" : "x " + r.gems)));
      if (r.skin) {   // fond multicolore qui tourne derrière le perso
        var fx = el("div", "", "fx");
        fx.appendChild(el("i"));
        card.prepend(fx);
        card.appendChild(el("em", "CHROMATIQUE"));
      }
      // skin déjà récupéré : un clic sur la carte rejoue l'animation
      if (r.skin && done.indexOf(n) >= 0) { card.style.cursor = "pointer"; card.onclick = function () { if (window.revealSkin) window.revealSkin(r.skin); }; }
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
      test.onclick = function () { gain(need(level()) - num("neonPassS2XP", 0)); };
      screen.appendChild(test);
    }
    track.scrollLeft = scroll !== null ? scroll : (lv - 2) * 154;
  }

  function claim(n) {
    var r = reward(n), done = claimed();
    if (n > level() || r.soon || done.indexOf(n) >= 0 || (r.box && !window.neonFreeBox)) return;
    done.push(n);
    localStorage.setItem("neonPassS2Claimed", JSON.stringify(done));
    if (r.box) window.neonFreeBox(r.box, render);
    else if (r.skin) { if (ownedSkins.indexOf(r.skin) < 0) { ownedSkins.push(r.skin); saveShop(); } if (window.revealSkin) window.revealSkin(r.skin); }
    else if (r.cape) { if (ownedCapes.indexOf(r.cape) < 0) ownedCapes.push(r.cape); saveShop(); }
    else { updateShopWallet(); shopDiamonds += r.gems; saveShop(); window.neonDiamants.gagner("passe", n, r.gems); updateShopWallet(); }
    badge();
    render();
  }

  window.openPass = function () {
    if (!document.getElementById("np30")) {
      var s = el("div"), petals = el("div", "", "petals");
      s.id = "np30";
      for (var i = 0; i < 28; i++) {
        var p = el("i");
        p.style.cssText = "left:" + (Math.random() * 100) + "%;animation-duration:" + (7 + Math.random() * 7) + "s;animation-delay:-" + (Math.random() * 14) + "s";
        petals.appendChild(p);
      }
      s.append(petals, el("div", "", "inner"));
      document.body.appendChild(s);
    }
    render();
  };
  window.closePass = function () { var s = document.getElementById("np30"); if (s) s.remove(); };
  window.claimPassReward = claim;
  window.renderPass = render;
  // ancien appel de game.js : l'XP est maintenant calculée plus haut, à la fin de la partie
  window.addPassXP = function () {};
  badge();
})();
