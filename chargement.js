/* chargement.js — écran de chargement affiché au lancement du jeu (0 à 100 %) */
(function () {
    "use strict";
    var MIN = 2500, MAX = 45000; // durée mini et maxi de l'écran, en ms

    var css = document.createElement("style");
    css.textContent =
        "#chargement{position:fixed;inset:0;z-index:2147483000;background:#0d0508 url(chargement.jpg?v=12) center/cover no-repeat;transition:opacity .5s}" +
        "#chargement.fini{opacity:0;pointer-events:none}" +
        "#chargement .zone{position:absolute;left:50%;bottom:calc(5% + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(640px,86vw);text-align:center;font:40px 'Lilita One',Impact,sans-serif;color:#fff;text-shadow:0 2px 0 #1a0706,0 0 8px #1a0706}" +
        "#chargement .barre{height:24px;margin-top:8px;padding:3px;border:3px solid #ffb52e;border-radius:20px;background:#1a0706;box-shadow:0 4px 18px rgba(0,0,0,.55),0 0 24px #ff6a10}" +
        "#chargement .remplissage{height:100%;width:0;border-radius:12px;background:linear-gradient(90deg,#c21f0a,#ff7a12,#ffe25a)}" +
        "#chargement i{position:absolute;bottom:-12px;width:7px;height:7px;border-radius:50%;background:#ffd23f;box-shadow:0 0 10px 3px #ff6a10;animation:braise linear infinite}" +
        "@keyframes braise{to{transform:translate(40px,-95vh);opacity:0}}" +
        "@media (prefers-reduced-motion:reduce){#chargement i{display:none}}" +
        "@media (orientation:portrait){#chargement{background-size:contain}}";
    document.head.appendChild(css);

    var ecran = document.createElement("div");
    ecran.id = "chargement";
    ecran.innerHTML = '<div class="zone"><span>0 %</span>' +
        '<div class="barre" role="progressbar" aria-valuemin="0" aria-valuemax="100"><div class="remplissage"></div></div></div>';
    // braises qui montent de la lave
    for (var i = 0; i < 22; i++) {
        var braise = document.createElement("i");
        braise.style.cssText = "left:" + (i * 37 % 100) + "%;animation-duration:" + (3 + i % 5) + "s;animation-delay:-" + (i * 0.7 % 5) + "s";
        ecran.insertBefore(braise, ecran.firstChild);
    }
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
        texte.textContent = n + " %";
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
