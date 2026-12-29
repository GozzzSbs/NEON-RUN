/* settings.js — Réglages : touches personnalisables, son, mode potato, compteur de FPS */
(function () {
    "use strict";

    var STORE = "neonSettings";
    var DEFAULTS = {
        keys: {
            left:  ["q", "arrowleft", ""],
            right: ["d", "arrowright", ""],
            jump:  ["z", "arrowup", " "],
            slide: ["s", "arrowdown", ""],
            pause: ["escape", "p", ""]
        },
        music: true, sfx: true, musicVol: 0.8, sfxVol: 0.9,
        potato: false, showFps: false, motionBlur: false, stretch: 0
    };
    var ACTIONS = [
        { id: "left",  label: "Aller à gauche" },
        { id: "right", label: "Aller à droite" },
        { id: "jump",  label: "Sauter" },
        { id: "slide", label: "Glisser" },
        { id: "pause", label: "Pause" }
    ];

    var cfg = load();

    function clone(o) { return JSON.parse(JSON.stringify(o)); }

    function load() {
        var c = clone(DEFAULTS);
        try {
            var s = JSON.parse(localStorage.getItem(STORE) || "{}");
            Object.keys(DEFAULTS).forEach(function (k) {
                if (k === "keys" && s.keys) {
                    Object.keys(DEFAULTS.keys).forEach(function (a) {
                        if (Array.isArray(s.keys[a])) c.keys[a] = s.keys[a].slice(0, 3).concat(["", "", ""]).slice(0, 3);
                    });
                } else if (k !== "keys" && typeof s[k] === typeof DEFAULTS[k]) c[k] = s[k];
            });
        } catch (e) {}
        return c;
    }

    function firstKey(action) {
        var k = cfg.keys[action].filter(Boolean)[0];
        return k ? keyLabel(k) : "—";
    }

    // écran étiré : on élargit directement l'image (lobby, partie, open world), les boutons ne bougent pas
    var styleEtire = document.createElement("style");
    styleEtire.textContent = "#nr2Stage,#nr2Bg,#game,.neon-etire{scale:var(--etire,1) 1}" +
        "#menu.nr2.inv-open #nr2Stage{transform:translateX(calc(-22vw / var(--etire,1)))}" +
        "html,body{overflow-x:hidden}";
    document.head.appendChild(styleEtire);
    function etirer() { document.documentElement.style.setProperty("--etire", 1 + 3 * cfg.stretch); }
    etirer();

    function updateHints() {
        var hint = document.getElementById("keysHint");
        if (hint) hint.textContent = firstKey("left") + "/" + firstKey("right") + " : VOIES · " + firstKey("jump") + " : SAUTER · " + firstKey("slide") + " : GLISSER";
        var bubble = document.querySelector(".nr2-keys");
        if (bubble) {
            bubble.innerHTML = "";
            [["<kbd>" + firstKey("left") + "</kbd> <kbd>" + firstKey("right") + "</kbd> voies"],
             ["<kbd>" + firstKey("jump") + "</kbd> saut"],
             ["<kbd>" + firstKey("slide") + "</kbd> glisse"]].forEach(function (h) {
                var sp = document.createElement("span"); sp.innerHTML = h[0]; bubble.appendChild(sp);
            });
        }
        if (document.body) document.body.classList.toggle("potato", !!cfg.potato);
    }

    function save(what) {
        try { localStorage.setItem(STORE, JSON.stringify(cfg)); } catch (e) {}
        etirer();
        updateHints();
        window.dispatchEvent(new CustomEvent("neon-settings", { detail: { what: what || "all" } }));
    }

    function actionFor(e) {
        var k = (e.key || "").toLowerCase();
        for (var i = 0; i < ACTIONS.length; i++) {
            if (cfg.keys[ACTIONS[i].id].indexOf(k) >= 0 && k !== "") return ACTIONS[i].id;
        }
        return null;
    }

    function keyLabel(k) {
        if (!k) return "—";
        var map = { " ": "Espace", arrowleft: "←", arrowright: "→", arrowup: "↑", arrowdown: "↓", escape: "Échap", enter: "Entrée", shift: "Maj", control: "Ctrl", tab: "Tab" };
        return map[k] || (k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1));
    }

    // ---------- fenêtre ----------
    var root = null, body = null, tabsEl = null, tab = "keys", capturing = null, opener = null, note = "";

    function build() {
        root = document.createElement("div");
        root.id = "settings-screen";
        root.className = "hidden";
        root.setAttribute("role", "dialog");
        root.setAttribute("aria-modal", "true");
        root.setAttribute("aria-labelledby", "setTitle");
        root.innerHTML =
            '<div class="set-panel">' +
            '<div class="set-head"><h2 id="setTitle">Réglages</h2>' +
            '<button class="set-close" type="button" aria-label="Fermer les réglages">✕</button></div>' +
            '<div class="set-tabs" role="tablist"></div>' +
            '<div class="set-body"></div></div>';
        document.body.appendChild(root);
        tabsEl = root.querySelector(".set-tabs");
        body = root.querySelector(".set-body");
        root.querySelector(".set-close").addEventListener("click", close);
        root.addEventListener("mousedown", function (e) { if (e.target === root) close(); });
        window.addEventListener("keydown", onKey, true);
    }

    var TABS = [
    { id: "keys", t: "COMMANDES" },
    { id: "sound", t: "SON" },
    { id: "gfx", t: "GRAPHISMES" },
    { id: "account", t: "COMPTE" }
];

    function renderTabs() {
        tabsEl.innerHTML = "";
        TABS.forEach(function (t) {
            var b = document.createElement("button");
            b.type = "button"; b.className = "set-tab"; b.textContent = t.t;
            b.setAttribute("role", "tab"); b.id = "setTab-" + t.id;
            b.setAttribute("aria-selected", t.id === tab ? "true" : "false");
            b.addEventListener("click", function () { tab = t.id; capturing = null; note = ""; render(); });
            tabsEl.appendChild(b);
        });
    }

    function sw(id, label, desc, on) {
        var row = document.createElement("div");
        row.className = "set-row";
        row.innerHTML = '<div class="set-label"><strong></strong><small></small></div>' +
            '<button type="button" class="set-switch" role="switch"><span></span></button>';
        row.querySelector("strong").textContent = label;
        row.querySelector("small").textContent = desc || "";
        var b = row.querySelector(".set-switch");
        b.setAttribute("aria-checked", on ? "true" : "false");
        b.setAttribute("aria-label", label);
        b.dataset.id = id;
        return row;
    }

    function slider(id, label, val) {
        var row = document.createElement("div");
        row.className = "set-row";
        row.innerHTML = '<div class="set-label"><strong></strong></div><input type="range" min="0" max="100" step="5" class="set-range">';
        row.querySelector("strong").textContent = label;
        var r = row.querySelector("input");
        r.value = Math.round(val * 100); r.dataset.id = id; r.setAttribute("aria-label", label);
        return row;
    }

    function render() {
    renderTabs();
    body.innerHTML = "";
    if (tab === "keys") renderKeys();
    else if (tab === "sound") renderSound();
    else if (tab === "gfx") renderGfx();
    else if (tab === "account") renderAccount();
}
function renderAccount() {
    var title = document.createElement("p");
    title.className = "set-hint";
    title.textContent = "Modifie ton pseudo de joueur. Il deviendra aussi ton nouvel identifiant de connexion.";
    body.appendChild(title);

    var current = document.createElement("p");
    current.className = "set-hint";
    current.textContent = "Pseudo actuel : " + (localStorage.getItem("neonPlayerPseudo") || "Non connecté");
    body.appendChild(current);

    var input = document.createElement("input");
    input.type = "text";
    input.maxLength = 30;
    input.placeholder = "Nouveau pseudo";
    input.className = "set-range";
    input.style.width = "100%";
    input.style.boxSizing = "border-box";
    body.appendChild(input);

    var button = document.createElement("button");
    button.type = "button";
    button.className = "set-reset";
    button.textContent = "Modifier mon pseudo";
    body.appendChild(button);

    var msg = document.createElement("p");
    msg.className = "set-hint";
    msg.setAttribute("aria-live", "polite");
    body.appendChild(msg);

    button.addEventListener("click", async function () {
        var newPseudo = input.value.trim();

        if (!newPseudo) {
            msg.textContent = "Entre un nouveau pseudo.";
            return;
        }

        if (typeof window.changePlayerPseudo !== "function") {
            msg.textContent = "Fonction de changement indisponible.";
            return;
        }

        button.disabled = true;
        msg.textContent = "Modification en cours...";

        var result = await window.changePlayerPseudo(newPseudo);

        button.disabled = false;

        if (result.error) {
    msg.textContent = result.error;
    return;
}

if (result.warning) {
    msg.textContent = result.warning;
    render();
    return;
}

        msg.textContent = "Pseudo modifié avec succès !";
        render();
    });
}
    function renderKeys() {
        var hint = document.createElement("p");
        hint.className = "set-hint";
        hint.textContent = "Clique sur une touche puis appuie sur la nouvelle. Retour arrière efface, Échap annule.";
        body.appendChild(hint);

        ACTIONS.forEach(function (a) {
            var row = document.createElement("div");
            row.className = "set-row";
            var lab = document.createElement("div");
            lab.className = "set-label";
            lab.innerHTML = "<strong></strong>";
            lab.firstChild.textContent = a.label;
            row.appendChild(lab);
            var slots = document.createElement("div");
            slots.className = "set-slots";
            for (var i = 0; i < 3; i++) (function (i) {
                var b = document.createElement("button");
                b.type = "button"; b.className = "set-key";
                var isCap = capturing && capturing.a === a.id && capturing.i === i;
                b.textContent = isCap ? "Appuie…" : keyLabel(cfg.keys[a.id][i]);
                if (isCap) b.classList.add("capturing");
                b.setAttribute("aria-label", a.label + " : touche " + (i + 1) + ", " + keyLabel(cfg.keys[a.id][i]));
                b.addEventListener("click", function () { capturing = { a: a.id, i: i }; note = ""; render(); b.focus(); });
                slots.appendChild(b);
            })(i);
            row.appendChild(slots);
            body.appendChild(row);
        });

        var msg = document.createElement("div");
        msg.className = "set-note"; msg.setAttribute("aria-live", "polite"); msg.textContent = note;
        body.appendChild(msg);

        var reset = document.createElement("button");
        reset.type = "button"; reset.className = "set-reset"; reset.textContent = "↺ Remettre les touches par défaut";
        reset.addEventListener("click", function () { cfg.keys = clone(DEFAULTS.keys); capturing = null; note = "Touches remises par défaut."; save("keys"); render(); });
        body.appendChild(reset);
    }

    function renderSound() {
        body.appendChild(sw("music", "Musique", "La musique du menu et de la partie.", cfg.music));
        body.appendChild(slider("musicVol", "Volume de la musique", cfg.musicVol));
        body.appendChild(sw("sfx", "Bruitages", "Les petits bruits : changement de voie, saut, glissade, pièces, crash.", cfg.sfx));
        body.appendChild(slider("sfxVol", "Volume des bruitages", cfg.sfxVol));
        var p = document.createElement("p");
        p.className = "set-hint"; p.textContent = "La touche M coupe tout le son d'un coup.";
        body.appendChild(p);
    }

    function renderGfx() {
        var etire = slider("stretch", "Écran étiré : " + Math.round(cfg.stretch * 100) + " %", cfg.stretch);
        var barre = etire.querySelector("input");
        barre.step = 1;
        barre.value = Math.round(cfg.stretch * 100);
        barre.addEventListener("input", function () { etire.querySelector("strong").textContent = "Écran étiré : " + barre.value + " %"; });
        body.appendChild(etire);
        body.appendChild(sw("potato", "Mode potato 🥔", "Pour les petits PC : retire le décor, les ombres, les effets et baisse la résolution pour gagner un maximum de FPS.", cfg.potato));
        body.appendChild(sw("motionBlur", "Flou de mouvement", "Une légère traînée pendant la course, pour accentuer la vitesse.", cfg.motionBlur));
        body.appendChild(sw("showFps", "Afficher les FPS", "Un petit compteur en haut à gauche pendant la partie.", cfg.showFps));
    }

    function onKey(e) {
        if (!root || root.classList.contains("hidden")) return;
        if (capturing) {
            e.preventDefault(); e.stopPropagation();
            var k = (e.key || "").toLowerCase();
            if (["shift", "control", "alt", "meta", "capslock", "dead"].indexOf(k) >= 0) return;
            var c = capturing; capturing = null;
            if (k === "escape") { note = ""; render(); return; }
            if (k === "backspace" || k === "delete") { cfg.keys[c.a][c.i] = ""; note = ""; save("keys"); render(); return; }
            var taken = null;
            ACTIONS.forEach(function (a) {
                cfg.keys[a.id].forEach(function (v, j) {
                    if (v === k && !(a.id === c.a && j === c.i)) { cfg.keys[a.id][j] = ""; taken = a; }
                });
            });
            cfg.keys[c.a][c.i] = k;
            note = taken && taken.id !== c.a ? "« " + keyLabel(k) + " » était utilisée pour « " + taken.label + " » : elle lui a été retirée." : "";
            save("keys"); render();
            return;
        }
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    }

    function open(startTab) {
        if (!root) build();
        opener = document.activeElement;
        if (typeof startTab === "string") tab = startTab;
        capturing = null; note = "";
        try { if (typeof running !== "undefined" && running && !paused && !gameEnded && typeof pauseGame === "function") pauseGame(); } catch (e) {}
        render();
        root.classList.remove("hidden");
        var c = root.querySelector(".set-close"); if (c) c.focus();
    }

    function close() {
        if (!root) return;
        capturing = null;
        root.classList.add("hidden");
        if (opener && opener.focus) try { opener.focus(); } catch (e) {}
    }

    document.addEventListener("click", function (e) {
        var g = e.target.closest && e.target.closest(".neon-gear-btn");
        if (g) { open(); return; }
        var s = e.target.closest && e.target.closest("#settings-screen .set-switch");
        if (s) {
            var id = s.dataset.id; cfg[id] = !cfg[id];
            s.setAttribute("aria-checked", cfg[id] ? "true" : "false");
            save(id);
        }
    });
    document.addEventListener("input", function (e) {
        var r = e.target;
        if (r && r.classList && r.classList.contains("set-range")) { cfg[r.dataset.id] = r.value / 100; save(r.dataset.id); }
    });

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", updateHints);
    else updateHints();

    window.NeonSettings = {
        get: function () { return cfg; },
        actionFor: actionFor,
        keyLabel: keyLabel,
        open: open, close: close,
        isOpen: function () { return !!root && !root.classList.contains("hidden"); }
    };
    window.openSettings = open;
})();
