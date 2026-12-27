/* tutoriel.js : avant la première partie, le joueur essaie chaque commande */
(function () {
  "use strict";
  var KEY = "neonTutoVu";
  var ETAPES = [
    ["left", "q", "⬅️", "Q", "Va à la voie de gauche"],
    ["right", "d", "➡️", "D", "Va à la voie de droite"],
    ["jump", "z", "⬆️", "Z", "Saute par-dessus les barrières"],
    ["slide", "s", "⬇️", "S", "Glisse sous les obstacles"]
  ];
  var box = null, i = 0, apres = null;

  function afficher() {
    var e = ETAPES[i];
    box.innerHTML = "<div style='font-size:18px;opacity:.7'>TUTORIEL " + (i + 1) + "/" + ETAPES.length + "</div>" +
      "<div style='font-size:80px'>" + e[2] + "</div><div style='font-size:30px'>" + e[4] + "</div>" +
      "<div id='tutoTouche' style='margin:20px;padding:12px 34px;background:#fff;color:#14244d;border-radius:14px;font-size:36px;cursor:pointer'>" + e[3] + "</div>" +
      "<div style='font-size:18px'>Appuie sur la touche (ou clique dessus)</div>" +
      "<div id='tutoPasser' style='margin-top:28px;text-decoration:underline;cursor:pointer;font-size:18px'>Passer</div>";
    box.querySelector("#tutoTouche").onclick = suivant;
    box.querySelector("#tutoPasser").onclick = fin;
  }
  function suivant() { if (++i < ETAPES.length) afficher(); else fin(); }
  function fin() {
    localStorage.setItem(KEY, "1");
    box.remove(); box = null;
    if (apres) apres();
  }
  function ouvrir(suite) {
    if (box) return;
    i = 0; apres = suite;
    box = document.createElement("div");
    box.style.cssText = "position:fixed;inset:0;z-index:100010;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0a0f2ef2;color:#fff;text-align:center;font-family:'Lilita One',system-ui,sans-serif";
    document.body.appendChild(box);
    afficher();
  }

  // pendant le tutoriel, le clavier ne sert qu'à lui
  window.addEventListener("keydown", function (ev) {
    if (!box) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (ev.key === "Escape") return fin();
    if (ev.repeat) return;
    var action = window.NeonSettings ? window.NeonSettings.actionFor(ev) : null;
    if (action === ETAPES[i][0] || (!action && ev.key.toLowerCase() === ETAPES[i][1])) suivant();
  }, true);

  // premier clic sur JOUER : tutoriel, puis la partie démarre
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest(".nr2-playbtn, .rk-play");
    if (!b || localStorage.getItem(KEY) || Number(localStorage.getItem("neonRankedGames")) > 0) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    ouvrir(function () { b.click(); });
  }, true);

  window.neonTuto = ouvrir; // pour le revoir : neonTuto()

  // petit bouton « ? » dans le menu pour le revoir
  var aide = document.createElement("div");
  aide.textContent = "❓ Tutoriel";
  aide.style.cssText = "position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:20;padding:8px 18px;background:#14244d;color:#fff;border:2px solid #fff6;border-radius:12px;cursor:pointer;font:18px 'Lilita One',system-ui";
  aide.onclick = function () { ouvrir(); };
  var menu = document.getElementById("menu");
  if (menu) menu.appendChild(aide);
})();
