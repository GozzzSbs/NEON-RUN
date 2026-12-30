/* route.js — route des trophées horizontale, jusqu'à 1000 */
(function () {
    // gems = gemmes (diamants), box = "big" (Boîte Cadeau) ou "mega" (Méga Boîte Néon)
    // soon = case en attente : remplace-la plus tard par la vraie récompense
    var ROUTE = [
        { t: 50, gems: 10 }, { t: 100, box: "big" }, { t: 150, gems: 15 }, { t: 200, gems: 20 },
        { t: 250, box: "mega" }, { t: 350, gems: 25 }, { t: 400, box: "big" }, { t: 500, skin: "prince" },
        { t: 600, gems: 30 }, { t: 700, box: "mega" }, { t: 800, gems: 40 }, { t: 900, box: "mega" },
        { t: 1000, soon: "Cape" }
    ];
    var NOMS = { big: "Boîte Cadeau", mega: "Méga Boîte Néon" };

    function prises() {
        try { return JSON.parse(localStorage.getItem("neonRoad2")) || []; } catch (e) { return []; }
    }
    function dispo(r) { return !r.soon && playerTrophies >= r.t && !prises().includes(r.t); }
    window.neonRoadPending = function () { return ROUTE.some(dispo); };

    var road = document.getElementById("trophyRoad");
    road.innerHTML = "<header><h1>Route des trophées</h1><p>🏆 <span id='roadTrophyCount'>0</span> / 1000</p>" +
        "<button type='button' class='rt-fermer' aria-label='Fermer'>✕</button></header><div id='trophyMilestones'></div>";
    var piste = road.querySelector("#trophyMilestones");
    road.querySelector(".rt-fermer").onclick = function () { road.style.display = "none"; };
    piste.addEventListener("wheel", function (e) { piste.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });

    function dessiner() {
        var avant = 0;
        piste.innerHTML = "";
        ROUTE.forEach(function (r) {
            var col = document.createElement("div"), prise = prises().includes(r.t);
            var pct = Math.max(0, Math.min(1, (playerTrophies - avant) / (r.t - avant))) * 100;
            var art = r.skin ? "<img src='carte-prince.webp' alt=''><b>Prince K</b>" : r.soon ? "<i>?</i><b>" + r.soon + "</b>" :
                r.box ? "<img src='coffre-" + r.box + ".webp' alt=''><b>" + NOMS[r.box] + "</b>" :
                "<i>💎</i><b>" + r.gems + " gemmes</b>";
            col.className = "rt-col" + (dispo(r) ? " dispo" : "") + (prise ? " prise" : "") + (r.soon ? " bientot" : "");
            col.innerHTML = "<button type='button' class='rt-carte'>" + art + "<small>" +
                (prise ? "✔ Récupéré" : r.soon ? "Bientôt" : dispo(r) ? "Récupérer" : "🔒") + "</small></button>" +
                "<div class='rt-barre'><span style='width:" + pct + "%'></span></div>" +
                "<em class='" + (playerTrophies >= r.t ? "ok" : "") + "'>🏆 " + r.t + "</em>";
            var btn = col.querySelector("button");
            btn.disabled = !dispo(r);
            btn.onclick = function () { prendre(r); };
            piste.appendChild(col);
            avant = r.t;
        });
    }

    function prendre(r) {
        if (!dispo(r) || (r.box && !window.neonFreeBox)) return;
        localStorage.setItem("neonRoad2", JSON.stringify(prises().concat(r.t)));
        if (r.skin) {
            if (ownedSkins.indexOf(r.skin) < 0) { ownedSkins.push(r.skin); saveShop(); }
            if (window.revealSkin) window.revealSkin(r.skin);
        } else if (r.gems) {
            updateShopWallet();
            shopDiamonds += r.gems;
            window.neonDiamants.gagner("route", r.t, r.gems);
            localStorage.setItem("neonDiamonds", shopDiamonds);
            updateShopWallet();
        } else window.neonFreeBox(r.box, dessiner);
        dessiner();
        if (window.neonRefreshTrophies) window.neonRefreshTrophies();
    }

    window.updateTrophyRoad = function () {
        dessiner();
        // on arrive directement sur la première récompense à prendre ou à débloquer
        setTimeout(function () {
            var cible = piste.querySelector(".dispo") || piste.querySelector(".rt-col:has(em:not(.ok))") || piste.lastChild;
            piste.scrollLeft = cible.offsetLeft - piste.clientWidth / 2 + cible.offsetWidth / 2;
        }, 0);
    };
    if (window.neonRefreshTrophies) window.neonRefreshTrophies();
})();
