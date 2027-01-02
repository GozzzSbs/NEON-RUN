/* duel.js : 1v1 entre amis, premier à 3 points.
   Tomber ou ramasser une pièce arrête la manche pour les deux joueurs, l'autre marque le point.
   L'hôte (celui qui invite) arbitre et envoie son état deux fois par seconde. */
(function () {
    if (!window.supabaseClient && typeof supabaseClient === "undefined") return;
    var WIN = 3, PREP = 10; // points pour gagner, secondes entre les manches
    var d = null, box = null, ui = null, starting = false, saved = null;
    var seed = null, counts = {};
    var MODES = { nocoin: "No Coin", blitz: "⚡ Blitz", lava: "🔥 Lave" };

    // même graine + même numéro de motif = même parcours chez les deux joueurs
    function rng(a) {
        return function () {
            a = a + 0x6D2B79F5 | 0;
            var t = Math.imul(a ^ a >>> 15, 1 | a);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    ["spawnObjects", "addExtraCoins", "spawnLavaSegment", "spawnBoss"].forEach(function (name, i) {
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
            trophies: Number(localStorage.getItem("neonTrophies")) || 0,
            rank: window.neonRank ? window.neonRank() : null
        };
    }

    var css = document.createElement("style");
    css.textContent =
        // pendant un duel, pas de score en haut à gauche
        "body.neon-duel .player-game-info{visibility:hidden!important}" +
        "#dvScreen{position:fixed;inset:0;z-index:100005;overflow:auto;display:flex;background:#3a1d68 center/cover no-repeat;color:#fff;font:800 16px system-ui,'Segoe UI',sans-serif;text-align:center}" +
        "#dvScreen .dv-wrap{position:relative;z-index:1;display:flex;flex-direction:column;justify-content:space-between;margin:auto;width:min(1100px,96vw);min-height:100%;box-sizing:border-box;padding:12px 0 28px}" +
        "#dvScreen .dv-title{align-self:center;min-width:min(380px,90vw);box-sizing:border-box;padding:8px 34px 12px;background:#1f0b2e;border-radius:18px;box-shadow:0 4px 0 #f58fbf}" +
        "#dvScreen .dv-sub{margin:0;font-size:12px;color:#f3d5ea}" +
        "#dvScreen h1{margin:0;padding:0;background:none;color:#fff;-webkit-text-fill-color:#fff;text-shadow:none;font:900 clamp(28px,6vw,48px)/1.1 system-ui,'Segoe UI',sans-serif}" +
        "#dvScreen .dv-duel{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px}" +
        "#dvScreen .dv-stage{position:relative;height:clamp(180px,38vh,360px)}" +
        "#dvScreen .dv-stage canvas{width:100%;height:100%;display:block;background:none;border:0;border-radius:0}" +
        "#dvScreen .dv-name{font-size:clamp(22px,4vw,44px);font-weight:900;overflow-wrap:anywhere;text-shadow:0 3px 0 #1f0b2e66}" +
        "#dvScreen .dv-tro{display:flex;justify-content:center;align-items:center;gap:5px;font-size:16px;white-space:pre}" +
        "#dvScreen .dv-tro img{width:34px;height:34px;object-fit:contain}" +
        "#dvScreen .dv-pret{display:inline-block;margin-top:6px;padding:3px 14px;border-radius:99px;background:#1f0b2e;font-size:12px}" +
        "#dvScreen .dv-pret.ok{background:#fff;color:#1f0b2e}" +
        "#dvScreen .dv-score{display:flex;align-items:center;justify-content:center;width:clamp(100px,19vw,230px);aspect-ratio:1;border-radius:50%;white-space:nowrap;color:#2a0a22;font-size:clamp(30px,5.5vw,68px);font-weight:900;background:radial-gradient(circle at 40% 35%,#fff6e6,#f9c9a0);box-shadow:0 0 0 7px #ffffff40,0 0 70px #ffd9b0aa}" +
        "#dvScreen .dv-foot{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:12px;min-height:56px}" +
        "#dvScreen .dv-foot > div{flex-basis:100%}" +
        "#dvScreen .dv-count{font-size:28px;font-weight:900;color:#ffd27a;vertical-align:middle;margin-left:8px}" +
        "#dvScreen button{width:auto;margin:0;padding:13px 46px;border:0;border-radius:14px;background:#f58fbf;color:#2a0a22;box-shadow:0 4px 0 #b9557f;font:900 17px system-ui,'Segoe UI',sans-serif;cursor:pointer}" +
        "#dvScreen button:disabled{opacity:.65;cursor:default}" +
        "#dvScreen button.dv-quit{background:#1f0b2e;color:#fff;box-shadow:0 4px 0 #0e0416;padding:13px 24px}" +
        "#dvScreen .dv-barre{position:fixed;left:0;bottom:0;height:8px;background:#f58fbf}" +
        "#dvScreen .dv-petales{position:fixed;inset:0;overflow:hidden;pointer-events:none}" +
        "#dvScreen .dv-petales b{position:absolute;top:-24px;border-radius:100% 0 100% 0;background:linear-gradient(135deg,#ffd9e8,#f783ac);animation:dvPetale linear infinite}" +
        "@keyframes dvPetale{to{transform:translate(14vw,calc(100vh + 60px)) rotate(720deg)}}" +
        "@media (prefers-reduced-motion:reduce){#dvScreen .dv-petales{display:none}}";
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
    // décor dessiné une seule fois : deux camps, ville de nuit, kanji 対戦 (« match ») et branches de sakura
    var decor = "";
    function fond() {
        if (decor) return decor;
        var c = document.createElement("canvas"), W = c.width = 1600, H = c.height = 900, g = c.getContext("2d");
        var r = rng(7);
        function camp(x, haut, bas) {
            var f = g.createLinearGradient(0, 0, 0, H);
            f.addColorStop(0, haut); f.addColorStop(1, bas);
            g.fillStyle = f; g.fillRect(x, 0, W / 2, H);
        }
        camp(0, "#8c3a6b", "#8e1455");
        camp(W / 2, "#38246e", "#1d0f45");
        g.fillStyle = "#ffffff14";
        g.font = "900 430px 'Yu Gothic','Noto Sans JP',sans-serif";
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText("対", 400, 430); g.fillText("戦", 1200, 430);
        // immeubles et fenêtres
        for (var x = -20; x < W; x += 70 + r() * 50) {
            var h = 90 + r() * 220, w = 60 + r() * 60;
            g.fillStyle = "#1a062b55"; g.fillRect(x, H - h, w, h);
            g.fillStyle = "#ffc9a033";
            for (var y = H - h + 14; y < H - 10; y += 26)
                for (var k = x + 10; k < x + w - 12; k += 20) if (r() < 0.35) g.fillRect(k, y, 8, 11);
        }
        // pagode à droite
        g.fillStyle = "#170833aa";
        for (var n = 0; n < 5; n++) {
            var py = 500 + n * 85, lw = 90 + n * 22;
            g.beginPath(); g.moveTo(1330 - lw, py + 32); g.quadraticCurveTo(1330 - lw * 0.4, py + 20, 1330, py - 8);
            g.quadraticCurveTo(1330 + lw * 0.4, py + 20, 1330 + lw, py + 32); g.fill();
            g.fillRect(1330 - lw * 0.45, py + 28, lw * 0.9, 60);
        }
        // trait central
        g.fillStyle = "#ffe0c4"; g.fillRect(W / 2 - 4, 0, 8, H);
        function fleur(x, y, t, couleur) {
            g.fillStyle = couleur;
            for (var p = 0; p < 5; p++) {
                var a = p * 1.2566;
                g.beginPath(); g.ellipse(x + Math.cos(a) * t, y + Math.sin(a) * t, t, t * 0.65, a, 0, 6.3); g.fill();
            }
            g.fillStyle = "#c2477f";
            g.beginPath(); g.arc(x, y, t * 0.35, 0, 6.3); g.fill();
        }
        function branche(x0, sens, couleurs) {
            for (var b = 0; b < 4; b++) {
                var fx = x0 + sens * (90 + b * 110 + r() * 50), fy = 290 - b * 65 + r() * 60;
                g.strokeStyle = "#3b1730"; g.lineWidth = 9 - b; g.lineCap = "round";
                g.beginPath(); g.moveTo(x0, -20); g.quadraticCurveTo((x0 + fx) / 2, fy * 0.3, fx, fy); g.stroke();
                for (var i = 0; i < 90; i++) {
                    var u = 0.3 + r() * 0.7, v = 1 - u;
                    fleur(v * v * x0 + 2 * v * u * (x0 + fx) / 2 + u * u * fx + (r() - 0.5) * 90,
                        -20 * v * v + 2 * v * u * fy * 0.3 + u * u * fy + (r() - 0.5) * 80,
                        4 + r() * 6, couleurs[Math.floor(r() * couleurs.length)]);
                }
            }
        }
        branche(-10, 1, ["#ffb3d1", "#ff94c0", "#ffd0e2"]);
        branche(W + 10, -1, ["#c9a0ee", "#e2bdf5", "#b585e0"]);
        return decor = c.toDataURL("image/jpeg", 0.9);
    }
    function openScreen() {
        if (ui) return;
        var root = el("div");
        root.id = "dvScreen";
        root.style.backgroundImage = "url(" + fond() + ")";
        var petals = el("div", "dv-petales", undefined, root);
        for (var i = 0; i < 36; i++) {
            var b = el("b", "", undefined, petals), size = 9 + Math.random() * 11, time = 7 + Math.random() * 7;
            b.style.cssText = "left:" + (Math.random() * 110 - 12) + "%;width:" + size + "px;height:" + size + "px;animation-duration:" + time + "s;animation-delay:-" + Math.random() * time + "s";
        }
        var wrap = el("div", "dv-wrap", undefined, root);
        var head = el("div", "dv-title", undefined, wrap);
        el("p", "dv-sub", "Duel entre amis, premier à " + WIN, head);
        var title = el("h1", "", "", head);
        var duel = el("div", "dv-duel", undefined, wrap);
        function side(cls, name, info) {
            var s = el("div", cls, undefined, duel);
            var stage = el("div", "dv-stage", undefined, s);
            el("div", "dv-name", name, s);
            var tro = el("div", "dv-tro", undefined, s), rank = info && info.rank;
            if (rank) {
                var img = el("img", "", undefined, tro);
                img.src = "rank-" + Number(rank.n) + ".webp?v=s2b";
                img.alt = "";
                el("span", "", rank.nom + " · ", tro);
            }
            el("span", "", "🏆 " + ((info && info.trophies) || 0), tro);
            stage.pret = el("span", "dv-pret", "", s);
            return stage;
        }
        var left = side("dv-me", me(), d.myLook);
        var score = el("div", "dv-score", "", duel);
        var right = side("dv-foe", d.foe, d.foeLook);
        var foot = el("div", "dv-foot", undefined, wrap);
        var barre = el("div", "dv-barre", undefined, root);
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
            root: root, title: title, score: score, foot: foot, barre: barre,
            // étiquettes « Prêt » sous les noms (null = cachées, à la fin du match)
            prets: function (moi, lui) {
                [[left, moi], [right, lui]].forEach(function (x) {
                    x[0].pret.style.display = x[1] === null ? "none" : "";
                    x[0].pret.textContent = x[1] ? "Prêt" : "En attente...";
                    x[0].pret.className = "dv-pret" + (x[1] ? " ok" : "");
                });
            },
            close: function () {
                cancelAnimationFrame(frame);
                heroes.forEach(function (h) { h.stop(); });
                root.remove();
                ui = null;
            }
        };
    }
    // ---------- vote du mode, avant la première manche ----------
    function peindreVotes(allume) {
        if (!ui || !ui.votes) return;
        var lui = d.host ? d.foeVote : d.hisVote;
        Object.keys(MODES).forEach(function (m) {
            var b = ui.votes[m], qui = [];
            if (d.vote === m) qui.push("toi");
            if (lui === m) qui.push(d.foe);
            b.textContent = MODES[m] + (qui.length ? " (" + qui.join(" + ") + ")" : "");
            b.style.background = (allume ? allume === m : d.vote === m) ? "#ffd27a" : "#fff";
        });
    }
    function voter(m) {
        if (d.phase !== "prep" || d.choix) return;
        d.vote = m;
        peindreVotes();
        if (d.host && d.foeVote) decider(); else beat();
    }
    // l'hôte tranche : même vote = ce mode, votes différents = tirage au sort
    function decider() {
        if (d.choix) return;
        var v = [d.vote, d.foeVote].filter(Boolean);
        var choix = v.length ? v[Math.floor(Math.random() * v.length)] : d.mode;
        annoncer(choix, v.length === 2 && v[0] !== v[1] ? v : null);
        beat();
        var duel = d;
        d.wait = setTimeout(function () { if (d === duel) { startRound(); beat(); } }, d.tirage ? 3500 : 1200);
    }
    function annoncer(choix, tirage) {
        clearInterval(d.clock);
        d.choix = d.mode = choix;
        d.tirage = tirage;
        var texte = ui.foot.querySelector(".dv-annonce");
        ui.foot.querySelectorAll("button").forEach(function (b) { if (!b.classList.contains("dv-quit")) b.disabled = true; });
        var i = 0, duel = d;
        (function tourne() {
            if (d !== duel || d.phase !== "prep") return;
            if (tirage && i < 14) {
                texte.textContent = "Tirage au sort...";
                peindreVotes(tirage[i % 2]);
                setTimeout(tourne, 80 + i++ * 12);
            } else {
                texte.textContent = "Mode choisi : " + MODES[choix];
                peindreVotes(choix);
            }
        })();
    }
    function points() { return d.host ? [d.wins[0], d.wins[1]] : [d.wins[1], d.wins[0]]; }

    // ---------- déroulement du match ----------
    function begin() {
        var screen = document.getElementById("amScreen");
        if (screen) screen.remove();
        hide();
        saved = saved || { mode: selectedMode, map: selectedMap, blitz: window.neonBlitz };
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
        if (d.host) send("state", d.foe, { id: d.id, n: d.n, phase: d.phase, wins: d.wins, ready: d.ready, vote: d.vote, choix: d.choix, tirage: d.tirage });
        else send("me", d.foe, { id: d.id, n: d.n, ready: d.ready, t: d.myT, vote: d.vote });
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
        ui.score.textContent = n === 1 ? "VS" : p[0] + " – " + p[1];
        ui.foot.textContent = "";
        ui.barre.style.width = "100%";
        ui.prets(false, false);
        ui.votes = null;
        if (n === 1) {
            var rang = el("div", "", undefined, ui.foot);
            rang.style.cssText = "display:flex;flex-wrap:wrap;justify-content:center;gap:8px";
            ui.votes = {};
            Object.keys(MODES).forEach(function (m) {
                var b = ui.votes[m] = el("button", "", MODES[m], rang);
                b.style.cssText = "padding:7px 14px;font-size:13px";
                b.onclick = function () { voter(m); };
            });
            peindreVotes();
        }
        var line = el("div", "dv-annonce", "La manche " + n + " commence dans", ui.foot);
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
            ui.barre.style.width = Math.max(0, (limit - performance.now()) / (PREP * 10)) + "%";
            ui.prets(d.ready, d.foeReady);
            if (!left && d.host) go(); // c'est l'hôte qui lance la manche
        }, 200);
        if (d.host) beat();
    }
    function go() {
        if (!d || d.phase !== "prep") return;
        if (d.n === 1) return decider();
        startRound();
        beat();
    }
    function startRound() {
        clearInterval(d.clock);
        d.phase = "run";
        ui.root.style.display = "none";
        window.neonBlitz = d.mode === "blitz";
        selectedMode = window.neonBlitz ? "nocoin" : d.mode;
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
        ui.barre.style.width = "0";
        ui.prets(null, null);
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
        if (saved) { selectedMode = saved.mode; selectedMap = saved.map; window.neonBlitz = saved.blitz; saved = null; }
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
            if (d.n === 1 && d.phase === "prep" && m.vote && !d.choix) {
                d.foeVote = m.vote;
                peindreVotes();
                if (d.vote) decider();
            }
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
            if (m.n === d.n && d.phase === "prep") {
                d.foeReady = !!m.ready;
                if (d.n === 1 && !d.choix) {
                    d.hisVote = m.vote;
                    peindreVotes();
                    if (m.choix) annoncer(m.choix, m.tirage);
                }
            }
            if (m.choix) d.mode = m.choix;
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
            d = { id: Date.now() + "-" + Math.random().toString(36).slice(2), foe: foe, mode: window.neonBlitz ? "blitz" : selectedMode, map: selectedMap, seed: Math.floor(Math.random() * 1e9), asked: true, host: true, myLook: look() };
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
