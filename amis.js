/* amis.js — bouton Amis : recherche par pseudo, demandes, liste d'amis */
(function () {
    var nav = document.querySelector("#menu .nr2-nav");
    if (!nav) return;

    function el(tag, text, cls) {
        var n = document.createElement(tag);
        if (text !== undefined) n.textContent = text;
        if (cls) n.className = cls;
        return n;
    }

    var css = el("style");
    css.textContent =
        "#menu.nr2 .nr2-nav button.am-btn::after{content:'👥'}" +
        "#amScreen{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;background:#000c;color:#fff;font-family:'Lilita One',system-ui,sans-serif}" +
        "#amScreen .am-box{width:min(460px,94vw);max-height:88vh;overflow:auto;box-sizing:border-box;padding:18px;background:#1b2f66;border:4px solid #0a0a18;border-radius:18px}" +
        "#amScreen h1{margin:0 0 12px;text-align:center}#amScreen h3{margin:14px 0 6px;font-weight:400;opacity:.8}" +
        "#amScreen input{width:100%;box-sizing:border-box;margin:0;padding:10px;font-size:18px;border-radius:10px;border:3px solid #0a0a18;color:#111;background:#fff}" +
        "#amScreen .am-row{display:flex;align-items:center;gap:8px;margin-top:6px;padding:8px 10px;background:#14244d;border-radius:10px}" +
        "#amScreen .am-row span{flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis}" +
        "#amScreen button{width:auto;margin:0;padding:7px 12px;border:0;border-radius:8px;box-shadow:none;background:#18a558;color:#fff;font:16px 'Lilita One',system-ui;cursor:pointer}" +
        "#amScreen button.am-no{background:#e23b4e}#amScreen button.am-close{display:block;margin:16px auto 0}" +
        "#amScreen .am-msg{min-height:20px;margin:8px 0 0;text-align:center}";
    document.head.appendChild(css);

    async function rpc(name, args) {
        // p_moi : le pseudo affiché, utile quand la session est celle du développeur
        var moi = { p_moi: localStorage.getItem("neonPlayerPseudo") };
        var res = await supabaseClient.rpc(name, Object.assign(moi, args));
        if (res.error) throw res.error;
        return res.data;
    }

    function errorText(e) {
        console.error(e);
        return e && e.code === "PGRST202"
            ? "Il manque supabase-amis.sql dans Supabase."
            : "Impossible de joindre le serveur.";
    }

    async function open() {
        if (document.getElementById("amScreen")) return;
        var screen = el("div"), box = el("div", undefined, "am-box");
        var input = el("input"), results = el("div"), msg = el("p", "", "am-msg"), lists = el("div");
        var close = el("button", "Fermer", "am-no am-close");
        screen.id = "amScreen";
        input.placeholder = "Pseudo d'un joueur...";
        input.maxLength = 16;
        box.append(el("h1", "Amis"), input, results, msg, lists, close);
        screen.appendChild(box);
        document.body.appendChild(screen);
        close.onclick = function () { screen.remove(); };
        // taper un pseudo ne doit pas déclencher les touches du jeu (M, Z, Q, S, D)
        screen.addEventListener("keydown", function (e) {
            e.stopPropagation();
            if (e.key === "Escape") screen.remove();
        });

        var session = null;
        try { session = (await supabaseClient.auth.getSession()).data.session; }
        catch (e) { console.error(e); }
        if (!session) {
            input.disabled = true;
            msg.textContent = "Connecte-toi à ton compte pour ajouter des amis.";
            return;
        }

        function row(pseudo, actions) {
            var line = el("div", undefined, "am-row");
            line.appendChild(el("span", pseudo));
            actions.forEach(function (a) {
                var b = el("button", a[0], a[2]);
                b.onclick = async function () {
                    b.disabled = true;
                    try { await a[1](); await refresh(); }
                    catch (e) { msg.textContent = errorText(e); b.disabled = false; }
                };
                line.appendChild(b);
            });
            return line;
        }

        function respond(pseudo, yes) {
            return function () { return rpc("friend_respond", { p_pseudo: pseudo, p_accept: yes }); };
        }

        async function refresh() {
            try {
                var all = await rpc("friend_list");
                lists.textContent = "";
                function section(title, items, actions) {
                    if (!items.length) return;
                    lists.appendChild(el("h3", title + " (" + items.length + ")"));
                    items.forEach(function (f) { lists.appendChild(row(f.pseudo, actions(f.pseudo))); });
                }
                section("Demandes reçues", all.filter(function (f) { return !f.accepted && f.incoming; }), function (p) {
                    return [["Accepter", respond(p, true)], ["Refuser", respond(p, false), "am-no"]];
                });
                section("Mes amis", all.filter(function (f) { return f.accepted; }), function (p) {
                    return [["1v1", async function () { if (window.NeonDuel) window.NeonDuel.invite(p); }], ["Retirer", respond(p, false), "am-no"]];
                });
                section("En attente", all.filter(function (f) { return !f.accepted && !f.incoming; }), function (p) {
                    return [["Annuler", respond(p, false), "am-no"]];
                });
                if (!all.length) lists.appendChild(el("h3", "Aucun ami pour le moment."));
            } catch (e) { msg.textContent = errorText(e); }
        }

        var timer;
        input.addEventListener("input", function () {
            clearTimeout(timer);
            msg.textContent = "";
            results.textContent = "";
            var q = input.value.trim();
            if (q.length < 2) return;
            timer = setTimeout(async function () {
                try {
                    var found = await rpc("friend_search", { p_q: q });
                    if (input.value.trim() !== q) return;
                    results.textContent = "";
                    if (!found.length) msg.textContent = "Aucun joueur trouvé.";
                    found.forEach(function (p) {
                        results.appendChild(row(p.pseudo, [["Ajouter", async function () {
                            var state = await rpc("friend_request", { p_pseudo: p.pseudo });
                            msg.textContent = state === "ami" ? "Vous êtes amis !"
                                : state === "envoyee" ? "Demande envoyée." : "Joueur introuvable.";
                            input.value = "";
                            results.textContent = "";
                        }]]));
                    });
                } catch (e) { msg.textContent = errorText(e); }
            }, 300);
        });

        refresh();
        input.focus();
    }

    // charge le 1v1 une fois tout le jeu chargé
    window.addEventListener("load", function () {
        var script = el("script");
        script.src = "duel.js";
        document.body.appendChild(script);
    });

    var button = el("button", "Amis", "am-btn");
    button.onclick = open;
    var boxes = nav.querySelector(".rk-boxbtn");
    if (boxes) boxes.after(button); else nav.appendChild(button);
})();
