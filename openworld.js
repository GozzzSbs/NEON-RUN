/* openworld.js — balade libre en 3D avec le skin, la cape et la traînée équipés */
(function () {
    "use strict";
    var SIZE = 0.72, SPEED = 6, R = 0.35, STEP = 0.8, CELL = 2;
    var MAP_SCALE = 0.35, SPAWN = { x: 0, z: 35 }, AREA = { x0: -65, x1: 65, z0: -68, z1: 92 };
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
        petals = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffb3cf, size: 0.13 }));
        petals.frustumCulled = false; scene.add(petals);
    }
    function fall(dt, t) {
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
    var HORIZON = 0xd6ecf7, sky, sun, waterTime = { value: 0 }, SUN = new THREE.Vector3(18, 26, 14), slow = 0, seen = 0;
    function potato() { return document.body.classList.contains("potato"); }
    function setQuality() {
        renderer.setPixelRatio(potato() ? 0.8 : Math.min(window.devicePixelRatio || 1, 1.75));
        sun.castShadow = !potato();
        slow = seen = 0;
    }
    function makeSky() {
        sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.ShaderMaterial({
            side: THREE.BackSide, depthWrite: false, fog: false,
            uniforms: { horizon: { value: new THREE.Color(HORIZON) }, top: { value: new THREE.Color(0x3f8fe0) }, sunDir: { value: SUN.clone().normalize() }, time: waterTime },
            vertexShader: "varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
            fragmentShader: "uniform vec3 horizon, top, sunDir; uniform float time; varying vec3 d;" +
                "float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }" +
                "float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);" +
                " return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }" +
                "void main() { vec3 v = normalize(d); float y = max(v.y, 0.0);" +
                " vec3 c = mix(horizon, top, pow(y, 0.55));" +
                " vec2 p = v.xz / (y + 0.18) * 1.6 + time * 0.012;" +
                " float cloud = n(p) * 0.55 + n(p * 2.3) * 0.3 + n(p * 5.1) * 0.15;" +
                " c = mix(c, vec3(1.0), smoothstep(0.52, 0.8, cloud) * smoothstep(0.03, 0.25, y));" +
                " float s = max(dot(v, sunDir), 0.0); c += vec3(1.0, 0.85, 0.55) * (pow(s, 900.0) + pow(s, 12.0) * 0.18);" +
                " gl_FragColor = vec4(c, 1.0); }"
        }));
        sky.frustumCulled = false; scene.add(sky);
        scene.fog = new THREE.Fog(HORIZON, 45, 260);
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
            o.castShadow = o.receiveShadow = true;
            var m = o.material;
            m.metalness = 0; m.roughness = 1; // sans ça certaines surfaces sortent très sombres
            if (m.map) m.map.anisotropy = renderer.capabilities.getMaxAnisotropy(); // textures nettes au loin
            if (m.name === "lambert12SG") animateWater(m);
            else if (m.name === "lambert7SG") { m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; } // feuillages propres
        });
    }
    function shadows(o) { o.traverse(function (n) { if (n.isMesh) n.castShadow = true; }); }
    function graphics(dt) {
        waterTime.value += dt;
        sky.position.copy(camera.position);
        // le soleil suit le joueur : les ombres restent précises autour de lui
        sun.position.copy(pos).add(SUN); sun.target.position.copy(pos); sun.target.updateMatrixWorld();
        shadows(NeonAvatar.hero);
        Object.keys(peers).forEach(function (id) { shadows(peers[id].rig.hero); });
        if (myBoard) shadows(myBoard.children[0]);
        // PC trop juste : on coupe les ombres après quelques secondes sous ~28 images/s
        if (sun.castShadow && seen < 8) { seen += dt; slow += dt > 0.036 ? dt : -dt; if (seen > 4 && slow > 2) sun.castShadow = false; }
    }

    // charge la map (compressée en Draco pour rester légère)
    function loadMap(info, help) {
        function fail(e) { loading = false; info.textContent = "Impossible de charger la map."; console.error(e); }
        function load() {
            var draco = new THREE.DRACOLoader().setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/gltf/");
            new THREE.GLTFLoader().setDRACOLoader(draco).load("japon.glb", function (g) {
                map = g.scene; map.scale.setScalar(MAP_SCALE); scene.add(map); index(map); beautify(map); decorate();
                draco.dispose();
                info.innerHTML = help; respawn();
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
        new THREE.GLTFLoader().load("overboard.glb", function (g) {
            var m = g.scene, box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
            var k = 1.7 / size.z; // 1,7 de long
            var fit = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.max.y, -c.z)); // le dessus sous les pieds
            boardModel = skinBoard(m, fit, size.x * k / 2);
        }, undefined, function (e) { console.error(e); });
    }
    // habillage NEON RUN : dessus bleu nuit, bords cyan, dessous orange + le nom sur la planche
    function skinBoard(model, fit, half) {
        var group = new THREE.Group(), parts = [];
        var mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
        mat.onBeforeCompile = function (sh) {
            sh.vertexShader = "varying vec3 vP; varying vec3 vN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position; vN = normal;");
            sh.fragmentShader = "varying vec3 vP; varying vec3 vN;\n" + sh.fragmentShader.replace("#include <map_fragment>",
                "float rim = max(step(" + (half * 0.74).toFixed(3) + ", abs(vP.x)), step(0.74, abs(vP.z)));\n" +
                "vec3 deck = vN.y < -0.4 ? vec3(1.0, 0.33, 0.0) : vec3(0.006, 0.012, 0.045);\n" +
                "diffuseColor.rgb = mix(deck, vec3(0.0, 0.82, 1.0), rim);")
                .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance = diffuseColor.rgb * rim * 0.7;");
        };
        model.updateMatrixWorld(true);
        model.traverse(function (o) {
            if (!o.isMesh) return;
            var geo = o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(fit);
            var part = new THREE.Mesh(geo, mat); parts.push(part); group.add(part);
        });

        // "NEON" et "RUN" aux deux bouts, pour que les pieds ne les cachent pas
        var c = document.createElement("canvas"); c.width = 1024; c.height = 272;
        var x = c.getContext("2d"), t = new THREE.CanvasTexture(c);
        t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
        function draw() {
            x.clearRect(0, 0, 1024, 272);
            x.font = "italic 130px 'Lilita One', Arial Black, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
            x.lineJoin = "round"; x.lineWidth = 16; x.strokeStyle = "#000";
            [["NEON", 185, "#00eaff"], ["RUN", 839, "#ff9d00"]].forEach(function (w) {
                x.shadowBlur = 0; x.strokeText(w[0], w[1], 136, 330);
                x.shadowColor = x.fillStyle = w[2]; x.shadowBlur = 24; x.fillText(w[0], w[1], 136, 330);
            });
            t.needsUpdate = true;
        }
        draw();
        if (document.fonts) document.fonts.load("130px 'Lilita One'").then(draw, function () {});
        // la bande de texte épouse le relief du dessus de la planche
        var plane = new THREE.PlaneGeometry(1.5, half * 1.4, 48, 8).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
        var p = plane.attributes.position, down = new THREE.Raycaster(), dir = new THREE.Vector3(0, -1, 0);
        for (var i = 0; i < p.count; i++) {
            down.set(new THREE.Vector3(p.getX(i), 1, p.getZ(i)), dir);
            var h = down.intersectObjects(parts)[0];
            p.setY(i, (h ? h.point.y : -0.05) + 0.012);
        }
        group.add(new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })));
        return group;
    }
    function newBoard() {
        var group = boardModel.clone();
        var glow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x35dcff, transparent: true, opacity: 0.45, depthWrite: false }));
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
        ui.style.cssText = "position:fixed;inset:0;z-index:9000;background:#9fd4f5;display:none;touch-action:none;user-select:none;font-family:'Lilita One',sans-serif;color:#fff";
        ui.innerHTML = '<canvas style="width:100%;height:100%;display:block"></canvas>' +
            '<button data-x style="position:absolute;top:14px;left:14px;padding:10px 18px;border:0;border-radius:99px;background:#c41f38;color:#fff;font:inherit;font-size:18px">← LOBBY</button>' +
            '<div style="position:absolute;top:16px;left:0;right:0;text-align:center;font-size:22px;text-shadow:0 2px 3px #000;pointer-events:none">🌸 JAPON 🏯</div>' +
            '<div data-online style="position:absolute;top:62px;left:16px;text-shadow:0 2px 3px #000"></div>' +
            '<div data-info style="position:absolute;top:52px;right:16px;text-shadow:0 2px 3px #000;text-align:right"></div>' +
            '<div data-stick style="position:absolute;left:24px;bottom:24px;width:120px;height:120px;border-radius:50%;background:#0004;border:3px solid #fff8"></div>' +
            '<button data-jump style="position:absolute;right:24px;bottom:34px;width:88px;height:88px;border-radius:50%;border:3px solid #fff8;background:#0004;color:#fff;font:inherit;font-size:18px">SAUT</button>' +
            '<button data-board style="position:absolute;right:24px;bottom:134px;width:88px;height:88px;border-radius:50%;border:3px solid #fff8;background:#0004;color:#fff;font:inherit;font-size:17px">BOARD</button>' +
            '<small style="position:absolute;bottom:4px;left:0;right:0;text-align:center;text-shadow:0 1px 2px #000;pointer-events:none">Map « Japón Tradicional » par Kurnazart (Sketchfab), CC BY 4.0 · « OverBoard » par jackzerobear159 (Sketchfab), CC BY 4.0</small>';
        document.body.appendChild(ui);
        var canvas = ui.querySelector("canvas");
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        renderer.outputEncoding = THREE.sRGBEncoding;
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x9fd4f5);
        camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
        scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x7a7050, 0.75));
        sun = new THREE.DirectionalLight(0xffe6bf, 0.95); sun.position.copy(SUN); scene.add(sun); scene.add(sun.target);
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
        var sc = sun.shadow.camera; sc.left = sc.bottom = -28; sc.right = sc.top = 28; sc.near = 1; sc.far = 90;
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
        root.traverse(function (o) { if (o.isMesh) { meshes.push(o); total += (o.geometry.index || o.geometry.attributes.position).count / 3; } });
        tris = new Float32Array(total * 9);
        var at = 0;
        meshes.forEach(function (o) {
            var p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count;
            for (var i = 0; i < n; i += 3, at += 9) {
                for (var k = 0; k < 3; k++) v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld).toArray(tris, at + k * 3);
                var x0 = Math.floor(Math.min(tris[at], tris[at + 3], tris[at + 6]) / CELL), x1 = Math.floor(Math.max(tris[at], tris[at + 3], tris[at + 6]) / CELL);
                var z0 = Math.floor(Math.min(tris[at + 2], tris[at + 5], tris[at + 8]) / CELL), z1 = Math.floor(Math.max(tris[at + 2], tris[at + 5], tris[at + 8]) / CELL);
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
        if (x < AREA.x0 || x > AREA.x1 || z < AREA.z0 || z > AREA.z1 || blocked(dx, dz)) return;
        if (floorAt(x, z, pos.y + STEP) === -Infinity) return;
        pos.x = x; pos.z = z;
    }
    function jump() { if (open && ground) { vy = 8; ground = false; } }
    function respawn() {
        pos.set(SPAWN.x, floorAt(SPAWN.x, SPAWN.z, 4), SPAWN.z);
        if (!isFinite(pos.y)) pos.y = 0;
        vy = 0; ground = true; yaw = 0; pitch = 0.3;
    }

    // EN LIGNE : tous les joueurs qui ouvrent l'open world sont dans le même salon
    var peers = {}, channel = null, myId = "", sendT = 0, online = false;

    function me() {
        var st = NeonAvatar.read();
        return {
            pseudo: localStorage.getItem("neonPlayerPseudo") || localStorage.getItem("neonPseudo") || localStorage.getItem("playerPseudo") || "Runner",
            skin: st.skin, cape: st.cape, acc: st.acc, trail: localStorage.getItem("neonEquippedTrail") || ""
        };
    }
    function label(text) {
        var c = document.createElement("canvas"); c.width = 512; c.height = 96;
        var x = c.getContext("2d");
        x.font = "52px 'Lilita One', Arial"; x.textAlign = "center"; x.textBaseline = "middle";
        x.lineWidth = 10; x.strokeStyle = "#000"; x.strokeText(text, 256, 48); x.fillStyle = "#fff"; x.fillText(text, 256, 48);
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
        sp.scale.set(2.4, 0.45, 1);
        return sp;
    }
    function addPeer(id, info) {
        if (peers[id] || Object.keys(peers).length >= 7) return;
        var str = function (v) { return typeof v === "string" ? v.slice(0, 30) : ""; };
        var st = { skin: str(info.skin), cape: str(info.cape), acc: str(info.acc) };
        var rig = NeonAvatar.create(function () { return st; });
        rig.build();
        var p = peers[id] = { rig: rig, name: label(str(info.pseudo).slice(0, 16) || "Runner"), trail: str(info.trail), to: null, mode: "idle", phase: 0, jump: 0 };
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
        var ch = channel = supabaseClient.channel("neon-openworld", { config: { presence: { key: myId } } });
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
            p.name.position.copy(hero.position); p.name.position.y += 2 * SIZE + 0.5;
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
        var mode = !ground ? "jump" : riding ? "float" : moving ? "run" : "idle", jumpP = Math.max(0, Math.min(1, (8 - vy) / 16));
        NeonAvatar.tick(t, dt, mode, phase, jumpP);
        fade(dt);
        trail(pos, hero, localStorage.getItem("neonEquippedTrail") || "", dt, moving);
        sync(t, dt, mode, jumpP);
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

    function start() {
        if (open || !window.NeonAvatar) return;
        if (!ui) build();
        open = true; setQuality(); size0(); keys = {}; stick.x = stick.y = 0;
        menu.classList.add("hidden"); ui.style.display = "block";
        scene.add(NeonAvatar.hero);
        var info = ui.querySelector("[data-info]");
        var help = "ZQSD / flèches : bouger · Espace : sauter · F : overboard<br>Glisser : caméra · Molette : zoom";
        info.innerHTML = map ? help : "Chargement de la map...";
        if (map) respawn();
        else if (!loading) {
            loading = true;
            loadMap(info, help);
        }
        connect(); clock.getDelta(); frame();
    }
    function close() {
        open = false;
        disconnect();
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
})();
