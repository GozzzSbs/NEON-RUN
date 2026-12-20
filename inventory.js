/* inventory.js — Inventaire : les personnages que le joueur possède (capes, trails, auras : à ajouter plus tard) */
(function () {
    "use strict";
    var GLB = {
        default: "grab3d-cozy-character (2).glb",
        street_king: "grab3d-cozy-character.glb",
        astronaut: "grab3d-cozy-character (1).glb",
        culprit: "grab3d-cozy-character (5).glb",
        cooker: "grab3d-cozy-character (6).glb",
        shella: "grab3d-cozy-character (7).glb"
    };

    var screen, body, opener = null, thumbs = {}, queue = Promise.resolve(), rig = null;

    // ---------- sections de l'inventaire (pour ajouter capes / trails / auras plus tard : une entrée ici) ----------
    var SECTIONS = [
        {
            id: "skins",
            title: "PERSONNAGES",
            items: function () {
                var owned = typeof ownedSkins !== "undefined" ? ownedSkins : ["default"];
                var cat = typeof SHOP_CATALOG !== "undefined" ? SHOP_CATALOG.skins : [];
                return cat.filter(function (s) { return owned.indexOf(s.id) >= 0; })
                          .map(function (s) { return { id: s.id, name: s.name }; });
            },
            total: function () { return typeof SHOP_CATALOG !== "undefined" ? SHOP_CATALOG.skins.length : 0; },
            equipped: function () { return typeof equippedSkin !== "undefined" ? equippedSkin : "default"; },
            thumb: function (id) { return thumb(id); },
            equip: equipSkin
        }
    ];

    // ---------- miniatures 3D (une image par personnage, générée une fois) ----------
    function ensureRig() {
        if (rig || !window.THREE || !THREE.GLTFLoader) return;
        var r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        r.setSize(200, 260, false);
        r.setClearColor(0x000000, 0);
        var sc = new THREE.Scene();
        var cam = new THREE.PerspectiveCamera(28, 200 / 260, 0.1, 50);
        cam.position.set(0, 1.05, 5.2);
        cam.lookAt(0, 1.0, 0);
        sc.add(new THREE.HemisphereLight(0xffffff, 0x6a4cff, 1.0));
        var d = new THREE.DirectionalLight(0xffffff, 1.1); d.position.set(3, 6, 5); sc.add(d);
        rig = { r: r, sc: sc, cam: cam, loader: new THREE.GLTFLoader() };
    }

    function makeThumb(id) {
        return new Promise(function (resolve) {
            ensureRig();
            if (!rig) { resolve(null); return; }
            rig.loader.load(encodeURI(GLB[id] || GLB["default"]), function (g) {
                var m = g.scene, box = new THREE.Box3().setFromObject(m);
                var s = 2 / (box.max.y - box.min.y);
                m.scale.setScalar(s);
                box.setFromObject(m);
                m.position.set(-(box.max.x + box.min.x) / 2, -box.min.y, -(box.max.z + box.min.z) / 2);
                rig.sc.add(m);
                rig.r.render(rig.sc, rig.cam);
                var url = rig.r.domElement.toDataURL("image/png");
                rig.sc.remove(m);
                resolve(url);
            }, undefined, function () { resolve(null); });
        });
    }

    function thumb(id) {
        if (!thumbs[id]) thumbs[id] = new Promise(function (resolve) {
            queue = queue.then(function () { return makeThumb(id); }).then(resolve, function () { resolve(null); });
        });
        return thumbs[id];
    }

    // ---------- équiper ----------
    function equipSkin(id) {
        if (typeof equippedSkin === "undefined" || equippedSkin === id) return;
        equippedSkin = id;
        if (typeof saveShop === "function") saveShop();
        else localStorage.setItem("neonEquippedSkin", id);
        // le modèle 3D du jeu est reconstruit pour que la partie utilise le nouveau personnage
        try {
            if (typeof player !== "undefined" && player && typeof scene !== "undefined") scene.remove(player);
            createPlayer();
            if (typeof applyShopSkin === "function") applyShopSkin();
            if (typeof applyShopCape === "function") applyShopCape();
            if (typeof applyShopAccessory === "function") applyShopAccessory();
        } catch (e) { console.warn("Inventaire : impossible de recharger le personnage", e); }
    }

    // ---------- affichage ----------
    function render() {
        body.innerHTML = "";
        SECTIONS.forEach(function (sec) {
            var items = sec.items(), cur = sec.equipped();
            var title = document.createElement("div");
            title.className = "inv-title";
            title.innerHTML = "<span>" + sec.title + "</span><small>" + items.length + " / " + sec.total() + "</small>";
            body.appendChild(title);

            var grid = document.createElement("div");
            grid.className = "inv-grid";
            items.forEach(function (it) {
                var b = document.createElement("button");
                b.type = "button";
                b.className = "inv-card" + (it.id === cur ? " equipped" : "");
                b.setAttribute("aria-pressed", it.id === cur ? "true" : "false");
                b.innerHTML = '<span class="inv-thumb loading"></span><span class="inv-name"></span><span class="inv-state"></span>';
                b.querySelector(".inv-name").textContent = it.name;
                b.querySelector(".inv-state").textContent = it.id === cur ? "ÉQUIPÉ" : "ÉQUIPER";
                b.addEventListener("click", function () { sec.equip(it.id); render(); });
                grid.appendChild(b);
                sec.thumb(it.id).then(function (url) {
                    var box = b.querySelector(".inv-thumb");
                    box.classList.remove("loading");
                    if (url) { var img = new Image(); img.alt = it.name; img.src = url; box.appendChild(img); }
                });
            });
            body.appendChild(grid);

            if (items.length < 2) {
                var hint = document.createElement("div");
                hint.className = "inv-hint";
                hint.innerHTML = "<span>Tu n'as qu'un personnage pour l'instant. Passe par la boutique pour en débloquer d'autres.</span>";
                var go = document.createElement("button");
                go.type = "button"; go.textContent = "OUVRIR LA BOUTIQUE";
                go.addEventListener("click", function () { close(true); if (window.openShop) window.openShop(); });
                hint.appendChild(go);
                body.appendChild(hint);
            }
        });
    }

    function open() {
        opener = document.activeElement;
        render();
        screen.classList.remove("hidden");
        var menu = document.getElementById("menu");
        if (menu) menu.classList.add("inv-open");
        markNav(true);
        var c = screen.querySelector(".inv-close");
        if (c) c.focus();
    }

    function close(skipFocus) {
        screen.classList.add("hidden");
        var menu = document.getElementById("menu");
        if (menu) menu.classList.remove("inv-open");
        markNav(false);
        if (!skipFocus && opener && opener.focus) opener.focus();
    }

    function markNav(on) {
        document.querySelectorAll(".nr2-nav button").forEach(function (b) {
            b.classList.toggle("is-current", on && b.getAttribute("data-inv") === "1");
        });
    }

    function init() {
        screen = document.getElementById("inventory-screen");
        if (!screen) return;
        body = document.getElementById("invBody");
        screen.querySelector(".inv-close").addEventListener("click", function () { close(); });
        window.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && !screen.classList.contains("hidden")) close();
        });
        // cliquer sur un autre bouton du menu referme l'inventaire
        document.querySelectorAll(".nr2-nav button").forEach(function (b) {
            if (b.getAttribute("data-inv") !== "1") b.addEventListener("click", function () { close(true); });
        });
        window.openInventory = open;
        window.closeInventory = close;
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();
