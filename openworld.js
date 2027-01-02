/* openworld.js — balade libre en 3D avec le skin, la cape et la traînée équipés */
(function () {
    "use strict";
    var SIZE = 0.72, SPEED = 6, R = 0.35, STEP = 0.8, CELL = 3;
    // map Japon : BASE = point de départ (unités du modèle), placé au centre du monde
    var MAP_SCALE = 1.4, BASE = { x: 10.5, z: 6 }, SEA = -1.5;
    var SPAWN = { x: 0, z: 0 }, AREA = { x0: -32, x1: 35, z0: -47, z1: 41 };
    var menu = document.getElementById("menu");
    var ui, renderer, scene, camera, map, grid = {}, open = false, loading = false;
    var pos = new THREE.Vector3(), vy = 0, ground = true, yaw = 0, pitch = 0.3, dist = 6, face = 0, phase = 0;
    var tris, tri = new THREE.Triangle(), keys = {}, stick = { x: 0, y: 0 }, ghosts = [], ghostT = 0, clock = new THREE.Clock();
    var ray = new THREE.Ray(), hit = new THREE.Vector3(), nrm = new THREE.Vector3();

    // pétales de cerisier qui tombent autour du joueur
    var petals;
    function decorate() {
        var pts = new Float32Array(600 * 3);
        for (var n = 0; n < pts.length; n += 3) {
            pts[n] = Math.random() * 40 - 20; pts[n + 1] = Math.random() * 16; pts[n + 2] = Math.random() * 40 - 20;
        }
        var geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
        petals = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xb98ab4, size: 0.13 }));
        petals.frustumCulled = false; scene.add(petals);
    }
    function fall(dt, t) {
        if (!petals) return;
        var p = petals.geometry.attributes.position, a = p.array;
        for (var i = 0; i < a.length; i += 3) {
            a[i] += (0.5 + Math.sin(t + i) * 0.7) * dt; a[i + 1] -= (0.6 + (i % 5) * 0.12) * dt;
            if (a[i + 1] < 0) a[i + 1] += 16;
            if (a[i] > 20) a[i] -= 40;
        }
        p.needsUpdate = true;
        petals.position.set(pos.x, pos.y - 1, pos.z);
    }

    // ----- graphismes : ciel, brume, ombres, eau animée -----
    var HORIZON = 0x1b2350, sky, sun, waterTime = { value: 0 }, SUN = new THREE.Vector3(18, 26, 14), slow = 0, seen = 0, lantern;
    function potato() { return document.body.classList.contains("potato"); }
    function setQuality() {
        renderer.setPixelRatio(potato() ? 0.8 : Math.min(window.devicePixelRatio || 1, 1.75));
        sun.castShadow = !potato();
        slow = seen = 0;
    }
    function makeSky() {
        sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.ShaderMaterial({
            side: THREE.BackSide, depthWrite: false, fog: false,
            uniforms: { horizon: { value: new THREE.Color(HORIZON) }, top: { value: new THREE.Color(0x050818) }, moonDir: { value: new THREE.Vector3(-0.25, 0.3, -1).normalize() }, sunDir: { value: SUN.clone().normalize() }, time: waterTime },
            vertexShader: "varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
            fragmentShader: "uniform vec3 horizon, top, moonDir; uniform float time; varying vec3 d;" +
                "float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }" +
                "float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);" +
                " return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }" +
                "void main() { vec3 v = normalize(d); float y = max(v.y, 0.0);" +
                " vec3 c = mix(horizon, top, pow(y, 0.55));" +
                " vec2 p = v.xz / (y + 0.18) * 1.6 + time * 0.012;" +
                " float cloud = n(p) * 0.55 + n(p * 2.3) * 0.3 + n(p * 5.1) * 0.15;" +
                " vec3 q = v * 160.0; float e = h(floor(q.xy) + floor(q.z) * 17.0);" +
                " c += vec3(step(0.992, e)) * (1.0 - smoothstep(0.1, 0.45, length(fract(q) - 0.5))) * smoothstep(0.03, 0.2, y) * (0.75 + 0.25 * sin(time * 3.0 + e * 900.0));" +
                " c = mix(c, vec3(0.13, 0.15, 0.3), smoothstep(0.52, 0.8, cloud) * smoothstep(0.03, 0.25, y));" +
                " float s = max(dot(v, moonDir), 0.0); c = mix(c, vec3(0.96, 0.95, 0.86), smoothstep(0.9990, 0.9993, s)); c += vec3(0.45, 0.55, 0.9) * pow(s, 80.0) * 0.35;" +
                " gl_FragColor = vec4(c, 1.0); }"
        }));
        sky.frustumCulled = false; scene.add(sky);
        scene.fog = new THREE.Fog(HORIZON, 60, 340);
    }
    // l'eau partage son matériau avec les cerisiers : on la reconnaît à sa couleur turquoise
    function animateWater(m) {
        m.onBeforeCompile = function (sh) {
            sh.uniforms.uTime = waterTime;
            sh.vertexShader = "varying vec3 vW;\n" + sh.vertexShader.replace("#include <begin_vertex>",
                "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;");
            sh.fragmentShader = "uniform float uTime; varying vec3 vW;\n" + sh.fragmentShader.replace("#include <map_fragment>",
                "#include <map_fragment>\n" +
                "if (diffuseColor.g > diffuseColor.r * 1.6) {\n" +
                "  float a = sin(vW.x * 1.3 + uTime * 1.4 + sin(vW.z * 0.7 + uTime)), b = sin(vW.z * 1.7 - uTime * 1.1 + sin(vW.x * 0.9));\n" +
                "  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.22, 0.42), 0.45 + 0.18 * a * b);\n" +
                "  diffuseColor.rgb += vec3(0.55, 0.75, 0.85) * smoothstep(0.75, 0.98, a * b);\n" +
                "}");
        };
        m.needsUpdate = true;
    }
    function beautify(root) {
        root.traverse(function (o) {
            if (!o.isMesh) return;
            var m = o.material, nom = m.name || "";
            // repères et effets du jeu d'origine qu'on n'affiche pas
            if (/additive|caust|LOD_Low|dir_light|Particle|modificate|^stop0|^Dummy002$/i.test(nom)) { o.visible = false; return; }
            o.receiveShadow = true; o.castShadow = !/ocean/i.test(nom);
            m.metalness = 0; m.roughness = 1;
            if (m.map) m.map.anisotropy = renderer.capabilities.getMaxAnisotropy(); // textures nettes au loin
            if (/ocean/i.test(nom)) m.color.set(0x2c4a80); // mer de nuit
            else if (m.transparent && !/glass/i.test(nom)) { m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; } // feuillages propres
        });
    }
    function shadows(o) { o.traverse(function (n) { if (n.isMesh) n.castShadow = true; }); }
    function graphics(dt) {
        waterTime.value += dt;
        sky.position.copy(camera.position);
        lantern.position.set(pos.x, pos.y + 2.2, pos.z);
        // le soleil suit le joueur : les ombres restent précises autour de lui
        sun.position.copy(pos).add(SUN); sun.target.position.copy(pos); sun.target.updateMatrixWorld();
        shadows(NeonAvatar.hero);
        Object.keys(peers).forEach(function (id) { shadows(peers[id].rig.hero); });
        if (myBoard) shadows(myBoard.children[0]);
        // PC trop juste : on coupe les ombres après quelques secondes sous ~28 images/s
        if (sun.castShadow && seen < 8) { seen += dt; slow += dt > 0.036 ? dt : -dt; if (seen > 4 && slow > 2) sun.castShadow = false; }
    }

    // ----- podium du N°1 mondial aux trophées : son perso, son combo, son rang -----
    var podium = null, podiumAsk = 0;
    // premier endroit plat et dégagé devant le point de départ
    function spotPodium() {
        var y0 = floorAt(SPAWN.x, SPAWN.z, 8);
        var essais = [[2.6, -4.3], [4, -3], [1, -5], [4.5, -5.5], [5, 0], [-4, -3], [0, 5], [-5, 0]];
        for (var i = 0; i < essais.length; i++) {
            var x = essais[i][0], z = essais[i][1], y = floorAt(x, z, y0 + 2);
            var plat = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(function (d) { return Math.abs(floorAt(x + d[0], z + d[1], y0 + 2) - y) < 0.3; });
            if (plat && Math.abs(y - y0) < 1.5) return new THREE.Vector3(x, y, z);
        }
        return new THREE.Vector3(2.6, y0, -4.3);
    }
    function removePodium() {
        podiumAsk++;
        if (!podium) return;
        scene.remove(podium.group);
        podium.rigs.forEach(function (rig) { rig.hero.parent.remove(rig.hero); rig.dispose(); });
        podium.group.traverse(function (o) {
            if (!o.material) return;
            if (o.geometry && !o.isSprite) o.geometry.dispose();
            if (o.material.map) o.material.map.dispose();
            o.material.dispose();
        });
        podium = null;
    }
    async function loadPodium() {
        removePodium();
        if (typeof supabaseClient === "undefined" || !supabaseClient) return;
        var ask = podiumAsk;
        try {
            var res = await supabaseClient.rpc("neon_leaderboard", { p_mode: "nocoin" });
            var tops = (res.data || []).slice(0, 3);
            if (!tops.length) return;
            var looks = await Promise.all(tops.map(function (p) {
                return supabaseClient.from("neon_looks").select("skin, cape, accessory").eq("pseudo", p.pseudo).maybeSingle();
            }));
            if (ask !== podiumAsk || !open) return;
            makePodium(tops, looks.map(function (r) {
                var l = r.data || {};
                var skin = ["jake", "kareem", "ninja", "tricky", "squelette", "skull"].indexOf(l.skin) >= 0 ? l.skin : "jake"; // jamais les anciens modèles
                return { skin: skin, cape: l.cape || "", acc: l.accessory || "" };
            }));
        } catch (e) { console.error(e); }
    }
    // or au milieu, argent à gauche, bronze à droite
    var PLACES = [
        { x: 0, h: 0.4, couleur: 0xd9a521, lueur: 0x3a2800, medaille: "🥇" },
        { x: -2.5, h: 0.25, couleur: 0xc3ccd8, lueur: 0x252a33, medaille: "🥈" },
        { x: 2.5, h: 0.12, couleur: 0xc0713a, lueur: 0x341708, medaille: "🥉" }
    ];
    function makePodium(tops, styles) {
        var group = new THREE.Group(), rigs = [];
        group.position.copy(spotPodium());
        group.rotation.y = Math.atan2(SPAWN.x - group.position.x, SPAWN.z - group.position.z); // face au départ
        group.updateMatrixWorld(true);
        tops.forEach(function (top, i) {
            var place = PLACES[i], marche = new THREE.Group(), rank = window.neonRankDe(top.total, top.total_games);
            marche.position.x = place.x;
            var w = group.localToWorld(new THREE.Vector3(place.x, 0, 0)), sol = floorAt(w.x, w.z, group.position.y + 1.5);
            if (isFinite(sol) && Math.abs(sol - group.position.y) < 1.5) marche.position.y = sol - group.position.y;
            function disque(r1, r2, h, y, color, glow) {
                var m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 40), new THREE.MeshStandardMaterial({ color: color, emissive: glow, roughness: 0.6 }));
                m.position.y = y; m.castShadow = m.receiveShadow = true; marche.add(m);
            }
            disque(1, 1.1, 0.35, 0.175, 0x2b2f6b, 0x080a20);
            disque(0.68, 0.74, place.h, 0.35 + place.h / 2, place.couleur, place.lueur);
            var rig = NeonAvatar.create(function () { return styles[i]; }), haut = 0.35 + place.h;
            rig.build();
            rig.hero.position.y = haut; rig.hero.scale.setScalar(SIZE * 1.15);
            marche.add(rig.hero); rigs.push(rig);
            var nom = label(place.medaille + " N°" + (i + 1) + "  " + String(top.pseudo).slice(0, 16), rank.n);
            nom.position.y = haut + 2.3 * SIZE * 1.15 + 0.4; marche.add(nom);
            var info = label(rank.nom + " · " + top.trophies + " 🏆");
            info.position.y = nom.position.y - 0.33; info.scale.multiplyScalar(0.75); marche.add(info);
            group.add(marche);
        });
        scene.add(group);
        group.updateMatrixWorld(true);
        podium = { group: group, rigs: rigs, marches: group.children.map(function (m) { return m.getWorldPosition(new THREE.Vector3()); }) };
    }

    // charge la map (compressée en Draco pour rester légère)
    function loadMap(info, help, fini) {
        function fail(e) { loading = false; info.textContent = "Impossible de charger la map."; console.error(e); if (fini) fini(); }
        function load() {
            var draco = new THREE.DRACOLoader().setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/");
            new THREE.GLTFLoader().setDRACOLoader(draco).load("openworld.glb", function (g) {
                map = g.scene; map.scale.setScalar(MAP_SCALE); map.position.set(-BASE.x * MAP_SCALE, 8.25 * MAP_SCALE, -BASE.z * MAP_SCALE);
                scene.add(map); map.updateMatrixWorld(true); index(map); beautify(map);
                draco.dispose();
                info.innerHTML = help; respawn();
                if (open) loadPodium();
                if (fini) fini();
            }, undefined, fail);
        }
        if (THREE.DRACOLoader) return load();
        var sc = document.createElement("script");
        sc.src = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js";
        sc.onload = load; sc.onerror = fail; document.head.appendChild(sc);
    }

    // ----- overboard : on flotte au-dessus du sol et on va plus vite -----
    var BOARD_SPEED = 11, HOVER = 0.45, STANCE = 1.2, riding = false, lift = 0, boardModel = null, myBoard = null;
    function loadBoard() {
        new THREE.GLTFLoader().load("desert-board.glb", function (g) {
            var m = g.scene, k = 0.22;
            m.scale.setScalar(k);
            m.position.set(0.2 * k, -0.17 * k, 0); // le milieu du pont juste sous les pieds
            var turn = new THREE.Group(); turn.rotation.y = -Math.PI / 2; turn.add(m); // le nez vers l'avant
            boardModel = new THREE.Group(); boardModel.add(turn);
        }, undefined, function (e) { console.error(e); });
    }
    function newBoard() {
        var group = boardModel.clone();
        var glow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.45, depthWrite: false }));
        glow.scale.set(0.8, 1, 1.7); glow.position.y = -0.3; group.add(glow);
        scene.add(group);
        return group;
    }
    function placeBoard(board, hero, t, ground) {
        board.position.copy(hero.position);
        board.children[board.children.length - 1].position.y = ground + 0.03 - hero.position.y; // la lueur reste au sol
        board.rotation.set(Math.sin(t * 2.3) * 0.04, hero.rotation.y - STANCE, Math.sin(t * 3.1) * 0.05, "YXZ");
    }
    function toggleBoard() {
        if (!open || !map || !boardModel) return;
        riding = !riding;
        if (!myBoard) myBoard = newBoard();
        myBoard.visible = riding;
        ui.querySelector("[data-board]").style.background = riding ? "#1a9fd0" : "#0004";
    }

    function size0() { renderer.setSize(1, 1, false); } // force le redimensionnement à l'image suivante
    function build() {
        ui = document.createElement("div");
        ui.style.cssText = "position:fixed;inset:0;z-index:9000;background:#1b2350;display:none;touch-action:none;user-select:none;font-family:'Lilita One',sans-serif;color:#fff";
        ui.innerHTML = '<canvas class="neon-etire" style="width:100%;height:100%;display:block"></canvas>' +
            '<button data-x style="position:absolute;top:14px;left:14px;padding:10px 18px;border:0;border-radius:99px;background:#c41f38;color:#fff;font:inherit;font-size:18px">← LOBBY</button>' +
            '<div style="position:absolute;top:16px;left:0;right:0;text-align:center;font-size:22px;text-shadow:0 2px 3px #000;pointer-events:none">⛩️ JAPON 🌙</div>' +
            '<div data-online style="position:absolute;top:62px;left:16px;text-shadow:0 2px 3px #000"></div>' +
            '<div data-info style="position:absolute;top:52px;right:16px;text-shadow:0 2px 3px #000;text-align:right"></div>' +
            '<div data-stick style="position:absolute;left:24px;bottom:24px;width:120px;height:120px;border-radius:50%;background:#0004;border:3px solid #fff8"></div>' +
            '<button data-jump style="position:absolute;right:24px;bottom:34px;width:88px;height:88px;border-radius:50%;border:3px solid #fff8;background:#0004;color:#fff;font:inherit;font-size:18px">SAUT</button>' +
            '<button data-board style="position:absolute;right:24px;bottom:134px;width:88px;height:88px;border-radius:50%;border:3px solid #fff8;background:#0004;color:#fff;font:inherit;font-size:17px">BOARD</button>' +
        document.body.appendChild(ui);
        var canvas = ui.querySelector("canvas");
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        renderer.outputEncoding = THREE.sRGBEncoding;
        scene = new THREE.Scene();
        scene.background = new THREE.Color(HORIZON);
        camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
        scene.add(new THREE.HemisphereLight(0x6c7fd0, 0x2a2038, 0.7));
        sun = new THREE.DirectionalLight(0x9fb4ff, 0.55); sun.position.copy(SUN); scene.add(sun); scene.add(sun.target);
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
        var sc = sun.shadow.camera; sc.left = sc.bottom = -28; sc.right = sc.top = 28; sc.near = 1; sc.far = 90;
        lantern = new THREE.PointLight(0xffb866, 0.9, 14, 2); scene.add(lantern); // lumière chaude autour du joueur
        makeSky();
        window.addEventListener("neon-settings", function () { setQuality(); size0(); });

        ui.querySelector("[data-x]").onclick = close;
        ui.querySelector("[data-jump]").addEventListener("pointerdown", jump);
        ui.querySelector("[data-board]").addEventListener("pointerdown", toggleBoard);
        loadBoard();
        var drag = null;
        canvas.addEventListener("pointerdown", function (e) { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
        canvas.addEventListener("pointermove", function (e) {
            if (!drag || drag.id !== e.pointerId) return;
            yaw -= (e.clientX - drag.x) * 0.006;
            pitch = Math.max(0.02, Math.min(1.2, pitch + (e.clientY - drag.y) * 0.005));
            drag.x = e.clientX; drag.y = e.clientY;
        });
        canvas.onpointerup = canvas.onpointercancel = function () { drag = null; };
        canvas.addEventListener("wheel", function (e) { e.preventDefault(); dist = Math.max(3, Math.min(14, dist + e.deltaY * 0.005)); }, { passive: false });

        var pad = ui.querySelector("[data-stick]");
        function move(e) {
            if (!pad.hasPointerCapture(e.pointerId)) return;
            var b = pad.getBoundingClientRect();
            var x = (e.clientX - b.left) / 60 - 1, y = (e.clientY - b.top) / 60 - 1, l = Math.max(1, Math.hypot(x, y));
            stick.x = x / l; stick.y = y / l;
        }
        pad.addEventListener("pointerdown", function (e) { pad.setPointerCapture(e.pointerId); move(e); });
        pad.addEventListener("pointermove", move);
        pad.onpointerup = pad.onpointercancel = function () { stick.x = stick.y = 0; };
    }

    // range les triangles de la map dans une grille pour des collisions rapides
    function index(root) {
        root.updateMatrixWorld(true);
        var meshes = [], total = 0, v = new THREE.Vector3();
        root.traverse(function (o) { if (o.isMesh && !/ocean|alpha|additive|caust|LOD_Low|dir_light|Particle|modificate|^stop0|^Dummy002$/i.test(o.material.name)) { meshes.push(o); total += (o.geometry.index || o.geometry.attributes.position).count / 3; } });
        tris = new Float32Array(total * 9);
        var at = 0;
        meshes.forEach(function (o) {
            var p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count;
            for (var i = 0; i < n; i += 3, at += 9) {
                for (var k = 0; k < 3; k++) v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld).toArray(tris, at + k * 3);
                if (Math.max(tris[at + 1], tris[at + 4], tris[at + 7]) < SEA) continue; // sous l'eau
                var x0 = Math.floor(Math.max(AREA.x0, Math.min(tris[at], tris[at + 3], tris[at + 6])) / CELL), x1 = Math.floor(Math.min(AREA.x1, Math.max(tris[at], tris[at + 3], tris[at + 6])) / CELL);
                var z0 = Math.floor(Math.max(AREA.z0, Math.min(tris[at + 2], tris[at + 5], tris[at + 8])) / CELL), z1 = Math.floor(Math.min(AREA.z1, Math.max(tris[at + 2], tris[at + 5], tris[at + 8])) / CELL);
                for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) (grid[x + "," + z] || (grid[x + "," + z] = [])).push(at);
            }
        });
    }
    function cell(x, z) { return grid[Math.floor(x / CELL) + "," + Math.floor(z / CELL)] || []; }
    // point d'impact du rayon sur le triangle rangé à l'indice "at" (résultat dans "hit")
    function meet(at) {
        tri.a.fromArray(tris, at); tri.b.fromArray(tris, at + 3); tri.c.fromArray(tris, at + 6);
        return ray.intersectTriangle(tri.a, tri.b, tri.c, false, hit);
    }
    // hauteur du sol sous (x, z), en partant de l'altitude "from"
    function floorAt(x, z, from) {
        var best = -Infinity;
        ray.origin.set(x, from, z); ray.direction.set(0, -1, 0);
        cell(x, z).forEach(function (at) { if (meet(at) && hit.y > best) best = hit.y; });
        return best;
    }
    // sol sous les pieds : on regarde aussi autour, pour ne pas tomber entre les planches des ponts
    function footing(x, z, from) {
        return Math.max(floorAt(x, z, from), floorAt(x + R, z, from), floorAt(x - R, z, from), floorAt(x, z + R, from), floorAt(x, z - R, from));
    }
    function blocked(dx, dz) {
        var len = Math.hypot(dx, dz), far = len + R;
        ray.direction.set(dx / len, 0, dz / len);
        return [STEP + 0.05, 1.2].some(function (h) {
            ray.origin.set(pos.x, pos.y + h, pos.z);
            return [cell(pos.x, pos.z), cell(pos.x + ray.direction.x * far, pos.z + ray.direction.z * far)].some(function (list) {
                return list.some(function (at) {
                    return meet(at) && hit.distanceTo(ray.origin) < far && Math.abs(tri.getNormal(nrm).y) < 0.6;
                });
            });
        });
    }
    function step(dx, dz) {
        if (!dx && !dz) return;
        var x = pos.x + dx, z = pos.z + dz;
        // on ne traverse pas les podiums (mais on peut toujours s'en éloigner)
        if (podium && podium.marches.some(function (p) {
            var d = Math.hypot(x - p.x, z - p.z);
            return d < 1.1 + R && d < Math.hypot(pos.x - p.x, pos.z - p.z);
        })) return;
        if (floorAt(x, z, pos.y + STEP) < SEA) return; // pas de marche dans la mer
        pos.x = x; pos.z = z;
    }
    function jump() { if (open && ground) { vy = 8; ground = false; } }
    function respawn() {
        pos.set(SPAWN.x, floorAt(SPAWN.x, SPAWN.z, 8), SPAWN.z);
        if (!isFinite(pos.y)) pos.y = 0;
        vy = 0; ground = true; yaw = -0.55; pitch = 0.3; face = Math.PI + yaw; // face à la route
    }

    // EN LIGNE : tous les joueurs qui ouvrent l'open world sont dans le même salon
    var mine = null; // mon étiquette : pseudo + logo du rang
    var peers = {}, channel = null, myId = "", sendT = 0, online = false;

    function me() {
        var st = NeonAvatar.read();
        return {
            pseudo: localStorage.getItem("neonPlayerPseudo") || localStorage.getItem("neonPseudo") || localStorage.getItem("playerPseudo") || "Runner",
            rank: window.neonRank ? window.neonRank().n : null,
            skin: st.skin, cape: st.cape, acc: st.acc, trail: localStorage.getItem("neonEquippedTrail") || ""
        };
    }
    // étiquette au-dessus de la tête : pseudo puis logo du rang (rank-0.webp à rank-8.webp)
    function label(text, rank) {
        var c = document.createElement("canvas"); c.width = 768; c.height = 96;
        var x = c.getContext("2d"), logo = Number.isInteger(rank) && rank >= 0 && rank <= 8;
        x.font = "52px 'Lilita One', Arial"; x.textAlign = "left"; x.textBaseline = "middle";
        var large = Math.min(x.measureText(text).width, 640), side = logo ? 88 : 0;
        var debut = (768 - large - (logo ? side + 12 : 0)) / 2;
        x.lineWidth = 10; x.strokeStyle = "#000"; x.strokeText(text, debut, 48, large); x.fillStyle = "#fff"; x.fillText(text, debut, 48, large);
        var map = new THREE.CanvasTexture(c);
        if (logo) {
            var img = new Image();
            img.onload = function () { x.drawImage(img, debut + large + 12, 4, side, side); map.needsUpdate = true; };
            img.src = "rank-" + rank + ".webp?v=s2b";
        }
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: map, depthTest: false }));
        sp.scale.set(2.7, 0.34, 1);
        return sp;
    }
    function addPeer(id, info) {
        if (peers[id] || Object.keys(peers).length >= 7) return;
        var str = function (v) { return typeof v === "string" ? v.slice(0, 30) : ""; };
        var st = { skin: str(info.skin), cape: str(info.cape), acc: str(info.acc) };
        var rig = NeonAvatar.create(function () { return st; });
        rig.build();
        var p = peers[id] = { rig: rig, name: label(str(info.pseudo).slice(0, 16) || "Runner", info.rank), trail: str(info.trail), to: null, mode: "idle", phase: 0, jump: 0 };
        rig.hero.visible = p.name.visible = false; // jusqu'à sa première position
        scene.add(rig.hero); scene.add(p.name);
    }
    function removePeer(id) {
        var p = peers[id]; if (!p) return;
        scene.remove(p.rig.hero); scene.remove(p.name);
        p.name.material.map.dispose(); p.name.material.dispose();
        if (p.board) scene.remove(p.board);
        p.rig.dispose(); delete peers[id];
    }
    function connect() {
        if (typeof supabaseClient === "undefined" || !supabaseClient) return;
        myId = Math.random().toString(36).slice(2, 10);
        var ch = channel = supabaseClient.channel("neon-openworld-nassau", { config: { presence: { key: myId } } });
        ch.on("presence", { event: "sync" }, function () {
            if (ch !== channel) return;
            var state = ch.presenceState();
            Object.keys(peers).forEach(function (id) { if (!state[id]) removePeer(id); });
            Object.keys(state).forEach(function (id) { if (id !== myId) addPeer(id, state[id][0]); });
        });
        ch.on("broadcast", { event: "pos" }, function (msg) {
            var d = msg.payload, p = d && peers[d.id];
            if (ch !== channel || !p || ![d.x, d.y, d.z, d.f, d.ph, d.j].every(Number.isFinite)) return;
            if (!p.to) { p.rig.hero.position.set(d.x, d.y, d.z); p.rig.hero.visible = p.name.visible = true; }
            p.to = new THREE.Vector3(d.x, d.y, d.z);
            p.riding = d.b === true; p.face = d.f + (p.riding ? STANCE : 0); p.mode = d.m === "run" || d.m === "jump" || d.m === "float" ? d.m : "idle"; p.phase = d.ph; p.jump = d.j;
        });
        ch.subscribe(function (status) {
            if (ch !== channel) return;
            online = status === "SUBSCRIBED";
            if (online) ch.track(me());
        });
    }
    function disconnect() {
        Object.keys(peers).forEach(removePeer);
        if (channel) supabaseClient.removeChannel(channel);
        channel = null; online = false;
    }
    function sync(t, dt, mode, jumpP) {
        ui.querySelector("[data-online]").textContent = online ? "🟢 " + (Object.keys(peers).length + 1) + " en ligne" : "🔴 Connexion...";
        // ma position, environ 10 fois par seconde
        if (online && (sendT -= dt) <= 0) {
            sendT = 0.1;
            channel.send({ type: "broadcast", event: "pos", payload: { id: myId, x: pos.x, y: pos.y, z: pos.z, f: face, m: mode, ph: phase, j: jumpP, b: riding } });
        }
        Object.keys(peers).forEach(function (id) {
            var p = peers[id], hero = p.rig.hero;
            if (!p.to) return;
            hero.position.y -= p.off || 0; // on interpole la position au sol
            hero.position.lerp(p.to, Math.min(1, dt * 12));
            hero.rotation.y += Math.atan2(Math.sin(p.face - hero.rotation.y), Math.cos(p.face - hero.rotation.y)) * Math.min(1, dt * 14);
            hero.scale.setScalar(SIZE);
            if (p.mode === "run") p.phase += dt * 14;
            p.rig.tick(t, dt, p.mode, p.phase, p.jump);
            p.name.position.copy(hero.position); p.name.position.y += 2 * SIZE + 0.25;
            if (p.riding && boardModel && !p.board) p.board = newBoard();
            var floor = hero.position.y;
            p.off = p.riding ? HOVER + Math.sin(t * 2.4) * 0.13 : 0;
            hero.position.y += p.off;
            if (p.board) { p.board.visible = p.riding; placeBoard(p.board, hero, t, floor); }
            trail(p, hero, p.trail, dt, (p.mode !== "idle" && p.mode !== "float") || (p.riding && hero.position.distanceTo(p.to) > 0.2));
        });
    }

    function clearGhost(g) {
        scene.remove(g.group);
        g.group.children.forEach(function (m) { m.geometry.dispose(); });
        g.material.dispose();
    }
    function fade(dt) {
        for (var i = ghosts.length - 1; i >= 0; i--) {
            var g = ghosts[i]; g.life -= dt; g.material.opacity = Math.max(0, g.life * 0.7);
            if (g.life <= 0) { clearGhost(g); ghosts.splice(i, 1); }
        }
    }
    function trail(who, hero, id, dt, moving) {
        if (!id || !moving || (who.ghostT = (who.ghostT || 0) - dt) > 0) return;
        who.ghostT = 0.1;
        var mat = new THREE.MeshBasicMaterial({ color: 0x35dcff, transparent: true, depthWrite: false });
        if (id === "echo_arc") mat.color.setHSL(performance.now() / 1500 % 1, 1, 0.6);
        var group = new THREE.Group(), v = new THREE.Vector3();
        hero.updateMatrixWorld(true);
        hero.traverseVisible(function (o) {
            if (!o.isMesh) return;
            var src = o.geometry.attributes.position, out = new Float32Array(src.count * 3);
            for (var i = 0; i < src.count; i++) {
                if (o.isSkinnedMesh) o.boneTransform(i, v); else v.fromBufferAttribute(src, i);
                v.applyMatrix4(o.matrixWorld).toArray(out, i * 3);
            }
            var geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.BufferAttribute(out, 3));
            if (o.geometry.index) geo.setIndex(o.geometry.index.clone());
            var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; group.add(m);
        });
        scene.add(group); ghosts.push({ group: group, material: mat, life: 0.5 });
    }

    function frame() {
        if (!open) return;
        requestAnimationFrame(frame);
        var dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
        var w = ui.clientWidth, h = ui.clientHeight, size = renderer.getSize(new THREE.Vector2());
        if (size.x !== w || size.y !== h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
        if (!map) { renderer.render(scene, camera); return; }

        // ZQSD (positions physiques, donc WASD aussi), flèches ou joystick
        var ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
        var iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y;
        var power = Math.min(1, Math.hypot(ix, iz)), moving = power > 0.15;
        if (moving) {
            var a = Math.atan2(ix, iz) + yaw, d = (riding ? BOARD_SPEED : SPEED) * power * dt;
            step(Math.sin(a) * d, 0); step(0, Math.cos(a) * d);
            face += Math.atan2(Math.sin(a - face), Math.cos(a - face)) * Math.min(1, dt * 14);
            phase += dt * 14;
        }
        lift += ((riding ? HOVER : 0) - lift) * Math.min(1, dt * 8);
        vy -= 22 * dt;
        var floor = footing(pos.x, pos.z, pos.y + STEP);
        pos.y += vy * dt;
        if (pos.y <= floor || (ground && vy < 0 && pos.y - floor < STEP)) { pos.y = floor; vy = 0; ground = true; }
        else ground = false;
        if (pos.y < -20) respawn();

        var hero = NeonAvatar.hero;
        hero.position.copy(pos); hero.position.y += lift + (riding ? Math.sin(t * 2.4) * 0.13 : 0);
        hero.rotation.y = face + (riding ? STANCE : 0); hero.scale.setScalar(SIZE); // de profil sur la planche
        if (riding) placeBoard(myBoard, hero, t, pos.y);
        if (mine) { mine.position.copy(hero.position); mine.position.y += 2 * SIZE + 0.25; }
        var mode = !ground ? "jump" : riding ? "float" : moving ? "run" : "idle", jumpP = Math.max(0, Math.min(1, (8 - vy) / 16));
        NeonAvatar.tick(t, dt, mode, phase, jumpP);
        fade(dt);
        trail(pos, hero, localStorage.getItem("neonEquippedTrail") || "", dt, moving);
        sync(t, dt, mode, jumpP);
        if (podium) podium.rigs.forEach(function (rig) { rig.tick(t, dt, "idle", 0, 0); shadows(rig.hero); });
        fall(dt, t);
        graphics(dt);

        // caméra derrière le joueur, rapprochée si un mur la gêne
        var target = new THREE.Vector3(pos.x, pos.y + 1.2, pos.z);
        var dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
        var free = dist;
        ray.origin.copy(target); ray.direction.copy(dir);
        for (var s = 0; s <= dist; s += CELL / 2) cell(target.x + dir.x * s, target.z + dir.z * s).forEach(function (at) {
            if (meet(at)) free = Math.min(free, Math.max(1.2, hit.distanceTo(target) - 0.3));
        });
        camera.position.copy(target).addScaledVector(dir, free);
        camera.lookAt(target);
        renderer.render(scene, camera);
    }

    var HELP = "ZQSD / flèches : bouger · Espace : sauter · F : overboard<br>Glisser : caméra · Molette : zoom";

    // chargé pendant l'écran de chargement : la map est prête avant d'entrer dans l'open world
    function precharger() {
        if (!window.THREE || !THREE.GLTFLoader) return;
        if (!ui) build();
        if (map || loading) return;
        loading = true;
        setQuality();
        var suivi = THREE.DefaultLoadingManager;
        suivi.itemStart("open-world"); // la barre attend la fin de la map
        loadMap(ui.querySelector("[data-info]"), HELP, function () {
            if (map && !open) {
                // un premier dessin caché envoie la map à la carte graphique
                try {
                    var caches = [];
                    scene.traverse(function (o) { if (o.frustumCulled) { o.frustumCulled = false; caches.push(o); } });
                    renderer.render(scene, camera);
                    caches.forEach(function (o) { o.frustumCulled = true; });
                } catch (e) { console.error(e); }
            }
            suivi.itemEnd("open-world");
        });
    }

    function start() {
        if (open || !window.NeonAvatar) return;
        if (!ui) build();
        open = true; setQuality(); size0(); keys = {}; stick.x = stick.y = 0;
        menu.classList.add("hidden"); ui.style.display = "block";
        scene.add(NeonAvatar.hero);
        var moi = me();
        mine = label(moi.pseudo.slice(0, 16), moi.rank);
        scene.add(mine);
        var info = ui.querySelector("[data-info]");
        info.innerHTML = map ? HELP : "Chargement de la map...";
        if (map) { respawn(); loadPodium(); }
        else if (!loading) {
            loading = true;
            loadMap(info, HELP);
        }
        connect(); clock.getDelta(); frame();
    }
    function close() {
        open = false;
        disconnect();
        removePodium();
        if (mine) { scene.remove(mine); mine.material.map.dispose(); mine.material.dispose(); mine = null; }
        ghosts.forEach(clearGhost); ghosts = [];
        NeonAvatar.release();
        ui.style.display = "none"; menu.classList.remove("hidden");
    }
    // les touches ne doivent pas atteindre le jeu pendant la balade
    window.addEventListener("keydown", function (e) {
        if (!open) return;
        e.preventDefault(); e.stopImmediatePropagation();
        keys[e.code] = true;
        if (e.code === "Space") jump();
        if (e.code === "KeyF" && !e.repeat) toggleBoard();
        if (e.code === "Escape") close();
    }, true);
    window.addEventListener("keyup", function (e) { keys[e.code] = false; }, true);
    window.addEventListener("blur", function () { keys = {}; });
    window.openOpenWorld = start;
    window.prechargerOpenWorld = precharger;
})();
