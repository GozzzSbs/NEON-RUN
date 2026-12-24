/* skin-rank.js — un rang et des trophées pour chaque personnage */
(function () {
  "use strict";
  var KEY = "neonSkinTrophies", MAX = 1000;
  // rang, trophées nécessaires, couleur. 1 rang tous les 20 trophées.
  var TIERS = [[1, 0, "#d9661a"], [5, 80, "#8e8ad6"], [10, 180, "#e8a21c"], [15, 280, "#0fa8e0"], [20, 380, "#b32be0"],
    [25, 480, "#17a862"], [30, 580, "#d32a3f"], [35, 680, "#4a2f94"], [40, 780, "#9fdcf0"], [45, 880, "rainbow"], [50, 980, "rainbow"], ["MAX", MAX, "rainbow"]];

  function all() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function get(id) { return all()[id] || 0; }
  function rank(t) { return t >= MAX ? "MAX" : t < 80 ? 1 + Math.floor(t / 20) : 5 + Math.floor((t - 80) / 20); }
  function color(t) {
    var c = TIERS.filter(function (x) { return t >= x[1]; }).pop()[2];
    return c === "rainbow" ? "conic-gradient(#5ff,#b6f,#f3b,#fd4,#fa3,#5ff)" : c;
  }
  function badge(t) { return "<span class='sk-badge' style='background:" + color(t) + "'><small>RANG</small>" + rank(t) + "</span>"; }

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
  document.head.appendChild(css);

  function openList() {
    var box = document.createElement("div"); box.id = "skList";
    box.innerHTML = "<h2>Rangs du personnage</h2><ul>" + TIERS.map(function (x) {
      return "<li>" + badge(x[1]) + "<div>" + x[1] + " 🏆</div></li>";
    }).join("") + "</ul><button class='play-button'>Fermer</button>";
    box.querySelector("button").onclick = function () { box.remove(); };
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

  // appelée à la fin de chaque partie
  function add(id, n) {
    var data = all(), before = data[id] || 0, after = Math.max(0, before + n);
    data[id] = after;
    localStorage.setItem(KEY, JSON.stringify(data));
    var toast = document.createElement("div"); toast.id = "skToast";
    toast.innerHTML = badge(after) + "<span>" + (n > 0 ? "+" : "") + (after - before) + " 🏆" + (rank(after) > rank(before) || (after >= MAX && before < MAX) ? " — RANG SUPÉRIEUR !" : "") + "</span>";
    document.body.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 4000);
    refresh();
  }

  window.SkinRank = { add: add, get: get, rank: rank, badge: badge };
})();
