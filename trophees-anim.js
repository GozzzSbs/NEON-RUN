// Retour au lobby : les trophées gagnés volent jusqu'à la barre (façon Brawl Stars)
(function () {
    var menu = document.getElementById("menu");
    if (!menu) return;
    var vu = null, largeur = "", etaitAuLobby = false, enCours = false;

    function total() { return Number(localStorage.getItem("neonTrophies")) || 0; }
    function auLobby() {
        return !menu.classList.contains("hidden") && menu.getClientRects().length > 0 && !document.getElementById("rkEnd");
    }

    function fx(tag, css, texte) {
        var e = document.createElement(tag);
        e.textContent = texte;
        e.style.cssText = "position:fixed;left:0;top:0;z-index:9000;pointer-events:none;font-family:'Lilita One',system-ui,sans-serif;" + css;
        document.body.appendChild(e);
        return e;
    }

    function animer(avant, apres, largeurAvant) {
        var barre = document.getElementById("trophyCounter"), nombre = document.getElementById("trophyCount");
        if (!barre || !nombre) return;
        enCours = true;
        var gain = apres - avant;
        var jauge = barre.querySelector(".tb-bar i"), largeurApres = jauge ? jauge.style.width : "";
        var stage = document.getElementById("nr2Stage");
        var s = stage && stage.getClientRects().length ? stage.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
        var x = s.left + s.width / 2, y = s.top + s.height * 0.45;
        var cible = (barre.querySelector("#trophyCount") || barre).getBoundingClientRect();
        var cx = cible.left, cy = cible.top + cible.height / 2;

        nombre.textContent = avant;
        if (jauge) jauge.style.width = largeurAvant;

        var texte = fx("div", "font-size:54px;color:" + (gain > 0 ? "#fff" : "#ff6b7d") + ";-webkit-text-stroke:2px #000;text-shadow:0 4px 0 #000",
            (gain > 0 ? "+" : "") + gain);
        texte.animate([
            { transform: "translate(" + (x - 40) + "px," + (y - 60) + "px) scale(.3)", opacity: 0 },
            { transform: "translate(" + (x - 40) + "px," + (y - 110) + "px) scale(1.2)", opacity: 1, offset: 0.2 },
            { transform: "translate(" + (x - 40) + "px," + (y - 120) + "px) scale(1)", opacity: 1, offset: 0.8 },
            { transform: "translate(" + (x - 40) + "px," + (y - 150) + "px) scale(1)", opacity: 0 }
        ], { duration: 1500, fill: "forwards" }).onfinish = function () { texte.remove(); };

        function rebond() {
            barre.animate([{ transform: "scale(1)" }, { transform: "scale(1.14)", filter: "brightness(1.5)" }, { transform: "scale(1)" }], { duration: 180 });
        }
        function fini() {
            nombre.textContent = total();
            if (jauge) jauge.style.width = largeurApres;
            enCours = false;
        }

        // défaite : pas de coupes, le compteur descend
        if (gain < 0) {
            setTimeout(function () { rebond(); fini(); }, 600);
            return;
        }

        var n = Math.min(14, Math.max(4, gain)), arrivees = 0;
        for (var i = 0; i < n; i++) (function (i) {
            var coupe = fx("div", "font-size:44px;line-height:1;filter:drop-shadow(0 0 8px #ffc82e)", "🏆");
            var a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 110;
            var ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r * 0.7;
            var p = function (px, py, k) { return "translate(" + (px - 22) + "px," + (py - 22) + "px) scale(" + k + ")"; };
            coupe.animate([
                { transform: p(x, y, 0.2), opacity: 0 },
                { transform: p(ex, ey, 1.25), opacity: 1, offset: 0.25, easing: "ease-in-out" },
                { transform: p(ex, ey - 14, 1), opacity: 1, offset: 0.45, easing: "cubic-bezier(.55,0,.85,.4)" },
                { transform: p(cx, cy, 0.6), opacity: 1 }
            ], { duration: 1300, delay: i * 70, fill: "both" }).onfinish = function () {
                coupe.remove();
                arrivees++;
                nombre.textContent = Math.round(avant + gain * arrivees / n);
                rebond();
                if (arrivees === n) fini();
            };
        })(i);
    }

    setInterval(function () {
        var ici = auLobby();
        if (ici && !enCours) {
            var t = total(), jauge = document.querySelector("#trophyCounter .tb-bar i");
            if (!etaitAuLobby && vu !== null && t !== vu) animer(vu, t, largeur);
            else largeur = jauge ? jauge.style.width : "";
            vu = t;
        }
        etaitAuLobby = ici;
    }, 100);
})();
