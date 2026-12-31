// Ajoute les records en mètres (Normal, Blitz, Lava) à la fenêtre Classement
(function () {
    var modes = [["📏 Normal (m)", "m_normal"], ["⚡ Blitz (m)", "m_blitz"], ["🌋 Lava (m)", "m_lave"]];

    // même base que le jeu (clé publique) ; la connexion du jeu est privée dans jeu.js
    var base = window.supabase && window.supabase.createClient(
        "https://xumhnzfrvyjiiwftarje.supabase.co",
        "sb_publishable_oJUFcIernBcgfNZqw9vBbA_TeNIJwHc",
        { auth: { autoRefreshToken: false } });

    function el(tag, text, cls) {
        var e = document.createElement(tag);
        if (text !== undefined) e.textContent = text;
        if (cls) e.className = cls;
        return e;
    }

    function ajouter(board) {
        var tabs = board.querySelector(".rk-board > .rk-tabs");
        if (!tabs) return;
        var original = tabs.nextElementSibling;
        var list = el("div");
        list.style.display = "none";
        original.after(list);
        var mine = [], request = 0;

        function row(cells, cls) {
            var line = el("div", undefined, "rk-row " + (cls || ""));
            line.style.gridTemplateColumns = "60px 1fr 140px";
            cells.forEach(function (c) { line.appendChild(el("span", c)); });
            list.appendChild(line);
        }

        async function load(mode, tab) {
            var id = ++request;
            Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("on", b === tab); });
            original.style.display = "none";
            list.style.display = "";
            list.textContent = "Chargement...";
            if (!base) {
                list.textContent = "Impossible de charger le classement.";
                return;
            }
            var res = await base.from("neon_scores").select("player_pseudo, score")
                .eq("game_mode", mode).order("score", { ascending: false }).limit(1000);
            if (id !== request) return;
            list.textContent = "";
            if (res.error) {
                console.error("Records en mètres :", res.error);
                list.textContent = "Impossible de charger le classement : " + res.error.message;
                return;
            }

            row(["#", "Joueur", "Record"], "rk-head");
            var me = localStorage.getItem("neonPlayerPseudo"), seen = new Set(), rank = 0;
            // liste déjà triée : le premier score de chaque joueur est son record
            res.data.forEach(function (p) {
                var key = p.player_pseudo.toLowerCase();
                if (seen.has(key)) return;
                seen.add(key);
                row([String(++rank), p.player_pseudo, p.score + " m"], p.player_pseudo === me ? "me" : "");
            });
            if (!rank) list.appendChild(el("p", "Aucun record pour l'instant."));
        }

        // clic sur No coin ou Persos : on réaffiche la liste d'origine
        tabs.addEventListener("click", function (e) {
            var b = e.target.closest("button");
            if (!b || mine.indexOf(b) !== -1) return;
            request++;
            mine.forEach(function (x) { x.classList.remove("on"); });
            list.style.display = "none";
            original.style.display = "";
        });

        modes.forEach(function (m) {
            var b = el("button", m[0]);
            b.onclick = function () { load(m[1], b); };
            mine.push(b);
            tabs.appendChild(b);
        });
    }

    // la fenêtre est recréée à chaque ouverture
    new MutationObserver(function (changes) {
        changes.forEach(function (c) {
            c.addedNodes.forEach(function (n) { if (n.id === "rkBoard") ajouter(n); });
        });
    }).observe(document.body, { childList: true });
})();
