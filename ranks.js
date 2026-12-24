/* ranks.js — rangs, trophées gagnés/perdus à chaque partie, écran des rangs */
(function () {
    var RANKS = [["Non classé", null], ["Bronze", 0], ["Argent", 50], ["Cristal", 120], ["Améthyste", 200],
                 ["Saphir", 300], ["Maître", 420], ["Champion", 600], ["Légende", 800]];
    var PLACEMENT = 3; // parties avant d'être classé
    var MULT = { facile: 0.5, normal: 1, difficile: 1.5, extreme: 2 };

    function games() { return Number(localStorage.getItem("neonRankedGames") || 0); }
    function rankOf(t) {
        if (games() < PLACEMENT) return 0;
        var r = 1;
        for (var i = 2; i < RANKS.length; i++) if (t >= RANKS[i][1]) r = i;
        return r;
    }
    // le gain dépend du temps de survie ; la difficulté augmente les gains
    function change(seconds, diff) {
        if (seconds < 20) return -5;
        if (seconds < 35) return -2;
        var base = seconds < 60 ? 4 : seconds < 100 ? 8 : 12;
        return Math.round(base * (MULT[diff] || 1));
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
        "#trophyCounter img{width:30px;height:30px}" +
        "#menu.nr2 .nr2-nav .rk-btn::after{content:'🎖️'}" +
        "#rkScreen{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(5,10,30,.85);color:#fff;font-family:'Lilita One',system-ui,sans-serif}" +
        "#rkScreen>div{width:min(640px,92vw);max-height:90vh;overflow:auto;text-align:center}" +
        "#rkScreen ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}" +
        "#rkScreen li{background:#17254f;border:2px solid transparent;border-radius:14px;padding:10px 4px}" +
        "#rkScreen li.me{border-color:#ffd36b}#rkScreen img{width:72px;height:72px;display:block;margin:auto}" +
        "#rkScreen small{display:block;opacity:.75;font-family:system-ui}";
    document.head.appendChild(css);

    var pill = document.getElementById("trophyCounter");
    var icon = document.createElement("img");
    pill.textContent = "";
    var count = document.createElement("span");
    count.id = "trophyCount";
    pill.append(icon, count);
    function refresh() {
        var r = rankOf(playerTrophies);
        icon.src = "rank-" + r + ".webp";
        icon.alt = RANKS[r][0];
        count.textContent = playerTrophies + " 🏆";
    }
    refresh();

    function openRanks() {
        var me = rankOf(playerTrophies), box = document.createElement("div");
        box.id = "rkScreen";
        box.innerHTML = "<div><h1>Rangs</h1><ul>" + RANKS.map(function (r, i) {
            var need = i === 0 ? PLACEMENT + " premières parties" : r[1] + " 🏆" + (i === RANKS.length - 1 ? " et plus" : "");
            return "<li class='" + (i === me ? "me" : "") + "'><img src='rank-" + i + ".webp' alt=''>" + r[0] + "<small>" + need + "</small></li>";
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
    function showEnd(reason, diff, r, oldRank, next, from0, pct) {
        closeEnd();
        document.getElementById("gameOver").classList.add("hidden");
        var end = document.createElement("div");
        end.id = "rkEnd";
        var title = r > oldRank ? (oldRank === 0 ? "CLASSÉ !" : "RANG SUPÉRIEUR !") : r < oldRank ? "RANG PERDU" : diff < 0 ? "AÏE..." : "BIEN JOUÉ !";
        var goal = r === 0 ? 1 : r + 1;
        var side = function (i, label) {
            return "<figure><img src='rank-" + i + ".webp' alt=''><figcaption><b>" + RANKS[i][0] + "</b>" + label + "</figcaption></figure>";
        };
        var left = r === 0 ? games() + " / " + PLACEMENT + " parties" : playerTrophies + " 🏆";
        end.innerHTML =
            "<header class='" + (diff < 0 ? "rk-down" : "rk-up") + "'><h1>" + title + "</h1><div class='rk-line'>" +
            side(r, "Ton rang") +
            "<div class='rk-mid'><strong>" + (diff > 0 ? "▲ +" : diff < 0 ? "▼ " : "") + diff + " 🏆</strong>" +
            "<div class='rk-bar'><i style='width:" + from0 + "%'></i></div><span>" + left +
            (r > 0 && next ? " · encore " + (next[1] - playerTrophies) : "") + "</span></div>" +
            (RANKS[goal] ? side(goal, "Objectif") : "") +
            "</div></header><footer><p></p><button class='rk-menu'>Menu</button><button class='rk-again'>Rejouer</button></footer>";
        end.querySelector("p").textContent = reason + " · Score " + score + " · Pièces " + coins;
        var stage = document.getElementById("nr2Stage");
        stage.style.cssText = "position:absolute;inset:0;width:100%;height:100%;touch-action:none";
        end.insertBefore(stage, end.firstChild);
        document.body.appendChild(end);
        window.nrEndScreen = true;
        end.querySelector(".rk-menu").onclick = function () { closeEnd(); backToMenu(); };
        end.querySelector(".rk-again").onclick = function () { startGame(); };
        setTimeout(function () { end.querySelector(".rk-bar i").style.width = pct + "%"; }, 400);
    }

    css.textContent +=
        "#rkEnd{position:fixed;inset:0;z-index:100000;background:#fff;color:#14244d;font-family:'Lilita One',system-ui,sans-serif}" +
        "#rkEnd header{position:absolute;top:2vh;left:12px;right:12px;text-align:center;pointer-events:none}" +
        "#rkEnd h1{margin:0 0 6px;font-size:clamp(28px,6vh,54px);color:#14244d;text-shadow:none}" +
        ".rk-line{display:flex;justify-content:center;align-items:center;gap:14px}" +
        "#rkEnd figure{margin:0;width:110px;flex:none}#rkEnd figure img{width:clamp(56px,11vh,100px)}" +
        "#rkEnd figcaption b{display:block;font-weight:400;font-size:18px}#rkEnd figcaption{font-size:12px;opacity:.75}" +
        ".rk-mid{width:min(420px,40vw)}.rk-mid strong{font-size:clamp(26px,5vh,44px)}" +
        ".rk-up .rk-mid strong{color:#12a85a}.rk-down .rk-mid strong{color:#e23b4e}" +
        "#rkEnd .rk-bar{height:20px;max-width:none;background:#e3e9f5;border:3px solid #14244d}" +
        "#rkEnd .rk-bar i{background:#ffbf2e;transition:width 1.2s ease-out}" +
        "#rkEnd footer{position:absolute;left:16px;right:16px;bottom:16px;display:flex;justify-content:flex-end;align-items:center;gap:10px;pointer-events:none}" +
        "#rkEnd footer p{margin:0 auto 0 0;max-width:30vw}" +
        "#rkEnd button{pointer-events:auto;font:24px 'Lilita One',system-ui;border:0;border-radius:16px;padding:14px 28px;cursor:pointer;width:auto;margin:0}" +
        ".rk-menu{background:#e3e9f5;color:#14244d}.rk-again{background:#e23b4e;color:#fff}";

    var oldStart = window.startGame;
    window.startGame = function () { closeEnd(); time = 0; return oldStart.apply(this, arguments); };

    var oldMenu = window.backToMenu;
    window.backToMenu = function () { closeEnd(); return oldMenu.apply(this, arguments); };

    var oldEnd = window.endGame;
    window.endGame = function (reason) {
        if (gameEnded) return;
        oldEnd.apply(this, arguments);
        var before = playerTrophies, oldRank = rankOf(before);
        playerTrophies = Math.max(0, before + change(time, difficulty));
        localStorage.setItem("neonTrophies", playerTrophies);
        localStorage.setItem("neonRankedGames", games() + 1);
        var diff = playerTrophies - before, r = rankOf(playerTrophies), next = RANKS[r + 1];
        var from = r > 1 ? RANKS[r][1] : 0;
        var pct = r === 0 ? games() / PLACEMENT * 100 : next ? (playerTrophies - from) / (next[1] - from) * 100 : 100;
        var from0 = r === 0 ? (games() - 1) / PLACEMENT * 100 :
            r !== oldRank ? (diff < 0 ? 100 : 0) : next ? (before - from) / (next[1] - from) * 100 : 100;
        showEnd(reason, diff, r, oldRank, next, from0, pct);
        refresh();
    };
})();
