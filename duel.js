/* duel.js : 1v1 entre amis, premier à 3 points.
   Tomber ou ramasser une pièce arrête la manche pour les deux joueurs, l'autre marque le point.
   L'hôte (celui qui invite) arbitre et envoie son état deux fois par seconde. */
(function () {
    if (!window.supabaseClient && typeof supabaseClient === "undefined") return;
    var WIN = 3, PREP = 10; // points pour gagner, secondes entre les manches
    var d = null, box = null, ui = null, starting = false, saved = null;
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

    function me() { return localStorage.getItem("neonPlayerPseudo") || ""; }
    function same(a, b) { return String(a).toLowerCase() === String(b).toLowerCase(); }
    function look() {
        return {
            skin: localStorage.getItem("neonEquippedSkin") || "jake",
            cape: localStorage.getItem("neonEquippedCape") || "",
            acc: localStorage.getItem("neonEquippedAccessory") || "",
            trophies: Number(localStorage.getItem("neonTrophies")) || 0
        };
    }

    var css = document.createElement("style");
    css.textContent =
        // pendant un duel, pas de score en haut à gauche
        "body.neon-duel .player-game-info{visibility:hidden!important}" +
        "#dvScreen{position:fixed;inset:0;z-index:100005;overflow:auto;display:flex;background:#a9e3e4 url('lobby-japon.jpg') center/cover no-repeat;color:#0f1b33;font:700 16px system-ui,'Segoe UI',sans-serif;text-align:center}" +
        "#dvScreen .dv-wrap{position:relative;z-index:1;margin:auto;width:min(760px,96vw);padding:16px 0;text-shadow:0 0 4px #fff,0 0 10px #fff}" +
        // pétales de sakura qui tombent derrière les personnages
        "#dvScreen .dv-petales{position:fixed;inset:0;overflow:hidden;pointer-events:none}" +
        "#dvScreen .dv-petales b{position:absolute;top:-24px;border-radius:100% 0 100% 0;background:linear-gradient(135deg,#ffd9e8,#f783ac);animation:dvPetale linear infinite}" +
        "@keyframes dvPetale{to{transform:translate(14vw,calc(100vh + 60px)) rotate(720deg)}}" +
        "@media (prefers-reduced-motion:reduce){#dvScreen .dv-petales{display:none}}" +
        "#dvScreen .dv-sub{margin:0;font-size:14px;color:#33415c}" +
        "#dvScreen h1{margin:2px 0 8px;padding:0;background:none;color:#0f1b33;-webkit-text-fill-color:#0f1b33;font:900 clamp(34px,7vw,52px)/1.1 system-ui,'Segoe UI',sans-serif;letter-spacing:-1px}" +
        "#dvScreen .dv-duel{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}" +
        "#dvScreen .dv-stage{position:relative;height:clamp(180px,34vh,300px)}" +
        "#dvScreen .dv-stage canvas{position:relative;width:100%;height:100%;display:block;background:none;border:0;border-radius:0}" +  // sans le cadre bleu de style.css
        "#dvScreen .dv-stage i{position:absolute;left:50%;bottom:4%;width:130px;height:30px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(#0f1b3340,#0f1b3300 70%)}" +
        "#dvScreen .dv-foe .dv-stage i{border:5px solid #d9a32b;box-sizing:border-box}" +
        "#dvScreen .dv-name{font-size:22px;font-weight:900;color:#1488d8;overflow-wrap:anywhere}" +
        "#dvScreen .dv-foe .dv-name{color:#d92b3f}" +
        "#dvScreen .dv-tro{font-size:14px;color:#33415c}" +
        "#dvScreen .dv-score{font-size:clamp(40px,9vw,68px);font-weight:900;white-space:nowrap}" +
        "#dvScreen .dv-foot{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:14px;margin:18px auto 0;min-height:52px;width:fit-content;max-width:100%;box-sizing:border-box;padding:8px 22px;border-radius:32px;background:#ffffffd9;box-shadow:0 8px 24px #0f1b3326;text-shadow:none}" +
        "#dvScreen .dv-count{font-size:38px;font-weight:900;vertical-align:middle;margin-left:6px}" +
        "#dvScreen button{width:auto;margin:0;padding:12px 30px;border:0;border-radius:99px;background:linear-gradient(#ffd84a,#f7bd13);color:#2b2100;box-shadow:0 6px 16px #f7bd1366;font:900 16px system-ui,'Segoe UI',sans-serif;cursor:pointer;text-shadow:none}" +
        "#dvScreen button:disabled{opacity:.6;cursor:default;box-shadow:none}" +
        "#dvScreen button.dv-quit{background:none;color:#33415c;box-shadow:none;padding:8px 12px}";
    document.head.appendChild(css);

    var ch = supabaseClient.channel("neon-duel");
    function send(type, to, data) {
        ch.send({ type: "broadcast", event: "duel", payload: Object.assign({ type: type, from: me(), to: to }, data) });
    }

    function show(text, buttons) {
        hide();
        box = document.createElement("div");
        box.style.cssText = "position:fixed;left:50%;top:35%;transform:translateX(-50%);z-index:100006;width:min(360px,92vw);box-sizing:border-box;padding:12px;text-align:center;background:#1b2f66;color:#fff;border:4px solid #0a0a18;border-radius:16px;font:20px 'Lilita One',system-ui";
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

    // ---------- écran entre les manches ----------
    function el(tag, cls, text, parent) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        if (parent) parent.appendChild(n);
        return n;
    }
    // le personnage 3D d'un joueur (skin, cape, couronne)
    function hero(stage, info) {
        try {
            var r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
            r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
            cam.position.set(0, 1.25, 5.2);
            cam.lookAt(0, 1, 0);
            scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4cff, 1.0));
            var light = new THREE.DirectionalLight(0xffffff, 1.1);
            light.position.set(3, 6, 5);
            scene.add(light);
            var rig = window.NeonAvatar.create(function () { return info; });
            scene.add(rig.hero);
            rig.build();
            stage.appendChild(r.domElement);
            return {
                draw: function (dt, t) {
                    var w = stage.clientWidth, h = stage.clientHeight;
                    if (!w || !h) return;
                    r.setSize(w, h, false);
                    cam.aspect = w / h;
                    cam.updateProjectionMatrix();
                    rig.anim(dt);
                    rig.moveCape(t);
                    rig.hero.rotation.y = Math.sin(t * 0.7) * 0.25;
                    r.render(scene, cam);
                },
                stop: function () { rig.dispose(); r.dispose(); r.forceContextLoss(); }
            };
        } catch (e) { console.warn("Aperçu 1v1 :", e); return null; }
    }
    function openScreen() {
        if (ui) return;
        var root = el("div");
        root.id = "dvScreen";
        var petals = el("div", "dv-petales", undefined, root);
        for (var i = 0; i < 36; i++) {
            var b = el("b", "", undefined, petals), size = 9 + Math.random() * 11, time = 7 + Math.random() * 7;
            b.style.cssText = "left:" + (Math.random() * 110 - 12) + "%;width:" + size + "px;height:" + size + "px;animation-duration:" + time + "s;animation-delay:-" + Math.random() * time + "s";
        }
        var wrap = el("div", "dv-wrap", undefined, root);
        el("p", "dv-sub", "Duel entre amis, premier à " + WIN, wrap);
        var title = el("h1", "", "", wrap);
        var duel = el("div", "dv-duel", undefined, wrap);
        function side(cls, name, info) {
            var s = el("div", cls, undefined, duel);
            var stage = el("div", "dv-stage", undefined, s);
            el("i", "", undefined, stage);
            el("div", "dv-name", name, s);
            el("div", "dv-tro", "🏆 " + ((info && info.trophies) || 0), s);
            return stage;
        }
        var left = side("dv-me", me(), d.myLook);
        var score = el("div", "dv-score", "", duel);
        var right = side("dv-foe", d.foe, d.foeLook);
        var foot = el("div", "dv-foot", undefined, wrap);
        document.body.appendChild(root);
        var heroes = [hero(left, d.myLook), hero(right, d.foeLook || { skin: "jake" })].filter(Boolean);
        var last = performance.now(), frame = 0;
        (function loop(now) {
            frame = requestAnimationFrame(loop);
            var dt = Math.min((now - last) / 1000, 0.05) || 0;
            last = now;
            if (root.style.display !== "none") heroes.forEach(function (h) { h.draw(dt, now / 1000); });
        })(last);
        ui = {
            root: root, title: title, score: score, foot: foot,
            close: function () {
                cancelAnimationFrame(frame);
                heroes.forEach(function (h) { h.stop(); });
                root.remove();
                ui = null;
            }
        };
    }
    function points() { return d.host ? [d.wins[0], d.wins[1]] : [d.wins[1], d.wins[0]]; }

    // ---------- déroulement du match ----------
    function begin() {
        var screen = document.getElementById("amScreen");
        if (screen) screen.remove();
        hide();
        saved = saved || { mode: selectedMode, map: selectedMap };
        d.live = true;
        d.wins = [0, 0];
        d.seen = performance.now();
        d.myLook = d.myLook || look();
        window.neonDuel = true; // pas de trophées gagnés ni perdus (voir ranks.js), une pièce = manche perdue
        document.body.classList.add("neon-duel");
        d.beat = setInterval(beat, 500);
        prepare(1, [0, 0]);
    }
    // message régulier : l'hôte donne l'état du match, l'invité dit s'il est prêt ou tombé
    function beat() {
        if (!d || !d.live) return;
        if (d.host) send("state", d.foe, { id: d.id, n: d.n, phase: d.phase, wins: d.wins });
        else send("me", d.foe, { id: d.id, n: d.n, ready: d.ready, t: d.myT });
        if (performance.now() - d.seen > 15000) end(true, d.foe + " s'est déconnecté.");
    }

    function prepare(n, wins) {
        var before = points();
        d.n = n;
        d.wins = wins;
        d.phase = "prep";
        d.ready = d.foeReady = false;
        d.myT = d.hisT = undefined;
        clearTimeout(d.judge);
        d.judge = null;
        openScreen();
        ui.root.style.display = "";
        var p = points();
        ui.title.textContent = n === 1 ? "Prépare-toi" : p[0] > before[0] ? "Point pour toi !" : p[1] > before[1] ? "Point pour " + d.foe : "Égalité, on rejoue";
        ui.score.textContent = p[0] + " – " + p[1];
        ui.foot.textContent = "";
        var line = el("div", "", "La manche " + n + " commence dans", ui.foot);
        var count = el("span", "dv-count", PREP, line);
        var ready = el("button", "", "Je suis prêt", ui.foot);
        ready.onclick = function () {
            d.ready = true;
            ready.disabled = true;
            ready.textContent = "En attente de l'adversaire...";
            if (d.host) { if (d.foeReady) go(); } else beat();
        };
        var quit = el("button", "dv-quit", "Abandonner", ui.foot);
        quit.onclick = function () { window.backToMenu(); };
        var limit = performance.now() + PREP * 1000;
        clearInterval(d.clock);
        d.clock = setInterval(function () {
            var left = Math.max(0, Math.ceil((limit - performance.now()) / 1000));
            count.textContent = left;
            if (!left && d.host) go(); // c'est l'hôte qui lance la manche
        }, 200);
        if (d.host) beat();
    }
    function go() {
        if (!d || d.phase !== "prep") return;
        startRound();
        beat();
    }
    function startRound() {
        clearInterval(d.clock);
        d.phase = "run";
        ui.root.style.display = "none";
        selectedMode = d.mode;
        selectedMap = d.map;
        seed = d.seed + d.n * 104729; // nouveau parcours à chaque manche, identique pour les deux
        counts = {};
        starting = true;
        try { window.startGame(); } finally { starting = false; }
        d.t0 = performance.now();
        if (document.hidden) window.endGame("Tu as quitté le duel");
    }
    // arrête ma course (l'autre est tombé) et cache les fenêtres de fin de partie
    function freeze() {
        if (!gameEnded) oldEnd.call(window, "Manche terminée");
        var over = document.getElementById("gameOver"), xp = document.getElementById("npXp");
        if (over) over.classList.add("hidden");
        if (xp) xp.style.display = "none";
    }
    // je viens de tomber ou de ramasser une pièce
    function fell() {
        if (!d || d.phase !== "run" || d.myT !== undefined) return;
        d.myT = (performance.now() - d.t0) / 1000;
        show("Manche terminée !");
        if (d.host) { send("fall", d.foe, { id: d.id, n: d.n }); judge(); }
        else beat();
    }
    // l'hôte attend un court instant le message de l'autre, puis donne le point au dernier debout
    function judge() {
        if (d.judge) return;
        var duel = d;
        d.judge = setTimeout(function () {
            if (d !== duel || d.phase !== "run") return;
            var a = d.myT === undefined ? Infinity : d.myT, b = d.hisT === undefined ? Infinity : d.hisT;
            freeze();
            hide();
            var wins = d.wins.slice();
            if (Math.abs(a - b) > 0.05) wins[a > b ? 0 : 1]++;
            if (wins[0] >= WIN || wins[1] >= WIN) {
                d.wins = wins;
                send("over", d.foe, { id: d.id, wins: wins });
                end(wins[0] > wins[1]);
            } else prepare(d.n + 1, wins);
        }, 700);
    }

    function end(won, why) {
        if (!d) return;
        var p = points(), foe = d.foe, live = d.live;
        freezeIfRunning();
        stop();
        hide();
        if (!live || !ui) return show(why || foe + " a quitté.", [["OK", function () {}]]);
        ui.root.style.display = "";
        ui.title.textContent = won ? "Victoire !" : "Défaite";
        ui.score.textContent = p[0] + " – " + p[1];
        ui.foot.textContent = "";
        if (why) el("div", "", why, ui.foot);
        el("button", "", "Retour au menu", ui.foot).onclick = function () { window.backToMenu(); };
    }
    function freezeIfRunning() { if (d && d.phase === "run") freeze(); }
    function stop() {
        if (d) { clearTimeout(d.wait); clearTimeout(d.judge); clearInterval(d.beat); clearInterval(d.clock); }
        d = null;
    }
    function leave() {
        seed = null;
        window.neonDuel = false;
        document.body.classList.remove("neon-duel");
        if (ui) ui.close();
        if (saved) { selectedMode = saved.mode; selectedMap = saved.map; saved = null; }
    }

    async function received(m) {
        if (!me() || !same(m.to, me())) return;
        if (m.type === "invite") {
            if (d) return send("no", m.from, { id: m.id, busy: true });
            var res = await supabaseClient.rpc("friend_list", { p_moi: me() });
            var friend = (res.data || []).some(function (f) { return f.accepted && same(f.pseudo, m.from); });
            if (!friend || d) return;
            if (running) return send("no", m.from, { id: m.id, busy: true });
            d = { id: m.id, foe: m.from, mode: m.mode, map: m.map, seed: m.seed, foeLook: m.look, host: false };
            d.wait = setTimeout(function () { stop(); hide(); }, 30000);
            show(m.from + " te défie en 1v1 !", [
                ["Accepter", function () {
                    clearTimeout(d.wait);
                    leave(); // ferme l'écran d'un match précédent
                    d.myLook = look();
                    send("yes", d.foe, { id: d.id, look: d.myLook });
                    begin();
                }],
                ["Refuser", function () { send("no", d.foe, { id: d.id }); stop(); }, "#e23b4e"]
            ]);
            return;
        }
        if (!d || m.id !== d.id || !same(m.from, d.foe)) return;
        d.seen = performance.now();
        if (m.type === "yes" && d.asked) {
            d.asked = false;
            clearTimeout(d.wait);
            d.foeLook = m.look;
            leave();
            begin();
        }
        else if (m.type === "no") { var t = m.from + (m.busy ? " est déjà en partie." : " a refusé."); stop(); show(t, [["OK", function () {}]]); }
        else if (m.type === "cancel") { stop(); show(m.from + " a annulé le défi.", [["OK", function () {}]]); }
        else if (!d.live) return;
        else if (m.type === "quit") end(true, d.foe + " a abandonné.");
        else if (m.type === "me" && d.host && m.n === d.n) {
            if (m.ready && d.phase === "prep") { d.foeReady = true; if (d.ready) go(); }
            if (m.t !== undefined && d.phase === "run" && d.hisT === undefined) {
                d.hisT = m.t;
                freeze(); // l'autre est tombé : ma course s'arrête aussi
                judge();
            }
        }
        else if (m.type === "fall" && !d.host && m.n === d.n && d.phase === "run") {
            freeze();
            show("Manche terminée !");
        }
        else if (m.type === "state" && !d.host) {
            if (m.n > d.n) { freezeIfRunning(); hide(); prepare(m.n, m.wins); }
            if (m.n === d.n && m.phase === "run" && d.phase === "prep") startRound();
        }
        else if (m.type === "over" && !d.host) {
            d.wins = m.wins;
            end(m.wins[1] > m.wins[0]);
        }
    }

    ch.on("broadcast", { event: "duel" }, function (e) { received(e.payload); }).subscribe();

    window.NeonDuel = {
        invite: function (foe) {
            if (d) return;
            leave();
            d = { id: Date.now() + "-" + Math.random().toString(36).slice(2), foe: foe, mode: selectedMode, map: selectedMap, seed: Math.floor(Math.random() * 1e9), asked: true, host: true, myLook: look() };
            send("invite", foe, { id: d.id, mode: d.mode, map: d.map, seed: d.seed, look: d.myLook });
            d.wait = setTimeout(function () { stop(); show(foe + " ne répond pas.", [["OK", function () {}]]); }, 30000);
            show("En attente de " + foe + "...", [["Annuler", function () { send("cancel", foe, { id: d.id }); stop(); }, "#e23b4e"]]);
        }
    };

    // branchement sur le jeu
    var oldEnd = window.endGame;
    window.endGame = function () {
        var first = !gameEnded, r = oldEnd.apply(this, arguments);
        if (first && d && d.phase === "run") {
            var over = document.getElementById("gameOver");
            if (over) over.classList.add("hidden");
            fell();
        }
        return r;
    };
    var oldStart = window.startGame;
    window.startGame = function () {
        if (!starting) {
            if (d && d.live) return; // pendant un match, seul le duel lance les manches
            // lancer une partie normale annule un défi pas encore commencé
            if (d) { send(d.asked ? "cancel" : "no", d.foe, { id: d.id }); stop(); hide(); }
            leave();
        }
        return oldStart.apply(this, arguments);
    };
    var oldMenu = window.backToMenu;
    window.backToMenu = function () {
        if (d && d.live) { send("quit", d.foe, { id: d.id }); stop(); hide(); }
        leave();
        return oldMenu.apply(this, arguments);
    };
    var oldPause = window.pauseGame;
    window.pauseGame = function () { if (!(d && d.live)) return oldPause.apply(this, arguments); };
    // changer d'onglet pendant une manche = manche perdue (sinon le jeu se fige et on ne tombe jamais)
    document.addEventListener("visibilitychange", function () {
        if (document.hidden && d && d.phase === "run" && d.myT === undefined) window.endGame("Tu as quitté le duel");
    });
})();
