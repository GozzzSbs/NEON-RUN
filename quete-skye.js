// Chemin de 5 quêtes pour débloquer Skye. Une seule étape active à la fois.
(function () {
  var CLE = "neonQueteSkyeChemin";
  var ETAPES = [ // mode "" = tous les modes ; une: true = en une seule course
    { nom: "Échauffement", texte: "Cours 3 000 m au total, peu importe le mode", mode: "", but: 3000 },
    { nom: "Les poches vides", texte: "Fais 1 500 m en une course en Sans Pièces", mode: "m_normal", but: 1500, une: true },
    { nom: "Vitesse folle", texte: "Cumule 8 000 m en Blitz", mode: "m_blitz", but: 8000 },
    { nom: "Pieds brûlants", texte: "Fais 2 500 m en une course en Lave", mode: "m_lave", but: 2500, une: true },
    { nom: "L'enfer de Skye", texte: "Fais 6 000 m en une seule course en Lave", mode: "m_lave", but: 6000, une: true }
  ];
  function lire() {
    try { var q = JSON.parse(localStorage.getItem(CLE)); if (q) return q; } catch (e) {}
    return { etape: 0, val: 0 };
  }
  function possede() {
    try { return JSON.parse(localStorage.getItem("neonOwnedSkins") || "[]").indexOf("skye") >= 0; } catch (e) { return false; }
  }
  function nb(n) { return n.toLocaleString("fr-FR"); }
  function annonce(t) {
    var d = document.createElement("div");
    d.className = "qs-toast"; d.textContent = t;
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 3500);
  }
  // Appelé à la fin d'une course. Renvoie true quand la dernière quête est finie.
  function ajouter(mode, dist) {
    var q = lire(), e = ETAPES[q.etape];
    if (possede() || !e || !mode || !(dist > 0) || (e.mode && e.mode !== mode)) return false;
    q.val = e.une ? Math.max(q.val, dist) : q.val + dist;
    if (q.val >= e.but) {
      q.etape++; q.val = 0;
      if (q.etape < ETAPES.length) annonce("Quête " + q.etape + "/5 réussie !");
    }
    localStorage.setItem(CLE, JSON.stringify(q));
    bouton();
    return q.etape >= ETAPES.length;
  }
  function texte() {
    var q = lire(), e = ETAPES[q.etape];
    return e ? "Quête " + (q.etape + 1) + "/5 : " + e.texte : "Terminé";
  }
  function fermer() { var f = document.getElementById("qsFond"); if (f) f.remove(); }
  function ouvrir() {
    fermer();
    var q = lire(), fini = possede() || q.etape >= ETAPES.length;
    var f = document.createElement("div");
    f.id = "qsFond";
    f.innerHTML = '<div class="qs-panneau" role="dialog" aria-label="Chemin de Skye"><button class="qs-x" aria-label="Fermer">✕</button>' +
      "<h2>Le chemin de Skye</h2><ol>" + ETAPES.map(function (e, i) {
        var etat = fini || i < q.etape ? "ok" : i === q.etape ? "actif" : "ferme";
        var barre = etat === "actif" ? '<div class="qs-barre"><i style="width:' + Math.min(100, q.val / e.but * 100) + '%"></i></div><small>' +
          (e.une ? "Record : " : "") + nb(Math.min(q.val, e.but)) + " / " + nb(e.but) + " m</small>" : "";
        return '<li class="' + etat + (i === 4 ? " finale" : "") + '"><span>' + (etat === "ok" ? "✔" : etat === "ferme" ? "🔒" : i + 1) +
          "</span><div><b>" + e.nom + "</b><p>" + e.texte + "</p>" + barre + "</div></li>";
      }).join("") + '</ol><div class="qs-prix"><img src="carte-skye.webp" alt="Skye"><strong>' +
      (fini ? "Skye est à toi !" : "Récompense : Skye") + "</strong></div></div>";
    f.onclick = function (ev) { if (ev.target === f || ev.target.className === "qs-x") fermer(); };
    document.body.appendChild(f);
  }
  function bouton() {
    var b = document.getElementById("qsBouton");
    if (b) b.textContent = possede() ? "✔ Skye obtenue" : "🔓 Débloquer Skye";
  }
  function installer() {
    var tuile = document.querySelector("#menu .nr2-player");
    if (!tuile) return;
    var col = document.createElement("div"), b = document.createElement("button");
    col.className = "qs-col"; b.id = "qsBouton"; b.type = "button"; b.onclick = ouvrir;
    tuile.parentNode.insertBefore(col, tuile);
    col.appendChild(tuile); col.appendChild(b);
    bouton();
    setInterval(bouton, 2000);
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") fermer(); });
  }
  var st = document.createElement("style");
  st.textContent = ".qs-col{display:flex;flex-direction:column;align-items:center;gap:6px}" +
    "#qsBouton{width:112px;padding:7px 4px;border:2px solid #fff;border-radius:10px;background:#ff8a1f;color:#fff;font:800 12px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 0 #a84d00}" +
    "#qsFond{position:fixed;inset:0;z-index:100001;background:#000b;display:flex;align-items:center;justify-content:center;padding:14px}" +
    ".qs-panneau{position:relative;width:min(440px,100%);max-height:100%;overflow:auto;background:#232c44;border:3px solid #fff;border-radius:18px;padding:18px;color:#fff;font-family:system-ui,sans-serif;box-sizing:border-box}" +
    ".qs-panneau h2{margin:0 0 16px;text-align:center}.qs-panneau ol{list-style:none;margin:0;padding:0}" +
    ".qs-x{position:absolute;top:10px;right:10px;background:none;border:0;color:#fff;font-size:20px;cursor:pointer}" +
    ".qs-panneau li{position:relative;display:flex;gap:12px;padding-bottom:18px}" +
    ".qs-panneau li:before{content:'';position:absolute;left:19px;top:40px;bottom:0;width:6px;background:#465272}.qs-panneau li.ok:before{background:#4ade55}" +
    ".qs-panneau li>span{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#465272;font-weight:900}" +
    ".qs-panneau li.ok>span{background:#2fbf3f}.qs-panneau li.actif>span{background:#ff8a1f;box-shadow:0 0 0 4px #ffd34d}" +
    ".qs-panneau li>div{flex:1}.qs-panneau p{margin:3px 0;font-size:13px}.qs-panneau li.ferme>div{opacity:.55}.qs-panneau li.finale b{color:#ff6b6b}" +
    ".qs-barre{height:10px;background:#111827;border-radius:5px;overflow:hidden}.qs-barre i{display:block;height:100%;background:#ffd34d}" +
    ".qs-prix{text-align:center}.qs-prix img{display:block;width:130px;margin:0 auto 6px;border-radius:12px}" +
    ".qs-toast{position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:100003;background:#2fbf3f;color:#fff;padding:12px 20px;border-radius:12px;font:800 16px system-ui,sans-serif}";
  document.head.appendChild(st);
  window.QueteSkye = { ajouter: ajouter, texte: texte, ouvrir: ouvrir };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installer); else installer();
})();
