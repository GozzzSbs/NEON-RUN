// Saison : à la fin, les persos au-dessus du rang 20 redescendent au rang 20,
// et les trophées en trop deviennent des diamants (1 trophée = 1 diamant). Voir saison.sql.
// Doit être chargé AVANT jeu.js.
(function () {
    var SAISONS = [
        { n: 1, fin: new Date("2027-01-02T01:00:00+01:00").getTime() }, // samedi 2 janvier, 1h
        { n: 2, fin: new Date("2027-01-09T21:00:00+01:00").getTime() }  // samedi 9 janvier, 21h
    ];
    var RANG20 = 380; // trophées du rang 20

    function lire(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
    function nombre(k) { return Number(localStorage.getItem(k)) || 0; }

    // le serveur donne les diamants et baisse le classement, puis on baisse les persos ici
    var base = null, occupe = false;
    async function terminer() {
        // la plus ancienne saison finie et pas encore appliquée sur ce compte
        var finie = SAISONS.find(function (x) { return Date.now() >= x.fin && !localStorage.getItem("neonSaison" + x.n); });
        if (occupe || !finie || !window.supabase) return;
        var CLE = "neonSaison" + finie.n; // commence par "neon" : suit la sauvegarde en ligne du compte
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

            var persos = lire("neonSkinTrophies"), perdus = 0, detail = [];
            Object.keys(persos).forEach(function (id) {
                if (persos[id] > RANG20) { detail.push({ id: id, avant: persos[id] }); perdus += persos[id] - RANG20; persos[id] = RANG20; }
            });
            var res = await base.rpc("neon_fin_saison", { p_perdus: perdus });
            if (res.error) { console.warn("Fin de saison :", res.error.message); return; } // on réessaiera

            localStorage.setItem("neonSkinTrophies", JSON.stringify(persos));
            localStorage.setItem("neonTrophies", Math.max(0, nombre("neonTrophies") - res.data));
            localStorage.setItem(CLE, "1");
            // gardé jusqu'au clic sur Récupérer (pas de préfixe "neon" : reste sur cet appareil)
            if (res.data) localStorage.setItem("saisonBilan", JSON.stringify({ persos: detail, total: res.data }));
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
        var actuelle = SAISONS.find(function (x) { return x.fin > Date.now(); }) || SAISONS[SAISONS.length - 1];
        var ms = actuelle.fin - Date.now();
        info.textContent = ms > 0 ? "⏳ Saison " + actuelle.n + " : fin dans " + reste(ms) : "Saison " + actuelle.n + " terminée";
    }

    // écran de fin de saison : les persos défilent un par un, les trophées deviennent des diamants
    function el(tag, texte, cls) {
        var e = document.createElement(tag);
        if (texte !== undefined) e.textContent = texte;
        if (cls) e.className = cls;
        return e;
    }
    function compter(duree, pas, fin) {
        var debut = performance.now();
        (function image(t) {
            var k = Math.max(0, Math.min(1, (t - debut) / duree));
            pas(k);
            if (k < 1) requestAnimationFrame(image); else fin();
        })(debut);
    }
    function ecranFin(bilan, essai) {
        var style = el("style", "#finSaison{position:fixed;inset:0;z-index:100007;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;overflow:hidden;color:#fff;font-family:'Lilita One',system-ui,sans-serif;text-align:center;text-shadow:0 3px 0 #0008;background:radial-gradient(circle,#2fa4ff,#0a47d1 75%)}" +
            "#finSaison h2{margin:0;padding:0 12px;font-weight:400;font-size:clamp(24px,4vw,44px);color:#6dfff0}" +
            "#finSaison .piste{position:relative;width:100%;height:290px}" +
            "#finSaison .rang{position:absolute;left:50%;top:0;display:flex;gap:24px;transition:transform .45s ease-out}" +
            "#finSaison .carte{width:170px;flex:none;font-size:20px;animation:fsPop .35s cubic-bezier(.2,1.6,.4,1) both}" +
            "#finSaison .image{height:200px;margin:6px 0;border:4px solid #000;border-radius:8px;background:#141833 center/cover;display:flex;align-items:flex-end;justify-content:center;font-size:26px}" +
            "#finSaison .image span{width:100%;background:#000b}" +
            "#finSaison .total{font-size:44px}#finSaison .total small{display:block;font-size:20px;color:#6dfff0}" +
            "#finSaison button{min-width:220px;padding:14px 30px;border:3px solid #000;border-radius:8px;background:#aeb4c2;color:#fff;font:28px 'Lilita One',system-ui,sans-serif;box-shadow:0 6px 0 #0007}" +
            "#finSaison button:enabled{background:#ffc61a;cursor:pointer}" +
            "@keyframes fsPop{from{transform:scale(1.5);opacity:0}}");
        var ecran = el("div"), piste = el("div", undefined, "piste"), rang = el("div", undefined, "rang");
        var total = el("div", undefined, "total"), somme = el("span", "💎 0"), bouton = el("button", "Récupérer");
        ecran.id = "finSaison";
        total.append(el("small", "TOTAL"), somme);
        piste.appendChild(rang);
        bouton.disabled = true;
        bouton.onclick = function () {
            if (!essai) localStorage.removeItem("saisonBilan");
            ecran.remove();
            style.remove();
        };
        ecran.append(el("h2", "La saison est terminée !"), piste, total, bouton);
        document.head.appendChild(style);
        document.body.appendChild(ecran);

        var donnes = 0, i = 0;
        (function suivant() {
            var p = bilan.persos[i++];
            if (!p) {
                somme.textContent = "💎 " + bilan.total;
                bouton.disabled = false;
                return;
            }
            // jamais plus que ce que le serveur a accordé
            var gain = Math.min(p.avant - RANG20, bilan.total - donnes);
            var carte = el("div", undefined, "carte"), image = el("div", undefined, "image");
            var coupes = el("span", "🏆 " + p.avant), diamants = el("div", "💎 0");
            image.style.backgroundImage = "url(carte-" + encodeURIComponent(p.id) + ".webp)";
            image.appendChild(coupes);
            carte.append(el("div", p.id.toUpperCase()), image, diamants);
            rang.appendChild(carte);
            // la nouvelle carte se place au centre, les précédentes glissent à gauche
            rang.style.transform = "translateX(" + -((i - 1) * 194 + 85) + "px)";
            setTimeout(function () {
                compter(800, function (k) {
                    coupes.textContent = "🏆 " + Math.round(p.avant - (p.avant - RANG20) * k);
                    diamants.textContent = "💎 " + Math.round(gain * k);
                    somme.textContent = "💎 " + Math.round(donnes + gain * k);
                }, function () {
                    donnes += gain;
                    setTimeout(suivant, 250);
                });
            }, 400);
        })();
    }

    // aperçu avec tes persos (ou des exemples si aucun ne dépasse le rang 20), sans rien changer
    function apercu() {
        var trophees = lire("neonSkinTrophies");
        var persos = Object.keys(trophees).filter(function (id) { return trophees[id] > RANG20; })
            .map(function (id) { return { id: id, avant: trophees[id] }; });
        if (!persos.length) persos = [{ id: "squelette", avant: 757 }, { id: "ninja", avant: 612 }, { id: "kareem", avant: 540 }];
        return { persos: persos, total: persos.reduce(function (t, p) { return t + p.avant - RANG20; }, 0) };
    }

    window.addEventListener("load", function () {
        afficher();
        setInterval(afficher, 5000);
        setTimeout(terminer, 8000); // laisse la sauvegarde en ligne se charger d'abord
        setInterval(terminer, 15000);
        var bilan = lire("saisonBilan");
        if (bilan.total) setTimeout(function () { ecranFin(bilan, false); }, 2500);

        // bouton d'aperçu dans l'espace développeur (il n'existe que pour le compte développeur)
        setInterval(function () {
            var fermer = document.getElementById("devClose");
            if (!fermer || document.getElementById("devSaison")) return;
            var bouton = el("button", "💎 VOIR LA FIN DE SAISON", "neon-dev-button");
            bouton.id = "devSaison";
            bouton.type = "button";
            bouton.onclick = function () {
                fermer.click();
                ecranFin(apercu(), true);
            };
            fermer.before(bouton);
        }, 1000);
    });
})();
