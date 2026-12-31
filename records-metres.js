// Classements en mètres (Normal, Blitz, Lava) dans l'écran Classement
(function () {
    var screen = document.getElementById("leaderboardScreen");
    if (!screen) return;
    var modeTabs = screen.querySelector(".leaderboard-tabs");
    var diffTabs = screen.querySelector(".difficulty-leaderboard-tabs");
    var podium = document.getElementById("leaderboardPodium");
    var list = screen.querySelector(".leaderboard-list");

    var myPodium = podium.cloneNode(false);
    myPodium.removeAttribute("id");
    var myList = list.cloneNode(true);
    var rows = myList.querySelector("#leaderboardPlayers");
    rows.removeAttribute("id");
    myList.querySelector(".leaderboard-heading span:last-child").textContent = "MÈTRES";
    list.after(myPodium, myList);

    var current = null, request = 0;

    function show(on) {
        myPodium.style.display = myList.style.display = on ? "" : "none";
        [podium, list, diffTabs].forEach(function (e) { if (e) e.style.display = on ? "none" : ""; });
    }

    function el(tag, text, cls) {
        var e = document.createElement(tag);
        e.textContent = text;
        if (cls) e.className = cls;
        return e;
    }

    async function load(mode) {
        var id = ++request;
        myPodium.replaceChildren();
        rows.textContent = "Chargement...";
        if (typeof supabaseClient === "undefined" || !supabaseClient) {
            rows.textContent = "Erreur de chargement.";
            return;
        }
        var res = await supabaseClient.from("neon_scores").select("player_pseudo, score")
            .eq("game_mode", mode).order("score", { ascending: false }).limit(1000);
        if (id !== request) return;
        if (res.error) { rows.textContent = "Erreur de chargement."; return; }

        // un seul record par joueur (la liste arrive déjà triée)
        var seen = new Set();
        var best = res.data.filter(function (j) {
            var key = j.player_pseudo.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        rows.replaceChildren();
        if (!best.length) { rows.textContent = "Aucun record pour le moment."; return; }

        [1, 0, 2].forEach(function (i) {
            var card = el("div", "", "podium-player");
            var j = best[i];
            if (j) card.append(el("strong", ["🥇", "🥈", "🥉"][i]), el("span", j.player_pseudo), el("div", j.score + " m"));
            else card.textContent = "—";
            myPodium.appendChild(card);
        });
        best.forEach(function (j, i) {
            var row = el("div", "", "leaderboard-row");
            row.append(el("span", "#" + (i + 1)), el("span", j.player_pseudo), el("span", j.score + " m"));
            rows.appendChild(row);
        });
    }

    var bar = el("div", "", "leaderboard-tabs");
    [["📏 NORMAL (m)", "m_normal"], ["⚡ BLITZ (m)", "m_blitz"], ["🌋 LAVA (m)", "m_lave"]].forEach(function (t) {
        var b = el("button", t[0]);
        b.addEventListener("click", function () {
            current = t[1];
            screen.querySelectorAll(".leaderboard-tabs button").forEach(function (x) {
                if (!diffTabs || !diffTabs.contains(x)) x.classList.toggle("active", x === b);
            });
            show(true);
            load(current);
        });
        bar.appendChild(b);
    });
    modeTabs.after(bar);

    // retour aux classements d'origine
    modeTabs.addEventListener("click", function () {
        current = null;
        bar.querySelectorAll("button").forEach(function (x) { x.classList.remove("active"); });
        show(false);
    });
    // bouton ACTUALISER
    var refresh = screen.querySelector('button[onclick="openLeaderboard()"]');
    if (refresh) refresh.addEventListener("click", function () { if (current) load(current); });

    show(false);
})();
