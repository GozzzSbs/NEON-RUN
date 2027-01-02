/* ranks.js — rangs, trophées gagnés/perdus à chaque partie, écran des rangs */
(function () {
    var RANKS = [["Non classé", null], ["Bronze", 0], ["Argent", 200], ["Or", 500], ["Platine", 900], ["Diamant", 1500], ["Paragon", 2400], ["Omen", 4000]];
    var PLACEMENT = 3; // parties avant d'être classé
    var MULT = { facile: 0.5, normal: 1, difficile: 1.5, extreme: 2 };

    function games() { return Number(localStorage.getItem("neonRankedGames") || 0); }
    function rankOf(t) {
        if (games() < PLACEMENT) return 0;
        var r = 1;
        for (var i = 2; i < RANKS.length; i++) if (t >= RANKS[i][1]) r = i;
        return r;
    }
    // mon rang actuel, affiché dans l'écran de duel (duel.js)
    // rang d'un autre joueur (podium de l'open world)
    window.neonRankDe = function (t, parties) {
        var r = 0;
        if (parties >= PLACEMENT) for (var k = 1; k < RANKS.length; k++) if (t >= RANKS[k][1]) r = k;
        return { n: r, nom: RANKS[r][0] };
    };
    window.neonRank = function () {
        var r = rankOf(Number(localStorage.getItem("neonTrophies")) || 0);
        return { n: r, nom: RANKS[r][0] };
    };
    // le gain dépend du temps de survie, avec un barème par mode (plus le mode est dur, plus il rapporte)
    // temps : [sous ça grosse perte, sous ça petite perte, palier 2, palier 3] en secondes
    // gains : [grosse perte, petite perte, palier 1, palier 2, palier 3]
    var BAREMES = {
        normal: { temps: [20, 35, 60, 100], gains: [-5, -2, 4, 8, 15], bonus: 4 },
        lave:   { temps: [15, 28, 50, 85],  gains: [-4, -1, 5, 10, 19], bonus: 5 },
        blitz:  { temps: [10, 20, 40, 70],  gains: [-3, -1, 5, 11, 22], bonus: 7 }
    };
    function change(seconds, diff) {
        var b = BAREMES[window.neonBlitz ? "blitz" : selectedMode === "lava" ? "lave" : "normal"];
        var i = 0;
        while (i < b.temps.length && seconds >= b.temps[i]) i++;
        var gain = b.gains[i];
        // pas de plafond : après le dernier palier, un bonus toutes les 20 s
        // (survivre rapporte toujours plus par minute que mourir exprès pour relancer)
        if (i === b.temps.length) gain += Math.floor((seconds - b.temps[i - 1]) / 20) * b.bonus;
        return gain < 0 ? gain : Math.round(gain * (MULT[diff] || 1));
    }

    // plus le rang du perso est haut, moins on gagne et plus on perd, à chaque rang de 1 à 35
    // rang 1 : gains x1, pertes x1 ; rang 35 : gains x0,1, pertes x5
    function scaled(n) {
        if (!window.SkinRank) return n;
        var k = (SkinRank.rank(SkinRank.get(equippedSkin)) - 1) / 34;
        return n > 0 ? Math.max(1, Math.round(n * (1 - 0.9 * k))) : Math.round(n * (1 + 4 * k));
    }

    var time = 0, last = performance.now();
    setInterval(function () {
        var now = performance.now();
        if (running && !paused && !gameEnded) time += Math.min(now - last, 500) / 1000;
        last = now;
    }, 200);

    var css = document.createElement("style");
    css.textContent = "#gameOver .result{max-height:95vh;overflow:auto}" +
        ".rk-res{margin:12px 0;text-align:center}.rk-res img{width:96px;height:96px}" +
        ".rk-res strong{display:block;font-size:30px}.rk-up{color:#5dffa0}.rk-down{color:#ff6b7a}" +
        ".rk-bar{height:10px;margin:8px auto;max-width:240px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}" +
        ".rk-bar i{display:block;height:100%;background:#ffd36b}" +
        "#menu.nr2 .nr2-nav .rk-btn::after{content:'🎖️'}" +
        "#rkScreen{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(5,10,30,.85);color:#fff;font-family:'Lilita One',system-ui,sans-serif}" +
        "#rkScreen>div{width:min(640px,92vw);max-height:90vh;overflow:auto;text-align:center}" +
        "#rkScreen ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}" +
        "#rkScreen li{background:#17254f;border:2px solid transparent;border-radius:14px;padding:10px 4px}" +
        "#rkScreen li.me{border-color:#ffd36b}#rkScreen img{width:72px;height:72px;display:block;margin:auto}" +
        "#rkScreen small{display:block;opacity:.75;font-family:system-ui}";
    document.head.appendChild(css);

    // bandeau de trophées du lobby : rang, total, barre vers le prochain rang, "!" si récompense à prendre
    var pill = document.getElementById("trophyCounter");
    pill.innerHTML = "<img alt=''><span class='tb-main'><span class='tb-total'>🏆 <b id='trophyCount'></b></span>" +
        "<span class='tb-bar'><i></i></span></span><span class='tb-gift'>★</span><span class='tb-alert'>!</span>";
    var icon = pill.querySelector("img"), count = pill.querySelector("#trophyCount"),
        fill = pill.querySelector(".tb-bar i"), alerte = pill.querySelector(".tb-alert");
    function refresh() {
        var r = rankOf(playerTrophies), next = RANKS[r + 1], from = r > 1 ? RANKS[r][1] : 0;
        var pct = r === 0 ? games() / PLACEMENT * 100 : next ? (playerTrophies - from) / (next[1] - from) * 100 : 100;
        icon.src = "rank-" + r + ".webp?v=s2b";
        icon.alt = RANKS[r][0];
        count.textContent = playerTrophies;
        fill.style.width = Math.max(0, Math.min(100, pct)) + "%";
        alerte.hidden = !(window.neonRoadPending && window.neonRoadPending());
    }
    refresh();
    window.neonRefreshTrophies = refresh;

    function openRanks() {
        var me = rankOf(playerTrophies), box = document.createElement("div");
        box.id = "rkScreen";
        box.innerHTML = "<div><h1>Rangs</h1><ul>" + RANKS.map(function (r, i) {
            var need = i === 0 ? PLACEMENT + " premières parties" : r[1] + " 🏆" + (i === RANKS.length - 1 ? " et plus" : "");
            return "<li class='" + (i === me ? "me" : "") + "'><img src='rank-" + i + ".webp?v=s2b' alt=''>" + r[0] + "<small>" + need + "</small></li>";
        }).join("") + "</ul><button class='play-button'>Fermer</button></div>";
        box.querySelector("button").onclick = function () { box.remove(); };
        document.body.appendChild(box);
    }
    var nav = document.querySelector("#menu .nr2-nav");
    var btn = document.createElement("button");
    btn.className = "rk-btn";
    btn.textContent = "Rangs";
    btn.onclick = openRanks;
    nav.appendChild(btn);

    // écran de fin : fond blanc, skin au milieu, barre de rang en haut
    function closeEnd() {
        var end = document.getElementById("rkEnd");
        if (!end) return;
        var stage = document.getElementById("nr2Stage"), menu = document.getElementById("menu");
        stage.removeAttribute("style");
        menu.insertBefore(stage, menu.querySelector(".nr2-shade"));
        window.nrEndScreen = false;
        end.remove();
    }
    // rang du personnage joué, affiché au-dessus du rang global
    var skinDiff = 0;
    function skinCard() {
        if (!window.SkinRank) return "";
        var t = SkinRank.get(equippedSkin), up = SkinRank.rank(t) > SkinRank.rank(Math.max(0, t - skinDiff));
        var pct = t >= 680 ? 100 : (t % 20) * 5;
        return "<div class='rk-card'>" + SkinRank.badge(t) + "<div class='rk-mid'><b>" + (up ? "Rang supérieur !" : "Ton perso") + "</b>" +
            "<div class='rk-bar'><i style='width:" + pct + "%'></i></div><span>" + t + " 🏆</span></div>" +
            "<strong style='color:" + (skinDiff > 0 ? "#5dff9e" : skinDiff < 0 ? "#ff6b7d" : "#fff") + "'>" + (skinDiff > 0 ? "+" : "") + skinDiff + " 🏆</strong></div>";
    }
    function showEnd(reason, diff, r, oldRank, next, from0, pct) {
        closeEnd();
        document.getElementById("gameOver").classList.add("hidden");
        var end = document.createElement("div");
        end.id = "rkEnd";
        var issue = diff > 0 ? "win" : diff < 0 ? "lose" : "draw";
        var title = { win: "VICTOIRE !", lose: "DÉFAITE", draw: "PARTIE FINIE" }[issue];
        var left = r === 0 ? games() + " / " + PLACEMENT + " parties" : playerTrophies + " 🏆" +
            (next ? " · encore " + (next[1] - playerTrophies) + " pour " + next[0] : "");
        end.className = "rk-" + issue;
        end.innerHTML =
            "<div class='rk-rays'></div><header><h1>" + title + "</h1><p></p></header>" +
            "<footer>" + skinCard() + "<div class='rk-card'><img src='rank-" + r + ".webp?v=s2b' alt=''><div class='rk-mid'><b>" + RANKS[r][0] + "</b>" +
            "<div class='rk-bar'><i style='width:" + from0 + "%'></i></div><span>" + left + "</span></div>" +
            "<strong>" + (diff > 0 ? "+" : "") + diff + " 🏆</strong></div>" +
            "<div class='rk-btns'><button class='rk-menu'>Menu</button><button class='rk-again'>Rejouer</button></div></footer>";
        end.querySelector("p").textContent = reason + " Score " + score + ", pièces " + coins;
        var stage = document.getElementById("nr2Stage");
        stage.style.cssText = "position:absolute;left:0;top:17%;width:100%;height:57%;margin:0;max-width:none;max-height:none;background:transparent;border:0;border-radius:0;box-shadow:none;touch-action:none";
        end.insertBefore(stage, end.querySelector("footer"));
        document.body.appendChild(end);
        window.nrEndScreen = true;
        end.querySelector(".rk-menu").onclick = function () { closeEnd(); backToMenu(); };
        end.querySelector(".rk-again").onclick = function () { startGame(); };
        setTimeout(function () { end.querySelector(".rk-bar i").style.width = pct + "%"; }, 400);
    }

    css.textContent +=
        "#rkEnd{position:fixed;inset:0;z-index:100000;overflow:hidden;color:#fff;font-family:'Lilita One',system-ui,sans-serif;text-align:center}" +
        "#rkEnd.rk-win{background:radial-gradient(circle at 50% 45%,#35d07f,#0b6b45 70%,#063d2a)!important}" +
        "#rkEnd.rk-lose{background:radial-gradient(circle at 50% 45%,#c9354a,#6b0f22 70%,#36060f)!important}" +
        "#rkEnd.rk-draw{background:radial-gradient(circle at 50% 45%,#5574c4,#22366e 70%,#101b3d)!important}" +
        "#rkEnd .rk-rays{position:absolute;left:50%;top:46%;width:220vmax;height:220vmax;margin:-110vmax;pointer-events:none;background:repeating-conic-gradient(#ffffff1c 0 9deg,transparent 9deg 24deg)}" +
        "#rkEnd.rk-win .rk-rays{animation:rk-turn 30s linear infinite}@keyframes rk-turn{to{transform:rotate(360deg)}}" +
        "#rkEnd header{display:block;position:absolute;top:3%;left:0;right:0;width:auto;max-width:none;height:auto;margin:0;padding:0;border:0;background:none;box-shadow:none;pointer-events:none}" +
        "body:has(#rkEnd) #skToast{display:none}#rkEnd .rk-card .sk-glow{flex:none}" +
        "#rkEnd h1{margin:0;font-size:clamp(48px,11vmin,120px);line-height:1;color:#fff;background:none;-webkit-text-fill-color:currentColor;text-shadow:0 7px 0 #0007;animation:rk-pop .45s cubic-bezier(.2,1.8,.4,1)}" +
        "#rkEnd.rk-win h1{color:#ffe14d}@keyframes rk-pop{from{transform:scale(2.4);opacity:0}}" +
        "#rkEnd header p{margin:8px 12px;font-size:18px}" +
        "#rkEnd footer{position:absolute;left:12px;right:12px;bottom:16px;display:flex;flex-direction:column;align-items:center;gap:12px;pointer-events:none}" +
        "#rkEnd .rk-card{display:flex;align-items:center;gap:14px;width:min(520px,100%);box-sizing:border-box;padding:10px 18px;border-radius:18px;background:#0009}" +
        "#rkEnd .rk-card img{width:56px;height:56px}#rkEnd .rk-mid{flex:1;font-size:14px}#rkEnd .rk-mid b{font-weight:400;font-size:18px}" +
        "#rkEnd .rk-card strong{font-weight:400;font-size:32px;white-space:nowrap}#rkEnd.rk-win strong{color:#5dff9e}#rkEnd.rk-lose strong{color:#ff6b7d}" +
        "#rkEnd .rk-bar{height:12px;margin:5px 0;max-width:none;background:#ffffff33}#rkEnd .rk-bar i{display:block;height:100%;background:#ffbf2e;transition:width 1.2s ease-out}" +
        "#rkEnd .rk-btns{display:flex;gap:12px}" +
        "#rkEnd button{pointer-events:auto;font:26px 'Lilita One',system-ui;border:0;box-shadow:0 5px 0 #0006;border-radius:16px;padding:12px 36px;cursor:pointer;width:auto;margin:0}" +
        "#rkEnd .rk-menu{background:#e3e9f5;color:#14244d}#rkEnd .rk-again{background:#ffbf2e;color:#14244d}" +
        "@media (prefers-reduced-motion:reduce){#rkEnd *{animation:none!important}}";


    var oldStart = window.startGame;
    window.startGame = function () { closeEnd(); time = 0; return oldStart.apply(this, arguments); };

    var oldMenu = window.backToMenu;
    window.backToMenu = function () { closeEnd(); return oldMenu.apply(this, arguments); };

    var oldEnd = window.endGame;
    window.endGame = function (reason) {
        if (gameEnded) return;
        oldEnd.apply(this, arguments);
        if (window.neonDuel) return; // 1v1 : ni trophées gagnés ni perdus
        var before = playerTrophies, oldRank = rankOf(before);
        var gain = scaled(change(time, difficulty)); // calculé avant de modifier le rang du perso
        playerTrophies = Math.max(0, before + gain);
        localStorage.setItem("neonTrophies", playerTrophies);
        localStorage.setItem("neonRankedGames", games() + 1);
        if (window.SkinRank) {
            var skinBefore = SkinRank.get(equippedSkin);
            SkinRank.add(equippedSkin, gain);
            skinDiff = SkinRank.get(equippedSkin) - skinBefore;
        }
        var diff = playerTrophies - before, r = rankOf(playerTrophies), next = RANKS[r + 1];
        var from = r > 1 ? RANKS[r][1] : 0;
        var pct = r === 0 ? games() / PLACEMENT * 100 : next ? (playerTrophies - from) / (next[1] - from) * 100 : 100;
        var from0 = r === 0 ? (games() - 1) / PLACEMENT * 100 :
            r !== oldRank ? (diff < 0 ? 100 : 0) : next ? (before - from) / (next[1] - from) * 100 : 100;
        report(selectedMode === "nocoin" ? "nocoin" : "coins", diff);
        setTimeout(function () { if (window.neonSauver) window.neonSauver(); }, 500);
        showEnd(reason, diff, r, oldRank, next, from0, pct);
        refresh();
    };

    // ---------- trophées offerts par le développeur ----------
    function claimGifts() {
        if (!supabaseClient) return;
        if (window.neonCompteOk && !neonCompteOk()) return setTimeout(claimGifts, 700);
        supabaseClient.rpc("claim_trophy_gifts", { p_pseudo: localStorage.getItem("neonPlayerPseudo") }).then(function (res) {
            if (res.error || !res.data) return report(null, 0);
            playerTrophies = Math.max(0, playerTrophies + res.data);
            localStorage.setItem("neonTrophies", playerTrophies);
            refresh();
            report(null, 0);
            var note = document.createElement("div");
            note.textContent = (res.data > 0 ? "🎁 Tu as reçu +" : "Trophées retirés : ") + res.data + " 🏆";
            note.style.cssText = "position:fixed;top:90px;left:50%;transform:translateX(-50%);z-index:100001;background:#14244d;color:#fff;border:3px solid #ffd36b;border-radius:16px;padding:14px 24px;font:22px 'Lilita One',system-ui";
            document.body.appendChild(note);
            setTimeout(function () { note.remove(); }, 5000);
        });
    }
    setTimeout(claimGifts, 1500);
    if (supabaseClient) supabaseClient.auth.onAuthStateChange(function (event) {
        if (event === "SIGNED_IN") setTimeout(claimGifts, 500);
    });

    // ajoute la case « trophées » dans l'espace développeur (le pseudo est celui du champ cadeaux)
    setInterval(function () {
        var show = document.getElementById("devGiftShow");
        if (!show || document.getElementById("devTrGive")) return;
        var wrap = document.createElement("div");
        wrap.innerHTML = "<label for='devTrAmount'>Trophées 🏆 (nombre négatif pour en retirer)</label>" +
            "<input id='devTrAmount' type='number' step='1' value='50'>" +
            "<button class='neon-dev-button' id='devTrGive' type='button'>🏆 DONNER LES TROPHÉES</button>";
        show.after(wrap);
        var button = wrap.querySelector("button");
        button.onclick = async function () {
            var out = document.getElementById("devGiftResult");
            function say(text, ok) { out.textContent = text; out.className = "neon-dev-msg " + (ok ? "ok" : "err"); }
            var pseudo = document.getElementById("devGiftPseudo").value.trim();
            var amount = Number(document.getElementById("devTrAmount").value);
            if (!pseudo) return say("Entre le pseudo du joueur.", false);
            if (!Number.isInteger(amount) || !amount || Math.abs(amount) > 10000) return say("Entre un nombre entre -10000 et 10000.", false);
            button.disabled = true;
            var found = await supabaseClient.from("neon_players").select("id, pseudo").eq("pseudo", pseudo).maybeSingle();
            if (found.error || !found.data) say("❌ Joueur introuvable : " + pseudo, false);
            else {
                var res = await supabaseClient.from("neon_trophy_gifts").insert({ player_id: found.data.id, amount: amount });
                if (res.error) say("❌ Erreur : " + res.error.message, false);
                else say("🏆 " + amount + " trophées envoyés à " + found.data.pseudo + ". Il les aura en relançant sa page.", true);
            }
            button.disabled = false;
        };
    }, 1000);

    // ---------- trophées offerts à un personnage précis ----------
    function claimSkinGifts() {
        if (!supabaseClient) return;
        if (window.neonCompteOk && !neonCompteOk()) return setTimeout(claimSkinGifts, 700);
        supabaseClient.rpc("claim_skin_gifts", { p_pseudo: localStorage.getItem("neonPlayerPseudo") }).then(function (res) {
            if (res.error || !res.data || !res.data.length) return;
            var t = {};
            try { t = JSON.parse(localStorage.getItem("neonSkinTrophies")) || {}; } catch (e) {}
            res.data.forEach(function (g) { t[g.skin] = Math.max(0, (t[g.skin] || 0) + g.amount); });
            localStorage.setItem("neonSkinTrophies", JSON.stringify(t));
            if (window.SkinRank) SkinRank.sync();
            if (window.neonSauver) window.neonSauver();
            var note = document.createElement("div");
            note.textContent = "🎁 " + res.data.map(function (g) { return (g.amount > 0 ? "+" : "") + g.amount + " 🏆 sur " + g.skin.toUpperCase(); }).join(", ");
            note.style.cssText = "position:fixed;top:150px;left:50%;transform:translateX(-50%);z-index:100001;background:#14244d;color:#fff;border:3px solid #ffd36b;border-radius:16px;padding:14px 24px;font:22px 'Lilita One',system-ui";
            document.body.appendChild(note);
            setTimeout(function () { note.remove(); }, 5000);
        });
    }
    setTimeout(claimSkinGifts, 2000);
    if (supabaseClient) supabaseClient.auth.onAuthStateChange(function (event) {
        if (event === "SIGNED_IN") setTimeout(claimSkinGifts, 800);
    });
    setInterval(function () {
        var total = document.getElementById("devTrGive");
        if (!total || document.getElementById("devSkinGive")) return;
        var wrap = document.createElement("div");
        wrap.innerHTML = "<label for='devSkinName'>Perso (même montant que ci-dessus)</label><select id='devSkinName'></select>" +
            "<button class='neon-dev-button' id='devSkinGive' type='button'>🏆 DONNER AU PERSO</button>";
        total.after(wrap);
        var list = wrap.querySelector("select"), button = wrap.querySelector("button");
        SHOP_CATALOG.skins.forEach(function (s) { list.add(new Option(s.name, s.id)); });
        button.onclick = async function () {
            var out = document.getElementById("devGiftResult");
            function say(text, ok) { out.textContent = text; out.className = "neon-dev-msg " + (ok ? "ok" : "err"); }
            var pseudo = document.getElementById("devGiftPseudo").value.trim();
            var amount = Number(document.getElementById("devTrAmount").value);
            if (!pseudo) return say("Entre le pseudo du joueur.", false);
            if (!Number.isInteger(amount) || !amount || Math.abs(amount) > 10000) return say("Entre un nombre entre -10000 et 10000.", false);
            button.disabled = true;
            var found = await supabaseClient.from("neon_players").select("pseudo").eq("pseudo", pseudo).maybeSingle();
            if (found.error || !found.data) say("❌ Joueur introuvable : " + pseudo, false);
            else {
                var res = await supabaseClient.from("neon_skin_gifts").insert({ pseudo: found.data.pseudo, skin: list.value, amount: amount });
                if (res.error) say("❌ Erreur : " + res.error.message, false);
                else say("🏆 " + amount + " trophées envoyés à " + found.data.pseudo + " sur " + list.options[list.selectedIndex].text + ". Il les aura en relançant sa page.", true);
            }
            button.disabled = false;
        };
    }, 1000);

    // ---------- classement ----------
    var boardError = "";
    function report(mode, delta) {
        if (!supabaseClient || (!mode && !games() && !playerTrophies)) return;
        supabaseClient.rpc("report_ranked", { p_trophies: playerTrophies, p_games: games(), p_mode: mode, p_delta: delta, p_pseudo: localStorage.getItem("neonPlayerPseudo") })
            .then(function (res) { if (res.error || res.data === false) {
                    console.warn("Classement :", res.error ? res.error.message : "compte non relié à un joueur");
                    boardError = res.error ? res.error.message : "ton compte n'est pas relié à ton pseudo, reconnecte-toi.";
                } else boardError = "";
            });
    }

    function el(tag, text, cls) {
        var e = document.createElement(tag);
        if (text !== undefined) e.textContent = text;
        if (cls) e.className = cls;
        return e;
    }
    function openBoard() {
        var screen = el("div"), panel = el("div", undefined, "rk-board"), tabs = el("div", undefined, "rk-tabs"), list = el("div"), asked = "";
        screen.id = "rkBoard";
        var close = el("button", "Fermer", "rk-close");
        close.onclick = function () { screen.remove(); };
        function row(cells, cls) {
            var line = el("div", undefined, "rk-row " + (cls || ""));
            cells.forEach(function (c) { var cell = el("span"); cell.append(c); line.appendChild(cell); });
            list.appendChild(line);
        }
        // un clic sur une ligne ouvre le profil du joueur
        function voirAuClic(pseudo) {
            var line = list.lastChild;
            line.style.cursor = "pointer";
            line.title = "Voir le profil de " + pseudo;
            line.onclick = function () {
                if (pseudo === localStorage.getItem("neonPlayerPseudo")) { screen.remove(); openProfile(); }
                else openPublicProfile(pseudo);
            };
        }
        async function load(mode, tab) {
            asked = mode;
            Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("on", b === tab); });
            list.textContent = "Chargement...";
            var res = supabaseClient ? await supabaseClient.rpc("neon_leaderboard", { p_mode: mode }) : { error: true };
            if (asked !== mode) return;
            list.textContent = "";
            if (res.error) { list.textContent = "Impossible de charger le classement."; return; }
            if (boardError) list.appendChild(el("p", "Ta dernière partie n'a pas été enregistrée : " + boardError));
            row(["#", "Joueur", "Rang", "Trophées", "Parties"], "rk-head");
            var me = localStorage.getItem("neonPlayerPseudo");
            var defs = typeof GIFT_EXTRA_ITEMS !== "undefined" ? GIFT_EXTRA_ITEMS.badge : [];
            // mêmes totaux que sur le profil (tous les modes), classés par trophées
            res.data.sort(function (a, b) { return b.total - a.total; });
            res.data.forEach(function (p, i) {
                var name = el("b", p.pseudo);
                (p.badges || []).forEach(function (id) {
                    var d = defs.find(function (x) { return x.id === id; });
                    if (!d) return;
                    var badge = neonBadgeIcon(el("i"), d);
                    badge.style.background = d.color || "#8a5cff";
                    badge.title = d.name;
                    name.appendChild(badge);
                });
                var r = 0;
                if (p.total_games >= PLACEMENT) for (var k = 1; k < RANKS.length; k++) if (p.total >= RANKS[k][1]) r = k;
                var rank = el("em"), img = el("img");
                img.src = "rank-" + r + ".webp?v=s2b";
                img.alt = "";
                rank.append(img, RANKS[r][0]);
                row([String(i + 1), name, rank, p.total + " 🏆", String(p.total_games)], p.pseudo === me ? "me" : "");
                voirAuClic(p.pseudo);
            });
            if (!res.data.length) list.appendChild(el("p", "Personne ici pour l'instant. Joue une partie pour être le premier."));
        }
        [["nocoin", "🚫 No coin"]].forEach(function (m) {
            var tab = el("button", m[1]);
            tab.onclick = function () { load(m[0], tab); };
            tabs.appendChild(tab);
        });
        // catégorie « Persos » : on choisit un personnage
        async function loadSkin(id, tab) {
            var key = "skin:" + id;
            asked = key;
            Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("on", b === tab); });
            list.textContent = "Chargement...";
            if (supabaseClient) await SkinRank.sync();
            var res = supabaseClient ? await supabaseClient.rpc("skin_leaderboard", { p_skin: id }) : { error: true };
            if (asked !== key) return;
            list.textContent = "";
            var pick = el("div", undefined, "rk-tabs");
            SHOP_CATALOG.skins.forEach(function (s) {
                var b = el("button", s.name, s.id === id ? "on" : "");
                b.onclick = function () { loadSkin(s.id, tab); };
                pick.appendChild(b);
            });
            list.appendChild(pick);
            if (res.error) { list.appendChild(el("p", "Impossible de charger le classement des persos.")); return; }
            var why = SkinRank.error(id);
            if (why) list.appendChild(el("p", "Tes stats ne sont pas envoyées : " + why));
            row(["#", "Joueur", "Rang", "Trophées", "Parties"], "rk-head");
            var me = localStorage.getItem("neonPlayerPseudo");
            res.data.forEach(function (p, i) {
                var rank = el("em");
                rank.innerHTML = SkinRank.badge(p.trophies);
                row([String(i + 1), el("b", p.pseudo), rank, p.trophies + " 🏆", String(p.games)], p.pseudo === me ? "me" : "");
                voirAuClic(p.pseudo);
            });
            if (!res.data.length) list.appendChild(el("p", "Personne ici pour l'instant avec ce personnage."));
        }
        var skinTab = el("button", "🧍 Persos");
        skinTab.onclick = function () { loadSkin(equippedSkin, skinTab); };
        tabs.appendChild(skinTab);
        panel.append(el("h1", "Classement"), tabs, list, close);
        screen.appendChild(panel);
        document.body.appendChild(screen);
        load("nocoin", tabs.firstChild);
    }
    window.openLeaderboard = openBoard;

    // ---------- publier mon apparence pour que les autres voient mon profil ----------
    var dernierEnvoi = "";
    async function publierProfil() {
        if (!supabaseClient || (window.neonCompteOk && !neonCompteOk())) return;
        var auth = await supabaseClient.auth.getUser();
        var user = auth.data && auth.data.user;
        if (!user) return;
        var me = await supabaseClient.from("neon_players").select("pseudo").eq("auth_user_id", user.id).maybeSingle();
        // seulement si la partie ouverte dans ce navigateur est bien celle de ce compte
        // (le développeur est connecté avec son adresse e-mail, pas avec son pseudo)
        var pseudo = localStorage.getItem("neonPlayerPseudo");
        if (!pseudo || (!isDeveloper && (!me.data || me.data.pseudo !== pseudo))) return;
        var row = {
            user_id: user.id, pseudo: pseudo,
            skin: equippedSkin, cape: equippedCape, accessory: equippedAccessory,
            avatar: window.photoDeProfil ? window.photoDeProfil() : "jake",
            trophies: playerTrophies, games: games(),
            wallet: Number(localStorage.getItem("neonWallet") || 0),
            diamonds: Number(localStorage.getItem("neonDiamonds") || 0)
        };
        var cle = JSON.stringify(row);
        if (cle === dernierEnvoi) return;
        var res = await supabaseClient.from("neon_looks").upsert(row, { onConflict: "pseudo" });
        if (res.error) console.warn("Profil public :", res.error.message);
        else dernierEnvoi = cle;
    }
    setTimeout(publierProfil, 3000);
    setInterval(publierProfil, 60000);

    // ---------- profil d'un autre joueur : même écran que le mien, en lecture seule ----------
    async function openPublicProfile(pseudo) {
        var old = document.getElementById("rkProfile");
        if (old) closeProfile();
        var screen = el("div"), left = el("div", undefined, "rk-pl"), right = el("div", undefined, "rk-pr");
        screen.id = "rkProfile";
        screen.dataset.autre = "1";
        var back = el("button", "←", "rk-back");
        back.setAttribute("aria-label", "Retour");
        back.onclick = closeProfile;
        right.append(el("h1", "PROFIL"), el("p", "Chargement..."));
        screen.append(left, right, back);
        document.body.appendChild(screen);

        var res = await Promise.all([
            supabaseClient.from("neon_looks").select("*").eq("pseudo", pseudo).maybeSingle(),
            supabaseClient.rpc("neon_leaderboard", { p_mode: "coins" }),
            supabaseClient.rpc("neon_leaderboard", { p_mode: "nocoin" }),
            supabaseClient.from("neon_scores").select("score, time_seconds, game_mode").eq("player_pseudo", pseudo)
        ]);
        if (!screen.isConnected) return;   // fermé entre-temps
        var look = res[0].data;
        function trouve(r) { return (r.data || []).find(function (x) { return x.pseudo === pseudo; }); }
        var p = trouve(res[1]) || trouve(res[2]) || {};
        var trophees = p.total !== undefined ? p.total : look ? look.trophies : 0;
        var parties = p.total_games !== undefined ? p.total_games : look ? look.games : 0;
        function best(mode, key) {
            return Math.max.apply(null, [0].concat((res[3].data || []).filter(function (x) { return x.game_mode === mode; })
                .map(function (x) { return Number(x[key]) || 0; })));
        }
        right.textContent = "";

        var name = el("div", undefined, "rk-name");
        name.appendChild(el("b", pseudo));
        var defs = typeof GIFT_EXTRA_ITEMS !== "undefined" ? GIFT_EXTRA_ITEMS.badge : [];
        (p.badges || []).forEach(function (id) {
            var d = defs.find(function (x) { return x.id === id; });
            if (!d) return;
            var badge = neonBadgeIcon(el("i"), d);
            badge.style.background = d.color || "#8a5cff";
            badge.title = d.name;
            name.appendChild(badge);
        });
        var head = el("div", undefined, "rk-head-row"), card = el("div", undefined, "rk-card"), face = el("img");
        var AVATARS = ["jake", "kareem", "ninja", "tricky", "squelette", "skull"];
        face.src = "carte-" + (look && AVATARS.indexOf(look.avatar) >= 0 ? look.avatar : "jake") + ".webp";
        face.alt = "Photo de profil";
        card.appendChild(face);
        head.append(card, name);

        var r = 0;
        if (parties >= PLACEMENT) for (var k = 1; k < RANKS.length; k++) if (trophees >= RANKS[k][1]) r = k;
        var next = RANKS[r + 1], from = r > 1 ? RANKS[r][1] : 0;
        var pct = r === 0 ? parties / PLACEMENT * 100 : next ? (trophees - from) / (next[1] - from) * 100 : 100;
        var rank = el("div", undefined, "rk-rank"), img = el("img"), info = el("div"), bar = el("div", undefined, "rk-bar"), fill = el("i");
        img.src = "rank-" + r + ".webp?v=s2b";
        img.alt = "";
        fill.style.width = pct + "%";
        bar.appendChild(fill);
        info.append(el("b", RANKS[r][0]), bar, el("small", trophees + " 🏆"));
        rank.append(img, info);

        var stats = el("div", undefined, "rk-stats");
        function stat(title, value) {
            var box = el("div");
            box.append(el("small", title), el("b", String(value)));
            stats.appendChild(box);
        }
        stat("Trophées", "🏆 " + trophees);
        stat("Parties jouées", parties);
        [["Blitz", "m_blitz"], ["Normal", "m_normal"], ["Lave", "m_lave"]].forEach(function (m) {
            stat("Record " + m[0], res[3].error ? "—" : best(m[1], "score") + " m");
        });
        stat("Diamants", look ? "💎 " + look.diamonds : "—");

        var road = el("div", undefined, "rk-road");
        RANKS.slice(1).forEach(function (info2, i) {
            var step = el("div", undefined, "rk-step" + (i + 1 <= r ? " got" : "")), pic = el("img");
            pic.src = "rank-" + (i + 1) + ".webp?v=s2b";
            pic.alt = info2[0];
            step.append(pic, el("small", info2[0]));
            road.appendChild(step);
        });
        right.append(el("h1", "PROFIL"), head, rank, stats, road);

        var sk = SHOP_CATALOG.skins.find(function (x) { return look && x.id === look.skin; });
        var cp = SHOP_CATALOG.capes.find(function (x) { return look && x.id === look.cape; });
        var label = el("div", undefined, "rk-label");
        label.append(el("b", sk ? sk.name : "Jake"), el("small", cp ? cp.name : "Sans cape"));
        var swaps = el("div", undefined, "rk-swaps");
        swaps.appendChild(label);
        var zone = el("div");
        zone.style.cssText = "position:absolute;inset:0";
        left.append(zone, swaps);
        if (!look) left.appendChild(el("div", "Ce joueur n'a pas encore relancé le jeu : son perso n'est pas connu.", "rk-tip"));
        montrerPerso(zone, {
            skin: look ? look.skin : "jake",
            cape: look ? look.cape : "",
            acc: look ? look.accessory : ""
        });
    }

    // perso 3D d'un autre joueur, dans son propre canvas (le mien n'est pas touché)
    function montrerPerso(zone, etat) {
        if (!window.NeonAvatar) return;
        var canvas = el("canvas");
        canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;max-width:none;max-height:none;display:block;background:transparent;border:0;border-radius:0;box-shadow:none;outline:0;transform:none;touch-action:none";
        zone.appendChild(canvas);
        var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
        camera.position.set(0, 1.25, 6.2);
        camera.lookAt(0, 1.0, 0);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4cff, 1.0));
        var key = new THREE.DirectionalLight(0xffffff, 1.1);
        key.position.set(3, 6, 5);
        scene.add(key);
        var socle = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.08, 40), new THREE.MeshLambertMaterial({ color: 0x1b1250 }));
        socle.position.y = -0.04;
        var ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: 0x00e0ff }));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.01;
        scene.add(socle, ring);
        var rig = window.NeonAvatar.create(function () { return etat; });
        scene.add(rig.hero);
        rig.build();
        var clock = new THREE.Clock(), yaw = 0, lastX = null;
        canvas.onpointerdown = function (e) { lastX = e.clientX; canvas.setPointerCapture(e.pointerId); };
        canvas.onpointermove = function (e) { if (lastX !== null) { yaw += (e.clientX - lastX) * 0.01; lastX = e.clientX; } };
        canvas.onpointerup = canvas.onpointercancel = function () { lastX = null; };
        (function boucle() {
            if (!canvas.isConnected) { rig.dispose(); renderer.dispose(); renderer.forceContextLoss(); return; }
            requestAnimationFrame(boucle);
            var w = canvas.clientWidth, h = canvas.clientHeight;
            if (!w || !h) return;
            var pr = renderer.getPixelRatio();
            if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) {
                renderer.setSize(w, h, false);
                camera.aspect = w / h;
                camera.position.z = camera.aspect < 0.9 ? 6.2 / Math.max(camera.aspect, 0.45) * 0.9 : 6.2;
                camera.updateProjectionMatrix();
            }
            rig.anim(Math.min(clock.getDelta(), 0.05));
            rig.hero.rotation.y = yaw + Math.sin(clock.elapsedTime * 0.6) * 0.25;
            rig.moveCape(clock.elapsedTime);
            renderer.render(scene, camera);
        })();
    }

    css.textContent +=
        "#rkBoard{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(5,10,30,.8);color:#fff;font-family:'Lilita One',system-ui,sans-serif}" +
        ".rk-board{width:min(900px,94vw);max-height:90vh;overflow:auto;background:#101c42;border:2px solid #38508f;border-radius:20px;padding:18px}" +
        ".rk-board h1{margin:0 0 10px}" +
        "#rkBoard button{width:auto;margin:0 8px 12px 0;padding:10px 22px;border:0;border-radius:999px;box-shadow:none;background:#24376f;color:#fff;font:18px 'Lilita One',system-ui;cursor:pointer}" +
        "#rkBoard .rk-tabs button.on{background:#fff;color:#14244d}" +
        ".rk-row{display:grid;grid-template-columns:40px 2fr 1.4fr 1fr 70px;gap:8px;align-items:center;padding:8px 10px;border-bottom:1px solid #243566}" +
        ".rk-row.me{background:#2c4282;border-radius:10px}.rk-head{opacity:.65;font-size:13px}" +
        ".rk-row span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.rk-row b{font-weight:400}" +
        ".rk-row em{font-style:normal;display:flex;align-items:center;gap:8px}.rk-row img{width:32px;height:32px}" +
        ".rk-row i{font-style:normal;display:inline-grid;place-items:center;width:18px;height:18px;margin-left:5px;border-radius:50%;font-size:11px}" +
        "@media (max-width:600px){.rk-row{grid-template-columns:24px 1.6fr 1fr 62px 30px;font-size:12px;padding:6px 2px}.rk-row img{width:22px;height:22px}}";

    // ---------- profil : skin et cape à gauche, infos à droite ----------
    function closeProfile() {
        var screen = document.getElementById("rkProfile");
        if (!screen) return;
        if (screen.dataset.autre) { screen.remove(); return; } // profil d'un autre : rien à remettre
        var stage = document.getElementById("nr2Stage"), menu = document.getElementById("menu");
        stage.removeAttribute("style");
        menu.insertBefore(stage, menu.querySelector(".nr2-shade"));
        screen.remove();
    }
    function openProfile() {
        closeProfile();
        var pseudo = localStorage.getItem("neonPlayerPseudo") || "RUNNER";
        var screen = el("div"), left = el("div", undefined, "rk-pl"), right = el("div", undefined, "rk-pr");
        screen.id = "rkProfile";

        var back = el("button", "←", "rk-back");
        back.setAttribute("aria-label", "Retour");
        back.onclick = closeProfile;

        var stage = document.getElementById("nr2Stage");
        stage.style.cssText = "position:absolute;inset:0;width:100%;height:100%;margin:0;max-width:none;max-height:none;background:transparent;border:0;border-radius:0;box-shadow:none;touch-action:none";
        var skin = SHOP_CATALOG.skins.find(function (x) { return x.id === equippedSkin; });
        var cape = SHOP_CATALOG.capes.find(function (x) { return x.id === equippedCape; });
        var label = el("div", undefined, "rk-label");
        label.append(el("b", skin ? skin.name : ""), el("small", cape ? cape.name : "Sans cape"));
        // sous le perso : changer de skin et de cape
        function caption() {
            var sk = SHOP_CATALOG.skins.find(function (x) { return x.id === equippedSkin; });
            var cp = SHOP_CATALOG.capes.find(function (x) { return x.id === equippedCape; });
            label.firstChild.textContent = sk ? sk.name : "";
            label.lastChild.textContent = cp ? cp.name : "Sans cape";
        }
        function button(text, cls, action) {
            var b = el("button", text, cls);
            b.onclick = action;
            return b;
        }
        var swaps = el("div", undefined, "rk-swaps"), tip = el("div", undefined, "rk-tip");
        swaps.append(button("⇄ Skin", "", function () {
            // passe au skin possédé suivant
            var mine = SHOP_CATALOG.skins.map(function (s) { return s.id; }).filter(function (id) { return ownedSkins.indexOf(id) >= 0; });
            var other = mine[(mine.indexOf(equippedSkin) + 1) % mine.length];
            if (other === equippedSkin) { tip.textContent = "Achète un autre skin dans la boutique."; return; }
            equippedSkin = other;
            saveShop();
            try {
                if (player) scene.remove(player);
                createPlayer();
                applyShopCape();
                applyShopAccessory();
            } catch (e) { console.warn("Changement de skin :", e); }
            caption();
        }), label, button("⇄ Cape", "", function () {
            var list = [""].concat(SHOP_CATALOG.capes.map(function (c) { return c.id; })
                .filter(function (id) { return ownedCapes.indexOf(id) >= 0; }));
            if (list.length < 2) { tip.textContent = "Tu n'as pas encore de cape."; return; }
            equippedCape = list[(list.indexOf(equippedCape) + 1) % list.length];
            retenirCape();
            saveShop();
            try { applyShopCape(); } catch (e) { console.warn("Changement de cape :", e); }
            caption();
        }));
        left.append(stage, tip, swaps);

        var name = el("div", undefined, "rk-name");
        name.appendChild(el("b", pseudo));
        var owned = [];
        try { owned = JSON.parse(localStorage.getItem("neonBadges")) || []; } catch (e) {}
        owned.forEach(function (id) {
            var d = GIFT_EXTRA_ITEMS.badge.find(function (x) { return x.id === id; });
            if (!d) return;
            var badge = neonBadgeIcon(el("i"), d);
            badge.style.background = d.color || "#8a5cff";
            badge.title = d.name;
            name.appendChild(badge);
        });

        // badge certifié : lu sur le compte, comme dans le classement
        if (supabaseClient && owned.indexOf("certified") < 0) {
            supabaseClient.from("neon_players").select("verified").ilike("pseudo", pseudo).maybeSingle().then(function (res) {
                if (!res.data || res.data.verified !== true) return;
                var check = neonBadgeIcon(el("i"), GIFT_EXTRA_ITEMS.badge.find(function (x) { return x.id === "certified"; }));
                check.style.background = "transparent";
                check.title = "Joueur certifié";
                name.appendChild(check);
            });
        }

        var r = rankOf(playerTrophies), next = RANKS[r + 1];
        var from = r > 1 ? RANKS[r][1] : 0;
        var pct = r === 0 ? games() / PLACEMENT * 100 : next ? (playerTrophies - from) / (next[1] - from) * 100 : 100;
        var rank = el("div", undefined, "rk-rank"), img = el("img"), info = el("div"), bar = el("div", undefined, "rk-bar"), fill = el("i");
        img.src = "rank-" + r + ".webp?v=s2b";
        img.alt = "";
        fill.style.width = pct + "%";
        bar.appendChild(fill);
        var goal = r === 0 ? games() + " / " + PLACEMENT + " parties pour être classé" :
            next ? playerTrophies + " / " + next[1] + " 🏆 vers " + next[0] : playerTrophies + " 🏆";
        info.append(el("b", RANKS[r][0]), bar, el("small", goal));
        rank.append(img, info);

        var stats = el("div", undefined, "rk-stats");
        function stat(title, value) {
            var box = el("div"), v = el("b", String(value));
            box.append(el("small", title), v);
            stats.appendChild(box);
            return v;
        }
        stat("Trophées", "🏆 " + playerTrophies);
        stat("Parties jouées", games());
        var records = [["Blitz", "m_blitz"], ["Normal", "m_normal"], ["Lave", "m_lave"]].map(function (m) {
            return { mode: m[1], box: stat("Record " + m[0], "…") };
        });
        function sansRecords() { records.forEach(function (x) { x.box.textContent = "—"; }); }
        stat("Diamants", "💎 " + Number(localStorage.getItem("neonDiamonds") || 0));

        // photo de profil : un clic passe de Kareem à Ninja, sans toucher au skin joué
        var head = el("div", undefined, "rk-head-row"), card = el("button", undefined, "rk-card"), face = el("img");
        function photo() {
            face.src = "carte-" + (window.photoDeProfil ? window.photoDeProfil() : "jake") + ".webp";
        }
        photo();
        face.alt = "Photo de profil";
        card.title = "Changer de photo de profil";
        card.appendChild(face);
        card.onclick = function () { if (window.choisirPdp) window.choisirPdp(photo); };
        head.append(card, name);

        // le chemin des rangs
        var road = el("div", undefined, "rk-road");
        RANKS.slice(1).forEach(function (info, i) {
            var step = el("button", undefined, i + 1 <= r ? "got" : ""), pic = el("img");
            pic.src = "rank-" + (i + 1) + ".webp?v=s2b";
            pic.alt = info[0];
            step.title = info[0] + " : " + info[1] + " 🏆";
            step.append(pic, el("small", info[0]));
            step.onclick = function () { closeProfile(); openRanks(); };
            road.appendChild(step);
        });

        var actions = el("div", undefined, "rk-actions");
        function go(action) { return function () { closeProfile(); action(); }; }
        actions.append(
            button("🎒 Inventaire", "", go(function () { openInventory(); })),
            button("🎁 Boutique", "", go(function () { openShop(); })),
            button("🏆 Classement", "", go(function () { openLeaderboard(); })),
            button("🎖️ Rangs", "", go(openRanks)),
            button("▶ JOUER", "rk-play", go(function () { startGame(); })));

        right.append(el("h1", "PROFIL"), head, rank, stats, road, actions);
        screen.append(left, right, back);
        document.body.appendChild(screen);

        if (!supabaseClient) { sansRecords(); return; }
        supabaseClient.from("neon_scores").select("score, time_seconds, game_mode").eq("player_pseudo", pseudo).then(function (res) {
            if (res.error) { sansRecords(); return; }
            function best(mode, key) {
                return Math.max.apply(null, [0].concat(res.data.filter(function (x) { return x.game_mode === mode; })
                    .map(function (x) { return Number(x[key]) || 0; })));
            }
            records.forEach(function (x) { x.box.textContent = best(x.mode, "score") + " m"; });
        });
    }
    window.openAccount = openProfile;
    window.addEventListener("keydown", function (e) { if (e.key === "Escape") closeProfile(); });

    css.textContent +=
        "#rkProfile .rk-step{text-align:center;border:2px solid #ffd166;border-radius:10px;padding:4px}#rkProfile .rk-step img{width:48px;height:48px}#rkProfile .rk-step small{display:block}" +
        "#rkProfile{position:fixed;inset:0;z-index:100000;display:flex;color:#fff;font-family:'Lilita One',system-ui,sans-serif;background:linear-gradient(100deg,#1470e0 0 44%,#05060c 44% 44.6%,#3a1fb0 44.6%)}" +
        "#rkProfile .rk-pl{position:relative;width:44%;background:radial-gradient(circle at 50% 50%,#35b7ff,transparent 65%)}" +
        "#rkProfile .rk-label{min-width:180px;text-align:center;background:#14244de6;border-radius:10px;padding:8px 16px;pointer-events:none}" +
        "#rkProfile .rk-label b{display:block;font-weight:400;font-size:24px}" +
        "#rkProfile .rk-pr{flex:1;overflow:auto;padding:24px 5%;display:flex;flex-direction:column;gap:18px}" +
        "#rkProfile h1{margin:0;font-size:34px;text-shadow:0 3px 0 #000}" +
        "#rkProfile .rk-name{display:flex;align-items:center;flex-wrap:wrap;gap:8px;background:#14244d;border-radius:12px;padding:12px 18px;font-size:30px}" +
        "#rkProfile .rk-head-row{display:flex;gap:14px;align-items:stretch}#rkProfile .rk-head-row .rk-name{flex:1}" +
        "#rkProfile .rk-card{flex:none;width:112px;padding:0;margin:0;border:4px solid #000;border-radius:12px;box-shadow:none;background:#14244d;color:#fff;cursor:pointer;overflow:hidden;font-family:inherit}" +
        "#rkProfile .rk-card img{display:block;width:100%}#rkProfile .rk-card small{font-size:13px}#rkProfile .rk-card:hover{border-color:#ffd36b}" +
        "#rkProfile .rk-note{color:#ffd36b;min-height:0}#rkProfile .rk-note:empty{display:none}" +
        "#rkProfile .rk-name b{font-weight:400}#rkProfile .rk-name i{font-style:normal;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;font-size:16px}" +
        "#rkProfile .rk-rank{display:flex;align-items:center;gap:14px}#rkProfile .rk-rank img{width:96px;height:96px}" +
        "#rkProfile .rk-rank>div{flex:1}#rkProfile .rk-rank b{font-weight:400;font-size:24px}" +
        "#rkProfile .rk-bar{height:18px;max-width:none;margin:6px 0;background:#14082e;border:2px solid #000}#rkProfile .rk-bar i{background:#ff9d1e}" +
        "#rkProfile .rk-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}" +
        "#rkProfile .rk-stats div{background:#1b1670;border-radius:10px;padding:10px;text-align:center}" +
        "#rkProfile .rk-stats small{display:block;opacity:.8;font-size:13px}#rkProfile .rk-stats b{font-weight:400;font-size:24px}" +
        "#rkProfile .rk-back{position:absolute;left:14px;top:14px;width:auto;margin:0;padding:6px 22px;border:0;border-radius:10px;box-shadow:none;background:#14244d;color:#fff;font-size:30px;cursor:pointer}" +
        "body:has(#rkProfile) #neonDeveloperBadge{display:none!important}" +
        "#rkProfile .rk-swaps{position:absolute;bottom:14px;left:0;right:0;display:flex;justify-content:center;align-items:stretch;gap:10px}" +
        "#rkProfile .rk-swaps .rk-label{pointer-events:none}" +
        "#rkProfile .rk-tip{position:absolute;bottom:92px;left:0;right:0;text-align:center;color:#ffd36b;pointer-events:none;text-shadow:0 2px 3px #000}" +
        "#rkProfile .rk-swaps button,#rkProfile .rk-actions button{width:auto;margin:0;border:0;border-radius:12px;background:#14244d;color:#fff;font:18px 'Lilita One',system-ui;padding:12px 16px;cursor:pointer;box-shadow:0 5px 0 #000;transition:transform .12s}" +
        "#rkProfile button:hover{filter:brightness(1.25)}#rkProfile button:active{transform:translateY(3px)}#rkProfile button:focus-visible{outline:3px solid #ffd36b}" +
        "#rkProfile .rk-road{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}" +
        "#rkProfile .rk-road button{width:auto;min-width:0;margin:0;padding:6px 2px;border:2px solid transparent;border-radius:10px;box-shadow:none;background:#1b1670;color:#fff;font-family:inherit;cursor:pointer}" +
        "#rkProfile .rk-road img{display:block;width:100%;max-width:56px;margin:auto;filter:grayscale(1);opacity:.45}" +
        "#rkProfile .rk-road .got img{filter:none;opacity:1}#rkProfile .rk-road .got{border-color:#ffd36b}" +
        "#rkProfile .rk-road small{display:block;font-size:11px;overflow:hidden}" +
        "#rkProfile .rk-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:auto;padding-bottom:6px}" +
        "#rkProfile .rk-actions button{flex:1}" +
        "#rkProfile .rk-actions .rk-play{flex:1 0 100%;font-size:32px;background:#e23b4e;border:3px solid #ffd36b}" +
        "@media (max-width:700px){#rkProfile .rk-road{grid-template-columns:repeat(4,1fr)}#rkProfile{flex-direction:column;background:#3a1fb0}#rkProfile .rk-pl{width:100%;height:42%;flex:none;background:#1470e0}#rkProfile .rk-pr{padding:12px;gap:10px}#rkProfile .rk-stats{grid-template-columns:repeat(2,1fr)}}";

    // ---------- boîtes NEON ----------
    var BOXES = [
        { id: "big", name: "Boîte Cadeau", price: 30, money: "diamonds", draws: 3, item: 6, c1: "#ff6b78", c2: "#a1122f", trim: "#ffd36b" },
        { id: "mega", name: "Méga Boîte Néon", price: 80, money: "diamonds", draws: 6, item: 10, c1: "#d66bff", c2: "#3b147f", trim: "#5dffd2" }
    ];
    // ---------- rareté des personnages ----------
    var RARITIES = window.NEON_RARITIES = {
        commun: { name: "COMMUN", color: "#b9c6ff" },
        epique: { name: "ÉPIQUE", color: "#d66bff" },
        legendaire: { name: "LÉGENDAIRE", color: "#ffc400" },
        mythique: { name: "MYTHIQUE", color: "#ff3b4a" },
        chromatique: { name: "CHROMATIQUE", color: "#5dffd2" }   // réservée au Retrac Pass
    };
    // big / mega = % de chance PAR TIRAGE dans chaque boîte (modifie ces chiffres si tu veux)
    var CHARACTERS = window.NEON_CHARACTERS = {
        jake: { rarity: "commun" },   // offert au départ
        kareem: { rarity: "legendaire", big: 1, mega: 2 },
        tricky: { rarity: "epique", big: 4, mega: 7 },
        ninja: { rarity: "mythique", big: 0.4, mega: 1 },
        squelette: { rarity: "epique", big: 3, mega: 5 },
        skull: { rarity: "chromatique" }   // jamais dans les boîtes : palier 30 du pass
    };
    // persos encore à gagner : jamais ceux qu'on a déjà (pas de doublon)
    function lockedSkins() {
        return SHOP_CATALOG.skins.filter(function (s) { return CHARACTERS[s.id] && CHARACTERS[s.id].mega && ownedSkins.indexOf(s.id) < 0; });
    }
    // capes, traînées et couronne pas encore obtenues
    function lockedItems() {
        var capes = SHOP_CATALOG.capes.filter(function (c) { return !c.exclusive && c.price > 0 && ownedCapes.indexOf(c.id) < 0; })
            .map(function (c) { return { kind: "cape", id: c.id, name: c.name }; });
        var trails = TRAILS.filter(function (t) { return ownedTrails().indexOf(t[0]) < 0; })
            .map(function (t) { return { kind: "trail", id: t[0], name: t[1], color: t[2] }; });
        var crowns = SHOP_CATALOG.accessories.filter(function (a) { return !a.buyable && ownedAccessories.indexOf(a.id) < 0; })
            .map(function (a) { return { kind: "accessory", id: a.id, name: a.name }; });
        return [capes, trails, crowns].filter(function (list) { return list.length; });
    }
    // tableau des raretés affiché sous les boîtes
    function oddsTable() {
        var table = el("div", undefined, "rk-odds");
        SHOP_CATALOG.skins.forEach(function (skin) {
            var info = CHARACTERS[skin.id];
            if (!info) return;
            var rarity = RARITIES[info.rarity], card = el("div"), img = el("img");
            card.style.borderColor = rarity.color;
            img.src = "carte-" + skin.id + ".webp";
            img.alt = "";
            var tag = el("em", rarity.name);
            tag.style.color = rarity.color;
            card.append(img, el("b", skin.name), tag);
            if (ownedSkins.indexOf(skin.id) < 0 && skin.pass) card.append(el("small", "Palier 30 du Retrac Pass uniquement"));
            else if (!info.mega) card.append(el("small", skin.pass ? "✔ Déjà obtenu" : "Offert au départ"));
            else if (ownedSkins.indexOf(skin.id) >= 0) card.append(el("small", "✔ Déjà obtenu"));
            else BOXES.forEach(function (box) {
                // chance sur la boîte entière, avec la règle « 1 objet rare max »
                var total = lockedSkins().reduce(function (sum, s) { return sum + CHARACTERS[s.id][box.id]; }, lockedItems().length ? box.item : 0) / 100;
                var whole = info[box.id] / 100 * (1 - Math.pow(1 - total, box.draws)) / total * 100;
                card.append(el("small", box.name + " : " + info[box.id] + " % par tirage, " + whole.toFixed(1).replace(".", ",") + " % par boîte"));
            });
            table.appendChild(card);
        });
        return table;
    }
    // traînées qu'on ne trouve que dans les boîtes
    var TRAILS = [["echo_arc", "Écho arc-en-ciel", "#b06bff"]];
    function ownedTrails() {
        try { return JSON.parse(localStorage.getItem("neonOwnedTrails")) || []; } catch (e) { return []; }
    }
    function listTrail(id) {
        var tr = TRAILS.find(function (x) { return x[0] === id; });
        if (tr && !SHOP_CATALOG.trails.some(function (x) { return x.id === id; }))
            SHOP_CATALOG.trails.push({ id: id, name: tr[1].toUpperCase(), price: 0, description: "Gagnée dans une boîte." });
    }
    ownedTrails().forEach(listTrail);

    // ce qu'on voit quand un objet sort
    function itemArt(w) {
        if (w.kind === "skin") return "<img class='rk-item' src='carte-" + w.id + ".webp' alt=''>";
        if (w.kind === "accessory") return "<div class='rk-item' style='font-size:110px;text-align:center'>👑</div>";
        if (w.kind === "trail") return "<svg viewBox='0 0 200 160' class='rk-item' style='color:" + w.color + "'>" +
            [0.2, 0.4, 0.65, 1].map(function (o, i) {
                return "<g fill='currentColor' opacity='" + o + "' transform='translate(" + (i * 38) + " 0)'><circle cx='42' cy='34' r='18'/><path d='M28 56h30l12 40-14 4-6-20v62H36V80l-8 20-12-6z'/></g>";
            }).join("") + "</svg>";
        var file = { rs_gold: "cape_rs", krp: "krp-00", tinso_gold: "tinso-gold-00", rxn_ink: "rxn-ink-00", vague: "vague-00" }[w.id];
        if (file) return "<img class='rk-item rk-capeimg' src='" + file + ".webp' alt=''>";
        var white = w.id === "rxn_white";
        return "<div class='rk-item rk-capeimg' style='background:" + (white ? "#fff" : "#08080a") + ";color:" + (white ? "#000" : "#fff") + "'>" + (w.id === "nr" ? "RS" : "RXN") + "</div>";
    }
    function confetti(target) {
        var colors = ["#ffd34d", "#ff4fc3", "#3dff8a", "#35dcff", "#fff"];
        for (var i = 0; i < 70; i++) {
            var p = el("i", undefined, "rk-conf"), angle = Math.random() * 6.283, dist = 25 + Math.random() * 45;
            p.style.background = colors[i % colors.length];
            p.style.setProperty("--x", Math.cos(angle) * dist + "vw");
            p.style.setProperty("--y", Math.sin(angle) * dist + "vh");
            p.style.animationDelay = Math.random() * 0.15 + "s";
            target.appendChild(p);
        }
    }

    // coffre NEON : poignée, couvercle bombé, molette et visière néon
    function boxArt(b) {
        return "<img class='rk-coffre' src='coffre-" + b.id + ".webp' alt=''>";
    }
    function price(b) { return (b.money === "coins" ? "🪙 " : "💎 ") + b.price; }
    function rand(a, z) { return a + Math.floor(Math.random() * (z - a + 1)); }
    
    // tire les récompenses et les ajoute tout de suite au compte
    function roll(box) {
        var mult = box.id === "big" ? 1.5 : 2, rewards = [];
        for (var n = 0; n < box.draws; n++) {
            var x = Math.random() * 100;
            var win = null, limit = 0, spare = false;
            if (!rewards.some(function (w) { return w.rare; })) { // 1 objet rare max par boîte
                // 1) les personnages, chacun avec sa propre chance
                lockedSkins().forEach(function (s) {
                    var from = limit;
                    limit += CHARACTERS[s.id][box.id];
                    if (x >= from && x < limit) win = { kind: "skin", id: s.id, name: s.name, rarity: CHARACTERS[s.id].rarity };
                });
                // 2) les capes, traînées et couronne
                if (!win && x >= limit && x < limit + box.item) {
                    var kinds = lockedItems();
                    if (kinds.length) {
                        var list = kinds[rand(0, kinds.length - 1)];
                        win = list[rand(0, list.length - 1)];
                    } else spare = true;
                }
            }
            if (win) {
                if (win.kind === "cape") ownedCapes.push(win.id);
                else if (win.kind === "skin") ownedSkins.push(win.id);
                else if (win.kind === "accessory") ownedAccessories.push(win.id);
                else {
                    localStorage.setItem("neonOwnedTrails", JSON.stringify(ownedTrails().concat(win.id)));
                    listTrail(win.id);
                }
                win.text = win.name;
                win.rare = true;
                rewards.push(win);
            } else if (spare) {
                shopDiamonds += 40;
                window.neonDiamants.gagner("boite", "", 40);
                rewards.push({ icon: "💎", text: "+40 diamants (tu as déjà tout)" });
            } else {
                var d = Math.round(rand(1, 2) * mult);
                shopDiamonds += d;
                window.neonDiamants.gagner("boite", "", d);
                rewards.push({ icon: "💎", text: "+" + d + " diamants" });
            }
        }
        return rewards;
    }

    function openBox(box) {
        updateShopWallet();
        if (shopDiamonds < box.price || !window.neonDiamants.peut(box.price)) return false;
        shopDiamonds -= box.price;
        window.neonDiamants.depenser(box.price);
        var rewards = roll(box);
        saveShop();
        updateShopWallet();
        play(box, rewards);
        return true;
    }

    // boîte offerte par le passe (ne coûte rien)
    window.neonFreeBox = function (id, done) {
        var box = BOXES.filter(function (b) { return b.id === id; })[0];
        updateShopWallet();
        var rewards = roll(box);
        saveShop();
        updateShopWallet();
        play(box, rewards, done);
    };

    // joue l'ouverture (ne donne rien : les récompenses sont déjà ajoutées)
    function play(box, rewards, done) {
        var show = el("button", undefined, "rk-open"), art = el("div", undefined, "rk-shake"), text = el("b", "Touche pour ouvrir");
        var count = el("small", rewards.length + " récompenses");
        art.innerHTML = boxArt(box);
        // titre en haut, compteur d'objets en bas à droite
        var title = el("h2"), left = el("span", undefined, "rk-left");
        rewards.sort(function (a, b) { return (a.rare ? 1 : 0) - (b.rare ? 1 : 0); }); // les rares à la fin
        function badge(from) {
            var rest = rewards.slice(from), rare = rest.some(function (w) { return w.rare; });
            left.hidden = !rest.length;
            left.className = "rk-left" + (rare ? " hot" : "");
            left.innerHTML = (rare ? "BONUS RESTANT(S) : " : "OBJET(S) RESTANT(S) : ") + "<i>" + rest.length + "</i>";
        }
        art.className = "rk-fall";
        badge(0);
        show.append(title, art, text, count, left);
        var step = 0, last = 0;
        show.onclick = function () {
            if (performance.now() - last < 350) return;
            last = performance.now();
            if (step > rewards.length) { show.remove(); (done || openBoxes)(); return; }
            show.querySelectorAll(".rk-conf,.rk-flash,.rk-rays").forEach(function (n) { n.remove(); });
            show.classList.remove("rk-win");
            show.style.background = "";
            art.className = "rk-pop";
            void art.offsetWidth; // relance l'animation
            if (step < rewards.length) {
                var w = rewards[step];
                badge(step + 1);
                title.style.color = w.rarity ? RARITIES[w.rarity].color : "";
                title.textContent = w.rare ? { cape: "CAPE", trail: "TRAÎNÉE", accessory: "ACCESSOIRE", skin: "SKIN " + (w.rarity ? RARITIES[w.rarity].name : "") }[w.kind] : (w.icon === "🪙" ? "PIÈCES" : "DIAMANTS");
                if (w.rare) {
                    // grosse animation : flash, rayons, confettis
                    art.innerHTML = itemArt(w);
                    art.className = "rk-drop";
                    show.classList.add("rk-win");
                    if (w.kind === "skin") show.style.background = "radial-gradient(circle," + ({ epique: "#a64be8,#4a127f", legendaire: "#ffc81e,#a86400", mythique: "#e6323f,#6e0712" }[w.rarity] || "#2a7de0,#123a80") + " 75%)";
                    show.append(el("span", undefined, "rk-rays"), el("span", undefined, "rk-flash"));
                    confetti(show);
                    if (w.kind === "skin") revealSkin(w.id);
                    text.textContent = { cape: "NOUVELLE CAPE : ", trail: "NOUVELLE TRAÎNÉE : ", accessory: "NOUVEL ACCESSOIRE : ", skin: "NOUVEAU SKIN : " }[w.kind] + w.text;
                } else {
                    art.textContent = w.icon;
                    text.textContent = "x " + w.text.match(/\d+/)[0];
                }
                text.className = w.rare ? "rare" : "";
                count.textContent = (step + 1) + " / " + rewards.length + " · touche pour continuer";
            } else {
                title.style.color = "";
                title.textContent = "RÉCOMPENSES";
                badge(rewards.length);
                art.textContent = "🎉";
                text.className = "";
                text.textContent = rewards.map(function (w) { return w.text; }).join("  ·  ");
                count.textContent = "Touche pour fermer";
            }
            step++;
        };
        document.body.appendChild(show);
        show.focus();
    }

    // fenêtre « Confirmer l'achat »
    function confirmBuy(box, tip) {
        var zone = el("div", undefined, "rk-zone"), veil = el("div", undefined, "rk-veil"), win = el("div"), art = el("div");
        var no = el("button", "✖", "rk-no"), yes = el("button", price(box), "rk-yes");
        art.innerHTML = boxArt(box);
        no.onclick = function () { zone.remove(); };
        yes.onclick = function () {
            zone.remove();
            if (openBox(box)) renderShop();
            else tip.textContent = "Pas assez de diamants.";
        };
        win.append(el("h3", "Confirmer l'achat"), no, el("b", box.name), art, yes);
        veil.appendChild(win);
        zone.appendChild(veil);
        document.body.appendChild(zone);
    }

    // les boîtes sont un onglet de la boutique
    function openBoxes() {
        openShop();
        changeShopTab("boxes");
    }
    window.neonRenderBoxes = function (zone) {
        zone.className = "rk-zone";
        zone.textContent = "";
        var row = el("div", undefined, "rk-boxes"), tip = el("p");
        BOXES.forEach(function (box) {
            var b = el("button", undefined, "rk-boxcard"), art = el("div");
            art.innerHTML = boxArt(box);
            b.append(art, el("b", box.name), el("small", box.draws + " tirages"), el("span", price(box)));
            b.onclick = function () { confirmBuy(box, tip); };
            row.appendChild(b);
        });
        zone.append(row, tip, oddsTable(),
            el("small", "Cape, traînée ou couronne : 6 % (Cadeau) ou 10 % (Méga) par tirage. 1 objet rare ou perso maximum par boîte, jamais de doublon. Diamants 37 %, pièces le reste."));
        // bouton réservé au développeur : montre les animations sans rien donner ni dépenser
        if (document.getElementById("neonDeveloperBadge")) {
            ["tricky", "kareem", "ninja"].forEach(function (id) {
                var test = el("button", "👁 Tester " + id.toUpperCase(), "rk-shut");
                test.onclick = function () {
                    play(BOXES[1], [
                        { icon: "💎", text: "+3 diamants" },
                        { kind: "skin", id: id, rarity: CHARACTERS[id].rarity, text: id.toUpperCase(), rare: true }
                    ]);
                };
                zone.appendChild(test);
            });
        }
    };

    css.textContent +=
        ".rk-zone .rk-odds{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:8px 0}" +
        ".rk-zone .rk-odds>div{width:200px;padding:8px;box-sizing:border-box;background:#14244d;border:4px solid;border-radius:14px}" +
        ".rk-zone .rk-odds img{width:80px;border-radius:8px}.rk-zone .rk-odds b,.rk-zone .rk-odds em,.rk-zone .rk-odds small{display:block;font-weight:400;font-style:normal}" +
        ".rk-zone .rk-odds small{margin-top:4px;font-size:12px;opacity:.85}";
    css.textContent +=
        
        ".rk-zone{text-align:center;color:#fff;font-family:'Lilita One',system-ui,sans-serif}" +
        ".rk-open{position:fixed;inset:0;z-index:100000;color:#fff;font-family:'Lilita One',system-ui,sans-serif;text-align:center;background:repeating-conic-gradient(#1b4fc4 0 10deg,#2260d8 10deg 20deg)}" +
        
        
        ".rk-boxes{display:grid;grid-template-columns:repeat(2,minmax(0,280px));justify-content:center;gap:18px}" +
        ".rk-zone .rk-boxcard{width:auto;margin:0;padding:12px 8px;border:4px solid #0a0a18;border-radius:18px;background:#14244d;color:#fff;font-family:inherit;box-shadow:0 7px 0 #0a0a18;cursor:pointer}" +
        ".rk-zone .rk-boxcard:hover{transform:translateY(-4px)}.rk-zone .rk-boxcard:disabled{filter:grayscale(1);cursor:default;transform:none}" +
        ".rk-boxcard svg{width:100%;max-width:170px}.rk-boxcard b{display:block;font-weight:400;font-size:20px}.rk-boxcard small{display:block;opacity:.75}" +
        ".rk-boxcard span{display:block;margin-top:8px;padding:8px;border-radius:10px;background:#18a558;font-size:20px}" +
        ".rk-zone .rk-shut{width:auto;display:block;margin:14px auto 0;padding:10px 28px;border:0;border-radius:12px;box-shadow:none;background:#e23b4e;color:#fff;font:20px 'Lilita One',system-ui;cursor:pointer}" +
        ".rk-open{width:100%;height:100%;margin:0;border:0;border-radius:0;box-shadow:none;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px}" +
        ".rk-open svg{width:min(320px,70vw)}.rk-open div{font-size:150px;line-height:1.2}" +
        ".rk-open b{font-weight:400;font-size:34px;text-shadow:0 3px 0 #000}.rk-open b.rare{color:#ffd34d;font-size:46px}.rk-open small{font-size:18px}" +
        ".rk-shake{animation:rkShake 1s infinite}.rk-pop{animation:rkPop .4s ease-out}" +
        "@keyframes rkShake{0%,60%,100%{transform:rotate(0)}68%{transform:rotate(-8deg)}76%{transform:rotate(8deg)}84%{transform:rotate(-5deg)}92%{transform:rotate(4deg)}}" +
        "@keyframes rkPop{from{transform:scale(.2)}70%{transform:scale(1.15)}to{transform:scale(1)}}" +
        "@media (max-width:700px){.rk-boxes{grid-template-columns:repeat(2,1fr)}}" +
        ".rk-open{overflow:hidden}.rk-open>div,.rk-open>b,.rk-open>small{position:relative;z-index:2}.rk-open.rk-win{background:radial-gradient(circle,#5b2bd1,#0a0620 75%)}" +
        ".rk-open .rk-item{width:min(260px,60vw);border-radius:18px}.rk-open svg.rk-item{filter:drop-shadow(0 0 18px currentColor)}" +
        ".rk-open .rk-capeimg{width:170px;height:300px;object-fit:cover;display:grid;place-items:center;margin:auto;font-size:56px;border:5px solid #ffd34d;border-radius:8px 8px 40px 40px;box-shadow:0 0 45px #ffd34d;transform-origin:top;animation:rkWave 1.6s ease-in-out infinite}" +
        ".rk-rays{position:absolute;left:50%;top:45%;width:180vmax;height:180vmax;margin:-90vmax 0 0 -90vmax;border-radius:50%;pointer-events:none;background:repeating-conic-gradient(rgba(255,211,77,.28) 0 8deg,transparent 8deg 20deg);animation:rkSpin 14s linear infinite}" +
        ".rk-flash{position:absolute;inset:0;z-index:5;background:#fff;pointer-events:none;animation:rkFlash .7s ease-out forwards}" +
        ".rk-conf{position:absolute;left:50%;top:45%;width:10px;height:16px;z-index:3;pointer-events:none;animation:rkConf 1.5s cubic-bezier(.15,.8,.4,1) forwards}" +
        ".rk-drop{animation:rkDrop .9s cubic-bezier(.2,1.6,.4,1)}" +
        "@keyframes rkDrop{from{transform:translateY(-70vh) scale(2.4) rotate(-25deg)}to{transform:none}}" +
        "@keyframes rkFlash{to{opacity:0}}@keyframes rkSpin{to{transform:rotate(360deg)}}" +
        "@keyframes rkWave{50%{transform:skewX(5deg)}}" +
        "@keyframes rkConf{to{transform:translate(var(--x),var(--y)) rotate(720deg);opacity:0}}" +
        ".rk-open,.rk-open.rk-win{background:repeating-conic-gradient(#ffffff0d 0 8deg,#0000 8deg 20deg),#1d2a9e}" +
        ".rk-open h2{position:relative;z-index:2;margin:0;font-weight:400;font-size:48px;text-shadow:0 4px 0 #000}" +
        ".rk-fall{animation:rkFall .8s cubic-bezier(.3,1.5,.5,1),rkShake 1s .8s infinite}@keyframes rkFall{from{transform:translateY(-100vh) rotate(-25deg)}}" +
        ".rk-left{position:absolute;right:16px;bottom:16px;z-index:4;font-size:20px;text-shadow:0 2px 0 #000}" +
        ".rk-left i{display:inline-block;min-width:44px;margin-left:8px;padding:6px 8px;border-radius:8px;font-style:normal;font-size:26px;background:#e0232e;box-shadow:0 4px 0 #0008}" +
        ".rk-left.hot i{background:#ffc400;animation:rkBlink .6s infinite}@keyframes rkBlink{50%{background:#fff6b0;transform:scale(1.25);box-shadow:0 0 22px #ffd21f}}" +
        ".rk-veil{position:fixed;z-index:100001;inset:0;display:grid;place-items:center;background:#000b}" +
        ".rk-veil>div{position:relative;width:min(340px,90vw);padding:0 0 18px;background:#2a5fd0;border:4px solid #0a0a18}" +
        ".rk-veil h3{margin:0 0 12px;padding:12px;font-weight:400;background:#17336f}.rk-veil b{font-weight:400;font-size:24px}.rk-veil svg{width:180px}" +
        ".rk-zone .rk-veil button{display:block;width:auto;margin:0 auto;border:3px solid #0a0a18;color:#fff;font:22px 'Lilita One',system-ui;cursor:pointer}" +
        ".rk-zone .rk-veil .rk-no{position:absolute;right:6px;top:8px;background:#e23b4e}.rk-zone .rk-veil .rk-yes{padding:10px 40px;background:#18a558}" +
        ".rk-boxcard .rk-coffre{width:100%;max-width:200px}.rk-open .rk-coffre{width:min(360px,75vw)}.rk-veil .rk-coffre{width:220px}" +
        "@media (prefers-reduced-motion:reduce){.rk-fall,.rk-left.hot i{animation:none}}" +
        "@media (prefers-reduced-motion:reduce){.rk-shake,.rk-pop,.rk-drop,.rk-rays,.rk-capeimg{animation:none}.rk-flash,.rk-conf{display:none}}";
})();
