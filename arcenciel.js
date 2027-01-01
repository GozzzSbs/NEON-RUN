// Pseudo arc-en-ciel pour les joueurs qui ont fini le pass de combat.
// À lancer une fois dans Supabase : arcenciel.sql
(function () {
    "use strict";
    var NIVEAU_MAX = 30;
    var base = window.supabase && window.supabase.createClient(
        "https://xumhnzfrvyjiiwftarje.supabase.co",
        "sb_publishable_oJUFcIernBcgfNZqw9vBbA_TeNIJwHc",
        { auth: { autoRefreshToken: false } });
    var enLigne = new Set(), pseudos = new Set();

    var style = document.createElement("style");
    style.textContent =
        ".neon-arc{background:linear-gradient(90deg,#ff3b3b,#ff9f1a,#ffe600,#2ee66b,#1ec8ff,#7a5cff,#ff4fd8,#ff3b3b);" +
        "background-size:200% 100%;-webkit-background-clip:text;background-clip:text;" +
        "color:transparent!important;-webkit-text-fill-color:transparent;text-shadow:none!important;" +
        "filter:drop-shadow(0 2px 0 #000a);animation:neonArc 2s linear infinite}" +
        "@keyframes neonArc{to{background-position:-200% 0}}";
    document.head.appendChild(style);

    function fini() { return Number(localStorage.getItem("neonPass30Level")) >= NIVEAU_MAX; }

    // colore un texte s'il est exactement le pseudo d'un joueur qui a fini le pass
    function colorer(noeud) {
        var parent = noeud.parentNode;
        if (!parent || !pseudos.has(noeud.nodeValue.trim())) return;
        if (/^(SCRIPT|STYLE|OPTION|TEXTAREA|TITLE)$/.test(parent.nodeName)) return;
        if (parent.classList && parent.classList.contains("neon-arc")) return;
        var span = document.createElement("span");
        span.className = "neon-arc";
        parent.replaceChild(span, noeud);
        span.appendChild(noeud);
    }
    function parcourir(racine) {
        if (racine.nodeType === 3) return colorer(racine);
        var w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT), liste = [];
        while (w.nextNode()) liste.push(w.currentNode);
        liste.forEach(colorer);
    }
    function rafraichir() {
        pseudos = new Set(enLigne);
        var moi = localStorage.getItem("neonPlayerPseudo");
        if (moi && fini()) pseudos.add(moi);
        // enlève la couleur à ceux qui n'y ont plus droit (changement de compte, nouveau pass)
        document.querySelectorAll(".neon-arc").forEach(function (s) {
            if (!pseudos.has(s.textContent.trim())) s.classList.remove("neon-arc");
        });
        parcourir(document.body);
    }

    new MutationObserver(function (changements) {
        changements.forEach(function (c) {
            if (c.type === "characterData") {
                var p = c.target.parentNode;
                if (p && p.classList && p.classList.contains("neon-arc") && !pseudos.has(c.target.nodeValue.trim())) p.classList.remove("neon-arc");
                colorer(c.target);
            } else c.addedNodes.forEach(parcourir);
        });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });

    // publie mon état puis récupère la liste des joueurs qui ont fini
    async function synchro() {
        rafraichir();
        if (!base) return;
        try {
            var s = await base.auth.getSession();
            var user = s.data && s.data.session && s.data.session.user;
            if (user && localStorage.getItem("neonOwner") === user.id) {
                var maj = await base.from("neon_looks").update({ pass_fini: fini() }).eq("user_id", user.id);
                if (maj.error) console.warn("Arc-en-ciel :", maj.error.message);
            }
            var res = await base.from("neon_looks").select("pseudo").eq("pass_fini", true);
            if (res.error) return console.warn("Arc-en-ciel :", res.error.message);
            enLigne = new Set(res.data.map(function (l) { return l.pseudo; }));
            rafraichir();
        } catch (e) { console.warn("Arc-en-ciel :", e); }
    }
    synchro();
    setInterval(synchro, 30000);
})();
