// Ajoute les records en mètres (Normal, Blitz, Lava) à la fenêtre Classement
(function () {
    var modes = [["Normal", "m_normal"], ["Blitz", "m_blitz"], ["Lava", "m_lave"]];

    // même base que le jeu (clé publique) ; la connexion du jeu est privée dans jeu.js
    var base = window.supabase && window.supabase.createClient(
        "https://xumhnzfrvyjiiwftarje.supabase.co",
        "sb_publishable_oJUFcIernBcgfNZqw9vBbA_TeNIJwHc",
        { auth: { autoRefreshToken: false } });

    // copie des badges de game.js (à compléter ici si tu en ajoutes un)
    var BADGES = [{"id":"crown","name":"Couronne","color":"transparent","svg":"<svg viewBox=\"0 0 20 20\" aria-hidden=\"true\"><path d=\"M2.5 6.5 6.5 10 10 3.5 13.5 10l4-3.5-1.6 9H4.1Z\" fill=\"#f6b73c\" stroke=\"#d98d10\" stroke-width=\"1\" stroke-linejoin=\"round\"/><path d=\"M4.4 14h11.2\" stroke=\"#ffe29a\" stroke-width=\"1.2\"/><circle cx=\"10\" cy=\"3.4\" r=\"1.2\" fill=\"#ffe29a\"/></svg>"},{"id":"certified","name":"Certifié ✔","icon":"✔","color":"transparent","svg":"<svg viewBox=\"0 0 20 20\" aria-hidden=\"true\"><path d=\"M10 1l2.2 1.6 2.7-.2.9 2.5 2.3 1.4-.6 2.7 1 2.5-2 1.8-.3 2.7-2.7.6-1.5 2.3-2.5-1-2.5 1-1.5-2.3-2.7-.6-.3-2.7-2-1.8 1-2.5L1.9 6.3l2.3-1.4.9-2.5 2.7.2Z\" fill=\"#3b8cf5\"/><path d=\"m6.3 10.2 2.5 2.4 5-5\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"},{"id":"topTen","name":"Top 10","color":"transparent","svg":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7 3h10v4a5 5 0 0 1-10 0Z\" fill=\"#fbbf24\" stroke=\"#b45309\" stroke-width=\"1.2\"/><path d=\"M7 4H3.5v1.5A3.5 3.5 0 0 0 7 9M17 4h3.5v1.5A3.5 3.5 0 0 1 17 9\" fill=\"none\" stroke=\"#b45309\" stroke-width=\"1.4\"/><path d=\"M10.5 12h3v4h-3zM8 17h8v3H8z\" fill=\"#d97706\"/></svg>"},{"id":"artist","name":"Bug Hunter","color":"transparent","svg":"<svg viewBox=\"0 0 20 20\" aria-hidden=\"true\"><path d=\"M8.6 3.6c2.9-1.6 6.4-.6 7.6 2.3.9 2.2.5 5.4-.6 8.2-.5 1.3-1.8 1.7-2.6.9-.6-.6-.5-1.5-1-2.3-.6-1-1.9-1.3-3-2\" fill=\"#7fe0a8\"/><path d=\"M11.4 4.3c-1.6.1-2.9 1.3-3.2 2.9\" fill=\"none\" stroke=\"#5fc98d\" stroke-width=\".9\" stroke-linecap=\"round\" opacity=\".7\"/><ellipse cx=\"10.4\" cy=\"6.6\" rx=\"3.9\" ry=\"3.4\" transform=\"rotate(-35 10.4 6.6)\" fill=\"#3f9e63\"/><path d=\"M7.7 9.4 2.6 15.6\" stroke=\"#3f9e63\" stroke-width=\"2.1\" stroke-linecap=\"round\"/></svg>"}];

    // badges de chaque joueur, les mêmes que dans No coin
    async function chargerBadges() {
        var res = await Promise.all([
            base.rpc("neon_leaderboard", { p_mode: "nocoin" }),
            base.rpc("neon_leaderboard", { p_mode: "coins" }),
            base.from("neon_players").select("pseudo").eq("verified", true)
        ]);
        var map = new Map();
        function donner(pseudo, id) {
            var key = pseudo.toLowerCase();
            if (!map.has(key)) map.set(key, new Set());
            map.get(key).add(id);
        }
        res.slice(0, 2).forEach(function (r) {
            (r.data || []).forEach(function (p) {
                (p.badges || []).forEach(function (id) { donner(p.pseudo, id); });
            });
        });
        (res[2].data || []).forEach(function (p) { donner(p.pseudo, "certified"); });
        return map;
    }

    function nom(pseudo, badges) {
        var name = el("b", pseudo);
        (badges.get(pseudo.toLowerCase()) || []).forEach(function (id) {
            var d = BADGES.find(function (x) { return x.id === id; });
            if (!d) return;
            var icon = el("i");
            if (d.svg) icon.innerHTML = d.svg;
            else icon.textContent = d.icon || "★";
            icon.style.background = d.color || "#8a5cff";
            icon.title = d.name;
            name.appendChild(icon);
        });
        return name;
    }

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
            var line = el("div", undefined, "rk-row rk-m " + (cls || ""));
            cells.forEach(function (c) { var cell = el("span"); cell.append(c); line.appendChild(cell); });
            list.appendChild(line);
        }

        async function load(mode, tab) {
            var id = ++request;
            Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("on", b === tab); });
            original.style.display = "none";
            list.style.display = "";
            list.textContent = "";
            var pick = el("div", undefined, "rk-tabs"), etat = el("p", "Chargement...");
            modes.forEach(function (m) {
                var choix = el("button", m[0], m[1] === mode ? "on" : "");
                choix.onclick = function () { load(m[1], tab); };
                pick.appendChild(choix);
            });
            list.append(pick, etat);
            if (!base) {
                etat.textContent = "Impossible de charger le classement.";
                return;
            }
            var res = await base.from("neon_scores").select("player_pseudo, score")
                .eq("game_mode", mode).order("score", { ascending: false }).limit(1000);
            var badges = await chargerBadges();
            if (id !== request) return;
            if (res.error) {
                console.error("Records en mètres :", res.error);
                etat.textContent = "Impossible de charger le classement : " + res.error.message;
                return;
            }

            etat.remove();
            row(["#", "Joueur", "Record"], "rk-head");
            var me = localStorage.getItem("neonPlayerPseudo"), seen = new Set(), rank = 0;
            // liste déjà triée : le premier score de chaque joueur est son record
            res.data.forEach(function (p) {
                var key = p.player_pseudo.toLowerCase();
                if (seen.has(key)) return;
                seen.add(key);
                row([String(++rank), nom(p.player_pseudo, badges), p.score + " m"], p.player_pseudo === me ? "me" : "");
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

        var records = el("button", "📏 Records (m)");
        records.onclick = function () { load("m_normal", records); };
        mine.push(records);
        tabs.appendChild(records);

        // ALL TIME : record de trophées de chaque joueur (voir alltime.sql)
        var allTime = el("button", "👑 All time");
        allTime.onclick = function () { loadAllTime(allTime); };
        mine.push(allTime);
        tabs.appendChild(allTime);

        async function loadAllTime(tab) {
            var id = ++request;
            Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("on", b === tab); });
            original.style.display = "none";
            list.style.display = "";
            list.textContent = "Chargement...";
            var res = base ? await base.rpc("neon_alltime") : { error: true };
            var badges = res.error ? null : await chargerBadges();
            if (id !== request) return;
            list.textContent = "";
            if (res.error) { list.textContent = "Impossible de charger le classement."; return; }
            var rangs = [["Bronze", 0], ["Argent", 200], ["Or", 500], ["Platine", 900], ["Diamant", 1500], ["Paragon", 2400], ["Omen", 4000]];
            var me = localStorage.getItem("neonPlayerPseudo");
            function ligne(cells, cls) {
                var line = el("div", undefined, "rk-row " + cls);
                cells.forEach(function (c) { var cell = el("span"); cell.append(c); line.appendChild(cell); });
                list.appendChild(line);
            }
            ligne(["#", "Joueur", "Rang", "Trophées", "Parties"], "rk-head");
            res.data.forEach(function (p, i) {
                var n = 0;
                while (n < rangs.length - 1 && p.trophies >= rangs[n + 1][1]) n++;
                var rang = el("em"), img = el("img");
                rang.style.cssText = "font-style:normal;display:flex;align-items:center;gap:6px";
                img.src = "rank-" + (n + 1) + ".webp?v=s2b";
                img.alt = "";
                rang.append(img, rangs[n][0]);
                ligne([String(i + 1), nom(p.pseudo, badges), rang, p.trophies + " 🏆", String(p.games)], p.pseudo === me ? "me" : "");
            });
        }
    }

    // nouvelle présentation de la fenêtre Classement
    var style = el("style", `
#rkBoard .rk-board{display:flex;flex-direction:column;width:min(860px,94vw);height:min(760px,88vh);max-height:none;box-sizing:border-box;overflow:hidden;padding:22px 22px 16px;position:relative}
#rkBoard h1{margin:0 0 16px}
#rkBoard .rk-board>.rk-close{position:absolute;top:18px;right:18px;width:40px;height:40px;margin:0;padding:0;border-radius:50%;font-size:0}
#rkBoard .rk-close::after{content:"✕";font-size:18px}
#rkBoard .rk-board>.rk-tabs{display:flex;flex-wrap:nowrap;gap:4px;margin:0 0 12px;padding:4px;border-radius:14px;background:#0a1130;overflow-x:auto;flex:none}
#rkBoard .rk-board>.rk-tabs button{flex:1 0 auto;margin:0;padding:10px 12px;border-radius:10px;background:transparent;box-shadow:none;font-size:14px;white-space:nowrap}
#rkBoard .rk-board>.rk-tabs button.on{background:#fff;color:#111a40}
#rkBoard .rk-board>div:not(.rk-tabs){flex:1;min-height:0;overflow-y:auto;padding-right:6px;scrollbar-width:thin;scrollbar-color:#3b4a8c transparent}
#rkBoard div div .rk-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
#rkBoard div div .rk-tabs button{margin:0;padding:6px 12px;font-size:12px}
#rkBoard .rk-row{border:0;border-radius:12px;margin-bottom:4px;min-height:48px;box-sizing:border-box;align-items:center;background:#17224f;font-variant-numeric:tabular-nums}
#rkBoard .rk-row.rk-m{grid-template-columns:48px 1fr 110px}
#rkBoard .rk-row.rk-m span:last-child{text-align:right}
#rkBoard .rk-row.rk-head{position:sticky;top:0;z-index:1;min-height:30px;background:#111a40;opacity:1;font-size:12px}
#rkBoard .rk-row.me{box-shadow:inset 0 0 0 2px #7f9bff}
@media (max-width:600px){#rkBoard .rk-board{padding:14px 10px;height:92vh}#rkBoard .rk-row.rk-m{grid-template-columns:28px 1fr 80px}#rkBoard .rk-board>.rk-close{top:10px;right:10px}}

#rkBoard .rk-board{background:radial-gradient(120% 55% at 50% 0,#2a2f78,#101a40 70%);box-shadow:0 0 40px #5b6cff55,0 20px 60px #000a}
#rkBoard .rk-row.rk-up{display:none}
#rkBoard .rk-podium{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:10px;align-items:end;padding:16px 2px 10px}
#rkBoard .rk-step{--c:#cfd9ee;display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;cursor:pointer;animation:rk-monte .35s ease-out both}
#rkBoard .rk-step.p1{--c:#ffd24a}#rkBoard .rk-step.p3{--c:#e79a5c}
#rkBoard .rk-step b{font-weight:400;font-size:15px;max-width:100%;text-align:center;overflow-wrap:anywhere}
#rkBoard .rk-step i{font-style:normal;display:inline-grid;place-items:center;width:18px;height:18px;margin-left:5px;border-radius:50%;font-size:11px;vertical-align:middle}
#rkBoard .rk-step i svg{width:100%;height:100%}
#rkBoard .rk-step em{font-style:normal;display:flex;align-items:center;gap:6px;font-size:12px;opacity:.85}
#rkBoard .rk-step em img,#rkBoard .rk-step em svg{width:28px;height:28px}
#rkBoard .rk-bloc{width:100%;height:62px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:14px 14px 6px 6px;border-top:3px solid var(--c);background:linear-gradient(color-mix(in srgb,var(--c) 34%,#17224f),#17224f);font-size:17px;font-variant-numeric:tabular-nums}
#rkBoard .rk-bloc strong{font-weight:400;font-size:24px;color:var(--c);line-height:1}
#rkBoard .p1 .rk-bloc{height:96px;box-shadow:0 -6px 24px #ffd24a55}#rkBoard .p2 .rk-bloc{height:76px}
#rkBoard .p1 b{font-size:18px;color:var(--c)}
#rkBoard .rk-row.me{position:sticky;bottom:0;z-index:1;background:#32489a}
@keyframes rk-monte{from{transform:translateY(14px);opacity:0}}
@media (prefers-reduced-motion:reduce){#rkBoard .rk-step{animation:none}}
@media (max-width:600px){#rkBoard .rk-step b{font-size:12px}#rkBoard .rk-bloc{font-size:13px}}

#rkBoard .rk-board{width:min(1180px,96vw);height:94vh;padding:22px 26px 16px}
#rkBoard h1{font-size:38px}
#rkBoard .rk-board>.rk-tabs button{font-size:17px;padding:12px}
#rkBoard .rk-row{font-size:19px;min-height:60px;margin-bottom:6px;padding:8px 16px}
#rkBoard .rk-row b{font-size:22px}
#rkBoard .rk-row.rk-head{font-size:14px;min-height:32px}
#rkBoard .rk-row img{width:38px;height:38px}
#rkBoard .rk-row i,#rkBoard .rk-step i{width:24px;height:24px;margin-left:7px}
#rkBoard .rk-step b{font-size:23px}
#rkBoard .p1 b{font-size:28px}
#rkBoard .rk-step em{font-size:16px}
#rkBoard .rk-bloc{font-size:21px}
#rkBoard .rk-bloc strong{font-size:28px}
@media (max-width:600px){#rkBoard .rk-board{width:98vw;padding:14px 8px}#rkBoard h1{font-size:28px}#rkBoard .rk-board>.rk-tabs button{font-size:13px;padding:10px}#rkBoard .rk-row{font-size:13px;padding:6px 4px;min-height:48px}#rkBoard .rk-row b{font-size:15px}#rkBoard .rk-row img{width:24px;height:24px}#rkBoard .rk-step b{font-size:14px}#rkBoard .rk-bloc{font-size:14px}}

#rkBoard .rk-podium{padding-top:44px;gap:16px}
#rkBoard .rk-step{gap:14px}
#rkBoard .rk-step b{line-height:1.5}
`);
    document.head.appendChild(style);

    // les trois premières lignes de chaque liste montent sur le podium
    function podium(board) {
        board.querySelectorAll(".rk-head").forEach(function (head) {
            var list = head.parentNode;
            if (list.querySelector(".rk-podium")) return;
            var top = [], n = head.nextElementSibling;
            while (n && top.length < 3 && n.classList.contains("rk-row")) { top.push(n); n = n.nextElementSibling; }
            if (!top.length) return;
            var scene = el("div", undefined, "rk-podium");
            [1, 0, 2].forEach(function (i) {
                var line = top[i];
                if (!line) { scene.appendChild(el("div")); return; }
                var cells = line.children, step = el("div", undefined, "rk-step p" + (i + 1));
                var bloc = el("div", undefined, "rk-bloc");
                bloc.append(el("strong", String(i + 1)), el("span", cells[cells.length === 3 ? 2 : 3].textContent));
                step.appendChild(cells[1].firstChild.cloneNode(true));
                if (cells.length > 3) step.appendChild(cells[2].firstChild.cloneNode(true));
                step.appendChild(bloc);
                // même action qu'un clic sur la ligne (ouvrir le profil)
                step.onclick = function () { line.click(); };
                scene.appendChild(step);
                line.classList.add("rk-up");
            });
            list.insertBefore(scene, head);
        });
    }

    // la fenêtre est recréée à chaque ouverture
    new MutationObserver(function (changes) {
        changes.forEach(function (c) {
            c.addedNodes.forEach(function (n) { if (n.id !== "rkBoard") return;
                ajouter(n);
                new MutationObserver(function () { podium(n); }).observe(n, { childList: true, subtree: true });
                podium(n); });
        });
    }).observe(document.body, { childList: true });
})();
