// Saison : à la fin, les persos au-dessus du rang 20 redescendent au rang 20,
// et les trophées en trop deviennent des diamants (1 trophée = 1 diamant). Voir saison.sql.
// Doit être chargé AVANT jeu.js.
(function () {
    var FIN = new Date("2027-01-09T21:00:00+01:00").getTime(); // samedi 9 janvier, 21h (heure de Paris)
    var NUMERO = 1;
    var RANG20 = 380; // trophées du rang 20
    var CLE = "neonSaison" + NUMERO; // commence par "neon" : suit la sauvegarde en ligne du compte

    function lire(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
    function nombre(k) { return Number(localStorage.getItem(k)) || 0; }

    // le serveur donne les diamants et baisse le classement, puis on baisse les persos ici
    var base = null, occupe = false;
    async function terminer() {
        if (occupe || Date.now() < FIN || localStorage.getItem(CLE) || !window.supabase) return;
        var menu = document.getElementById("menu");
        if (!menu || menu.classList.contains("hidden")) return; // jamais en pleine partie
        occupe = true;
        try {
            base = base || window.supabase.createClient(
                "https://xumhnzfrvyjiiwftarje.supabase.co",
                "sb_publishable_oJUFcIernBcgfNZqw9vBbA_TeNIJwHc",
                { auth: { autoRefreshToken: false } });
            var s = await base.auth.getSession();
            var user = s.data && s.data.session && s.data.session.user;
            if (!user || user.id !== localStorage.getItem("neonOwner")) return;

            var persos = lire("neonSkinTrophies"), perdus = 0;
            Object.keys(persos).forEach(function (id) {
                if (persos[id] > RANG20) { perdus += persos[id] - RANG20; persos[id] = RANG20; }
            });
            var res = await base.rpc("neon_fin_saison", { p_perdus: perdus });
            if (res.error) { console.warn("Fin de saison :", res.error.message); return; } // on réessaiera

            localStorage.setItem("neonSkinTrophies", JSON.stringify(persos));
            localStorage.setItem("neonTrophies", Math.max(0, nombre("neonTrophies") - res.data));
            localStorage.setItem(CLE, "1");
            if (res.data) sessionStorage.setItem("bilanSaison", res.data);
            location.reload();
        } finally { occupe = false; }
    }

    // lobby : temps restant et points star
    var info = document.createElement("div");
    info.style.cssText = "position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:50;white-space:nowrap;background:#14244dee;color:#fff;border:2px solid #ffd36b;border-radius:12px;padding:6px 14px;font:16px 'Lilita One',system-ui,sans-serif";

    function reste(ms) {
        var m = Math.floor(ms / 60000), j = Math.floor(m / 1440), h = Math.floor(m / 60) % 24;
        return j ? j + " j " + h + " h" : h + " h " + (m % 60) + " min";
    }
    function afficher() {
        var menu = document.getElementById("menu");
        if (!menu) return;
        if (!info.parentNode) menu.appendChild(info);
        var ms = FIN - Date.now();
        info.textContent = ms > 0 ? "⏳ Fin de saison dans " + reste(ms) : "Saison " + NUMERO + " terminée";
    }

    window.addEventListener("load", function () {
        afficher();
        setInterval(afficher, 5000);
        setTimeout(terminer, 8000); // laisse la sauvegarde en ligne se charger d'abord
        setInterval(terminer, 15000);
        var bilan = sessionStorage.getItem("bilanSaison");
        sessionStorage.removeItem("bilanSaison");
        if (bilan) {
            var note = document.createElement("div");
            note.textContent = "Fin de saison ! Tes persos reviennent au rang 20 : +" + bilan + " 💎 (clique pour fermer)";
            note.style.cssText = "position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:100006;width:max-content;max-width:90vw;background:#14244d;color:#fff;border:3px solid #ffd36b;border-radius:18px;padding:22px 28px;font:22px 'Lilita One',system-ui,sans-serif;cursor:pointer";
            note.onclick = function () { note.remove(); };
            document.body.appendChild(note);
        }
    });
})();
