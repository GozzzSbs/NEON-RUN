/* « Mes persos » : les 3 personnages aux plus de trophées, sur mon profil */
(function () {
    function lire(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
    var style = document.createElement("style");
    style.textContent = ".mp{margin:14px 0}.mp h2{margin:0 0 8px;font:400 22px 'Lilita One',system-ui;color:#fff}.mp>div{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}" +
        ".mp article{display:flex;align-items:center;gap:12px;padding:10px;border-radius:12px;background:#1c1670;color:#fff;font:17px 'Lilita One',system-ui;min-width:0}" +
        ".mp img{width:58px;height:74px;object-fit:cover;border-radius:10px;border:3px solid #000}.mp small{display:block;font-size:12px;color:#cfd0ff}";
    document.head.appendChild(style);
    var IDS = ["jake", "kareem", "ninja", "tricky", "squelette", "skull"];
    var URL = "https://xumhnzfrvyjiiwftarje.supabase.co", KEY = "sb_publishable_oJUFcIernBcgfNZqw9vBbA_TeNIJwHc", envoye = "";
    function moi() { return localStorage.getItem("neonPlayerPseudo"); }
    function mesTrois() {
        var t = lire("neonSkinTrophies"), g = lire("neonSkinGames");
        return IDS.filter(function (id) { return t[id] > 0 || g[id] > 0; })
            .sort(function (a, b) { return (t[b] || 0) - (t[a] || 0) || (g[b] || 0) - (g[a] || 0); }).slice(0, 3)
            .map(function (id) { return { id: id, t: Number(t[id]) || 0, g: Number(g[id]) || 0 }; });
    }
    // publie mes 3 persos (avec le jeton de connexion du jeu) pour que les autres les voient
    function publier() {
        var s = lire("sb-xumhnzfrvyjiiwftarje-auth-token"), liste = mesTrois(), texte = moi() + JSON.stringify(liste);
        if (!s.access_token || !s.user || !moi() || !liste.length || texte === envoye || s.expires_at * 1000 < Date.now()) return;
        fetch(URL + "/rest/v1/neon_persos?on_conflict=pseudo", {
            method: "POST",
            headers: { apikey: KEY, Authorization: "Bearer " + s.access_token, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
            body: JSON.stringify({ pseudo: moi(), user_id: s.user.id, persos: liste })
        }).then(function (r) { if (r.ok) envoye = texte; else console.warn("Mes persos : envoi refusé", r.status); }).catch(function () {});
    }
    setTimeout(publier, 4000);
    setInterval(publier, 30000);

    function afficher(road, titre, liste) {
        var cartes = (Array.isArray(liste) ? liste : []).filter(function (p) { return p && IDS.indexOf(p.id) >= 0; }).slice(0, 3).map(function (p) {
            var n = Number(p.t) || 0, parties = Number(p.g) || 0;
            return "<article><img src='carte-" + p.id + ".webp?v=2' alt=''><span>" + p.id.toUpperCase() +
                "<small>Rang " + Math.min(35, Math.floor(n / 20) + 1) + " · 🏆 " + n + "</small><small>" + parties + " partie" + (parties > 1 ? "s" : "") + "</small></span></article>";
        });
        if (!cartes.length || !road.isConnected) return;
        var bloc = document.createElement("section");
        bloc.className = "mp";
        bloc.innerHTML = "<h2>" + titre + "</h2><div>" + cartes.join("") + "</div>";
        road.after(bloc);
    }
    new MutationObserver(function () {
        var road = document.querySelector("#rkProfile .rk-road");
        if (!road || road.dataset.mp) return;
        var nom = road.parentNode.querySelector(".rk-name b");
        if (!nom) return;
        road.dataset.mp = "1";
        var pseudo = nom.textContent;
        if (pseudo === moi()) return afficher(road, "Mes persos", mesTrois());
        fetch(URL + "/rest/v1/neon_persos?select=persos&pseudo=eq." + encodeURIComponent(pseudo), { headers: { apikey: KEY } })
            .then(function (r) { return r.ok ? r.json() : []; })
            .then(function (l) { if (l[0]) afficher(road, "Ses persos", l[0].persos); }).catch(function () {});
    }).observe(document.body, { childList: true, subtree: true });
})();
