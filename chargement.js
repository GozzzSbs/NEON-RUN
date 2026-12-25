/* chargement.js — écran de chargement affiché au lancement du jeu (0 à 100 %) */
(function () {
    "use strict";
    var MIN = 2500, MAX = 45000; // durée mini et maxi de l'écran, en ms

    var css = document.createElement("style");
    css.textContent =
        "#chargement{position:fixed;inset:0;z-index:2147483000;background:#12061f url(chargement.jpg) center/cover no-repeat;transition:opacity .5s}" +
        "#chargement.fini{opacity:0;pointer-events:none}" +
        "#chargement .zone{position:absolute;left:50%;bottom:calc(5% + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(640px,86vw);text-align:center;font:22px 'Lilita One',Impact,sans-serif;color:#fff;text-shadow:0 2px 0 #12061f,0 0 8px #12061f}" +
        "#chargement .barre{height:24px;margin-top:8px;padding:3px;border:3px solid #fff;border-radius:20px;background:#12061f;box-shadow:0 4px 18px rgba(0,0,0,.55)}" +
        "#chargement .remplissage{height:100%;width:0;border-radius:12px;background:linear-gradient(90deg,#ff3cbe,#ffd23c,#00e0ff)}" +
        "@media (orientation:portrait){#chargement{background-size:contain}}";
    document.head.appendChild(css);

    var ecran = document.createElement("div");
    ecran.id = "chargement";
    ecran.innerHTML = '<div class="zone"><span>CHARGEMENT 0 %</span>' +
        '<div class="barre" role="progressbar" aria-valuemin="0" aria-valuemax="100"><div class="remplissage"></div></div></div>';
    document.body.appendChild(ecran);

    var texte = ecran.querySelector("span"), barre = ecran.querySelector(".barre"), plein = ecran.querySelector(".remplissage");
    var debut = Date.now(), affiche = 0, total = 0, charges = 0, pageChargee = false, dernier = Date.now(), suivi = false;

    window.addEventListener("load", function () { pageChargee = true; dernier = Date.now(); });

    // tous les scripts sont lus : on charge aussi la map de l'open world derrière l'écran
    document.addEventListener("DOMContentLoaded", function () {
        if (window.prechargerOpenWorld) window.prechargerOpenWorld();
    });

    // suit les vrais fichiers 3D et images chargés par le jeu
    window.neonSuivreChargement = function () {
        if (!window.THREE) return;
        var m = THREE.DefaultLoadingManager;
        var start = m.itemStart, end = m.itemEnd;
        suivi = true;
        m.itemStart = function (url) { total++; dernier = Date.now(); start.call(m, url); };
        m.itemEnd = function (url) { charges++; dernier = Date.now(); end.call(m, url); };
    };

    var minuteur = setInterval(function () {
        var passe = Date.now() - debut;
        var fichiers = total ? Math.min(1, charges / total) : (pageChargee ? 1 : 0);
        var pret = pageChargee && charges >= total && Date.now() - dernier > 600;
        var cible = pret || passe > MAX ? 100 : Math.min(99, (suivi ? 20 : 5) + fichiers * 70 + (pageChargee ? 9 : 0));
        cible = Math.min(cible, passe / MIN * 100);      // la barre monte sans sauter
        affiche = Math.max(affiche, Math.min(cible, affiche + 2));
        var n = Math.floor(affiche);
        texte.textContent = "CHARGEMENT " + n + " %";
        plein.style.width = n + "%";
        barre.setAttribute("aria-valuenow", n);
        if (n >= 100) {
            clearInterval(minuteur);
            setTimeout(function () {
                ecran.classList.add("fini");
                setTimeout(function () { ecran.remove(); }, 600);
            }, 300);
        }
    }, 30);
})();
