/* menu-preview.js — aperçu 3D du personnage dans le menu (skin + cape + couronne équipés) */
(function () {
    "use strict";
    var canvas = document.getElementById("nr2Stage");
    var menu = document.getElementById("menu");
    if (!canvas || !menu || !window.THREE || !THREE.GLTFLoader) return;

    var SKINS = {
        default: "grab3d-cozy-character (2).glb",
        street_king: "grab3d-cozy-character.glb",
        astronaut: "grab3d-cozy-character (1).glb",
        culprit: "grab3d-cozy-character (5).glb",
        cooker: "grab3d-cozy-character (6).glb",
        shella: "grab3d-cozy-character (7).glb",
        ninja: "ninja.glb",
        kareem: "kareem.glb"
    };
    var CAPE_COLORS = { nr: 0x030303, rxn: 0x030303, rxn_white: 0xffffff, certified: 0xffffff, rs_gold: 0xffffff, tinso_gold: 0xffffff, krp: 0xffffff };
    var KRP_DUR = [0.15, 0.12, 0.12, 0.12, 0.12, 0.12, 0.7, 0.7];
    var krpFrames = null;
    var TINSO_ORDER = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
    var tinsoFrames = null;
    var H = 2; // hauteur du personnage dans l'aperçu

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    function pixelRatio() { return document.body && document.body.classList.contains("potato") ? 0.8 : Math.min(window.devicePixelRatio || 1, 2); }
    renderer.setPixelRatio(pixelRatio());
    window.addEventListener("neon-settings", function () { renderer.setPixelRatio(pixelRatio()); canvas.width = 0; });
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 1.25, 6.2);
    camera.lookAt(0, 1.0, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4cff, 1.0));
    var key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(3, 6, 5); scene.add(key);
    var rim = new THREE.DirectionalLight(0x4ddcff, 0.9); rim.position.set(-4, 3, -4); scene.add(rim);

    // socle lumineux
    var base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.08, 40), new THREE.MeshLambertMaterial({ color: 0x1b1250 }));
    base.position.y = -0.04; scene.add(base);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: 0x00e0ff }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; scene.add(ring);

    var hero = new THREE.Group(); scene.add(hero);
    var ninja = null, mixer = null, capeMesh = null, capeBase = null, token = 0;
    var loader = new THREE.GLTFLoader();
    var clock = new THREE.Clock();
    var yaw = 0, dragging = false, lastX = 0, stateKey = "";

    function read() {
        return {
            skin: localStorage.getItem("neonEquippedSkin") || "default",
            cape: localStorage.getItem("neonEquippedCape") || "",
            acc: localStorage.getItem("neonEquippedAccessory") || ""
        };
    }

    function clearHero() {
        ninja = null; mixer = null; capeMesh = null; capeBase = null;
        while (hero.children.length) {
            var o = hero.children.pop();
            o.traverse(function (n) {
                if (n.geometry) n.geometry.dispose();
                if (n.material) [].concat(n.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
            });
        }
    }

    function addCape(id, box, model) {
        // mesure le torse réel (sous la grosse tête) pour coller la cape dans le dos
        var lo = H * 0.2, hi = H * 0.45, minZ = Infinity, minX = Infinity, maxX = -Infinity, v = new THREE.Vector3();
        model.updateMatrixWorld(true);
        model.traverse(function (o) {
            if ((o.isSkinnedMesh && (read().skin === "ninja" || read().skin === "kareem")) || o.userData.extra) return;
            if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
            var p = o.geometry.attributes.position;
            for (var i = 0; i < p.count; i++) {
                v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
                if (v.y > lo && v.y < hi) {
                    if (v.z < minZ) minZ = v.z;
                    if (v.x < minX) minX = v.x;
                    if (v.x > maxX) maxX = v.x;
                }
            }
        });
        if (!isFinite(minZ)) { minZ = box.min.z + (box.max.z - box.min.z) * 0.3; minX = box.min.x * 0.6; maxX = box.max.x * 0.6; }
        var w = (maxX - minX) * 0.85, h = H * 0.36;
        if (id === "tinso_gold" || id === "krp") w = Math.min(w, h * 0.62); // garde les proportions de l'image
        var geo = new THREE.PlaneGeometry(w, h, 1, 10);
        if (id === "rs_gold" || id === "tinso_gold" || id === "krp") {
            // la cape est vue de dos : on inverse l'image pour que le texte se lise bien
            var uv = geo.attributes.uv;
            for (var u = 0; u < uv.count; u++) uv.setX(u, 1 - uv.getX(u));
        }
        var mat = new THREE.MeshLambertMaterial({ color: id === "rs_gold" ? 0xcccccc : (CAPE_COLORS[id] !== undefined ? CAPE_COLORS[id] : 0x030303), side: THREE.DoubleSide });
        if (id === "rs_gold") {
            new THREE.TextureLoader().load("cape_rs.webp", function (t) { mat.map = t; mat.needsUpdate = true; });
        }
        if (id === "krp") {
            if (!krpFrames) {
                var kl = new THREE.TextureLoader();
                krpFrames = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return kl.load("krp-0" + i + ".webp"); });
            }
            mat.color.setHex(0xffffff);
            mat.emissive = new THREE.Color(0xffffff);
            mat.emissiveMap = krpFrames[0];
            mat.emissiveIntensity = 0.9;
            mat.map = krpFrames[0];
            mat.needsUpdate = true;
        }
        if (id === "tinso_gold") {
            if (!tinsoFrames) {
                var tl = new THREE.TextureLoader();
                tinsoFrames = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return tl.load("tinso-gold-0" + i + ".webp"); });
            }
            mat.color.setHex(0xffffff);
            mat.emissive = new THREE.Color(0xffffff);
            mat.emissiveMap = tinsoFrames[0];
            mat.emissiveIntensity = 0.85;
            mat.map = tinsoFrames[0];
            mat.needsUpdate = true;
        }
        capeMesh = new THREE.Mesh(geo, mat);
        capeMesh.position.set((minX + maxX) / 2, H * 0.46 - h / 2, minZ - 0.025);
        capeBase = geo.attributes.position.array.slice();
        if (ninja) {
            // sur le ninja : accrochée au dos, elle le suit pendant toute l'animation
            capeMesh.position.set(0, -h / 2, -0.02);
            ninja.capeAnchor.add(capeMesh);
        } else {
            hero.add(capeMesh);
        }
    }

    function addCrown(box) {
        loader.load("crown.glb", function (g) {
            var src = null;
            g.scene.traverse(function (o) { if (!src && o.isMesh) src = o; });
            if (!src) return;
            var geo = src.geometry.clone(); geo.computeBoundingBox();
            var b = geo.boundingBox, s = new THREE.Vector3(), c = new THREE.Vector3();
            b.getSize(s); b.getCenter(c);
            geo.translate(-c.x, -b.min.y, -c.z);
            var k = (H * 0.17) / s.x; geo.scale(k, k, k);
            var m = new THREE.Mesh(geo, [].concat(src.material).map(function (x) { return x.clone(); }));
            if (m.material.length === 1) m.material = m.material[0];
            m.position.set(0, box.max.y - 0.07, 0);
            hero.add(m);
        });
    }

    function build() {
        var st = read();
        stateKey = st.skin + "|" + st.cape + "|" + st.acc;
        var my = ++token;
        clearHero();
        var file = SKINS[st.skin] || SKINS["default"];
        loader.load(encodeURI(file), function (gltf) {
            if (my !== token) return;
            if (st.skin === "ninja" || st.skin === "kareem") {
                ninja = NinjaSkin.create(gltf, H, st.skin);
                hero.add(ninja.model);
                var nbox = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.3), new THREE.Vector3(0.5, H, 0.3));
                if (st.cape) addCape(st.cape, nbox, ninja.model);
                if (st.acc === "royal_crown") addCrown(nbox);
                return;
            }
            var model = gltf.scene;
            var box = new THREE.Box3().setFromObject(model);
            var s = H / (box.max.y - box.min.y);
            model.scale.setScalar(s);
            box.setFromObject(model);
            model.position.set(-(box.max.x + box.min.x) / 2, -box.min.y, -(box.max.z + box.min.z) / 2);
            hero.add(model);
            box.setFromObject(model);
            if (gltf.animations && gltf.animations.length) {
                var clip = gltf.animations.filter(function (a) { return /idle/i.test(a.name); })[0] || gltf.animations[0];
                mixer = new THREE.AnimationMixer(model);
                mixer.clipAction(clip).play();
            }
            if (st.cape) addCape(st.cape, box, model);
            if (st.acc === "royal_crown") addCrown(box);
        });
    }

    function resize() {
        var w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.position.z = camera.aspect < 0.9 ? 6.2 / Math.max(camera.aspect, 0.45) * 0.9 : 6.2;
            camera.updateProjectionMatrix();
        }
    }

    function menuVisible() {
        return !menu.classList.contains("hidden") && menu.style.display !== "none";
    }

    var lastLabel = "";
    function updateLabels() {
        var p = localStorage.getItem("neonPlayerPseudo") || localStorage.getItem("neonPseudo") || localStorage.getItem("playerPseudo") || "";
        var n = document.getElementById("nr2Pseudo"), a = document.getElementById("nr2Avatar");
        if (!p || !n) return;
        var badges = [];
        try { badges = JSON.parse(localStorage.getItem("neonBadges") || "[]"); } catch (e) {}
        var key = p + "|" + badges.join(",");
        if (key === lastLabel) return;
        lastLabel = key;
        n.textContent = p;
        if (a) a.textContent = p.charAt(0).toUpperCase();
        // badges offerts par le développeur (ex : certifié ✔)
        var defs = typeof GIFT_EXTRA_ITEMS !== "undefined" ? GIFT_EXTRA_ITEMS.badge : [];
        badges.forEach(function (id) {
            var d = defs.filter(function (x) { return x.id === id; })[0];
            if (!d) return;
            var s = document.createElement("span");
            s.className = "nr2-badge";
            s.textContent = d.icon || "★";
            s.style.background = d.color || "#8a5cff";
            s.title = d.name;
            n.appendChild(s);
        });
    }

    function animate() {
        requestAnimationFrame(animate);
        if (!menuVisible()) { clock.getDelta(); return; }
        resize();
        var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
        if (mixer) mixer.update(dt);
        if (ninja) ninja.show(dt);
        if (!dragging) yaw += (0 - yaw) * Math.min(1, dt * 2.5);
        hero.rotation.y = yaw + Math.sin(t * 0.6) * 0.25;
        ring.rotation.z = t * 0.5;
        if (capeMesh) {
            if (krpFrames && krpFrames.indexOf(capeMesh.material.emissiveMap) >= 0) {
                var kt = t % KRP_DUR.reduce(function (a, b) { return a + b; }, 0), ki = 0;
                for (; ki < KRP_DUR.length - 1 && kt >= KRP_DUR[ki]; ki++) kt -= KRP_DUR[ki];
                capeMesh.material.map = krpFrames[ki];
                capeMesh.material.emissiveMap = krpFrames[ki];
            } else if (tinsoFrames && capeMesh.material.emissiveMap) {
                var f = tinsoFrames[TINSO_ORDER[Math.floor(t * 12) % TINSO_ORDER.length]];
                capeMesh.material.map = f;
                capeMesh.material.emissiveMap = f;
            }
            var a = capeMesh.geometry.attributes.position.array, ph = capeMesh.geometry.parameters.height;
            for (var i = 0; i < a.length; i += 3) {
                var k = (ph / 2 - capeBase[i + 1]) / ph;
                a[i + 2] = capeBase[i + 2] - k * (0.04 + 0.03 * Math.sin(t * 2.2 + k * 5));
                a[i] = capeBase[i] + Math.sin(t * 1.6 + k * 4) * 0.03 * k;
            }
            capeMesh.geometry.attributes.position.needsUpdate = true;
        }
        renderer.render(scene, camera);
    }

    canvas.addEventListener("pointerdown", function (e) { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", function (e) { if (dragging) { yaw += (e.clientX - lastX) * 0.01; lastX = e.clientX; } });
    function stop() { dragging = false; }
    canvas.addEventListener("pointerup", stop);
    canvas.addEventListener("pointercancel", stop);

    // reconstruit le perso quand le skin / la cape / la couronne change (ex : après la boutique)
    setInterval(function () {
        updateLabels();
        var st = read();
        if (menuVisible() && stateKey !== st.skin + "|" + st.cape + "|" + st.acc) build();
    }, 500);

    build();
    updateLabels();
    animate();
})();
