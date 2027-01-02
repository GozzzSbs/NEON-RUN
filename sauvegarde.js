/* sauvegarde.js — chaque compte a SA progression, gardée dans le navigateur et sur Supabase.
   À lancer une fois dans Supabase : sauvegardes.sql (sans ça, seule la séparation locale marche). */
(function () {
    "use strict";
    // réglages de l'appareil : communs à tous les comptes
    var APPAREIL = ["neonSettings", "neonMuted", "neonPlayerPseudo", "neonPseudo", "neonOwner", "neonSaveEnvois", "neonSaveBase"];
    var lus = [];
    try { lus = JSON.parse(localStorage.getItem("neonSaveEnvois")) || []; } catch (e) {}
    var uid = null, pret = false, enLigne = false, dernier = "", recharge = false, envoiEnCours = false, envoyes = lus; // les derniers envois, gardés même si le jeu est fermé avant la réponse

    function estDuCompte(k) {
        return (k.indexOf("neon") === 0 && k.indexOf("neonSave:") !== 0 && APPAREIL.indexOf(k) < 0) || k === "dailyChallengesData";
    }
    function photo() {
        var d = {};
        Object.keys(localStorage).sort().forEach(function (k) { if (estDuCompte(k)) d[k] = localStorage.getItem(k); });
        return d;
    }
    function remplacer(d) {
        Object.keys(localStorage).filter(estDuCompte).forEach(function (k) { localStorage.removeItem(k); });
        Object.keys(d).forEach(function (k) { if (estDuCompte(k)) localStorage.setItem(k, d[k]); });
    }
    // clés triées : Supabase ne les rend pas dans le même ordre que le navigateur
    function sansDate(d) {
        var c = {};
        Object.keys(d || {}).sort().forEach(function (k) { if (k !== "neonSaveStamp") c[k] = d[k]; });
        return JSON.stringify(c);
    }
    // une progression vide ne doit jamais écraser une vraie
    function vide(d) { return !d || ["neonTrophies", "neonWallet", "neonCoins", "neonDiamonds", "neonRankedGames"].every(function (k) { return !(Number(d[k]) > 0); }); }
    // les compteurs de parties ne font que monter : ils disent quel côté a la progression la plus récente
    function lire(t) { try { return JSON.parse(t) || {}; } catch (e) { return {}; } }
    function enAvance(a, b) {
        var ga = lire(a.neonSkinGames), gb = lire(b.neonSkinGames);
        return {
            rang: Number(a.neonRankedGames || 0) > Number(b.neonRankedGames || 0),
            persos: Object.keys(ga).filter(function (id) { return ga[id] > (gb[id] || 0); })
        };
    }
    // progression en ligne, sans perdre les rangs gagnés ici mais jamais arrivés en ligne
    function fusionner(local, distant) {
        var d = Object.assign({}, distant), a = enAvance(local, distant);
        if (a.rang) { d.neonTrophies = local.neonTrophies; d.neonRankedGames = local.neonRankedGames; }
        if (a.persos.length) {
            var t = lire(d.neonSkinTrophies), g = lire(d.neonSkinGames);
            var tl = lire(local.neonSkinTrophies), gl = lire(local.neonSkinGames);
            a.persos.forEach(function (id) { t[id] = tl[id] || 0; g[id] = gl[id]; });
            d.neonSkinTrophies = JSON.stringify(t); d.neonSkinGames = JSON.stringify(g);
        }
        return d;
    }
    // dernière version commune à ce navigateur et à la base
    function noter(id, texte) {
        dernier = texte;
        try { localStorage.setItem("neonSaveBase", JSON.stringify({ u: id, d: texte })); } catch (e) {}
    }
    // ce qui a été changé ici (cape, traînée...) est gardé, le reste vient de la base
    function melanger(id, local, distant) {
        var note = lire(localStorage.getItem("neonSaveBase"));
        if (note.u !== id || !note.d) return Object.assign({}, distant);
        // si la base en ligne est un de nos envois (réponse perdue), c'est lui la référence : rien n'est compté deux fois
        var envoi = sansDate(distant);
        var base = lire(envoyes.indexOf(envoi) >= 0 ? envoi : note.d), d = Object.assign({}, distant);
        function change(k) { return local[k] !== base[k]; }
        Object.keys(Object.assign({}, base, local)).forEach(function (k) {
            if (k === "neonSaveStamp" || !change(k)) return;
            if (local[k] === undefined) delete d[k]; else d[k] = local[k];
        });
        // objets débloqués : on garde ceux gagnés des deux côtés, on retire ceux enlevés d'un côté
        ["neonOwnedSkins", "neonOwnedCapes", "neonOwnedAccessories", "neonOwnedTrails", "neonOwnedAuras",
            "neonGoldOwned", "neonBadges", "neonPassS2Claimed", "neonRoad2"].forEach(function (k) {
            if (local[k] === undefined && distant[k] === undefined) return;
            function liste(o) { try { var t = JSON.parse(o[k]); return Array.isArray(t) ? t : []; } catch (e) { return []; } }
            var b = liste(base), l = local[k] === undefined ? b : liste(local), s = liste(distant); // clé effacée par la déconnexion : rien n'a été retiré
            var tout = s.concat(l.filter(function (x) { return s.indexOf(x) < 0; }));
            d[k] = JSON.stringify(tout.filter(function (x) { return b.indexOf(x) < 0 || (l.indexOf(x) >= 0 && s.indexOf(x) >= 0); }));
        });
        // pièces : si les deux appareils en ont gagné ou dépensé, on additionne les deux différences
        ["neonWallet", "neonCoins", "neonRunsPlayed"].forEach(function (k) {
            if (change(k) && distant[k] !== base[k] && local[k] !== distant[k])
                d[k] = String(Math.max(0, Number(distant[k] || 0) + Number(local[k] || 0) - Number(base[k] || 0)));
        });
        // pass de combat : le plus avancé gagne
        function avance(o) { return Number(o.neonPassS2Level || 1) * 100000 + Number(o.neonPassS2XP || 0); }
        var passe = avance(local) > avance(distant) ? local : distant;
        ["neonPassS2Level", "neonPassS2XP"].forEach(function (k) { if (passe[k] !== undefined) d[k] = passe[k]; });
        // classé : le côté qui a joué le plus de parties
        if (Number(distant.neonRankedGames || 0) > Number(local.neonRankedGames || 0))
            ["neonRankedGames", "neonTrophies"].forEach(function (k) { if (distant[k] !== undefined) d[k] = distant[k]; });
        // persos : pareil, un par un
        var gl = lire(local.neonSkinGames), gs = lire(distant.neonSkinGames);
        var tl = lire(local.neonSkinTrophies), ts = lire(distant.neonSkinTrophies);
        var g = lire(d.neonSkinGames), t = lire(d.neonSkinTrophies);
        Object.keys(Object.assign({}, gl, gs)).forEach(function (p) {
            if ((gl[p] || 0) === (gs[p] || 0)) return;
            var ici = (gl[p] || 0) > (gs[p] || 0);
            g[p] = ici ? gl[p] : gs[p]; t[p] = (ici ? tl[p] : ts[p]) || 0;
        });
        if (d.neonSkinGames !== undefined || Object.keys(g).length) { d.neonSkinGames = JSON.stringify(g); d.neonSkinTrophies = JSON.stringify(t); }
        return d;
    }
    function relancer() { recharge = true; location.reload(); }

    // appelée au démarrage, à la connexion et à l'inscription ; renvoie true si la page se recharge
    async function changerCompte(id, pseudo) {
        var res = await supabaseClient.from("neon_saves").select("data, updated_at").eq("user_id", id).maybeSingle();
        if (res.error) console.warn("Sauvegarde en ligne :", res.error.message);
        var ligne = res.error ? null : res.data;
        var ancien = localStorage.getItem("neonOwner");

        if (ligne && vide(ligne.data) && (!ancien || ancien === id) && !vide(photo())) {
            localStorage.setItem("neonOwner", id);
            localStorage.setItem("neonSaveStamp", ligne.updated_at);
            uid = id; enLigne = true; dernier = "";
            return false;
        }

        // même compte et même progression (ou celle qu'on vient d'envoyer) : pas besoin de recharger
        if (ligne && ancien === id && (sansDate(ligne.data) === sansDate(photo()) || envoyes.indexOf(sansDate(ligne.data)) >= 0)) {
            localStorage.setItem("neonSaveStamp", ligne.updated_at);
            uid = id; enLigne = true; noter(id, sansDate(ligne.data));
            return false;
        }

        if (ancien && ancien !== id) {
            // autre compte : on range la progression de l'ancien et on sort celle du nouveau
            localStorage.setItem("neonSave:" + ancien, JSON.stringify(photo()));
            var rangee = {};
            try { rangee = JSON.parse(localStorage.getItem("neonSave:" + id)) || {}; } catch (e) {}
            if (ligne && rangee.neonSaveStamp !== ligne.updated_at)
                rangee = Object.assign(fusionner(rangee, ligne.data), { neonSaveStamp: ligne.updated_at });
            remplacer(rangee);
        } else if (ligne && localStorage.getItem("neonSaveStamp") !== ligne.updated_at) {
            // le compte a avancé sur un autre appareil
            var recue = ancien === id ? fusionner(photo(), melanger(id, photo(), ligne.data)) : Object.assign({}, ligne.data);
            recue.neonSaveStamp = ligne.updated_at;
            remplacer(recue);
            noter(id, sansDate(ligne.data));
        } else {
            localStorage.setItem("neonOwner", id);
            uid = id; enLigne = !res.error; dernier = "";
            if (ligne) noter(id, sansDate(ligne.data));
            return false;
        }
        localStorage.setItem("neonOwner", id);
        localStorage.setItem("neonPlayerPseudo", pseudo);
        relancer();
        return true;
    }

    async function envoyer() {
        if (!uid || !enLigne || recharge || envoiEnCours || localStorage.getItem("neonOwner") !== uid) return;
        var data = photo(), texte = sansDate(data);
        if (texte === dernier) return;
        if (vide(data)) return;
        delete data.neonSaveStamp;
        envoiEnCours = true;
        envoyes = envoyes.concat(texte).slice(-5);
        try { localStorage.setItem("neonSaveEnvois", JSON.stringify(envoyes)); } catch (e) {}
        try {
            var stamp = localStorage.getItem("neonSaveStamp"), maintenant = new Date().toISOString();
            var table = supabaseClient.from("neon_saves");
            // la mise à jour ne passe que si personne d'autre n'a enregistré entre-temps
            var res = stamp
                ? await table.update({ data: data, updated_at: maintenant }).eq("user_id", uid).eq("updated_at", stamp).select("updated_at")
                : await table.insert({ user_id: uid, data: data, updated_at: maintenant }).select("updated_at");
            if (res.error) console.warn("Sauvegarde en ligne :", res.error.message);
            else if (res.data.length) { localStorage.setItem("neonSaveStamp", res.data[0].updated_at); noter(uid, texte); }
            else await rattraper();
        } finally { envoiEnCours = false; }
    }

    // l'enregistrement en ligne a changé : on ne recharge jamais la page en cours de jeu
    async function rattraper() {
        var res = await supabaseClient.from("neon_saves").select("data, updated_at").eq("user_id", uid).maybeSingle();
        if (res.error || !res.data) return;
        var enBase = sansDate(res.data.data);
        if (enBase === sansDate(photo()) || envoyes.indexOf(enBase) >= 0) {
            // c'était notre propre envoi : on reprend juste sa date
            localStorage.setItem("neonSaveStamp", res.data.updated_at);
            noter(uid, enBase);
            return;
        }
        // un autre appareil a joué : on n'écrase rien, on fusionne au prochain retour au menu
        enLigne = false;
        var attente = setInterval(function () {
            var menu = document.getElementById("menu");
            if (!menu || menu.classList.contains("hidden")) return; // jamais en pleine partie
            clearInterval(attente);
            relancer();
        }, 1000);
    }

    // prévient quand ce navigateur n'est pas connecté au compte du joueur : rien n'est alors envoyé
    function alerter() {
        if (!localStorage.getItem("neonPlayerPseudo") || document.getElementById("neonNonSync")) return;
        var b = document.createElement("div");
        b.id = "neonNonSync";
        b.textContent = "⚠️ Progression non synchronisée : reconnecte-toi avec ton pseudo (clique pour fermer)";
        b.style.cssText = "position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:100003;width:max-content;max-width:92vw;background:#c41f38;color:#fff;border-radius:12px;padding:10px 18px;font:17px 'Lilita One',system-ui;text-align:center;cursor:pointer";
        b.onclick = function () { b.remove(); };
        document.body.appendChild(b);
    }

    // fin de partie : envoi immédiat, avec un bandeau rouge tant que ce n'est pas enregistré
    var essaiSuivant = null;
    window.neonSauver = async function (essai) {
        essai = essai || 0;
        clearTimeout(essaiSuivant);
        if (!localStorage.getItem("neonPlayerPseudo") || recharge) return;
        try { await envoyer(); } catch (e) { console.warn("Sauvegarde en ligne :", e); }
        var b = document.getElementById("neonPasSauve");
        if (uid && enLigne) {
            // envoi pas encore confirmé : on réessaie sans afficher de message
            if (b) b.remove();
            if (sansDate(photo()) !== dernier && essai < 10) essaiSuivant = setTimeout(function () { window.neonSauver(essai + 1); }, 3000);
            return;
        }
        if (!b) {
            b = document.createElement("div");
            b.id = "neonPasSauve";
            b.style.cssText = "position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:100005;width:max-content;max-width:92vw;background:#c41f38;color:#fff;border-radius:12px;padding:10px 18px;font:17px 'Lilita One',system-ui;text-align:center;cursor:pointer";
            b.onclick = function () { b.remove(); };
            document.body.appendChild(b);
        }
        b.textContent = "⚠️ Partie NON sauvegardée en ligne : reconnecte-toi avec ton pseudo";
        if (essai < 10) essaiSuivant = setTimeout(function () { window.neonSauver(essai + 1); }, 3000);
    };

    window.neonChangerCompte = changerCompte;
    window.neonCompteOk = function () { return pret && !recharge; };

    async function demarrer() {
        try {
            if (typeof supabaseClient === "undefined" || !supabaseClient) return;
            var s = await supabaseClient.auth.getSession();
            var user = s.data && s.data.session && s.data.session.user;
            if (!user) return alerter();
            var moi = await supabaseClient.from("neon_players").select("pseudo").eq("auth_user_id", user.id).maybeSingle();
            // le compte développeur (autre pseudo) ne touche pas aux sauvegardes
            if (moi.data && moi.data.pseudo === localStorage.getItem("neonPlayerPseudo")) await changerCompte(user.id, moi.data.pseudo);
            else alerter();
        } catch (e) { console.warn("Sauvegarde :", e); }
        finally { pret = true; }
    }
    demarrer();
    setInterval(envoyer, 5000);
    document.addEventListener("visibilitychange", function () { if (document.hidden) envoyer(); });
})();
