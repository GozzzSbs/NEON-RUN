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
        jake: "jake.glb",
        kareem: "kareem.glb",
        tricky: "tricky.glb",
        squelette: "squelette.glb",
        skull: "skull.glb"
    };
    var CAPE_COLORS = { nr: 0x030303, rxn: 0x030303, rxn_white: 0xffffff, certified: 0xffffff, rs_gold: 0xffffff, tinso_gold: 0xffffff, krp: 0xffffff, vague: 0xffffff };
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

    var loader = new THREE.GLTFLoader();
    var clock = new THREE.Clock();
    var yaw = 0, dragging = false, lastX = 0;

    // un personnage complet (skin, cape, couronne) : celui du lobby, ou un ami dans l'open world
    function makeRig(read) {
    var hero = new THREE.Group(), stateKey = "";
    var actions = {}, current = null;
    var ninja = null, mixer = null, capeMesh = null, capeBase = null, token = 0;
    var posed = []; // os modifiés par la pose de lévitation, à remettre avant l'image suivante

    function clearHero() {
        actions = {}; current = null; ninja = null; mixer = null; capeMesh = null; capeBase = null; posed = [];
        while (hero.children.length) {
            var o = hero.children.pop();
            o.traverse(function (n) {
                if (n.geometry) n.geometry.dispose();
                if (n.material) [].concat(n.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
            });
        }
    }

    // dessine le design des capes RS / RXN / certifiée sur toute la toile (1:2, comme les images)
    function drawnCape(kind) {
        var c = document.createElement("canvas"); c.width = 512; c.height = 1024;
        var x = c.getContext("2d");
        var white = kind.indexOf("white") >= 0 || kind === "certified";
        var ink = white ? "#000000" : "#ffffff";
        x.fillStyle = white ? "#ffffff" : "#08080a";
        x.fillRect(0, 0, 512, 1024);
        x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = ink;
        if (kind === "nr") {
            x.font = "bold 280px Arial"; x.fillText("RS", 256, 440, 440);
        } else if (kind === "certified") {
            x.fillStyle = "#1DA1F2";
            x.beginPath();
            for (var i = 0; i <= 192; i++) {
                var an = i / 192 * Math.PI * 2, r = 185 + 10 * Math.cos(14 * an);
                x.lineTo(256 + Math.cos(an) * r, 440 + Math.sin(an) * r);
            }
            x.fill();
            x.strokeStyle = "#ffffff"; x.lineWidth = 38; x.lineCap = "round"; x.lineJoin = "round";
            x.beginPath(); x.moveTo(172, 443); x.lineTo(232, 500); x.lineTo(348, 374); x.stroke();
        } else if (kind.indexOf("moon") === 0) {
            x.beginPath(); x.arc(256, 440, 175, 0, Math.PI * 2); x.fill();
            x.fillStyle = white ? "#ffffff" : "#08080a";
            x.beginPath(); x.arc(346, 370, 158, 0, Math.PI * 2); x.fill();
        } else {
            x.font = "bold 210px Arial Black, Arial"; x.fillText("RXN", 256, 440, 440);
        }
        return new THREE.CanvasTexture(c);
    }

    // applique une image à la cape
    function setCapeMap(mat, tex) {
        if (mat.map === tex) return;
        var first = !mat.map;
        mat.map = tex;
        if (mat.userData.glow) mat.emissiveMap = tex;
        if (first) mat.needsUpdate = true;
    }

    function addCape(id, box, model) {
        // mesure le torse réel (sous la grosse tête) pour coller la cape dans le dos
        var lo = H * 0.2, hi = H * 0.45, minZ = Infinity, minX = Infinity, maxX = -Infinity, v = new THREE.Vector3();
        model.updateMatrixWorld(true);
        model.traverse(function (o) {
            if ((o.isSkinnedMesh && (read().skin === "ninja" || read().skin === "kareem" || read().skin === "tricky" || read().skin === "squelette" || read().skin === "skull" || read().skin === "jake")) || o.userData.extra) return;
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
        // grande cape : des épaules jusqu'aux chevilles, évasée en bas
        var h = H * 0.43;
        var w = Math.max(Math.min((maxX - minX) * 0.9, h * 0.62), h * 0.52);
        var geo = new THREE.PlaneGeometry(w, h, 8, 14);
        var pos = geo.attributes.position, uv = geo.attributes.uv;
        for (var i = 0; i < pos.count; i++) {
            var down = (h / 2 - pos.getY(i)) / h; // 0 en haut, 1 en bas
            pos.setX(i, pos.getX(i) * (1 + 0.45 * down));
            pos.setZ(i, -0.1 * down);
            // la cape est vue de dos : on inverse l'image pour que le design se lise bien
            uv.setX(i, 1 - uv.getX(i));
        }
        geo.computeVertexNormals();
        var mat = new THREE.MeshLambertMaterial({ color: id === "rs_gold" ? 0xcccccc : 0xffffff, side: THREE.DoubleSide });

        // images du design (une seule, ou plusieurs pour les capes animées)
        var loaderTex = new THREE.TextureLoader(), frames = [], frameAt = function () { return 0; };
        function images(prefix, count) {
            var list = [];
            for (var n = 0; n < count; n++) list.push(loaderTex.load(prefix + (n < 10 ? "0" : "") + n + ".webp"));
            return list;
        }
        if (id === "krp") {
            frames = images("krp-", 8);
            frameAt = function (t) {
                var kt = t % KRP_DUR.reduce(function (a, b) { return a + b; }, 0), k = 0;
                for (; k < KRP_DUR.length - 1 && kt >= KRP_DUR[k]; k++) kt -= KRP_DUR[k];
                return k;
            };
        } else if (id === "tinso_gold") {
            frames = images("tinso-gold-", 7);
            frameAt = function (t) { return TINSO_ORDER[Math.floor(t * 12) % TINSO_ORDER.length]; };
        } else if (id === "rxn_ink") {
            frames = images("rxn-ink-", 12);
            frameAt = function (t) { return Math.floor(t * 10) % 12; };
        } else if (id === "encre") {
            frames = Array.from({ length: 12 }, function (_, i) { return loaderTex.load("anim-encre-" + String(i).padStart(2, "0") + ".jpg"); });
            frameAt = function (t) { return Math.floor(t * 10) % 12; };
        } else if (id === "vague") {
            frames = images("vague-", 12);
            frameAt = function (t) { return Math.floor(t * 10) % 12; };
        } else if (id === "rs_gold") {
            frames = [loaderTex.load("cape_rs.webp")];
        } else if (id === "rxn" || id === "rxn_white") {
            frames = [drawnCape(id), drawnCape(id === "rxn" ? "moon" : "moon_white")];
            frameAt = function (t) { return Math.floor(t) % 2; };
        } else {
            frames = [drawnCape(id)];
        }
        if (id === "krp" || id === "tinso_gold" || id === "rxn_ink" || id === "encre" || id === "vague") {
            mat.userData.glow = true;
            mat.emissive = new THREE.Color(0xffffff);
            mat.emissiveIntensity = 0.85;
        }
        setCapeMap(mat, frames[0]);
        capeMesh = new THREE.Mesh(geo, mat);
        capeMesh.userData = { frames: frames, frameAt: frameAt };
        capeMesh.position.set((minX + maxX) / 2, H * 0.48 - h / 2, minZ - 0.03);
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
        hero.userData.noFace = st.acc === "no_face";
        clearHero();
        var file = SKINS[st.skin] || SKINS["default"];
        loader.load(encodeURI(file), function (gltf) {
            if (my !== token) return;
            if (st.skin === "ninja" || st.skin === "kareem" || st.skin === "tricky" || st.skin === "squelette" || st.skin === "skull" || st.skin === "jake") {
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
                gltf.animations.forEach(function (a) { actions[a.name.toLowerCase()] = mixer.clipAction(a); });
                current = mixer.clipAction(clip); current.play();
            }
            if (st.cape) addCape(st.cape, box, model);
            if (st.acc === "royal_crown") addCrown(box);
        });
    }

    function moveCape(t) {
        if (capeMesh) {
            setCapeMap(capeMesh.material, capeMesh.userData.frames[capeMesh.userData.frameAt(t)]);
            var a = capeMesh.geometry.attributes.position.array, ph = capeMesh.geometry.parameters.height;
            for (var i = 0; i < a.length; i += 3) {
                var k = (ph / 2 - capeBase[i + 1]) / ph;
                a[i + 2] = capeBase[i + 2] - k * (0.035 + 0.022 * Math.sin(t * 2.2 + k * 5));
                a[i] = capeBase[i] + Math.sin(t * 1.6 + k * 4) * 0.03 * k;
            }
            capeMesh.geometry.attributes.position.needsUpdate = true;
        }
    }

    // lévitation pour les skins animés (hors ninja & co) : on tord les os par-dessus l'animation "idle"
    function unpose() {
        posed.forEach(function (p) { p[0].quaternion.copy(p[1]); p[0].position.copy(p[2]); });
        posed = [];
    }
    function floatPose(t) {
        var model = null, bones = {};
        hero.children.forEach(function (c) { if (!model && c.getObjectByName("upperLegL")) model = c; });
        if (!model) return;
        model.traverse(function (o) { bones[o.name] = o; });
        function keep(o) { posed.push([o, o.quaternion.clone(), o.position.clone()]); }
        function world(o) { return o.getWorldPosition(new THREE.Vector3()); }
        // oriente un os vers une direction donnée dans le repère du personnage
        function aim(name, child, x, y, z) {
            var b = bones[name], c = bones[child];
            if (!b || !c) return;
            keep(b);
            var from = world(c).sub(world(b)).normalize();
            var to = new THREE.Vector3(x, y, z).normalize().applyQuaternion(hero.getWorldQuaternion(new THREE.Quaternion()));
            var q = new THREE.Quaternion().setFromUnitVectors(from, to).multiply(b.getWorldQuaternion(new THREE.Quaternion()));
            b.quaternion.copy(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
            b.updateMatrixWorld(true);
        }
        function footY() { return Math.min(hero.worldToLocal(world(bones.footL)).y, hero.worldToLocal(world(bones.footR)).y); }
        hero.updateWorldMatrix(true, true);
        if (!bones.footL || !bones.footR) return;
        var a = Math.sin(t * 2.2), b = Math.sin(t * 3.1 + 1), before = footY();
        aim("spine", "head", 0.09 * b, 1, 0.2 + 0.07 * a);
        ["L", "R"].forEach(function (n, i) {
            var side = hero.worldToLocal(world(bones["upperArm" + n])).x < 0 ? -1 : 1;
            var thigh = (i ? 0.3 : 0.5) + 0.14 * a, shin = (i ? -0.5 : -0.3) - 0.14 * a;
            aim("upperLeg" + n, "lowerLeg" + n, side * 0.24, -Math.cos(thigh), Math.sin(thigh));
            aim("lowerLeg" + n, "foot" + n, side * 0.17, -Math.cos(shin), Math.sin(shin));
            var upper = i ? -0.15 - 0.2 * b : 0.25 + 0.2 * b, out = 1.3 + side * 0.35 * a;
            aim("upperArm" + n, "lowerArm" + n, side * out, -Math.cos(upper), Math.sin(upper));
            aim("lowerArm" + n, "hand" + n, side * out * 0.7, -Math.cos(upper + 0.45), Math.sin(upper + 0.45));
        });
        // les jambes pliées remontent les pieds : on redescend le corps sur la planche
        keep(model);
        model.position.y += before - footY();
        model.updateMatrixWorld(true);
    }

    function tick(t, dt, mode, phase, jumpP) {
        if (ninja) {
            if (mode === "run") ninja.run(phase);
            else if (mode === "jump") ninja.jump(jumpP);
            else if (mode === "float") ninja.float(t);
            else ninja.show(0); // debout, immobile
        }
        if (mixer) {
            var next = actions[mode] || actions.idle || current;
            if (next && next !== current) {
                next.reset().fadeIn(0.15).play();
                if (current) current.fadeOut(0.15);
                current = next;
            }
            unpose();
            mixer.update(dt);
            if (mode === "float") floatPose(t);
        }
        moveCape(t);
    }
    return {
        hero: hero, build: build, tick: tick, moveCape: moveCape,
        key: function () { return stateKey; },
        reset: function () { stateKey = ""; },
        anim: function (dt) { if (mixer) mixer.update(dt); if (ninja) ninja.show(dt); },
        hasCape: function () { return !!capeMesh; },
        dispose: function () { token++; clearHero(); }
    };
    }

    function read() {
        return {
            skin: localStorage.getItem("neonEquippedSkin") || "default",
            cape: localStorage.getItem("neonEquippedCape") || "",
            acc: localStorage.getItem("neonEquippedAccessory") || ""
        };
    }

    var rig = makeRig(read), hero = rig.hero;
    scene.add(hero);
    window.NeonAvatar = {
        hero: hero,
        read: read,
        tick: rig.tick,
        create: makeRig,
        release: function () {
            hero.position.set(0, 0, 0); hero.rotation.set(0, 0, 0); hero.scale.setScalar(1);
            scene.add(hero);
            rig.reset(); // reconstruit le perso du lobby
        }
    };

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

    // Écran de fin : on zoome pour que le skin soit plus grand
    function zoomFin() {
        var zoom = window.nrEndScreen ? 1.4 : 1;
        if (camera.zoom !== zoom) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
    }

    function menuVisible() {
        return window.nrEndScreen || (!menu.classList.contains("hidden") && menu.style.display !== "none");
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
            neonBadgeIcon(s, d);
            s.style.background = d.color || "#8a5cff";
            s.title = d.name;
            n.appendChild(s);
        });
    }

    function animate() {
        requestAnimationFrame(animate);
        if (!menuVisible()) { clock.getDelta(); return; }
        resize();
        zoomFin();
        var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
        rig.anim(dt);
        if (!dragging) yaw += (0 - yaw) * Math.min(1, dt * 2.5);
        hero.rotation.y = yaw + Math.sin(t * 0.6) * 0.25;
        ring.rotation.z = t * 0.5;
        rig.moveCape(t);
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
        if (menuVisible() && rig.key() !== st.skin + "|" + st.cape + "|" + st.acc) rig.build();
    }, 500);

    rig.build();
    updateLabels();
    animate();
})();
