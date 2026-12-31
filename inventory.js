/* inventory.js — Inventaire : onglets Personnages / Capes / Auras / Traînées */
(function () {
    "use strict";
    var GLB = {
        default: "grab3d-cozy-character (2).glb",
        street_king: "grab3d-cozy-character.glb",
        astronaut: "grab3d-cozy-character (1).glb",
        culprit: "grab3d-cozy-character (5).glb",
        cooker: "grab3d-cozy-character (6).glb",
        shella: "grab3d-cozy-character (7).glb",
        ninja: "ninja.glb",
        jake: "jake.glb",
        kareem: "kareem.glb",
        tricky: "tricky.glb",
        squelette: "squelette.glb",
        skull: "skull.glb", prince: "prince.glb"
    };

    var screen, body, tabsEl, opener = null, currentTab = "skins", thumbs = {}, queue = Promise.resolve(), rig = null;

    // ---------- les onglets (pour en ajouter un : une entrée ici) ----------
    var SECTIONS = [
        {
            id: "skins", tab: "PERSONNAGES", title: "PERSONNAGES",
            items: function () {
                var owned = typeof ownedSkins !== "undefined" ? ownedSkins : ["default"];
                var cat = typeof SHOP_CATALOG !== "undefined" ? SHOP_CATALOG.skins : [];
                return cat.filter(function (s) { return owned.indexOf(s.id) >= 0; })
                          .map(function (s) { return { id: s.id, name: s.name }; });
            },
            total: function () { return typeof SHOP_CATALOG !== "undefined" ? SHOP_CATALOG.skins.length : 0; },
            equipped: function () { return typeof equippedSkin !== "undefined" ? equippedSkin : "default"; },
            thumb: function (it) { return skinThumb(it.id); },
            equip: equipSkin,
            hint: "Tu n'as qu'un personnage pour l'instant. Passe par la boutique pour en débloquer d'autres."
        },
        {
            id: "capes", tab: "CAPES", title: "CAPES", hasNone: true,
            items: function () {
                var owned = typeof ownedCapes !== "undefined" ? ownedCapes : [];
                var cat = typeof SHOP_CATALOG !== "undefined" ? SHOP_CATALOG.capes : [];
                var list = [{ id: "", name: "Aucune" }];
                cat.filter(function (c) { return owned.indexOf(c.id) >= 0; })
                   .forEach(function (c) { list.push({ id: c.id, name: c.name }); });
                return list;
            },
            total: function () { return typeof SHOP_CATALOG !== "undefined" ? SHOP_CATALOG.capes.length : 0; },
            equipped: function () { return typeof equippedCape !== "undefined" ? equippedCape : ""; },
            equip: equipCape,
            hint: "Tu n'as pas encore de cape. Tu en trouveras dans la boutique."
        },
        {
            id: "accessories", tab: "ACCESSOIRES", title: "ACCESSOIRES", hasNone: true,
            items: function () {
                var list = [{ id: "", name: "Aucun" }];
                SHOP_CATALOG.accessories.forEach(function (a) { if (ownedAccessories.indexOf(a.id) >= 0) list.push({ id: a.id, name: a.name }); });
                return list;
            },
            total: function () { return SHOP_CATALOG.accessories.length; },
            equipped: function () { return equippedAccessory; },
            thumb: function (it) { return it.id === "no_face" ? noFaceThumb() : Promise.resolve(null); },
            equip: function (id) {
                equippedAccessory = id;
                saveShop();
                applyShopAccessory();
            },
            hint: "NO FACE est en vente dans la boutique : 200 diamants."
        },
        {
            id: "auras", tab: "AURAS", title: "AURAS", soon: true,
            emptyTitle: "Aucune aura pour l'instant",
            emptyText: "Les auras arrivent bientôt."
        },
        {
            id: "trails", tab: "TRAÎNÉES", title: "TRAÎNÉES", hasNone: true,
            items: function () { return SHOP_CATALOG.trails.map(function (t) { return { id: t.id, name: t.id ? t.name : "Aucune" }; }); },
            total: function () { return SHOP_CATALOG.trails.length - 1; },
            equipped: function () { return NeonTrail.equipped(); },
            thumb: function (it) { return Promise.resolve(it.id ? "lane-echo.webp" : null); },
            equip: function (id) { NeonTrail.equip(id); }
        }
    ];

    // ---------- miniatures des personnages (3D, une image générée une fois) ----------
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

    function makeSkinThumb(id, noFace) {
        return new Promise(function (resolve) {
            ensureRig();
            if (!rig) { resolve(null); return; }
            rig.loader.load(encodeURI(GLB[id] || GLB["default"]), function (g) {
                var m;
                if (id === "ninja" || id === "kareem" || id === "tricky" || id === "squelette" || (id === "skull" || id === "prince") || id === "jake") {
                    var ninja = NinjaSkin.create(g, 2, id);
                    ninja.still();
                    m = ninja.model;
                } else {
                    m = g.scene;
                    var box = new THREE.Box3().setFromObject(m);
                    m.scale.setScalar(2 / (box.max.y - box.min.y));
                    box.setFromObject(m);
                    m.position.set(-(box.max.x + box.min.x) / 2, -box.min.y, -(box.max.z + box.min.z) / 2);
                }
                m.userData.noFace = !!noFace;
                rig.sc.add(m);
                rig.r.render(rig.sc, rig.cam);
                var url = rig.r.domElement.toDataURL("image/png");
                rig.sc.remove(m);
                resolve(url);
            }, undefined, function () { resolve(null); });
        });
    }

    // image de NO FACE : le squelette qui porte l'accessoire (générée une fois)
    var noFaceImg = null;
    function noFaceThumb() {
        if (!noFaceImg) noFaceImg = new Promise(function (resolve) {
            queue = queue.then(function () { return makeSkinThumb("squelette", true); }).then(resolve, function () { resolve(null); });
        });
        return noFaceImg;
    }
    window.neonNoFaceThumb = noFaceThumb;
    function skinThumb(id) {
        var key = "skin:" + id;
        if (!thumbs[key]) thumbs[key] = new Promise(function (resolve) {
            queue = queue.then(function () { return makeSkinThumb(id); }).then(resolve, function () { resolve(null); });
        });
        return thumbs[key];
    }

    // ---------- miniatures des capes : le même modèle 3D qu'en jeu, vu de dos ----------
    var capeRig = null, capeViews = [], capeLoop = 0, capeLast = 0;

    function getCapeRig() {
        if (capeRig) return capeRig;
        var r = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        r.setSize(300, 360, false);
        var view = createCapePreviewScene();
        view.fit(300 / 360);
        capeRig = { r: r, sc: view.scene, cam: view.camera };
        return capeRig;
    }

    function drawCapes(now) {
        capeLoop = 0;
        if (screen.classList.contains("hidden") || currentTab !== "capes" || !capeViews.length) return;
        capeLoop = requestAnimationFrame(drawCapes);
        if (now - capeLast < 33) return; // 30 images par seconde suffisent
        capeLast = now;
        var rig3d = getCapeRig();
        capeViews.forEach(function (view) {
            var m = getCapePreviewModel(view.id);
            animateCapePreview(view.id, m, now / 1000);
            rig3d.sc.add(m.cape);
            rig3d.r.render(rig3d.sc, rig3d.cam);
            var c = view.canvas.getContext("2d");
            c.clearRect(0, 0, view.canvas.width, view.canvas.height);
            c.drawImage(rig3d.r.domElement, 0, 0, view.canvas.width, view.canvas.height);
            rig3d.sc.remove(m.cape);
        });
    }

    function capeView(id) {
        var cv = document.createElement("canvas"); cv.width = 300; cv.height = 360;
        if (id === "") { // « aucune » : cercle barré
            var c = cv.getContext("2d");
            c.strokeStyle = "#8d86d8"; c.lineWidth = 11; c.lineCap = "round";
            c.beginPath(); c.arc(150, 180, 72, 0, Math.PI * 2); c.stroke();
            c.beginPath(); c.moveTo(99, 129); c.lineTo(201, 231); c.stroke();
        } else {
            capeViews.push({ id: id, canvas: cv });
            if (!capeLoop) capeLoop = requestAnimationFrame(drawCapes);
        }
        return cv;
    }

    // ---------- aperçus réutilisés par l'espace développeur ----------
    window.neonCapeCanvas = function (id) {
        var cv = document.createElement("canvas"); cv.width = 300; cv.height = 360;
        var last = 0;
        function draw(now) {
            if (!cv.isConnected) return;          // carte supprimée : on arrête
            requestAnimationFrame(draw);
            if (!cv.offsetParent || now - last < 66) return;
            last = now;
            var rig3d = getCapeRig();
            var m = getCapePreviewModel(id);
            animateCapePreview(id, m, now / 1000);
            rig3d.sc.add(m.cape);
            rig3d.r.render(rig3d.sc, rig3d.cam);
            var c = cv.getContext("2d");
            c.clearRect(0, 0, cv.width, cv.height);
            c.drawImage(rig3d.r.domElement, 0, 0, cv.width, cv.height);
            rig3d.sc.remove(m.cape);
        }
        requestAnimationFrame(draw);
        return cv;
    };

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

    function equipCape(id) {
        if (typeof equippedCape === "undefined" || equippedCape === id) return;
        equippedCape = id;
        retenirCape();
        if (typeof saveShop === "function") saveShop();
        else localStorage.setItem("neonEquippedCape", id);
        try { if (typeof applyShopCape === "function") applyShopCape(); }
        catch (e) { console.warn("Inventaire : impossible de changer la cape", e); }
    }

    // ---------- affichage ----------
    function renderTabs() {
        tabsEl.innerHTML = "";
        SECTIONS.forEach(function (sec) {
            var b = document.createElement("button");
            b.type = "button";
            b.className = "inv-tab";
            b.setAttribute("role", "tab");
            b.id = "invTab-" + sec.id;
            b.setAttribute("aria-selected", sec.id === currentTab ? "true" : "false");
            b.tabIndex = sec.id === currentTab ? 0 : -1;
            b.textContent = sec.tab;
            b.addEventListener("click", function () { currentTab = sec.id; renderTabs(); renderBody(); document.getElementById("invTab-" + sec.id).focus(); });
            b.addEventListener("keydown", function (e) {
                var i = SECTIONS.indexOf(sec), n = null;
                if (e.key === "ArrowRight") n = SECTIONS[(i + 1) % SECTIONS.length];
                if (e.key === "ArrowLeft") n = SECTIONS[(i + SECTIONS.length - 1) % SECTIONS.length];
                if (n) { e.preventDefault(); currentTab = n.id; renderTabs(); renderBody(); document.getElementById("invTab-" + n.id).focus(); }
            });
            tabsEl.appendChild(b);
        });
    }

    // carte de personnage : rang + trophées en haut, portrait, nom, avancée vers le rang suivant
    function brawlCard(it, on, sec) {
        var t = window.SkinRank ? SkinRank.get(it.id) : 0, max = t >= 680, step = t % 20;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "inv-brawl" + (on ? " equipped" : "");
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.innerHTML =
            "<span class='br-top'>" + (window.SkinRank ? SkinRank.badge(t) : "") + "<i style='width:calc((100% - 42px) * " + (max ? 1 : step / 20) + ")'></i><b>🏆 " + t + "</b></span>" +
            "<span class='br-face'><img alt='' src='carte-" + it.id + ".webp?v=2'><strong></strong>" +
            (on ? "<em>ÉQUIPÉ</em>" : "") + "</span>" +
            "<span class='br-bar'><i style='width:" + (max ? 100 : step * 5) + "%'></i><b>" +
            (max ? "RANG MAX" : step + " / 20") + "</b></span>";
        b.querySelector("strong").textContent = it.name;
        b.addEventListener("click", function () { sec.equip(it.id); renderBody(); });
        return b;
    }

    function renderBody() {
        var sec = SECTIONS.filter(function (s) { return s.id === currentTab; })[0];
        body.innerHTML = "";
        capeViews = [];
        body.setAttribute("role", "tabpanel");
        body.setAttribute("aria-labelledby", "invTab-" + sec.id);

        if (sec.soon) {
            var e = document.createElement("div");
            e.className = "inv-empty";
            e.innerHTML = '<span class="inv-empty-icon" aria-hidden="true">⌀</span><strong></strong><span></span>';
            e.querySelector("strong").textContent = sec.emptyTitle;
            e.lastChild.textContent = sec.emptyText;
            body.appendChild(e);
            return;
        }

        var items = sec.items(), cur = sec.equipped();
        var count = items.length - (sec.hasNone ? 1 : 0);
        var title = document.createElement("div");
        title.className = "inv-title";
        title.innerHTML = "<span>" + sec.title + "</span><small>" + count + " / " + sec.total() + "</small>";
        body.appendChild(title);

        var grid = document.createElement("div");
        grid.className = "inv-grid";
        if (sec.id === "skins") grid.className += " brawl";
        items.forEach(function (it) {
            var on = it.id === cur;
            if (sec.id === "skins") {
                grid.appendChild(brawlCard(it, on, sec));
                return;
            }
            var b = document.createElement("button");
            b.type = "button";
            b.className = "inv-card" + (on ? " equipped" : "");
            b.setAttribute("aria-pressed", on ? "true" : "false");
            b.innerHTML = '<span class="inv-thumb loading"></span><span class="inv-name"></span><span class="inv-state"></span>';
            b.querySelector(".inv-name").textContent = it.name;
            if (currentTab === "skins" && window.SkinRank) b.insertAdjacentHTML("beforeend", "<span class='sk-line'>" + SkinRank.badge(SkinRank.get(it.id)) + "🏆 " + SkinRank.get(it.id) + "</span>");
            b.querySelector(".inv-state").textContent = on ? "ÉQUIPÉ" : "ÉQUIPER";
            b.addEventListener("click", function () { sec.equip(it.id); renderBody(); });
            grid.appendChild(b);
            if (sec.id === "capes") {
                var holder = b.querySelector(".inv-thumb");
                holder.classList.remove("loading");
                holder.classList.add("cape");
                holder.appendChild(capeView(it.id));
                return;
            }
            sec.thumb(it).then(function (url) {
                var box = b.querySelector(".inv-thumb");
                box.classList.remove("loading");
                if (url) { var img = new Image(); img.alt = ""; img.src = url; box.appendChild(img); }
            });
        });
        body.appendChild(grid);
        if (sec.id === "skins") (function(){var reste=tt.skins.filter(function(s){return!items.some(function(o){return o.id===s.id})});if(!reste.length)return;var titre=document.createElement("div");titre.className="inv-lock-title";titre.textContent="PERSONNAGES À DÉBLOQUER";var g=document.createElement("div");g.className="inv-grid brawl";reste.forEach(function(s){var pass=s.id==="skull";var b=document.createElement("button");b.type="button";b.className="inv-brawl locked";b.innerHTML="<span class='br-face'><img alt='' src='carte-"+s.id+".webp?v=2'><strong></strong></span><span class='br-lock'><span></span><i aria-hidden='true'>🔒</i></span>";b.querySelector("strong").textContent=s.name;b.querySelector(".br-lock span").textContent=pass?"Palier 30 du Retrac Pass":s.id==="prince"?"Débloquable à 500 trophées":"Ouvre des boîtes pour débloquer";b.addEventListener("click",function(){close(true);var f=pass?window.openPass:s.id==="prince"?window.openTrophyRoad:window.openShop;if(f)f()});g.appendChild(b)});body.appendChild(titre);body.appendChild(g)})();

        if (count < 1 || (!sec.hasNone && count < 2)) {
            var hint = document.createElement("div");
            hint.className = "inv-hint";
            hint.innerHTML = "<span></span>";
            hint.firstChild.textContent = sec.hint;
            var go = document.createElement("button");
            go.type = "button"; go.textContent = "OUVRIR LA BOUTIQUE";
            go.addEventListener("click", function () { close(true); if (window.openShop) window.openShop(); });
            hint.appendChild(go);
            body.appendChild(hint);
        }
    }

    function open() {
        opener = document.activeElement;
        renderTabs();
        renderBody();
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
        tabsEl = document.getElementById("invTabs");
        screen.querySelector(".inv-close").addEventListener("click", function () { close(); });
        window.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && !screen.classList.contains("hidden")) close();
        });
        document.querySelectorAll(".nr2-nav button").forEach(function (b) {
            if (b.getAttribute("data-inv") !== "1") b.addEventListener("click", function () { close(true); });
        });
        window.openInventory = open;
        window.closeInventory = close;
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();
