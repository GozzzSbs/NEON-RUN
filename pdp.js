/* pdp.js — photo de profil du lobby : une carte de skin + le pseudo en dessous */
(function () {
    var SKINS = ["jake", "tricky", "kareem", "ninja", "squelette", "skull"];
    var tuile = document.querySelector("#menu .nr2-player"), img = document.getElementById("nr2Avatar");
    if (!tuile || !img) return;

    function possede(id) { return id === "jake" || (typeof ownedSkins !== "undefined" && ownedSkins.includes(id)); }
    function choisie() {
        var id = localStorage.getItem("neonPdp");
        return SKINS.includes(id) && possede(id) ? id : "jake";
    }
    function afficher() { img.style.backgroundImage = "url(carte-" + choisie() + ".webp)"; }

    function ouvrir(apres) {
        var fond = document.createElement("div");
        fond.id = "pdpChoix";
        fond.innerHTML = "<div role='dialog' aria-label='Choisir ma photo de profil'><h2>Ma photo de profil</h2><div class='pdp-grille'></div><button type='button' class='pdp-fermer'>Fermer</button></div>";
        SKINS.forEach(function (id) {
            var b = document.createElement("button");
            b.type = "button";
            b.disabled = !possede(id);
            if (id === choisie()) b.className = "actif";
            b.innerHTML = "<img src='carte-" + id + ".webp' alt='" + id + "'>" + (b.disabled ? "<span>🔒</span>" : "");
            b.onclick = function () { localStorage.setItem("neonPdp", id); afficher(); fond.remove(); if (typeof apres === "function") apres(); };
            fond.querySelector(".pdp-grille").appendChild(b);
        });
        fond.onclick = function (e) { if (e.target === fond || e.target.className === "pdp-fermer") fond.remove(); };
        fond.style.zIndex = 100002;   // au-dessus de l'écran profil
        document.body.appendChild(fond);
    }

    tuile.setAttribute("role", "button");
    tuile.setAttribute("aria-label", "Voir mon profil");
    tuile.tabIndex = 0;
    window.choisirPdp = ouvrir;
    window.photoDeProfil = choisie;
    tuile.onclick = function () { afficher(); window.openAccount(); };
    tuile.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); window.openAccount(); } };
    afficher();
})();
