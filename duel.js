/* duel.js : 1v1 entre amis. Le premier qui tombe a perdu. */
(function () {
    if (!window.supabaseClient && typeof supabaseClient === "undefined") return;
    var d = null, box = null, hud = null, starting = false, saved = null;
    var seed = null, counts = {};

    // même graine + même numéro de motif = même parcours chez les deux joueurs
    function rng(a) {
        return function () {
            a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    ["spawnObjects", "addExtraCoins", "spawnLavaSegment"].forEach(function (name, i) {
        var old = window[name];
        window[name] = function () {
            if (seed === null) return old.apply(this, arguments);
            var random = Math.random;
            counts[name] = (counts[name] || 0) + 1;
            Math.random = rng(seed + i * 1000003 + counts[name] * 7919);
            try { return old.apply(this, arguments); } finally { Math.random = random; }
        };
    });

    // scores en haut à gauche
    function scores() {
        if (!d || !hud) return;
        hud.textContent = me() + " : " + (d.mine === undefined ? Math.floor(score) : d.mine + " 💀") +
            "\n" + d.foe + " : " + (d.his === undefined ? d.foeScore || 0 : d.his + " 💀");
    }
    function leave() {
        seed = null;
        window.neonDuel = false;
        if (hud) hud.remove();
        hud = null;
        if (saved) { selectedMode = saved.mode; selectedMap = saved.map; saved = null; }
    }
    function me() { return localStorage.getItem("neonPlayerPseudo") || ""; }
    function same(a, b) { return String(a).toLowerCase() === String(b).toLowerCase(); }

    var ch = supabaseClient.channel("neon-duel");
    function send(type, to, data) {
        ch.send({ type: "broadcast", event: "duel", payload: Object.assign({ type: type, from: me(), to: to }, data) });
    }

    function show(text, buttons, bloque) {
        hide();
        box = document.createElement("div");
        // non bloquant : bandeau en haut, pour ne pas cacher la course
        box.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);z-index:100001;width:min(360px,92vw);box-sizing:border-box;padding:12px;text-align:center;background:#1b2f66;color:#fff;border:4px solid #0a0a18;border-radius:16px;font:20px 'Lilita One',system-ui;top:" + (bloque ? "35%" : "90px");
        var p = document.createElement("div");
        p.textContent = text;
        box.appendChild(p);
        (buttons || []).forEach(function (b) {
            var n = document.createElement("button");
            n.textContent = b[0];
            n.style.cssText = "width:auto;margin:10px 5px 0;padding:8px 14px;border:0;border-radius:8px;color:#fff;font:16px 'Lilita One',system-ui;cursor:pointer;background:" + (b[2] || "#18a558");
            n.onclick = function () { hide(); b[1](); };
            box.appendChild(n);
        });
        document.body.appendChild(box);
    }
    function hide() { if (box) box.remove(); box = null; }
    function stop() { if (d) { scores(); clearTimeout(d.wait); clearInterval(d.beat); } d = null; }
    function finish(text) { stop(); show(text, [["OK", function () {}]]); }

    function countdown(n) {
        var duel = d;
        if (!duel) return;
        if (n) {
            show("1v1 contre " + duel.foe + " : " + n, [], true);
            setTimeout(function () { if (d === duel) countdown(n - 1); }, 1000);
            return;
        }
        hide();
        var screen = document.getElementById("amScreen");
        if (screen) screen.remove();
        saved = saved || { mode: selectedMode, map: selectedMap };
        selectedMode = duel.mode;
        selectedMap = duel.map;
        seed = duel.seed;
        counts = {};
        window.neonDuel = true; // pas de trophées gagnés ni perdus (voir ranks.js)
        starting = true;
        try { window.startGame(); } finally { starting = false; }
        duel.live = true;
        duel.seen = performance.now();
        if (hud) hud.remove();
        hud = document.createElement("div");
        hud.style.cssText = "position:fixed;left:12px;top:80px;z-index:100000;white-space:pre;pointer-events:none;padding:8px 14px;background:#1b2f66dd;color:#fff;border:3px solid #0a0a18;border-radius:12px;font:20px/1.5 'Lilita One',system-ui";
        document.body.appendChild(hud);
        scores();
        duel.beat = setInterval(function () {
            scores();
            send("alive", duel.foe, { id: duel.id, score: duel.mine === undefined ? Math.floor(score) : duel.mine });
            if (performance.now() - duel.seen > 10000) finish("🏆 Gagné ! " + duel.foe + " s'est déconnecté.");
        }, 500);
    }

    function result() {
        var mine = d.mine, his = d.his, foe = d.foe;
        finish((mine > his ? "🏆 Gagné contre " : mine < his ? "💀 Perdu contre " : "🤝 Égalité avec ") + foe +
            " (" + mine + " / " + his + ")");
    }
    function died() {
        if (!d || !d.live || d.mine !== undefined) return;
        d.mine = Math.floor(score);
        scores();
        send("dead", d.foe, { id: d.id, score: d.mine });
        if (d.his !== undefined) result();
        else show("Tu es tombé à " + d.mine + ". " + d.foe + " court encore...");
    }

    async function received(m) {
        if (!me() || !same(m.to, me())) return;
        if (m.type === "invite") {
            if (d) return send("no", m.from, { id: m.id, busy: true });
            var res = await supabaseClient.rpc("friend_list", { p_moi: me() });
            var friend = (res.data || []).some(function (f) { return f.accepted && same(f.pseudo, m.from); });
            if (!friend || d) return;
            if (running) return send("no", m.from, { id: m.id, busy: true });
            d = { id: m.id, foe: m.from, mode: m.mode, map: m.map, seed: m.seed };
            d.wait = setTimeout(function () { stop(); hide(); }, 30000);
            show(m.from + " te défie en 1v1 !", [
                ["Accepter", function () { clearTimeout(d.wait); send("yes", d.foe, { id: d.id }); countdown(3); }],
                ["Refuser", function () { send("no", d.foe, { id: d.id }); stop(); }, "#e23b4e"]
            ], true);
            return;
        }
        if (!d || m.id !== d.id || !same(m.from, d.foe)) return;
        d.seen = performance.now();
        if (m.type === "alive") { d.foeScore = m.score; scores(); }
        if (m.type === "yes" && d.asked) { d.asked = false; clearTimeout(d.wait); countdown(3); }
        else if (m.type === "no") finish(m.from + (m.busy ? " est déjà en partie." : " a refusé."));
        else if (m.type === "cancel") finish(m.from + " a annulé le défi.");
        else if (m.type === "dead") {
            d.his = m.score;
            scores();
            if (d.mine !== undefined) result();
            else show("🏆 " + d.foe + " est tombé à " + m.score + ". Dépasse son score !");
        }
    }

    ch.on("broadcast", { event: "duel" }, function (e) { received(e.payload); }).subscribe();

    window.NeonDuel = {
        invite: function (foe) {
            if (d) return;
            d = { id: Date.now() + "-" + Math.random().toString(36).slice(2), foe: foe, mode: selectedMode, map: selectedMap, seed: Math.floor(Math.random() * 1e9), asked: true };
            send("invite", foe, { id: d.id, mode: d.mode, map: d.map, seed: d.seed });
            d.wait = setTimeout(function () { finish(foe + " ne répond pas."); }, 30000);
            show("En attente de " + foe + "...", [["Annuler", function () { send("cancel", foe, { id: d.id }); stop(); }, "#e23b4e"]], true);
        }
    };

    // branchement sur le jeu
    var oldEnd = window.endGame;
    window.endGame = function () {
        var first = !gameEnded, r = oldEnd.apply(this, arguments);
        if (first) died();
        return r;
    };
    var oldStart = window.startGame;
    window.startGame = function () {
        // lancer une partie normale annule un défi pas encore commencé
        if (!starting && d && !d.live) { send(d.asked ? "cancel" : "no", d.foe, { id: d.id }); stop(); hide(); }
        if (!starting) leave();
        return oldStart.apply(this, arguments);
    };
    var oldMenu = window.backToMenu;
    window.backToMenu = function () { died(); leave(); return oldMenu.apply(this, arguments); };
    var oldPause = window.pauseGame;
    window.pauseGame = function () { if (!(d && d.live && d.mine === undefined)) return oldPause.apply(this, arguments); };
    // changer d'onglet pendant un duel = abandon (sinon le jeu se fige et on ne tombe jamais)
    document.addEventListener("visibilitychange", function () {
        if (document.hidden && d && d.live && d.mine === undefined) window.endGame("Tu as quitté le duel");
    });
})();
