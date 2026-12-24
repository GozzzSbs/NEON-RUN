/* skin-rank.js — un rang et des trophées pour chaque personnage */
(function () {
  "use strict";
  var KEY = "neonSkinTrophies", MAX = 680; // rang 35, le dernier
  // rang, trophées nécessaires, couleur. 1 rang tous les 20 trophées.
  var TIERS = [[1, 0, "#d9661a"], [5, 80, "#8e8ad6"], [10, 180, "#e8a21c"], [15, 280, "#0fa8e0"], [20, 380, "#b32be0"],
    [25, 480, "#17a862"], [30, 580, "#d32a3f"], [35, 680, "#4a2f94"]];

  function all() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function get(id) { return all()[id] || 0; }
  function rank(t) { return t >= MAX ? 35 : t < 80 ? 1 + Math.floor(t / 20) : 5 + Math.floor((t - 80) / 20); }
  function color(t) {
    var c = TIERS.filter(function (x) { return t >= x[1]; }).pop()[2];
    return c === "rainbow" ? "conic-gradient(#5ff,#b6f,#f3b,#fd4,#fa3,#5ff)" : c;
  }
  function badge(t) {
    var c = color(t), glow = c.indexOf("conic") === 0 ? "#f5a6ff" : c;
    return "<span class='sk-glow' style='--c:" + c + ";--g:" + glow + "'><span class='sk-badge'><u></u><small>RANG</small>" + rank(t) + "</span><s>✦</s><s>✦</s></span>";
  }

  var css = document.createElement("style");
  css.textContent =
    ".sk-badge{display:inline-flex;flex-direction:column;justify-content:center;width:50px;height:58px;color:#fff;font:22px/1 'Lilita One',system-ui,sans-serif;text-align:center;text-shadow:0 2px 0 #000;clip-path:polygon(50% 0,100% 18%,94% 80%,50% 100%,6% 80%,0 18%)}" +
    ".sk-badge small{font-size:11px}" +
    "#skPill,#skToast{display:flex;align-items:center;gap:8px;padding:4px 14px 4px 4px;background:#14244d;border:3px solid #0a0a18;border-radius:14px;color:#fff;font:20px 'Lilita One',system-ui,sans-serif}" +
    "#menu.inv-open #skPill{display:none}#menu #skPill{position:fixed!important;left:50%!important;top:max(84px,11vh)!important;right:auto!important;bottom:auto!important;inset-inline-end:auto;width:max-content!important;height:auto!important;margin:0!important;z-index:20;transform:translateX(-50%);cursor:pointer}" +
    "#skToast{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:100002;white-space:nowrap}" +
    ".inv-card .sk-line{display:flex;align-items:center;justify-content:center;gap:6px}" +
    "#skList{position:fixed;inset:0;z-index:100000;overflow:auto;background:#0b1570f2;color:#fff;font:18px 'Lilita One',system-ui,sans-serif;text-align:center;padding:20px}" +
    "#skList ul{list-style:none;padding:0;margin:16px auto;max-width:600px;display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:14px}";
  css.textContent +=
    "#menu #skPill{padding:0!important;gap:0;background:none;border:0!important}" +
    "#skPill .sk-badge{position:relative;z-index:2;width:62px;height:70px;font-size:28px}" +
    "#skPill .sk-bar{position:relative;width:170px;height:38px;margin-left:-12px;background:#3a1d14;border:3px solid #0a0a18;border-radius:0 10px 10px 0;overflow:hidden}" +
    "#skPill .sk-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ffa33a 55%,#e8720c 55%)}" +
    "#skPill .sk-bar b{position:relative;display:block;font-weight:400;font-size:22px;line-height:38px;text-align:center;text-shadow:0 2px 0 #000}";
  // contour assorti, relief, lueur, reflet qui passe et étincelles
  css.textContent +=
    ".sk-glow{position:relative;z-index:2;display:inline-block;filter:drop-shadow(0 0 5px var(--g));animation:skGlow 1.8s ease-in-out infinite}" +
    "@keyframes skGlow{50%{filter:drop-shadow(0 0 14px var(--g)) brightness(1.15)}}" +
    ".sk-glow .sk-badge{position:relative;isolation:isolate;background:#0a0a18!important}" +
    ".sk-badge::before,.sk-badge::after{content:'';position:absolute;z-index:-1;clip-path:inherit}" +
    ".sk-badge::before{inset:3px;background:linear-gradient(135deg,#fffc,#fff0 45%,#0006),var(--c)}" +
    ".sk-badge::after{inset:8px;background:linear-gradient(#0002,#0007),var(--c)}" +
    ".sk-badge u{position:absolute;top:-20%;bottom:-20%;left:-60%;width:35%;background:linear-gradient(90deg,#fff0,#fffd,#fff0);transform:skewX(-20deg);animation:skShine 2.6s infinite}" +
    "@keyframes skShine{0%,55%{left:-60%}85%,100%{left:150%}}" +
    ".sk-glow s{position:absolute;right:-5px;top:-4px;color:#fff;text-decoration:none;font-size:16px;text-shadow:0 0 8px var(--g);pointer-events:none;animation:skTwinkle 1.6s infinite}" +
    ".sk-glow s+s{right:auto;left:-6px;top:auto;bottom:6px;font-size:12px;animation-delay:.8s}" +
    "@keyframes skTwinkle{0%,100%{opacity:0;transform:scale(.3)}50%{opacity:1;transform:scale(1.2) rotate(45deg)}}" +
    "#skPill .sk-bar{box-shadow:inset 0 0 0 2px #ffffff30,0 0 10px #ff8c1a88}" +
    "#skPill .sk-bar::after{content:'';position:absolute;top:0;bottom:0;left:-30%;width:20%;background:linear-gradient(90deg,#fff0,#fff9,#fff0);transform:skewX(-20deg);animation:skShine 2.6s .3s infinite}" +
    "@media (prefers-reduced-motion:reduce){.sk-glow,.sk-glow s,.sk-badge u,#skPill .sk-bar::after{animation:none}}";
  // grande fenêtre des rangs : une case par rang
  css.textContent +=
    "#skList{display:flex;padding:16px;background:#050a2ee6}" +
    "#skList .sk-panel{margin:auto;width:min(980px,100%);box-sizing:border-box;padding:24px;background:#111c4e;border:4px solid #0a0a18;border-radius:24px;box-shadow:0 10px 0 #0006}" +
    "#skList h2{margin:0 0 20px;font-weight:400;font-size:36px;text-shadow:0 4px 0 #000}" +
    "#skList ul{max-width:none;margin:0;display:flex;flex-wrap:wrap;justify-content:center;gap:18px}" +
    "#skList li{width:200px;padding:20px 8px 14px;box-sizing:border-box;background:linear-gradient(#22307a,#17225c);border:4px solid var(--c);border-radius:20px;box-shadow:0 6px 0 #0a0a18}" +
    "#skList li.ici{box-shadow:0 0 26px var(--c),0 6px 0 #0a0a18;transform:translateY(-6px)}" +
    "#skList li.bloque{background:#141a3d;opacity:.6}" +
    "#skList .sk-badge{width:96px;height:110px;font-size:46px}#skList .sk-badge small{font-size:17px}" +
    "#skList strong{display:block;margin-top:12px;font-weight:400;font-size:26px}" +
    "#skList em{display:block;margin-top:4px;font-style:normal;font-size:15px;color:#b9c6ff}#skList li.ici em{color:#ffd23f}" +
    "#skList .sk-close{display:inline-block;margin-top:24px;padding:12px 48px;background:#e23b4e;border:3px solid #0a0a18;border-radius:14px;box-shadow:0 5px 0 #0a0a18;font-size:24px;cursor:pointer}" +
    "@media(max-width:600px){#skList li{width:calc(50% - 10px)}}";
  document.head.appendChild(css);

  function openList() {
    var t = typeof equippedSkin === "undefined" ? 0 : get(equippedSkin);
    var mine = TIERS.filter(function (x) { return t >= x[1]; }).length - 1;
    var box = document.createElement("div"); box.id = "skList";
    box.innerHTML = "<div class='sk-panel'><h2>Rangs du personnage</h2><ul>" + TIERS.map(function (x, i) {
      var state = i === mine ? "ici" : i < mine ? "fait" : "bloque";
      return "<li class='" + state + "' style='--c:" + x[2] + "'>" + badge(x[1]) + "<strong>🏆 " + x[1] + "</strong><em>" +
        (state === "ici" ? "Tu es ici" : state === "fait" ? "✔ Débloqué" : "Encore " + (x[1] - t)) + "</em></li>";
    }).join("") + "</ul><div class='sk-close'>Fermer</div></div>";
    box.querySelector(".sk-close").onclick = function () { box.remove(); };
    box.onclick = function (e) { if (e.target === box) box.remove(); };
    document.body.appendChild(box);
  }

  // badge au-dessus du personnage, dans le menu
  var pill = document.createElement("div"); pill.id = "skPill"; pill.onclick = openList;
  var shown = "";
  function refresh() {
    var menu = document.getElementById("menu");
    if (!menu || typeof equippedSkin === "undefined") return;
    if (!pill.parentNode) menu.appendChild(pill);
    // la barre orange montre l'avancée vers le rang suivant (20 trophées par rang)
    var t = get(equippedSkin), pct = t >= MAX ? 100 : (t % 20) * 5;
    var html = badge(t) + "<span class='sk-bar'><i style='width:" + pct + "%'></i><b>🏆 " + t + "</b></span>";
    if (html !== shown) pill.innerHTML = shown = html;
  }
  setInterval(refresh, 500);

  // nombre de parties jouées avec chaque personnage
  var GKEY = "neonSkinGames";
  function allGames() { try { return JSON.parse(localStorage.getItem(GKEY)) || {}; } catch (e) { return {}; } }
  // envoie les stats d'un personnage au classement en ligne
  function send(id) {
    // des trophées sans partie comptée (avant la mise à jour) valent au moins 1 partie
    var n = allGames()[id] || (get(id) > 0 ? 1 : 0);
    if (typeof supabaseClient === "undefined" || !supabaseClient || !n) return Promise.resolve();
    return supabaseClient.rpc("report_skin", { p_skin: id, p_trophies: get(id), p_games: n, p_pseudo: localStorage.getItem("neonPlayerPseudo") })
      .then(function (res) {
        errors[id] = res.error ? res.error.message : res.data === false ? "ton compte n'est pas relié à un joueur." : "";
        if (errors[id]) console.warn("Classement perso :", errors[id]);
      });
  }
  var errors = {};
  function sync() { return Promise.all(Object.keys(Object.assign({}, all(), allGames())).map(send)); }

  // appelée à la fin de chaque partie
  function add(id, n) {
    var data = all(), before = data[id] || 0, after = Math.max(0, before + n);
    data[id] = after;
    localStorage.setItem(KEY, JSON.stringify(data));
    var played = allGames(); played[id] = (played[id] || (before > 0 ? 1 : 0)) + 1;
    localStorage.setItem(GKEY, JSON.stringify(played));
    send(id);
    var toast = document.createElement("div"); toast.id = "skToast";
    toast.innerHTML = badge(after) + "<span>" + (n > 0 ? "+" : "") + (after - before) + " 🏆" + (rank(after) > rank(before) || (after >= MAX && before < MAX) ? " — RANG SUPÉRIEUR !" : "") + "</span>";
    document.body.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 4000);
    refresh();
  }

  window.SkinRank = { error: function (id) { return errors[id] || (allGames()[id] || get(id) ? "" : "aucune partie enregistrée avec ce perso sur cet appareil."); }, sync: sync, add: add, get: get, rank: rank, badge: badge };
})();
