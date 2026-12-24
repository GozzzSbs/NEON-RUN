/* openworld.js — balade libre en 3D avec le skin, la cape et la traînée équipés */
(function () {
    "use strict";
    var SIZE = 0.72, SPEED = 6, R = 0.35, STEP = 0.55, CELL = 2;
    var SPAWN = { x: 10.5, z: 5 }, AREA = { x0: -10, x1: 31, z0: -20, z1: 31 };
    var menu = document.getElementById("menu");
    var ui, renderer, scene, camera, map, mapMixer, grid = {}, open = false, loading = false;
    var pos = new THREE.Vector3(), vy = 0, ground = true, yaw = 0, pitch = 0.3, dist = 6, face = 0, phase = 0;
    var keys = {}, stick = { x: 0, y: 0 }, ghosts = [], ghostT = 0, clock = new THREE.Clock();
    var ray = new THREE.Ray(), hit = new THREE.Vector3(), nrm = new THREE.Vector3();

    function build() {
        ui = document.createElement("div");
        ui.style.cssText = "position:fixed;inset:0;z-index:9000;background:#8fd4ff;display:none;touch-action:none;user-select:none;font-family:'Lilita One',sans-serif;color:#fff";
        ui.innerHTML = '<canvas style="width:100%;height:100%;display:block"></canvas>' +
            '<button data-x style="position:absolute;top:14px;left:14px;padding:10px 18px;border:0;border-radius:99px;background:#c41f38;color:#fff;font:inherit;font-size:18px">← LOBBY</button>' +
            '<div data-info style="position:absolute;top:18px;right:16px;text-shadow:0 2px 3px #000;text-align:right"></div>' +
            '<div data-stick style="position:absolute;left:24px;bottom:24px;width:120px;height:120px;border-radius:50%;background:#0004;border:3px solid #fff8"></div>' +
            '<button data-jump style="position:absolute;right:24px;bottom:34px;width:88px;height:88px;border-radius:50%;border:3px solid #fff8;background:#0004;color:#fff;font:inherit;font-size:18px">SAUT</button>' +
            '<small style="position:absolute;bottom:4px;left:0;right:0;text-align:center;text-shadow:0 1px 2px #000;pointer-events:none">Map « Subway Surfers Environment » par Subs (Sketchfab), CC BY 4.0</small>';
        document.body.appendChild(ui);
        var canvas = ui.querySelector("canvas");
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        renderer.outputEncoding = THREE.sRGBEncoding;
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x8fd4ff);
        camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x887766, 0.95));
        var sun = new THREE.DirectionalLight(0xffffff, 0.7); sun.position.set(10, 25, 12); scene.add(sun);

        ui.querySelector("[data-x]").onclick = close;
        ui.querySelector("[data-jump]").addEventListener("pointerdown", jump);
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
        root.traverse(function (o) {
            if (!o.isMesh) return;
            var p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count;
            for (var i = 0; i < n; i += 3) {
                var t = new THREE.Triangle();
                [t.a, t.b, t.c].forEach(function (v, k) { v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); });
                var x0 = Math.floor(Math.min(t.a.x, t.b.x, t.c.x) / CELL), x1 = Math.floor(Math.max(t.a.x, t.b.x, t.c.x) / CELL);
                var z0 = Math.floor(Math.min(t.a.z, t.b.z, t.c.z) / CELL), z1 = Math.floor(Math.max(t.a.z, t.b.z, t.c.z) / CELL);
                for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) (grid[x + "," + z] || (grid[x + "," + z] = [])).push(t);
            }
        });
    }
    function cell(x, z) { return grid[Math.floor(x / CELL) + "," + Math.floor(z / CELL)] || []; }
    // hauteur du sol sous (x, z), en partant de l'altitude "from"
    function floorAt(x, z, from) {
        var best = -Infinity;
        ray.origin.set(x, from, z); ray.direction.set(0, -1, 0);
        cell(x, z).forEach(function (t) {
            if (ray.intersectTriangle(t.a, t.b, t.c, false, hit) && hit.y > best) best = hit.y;
        });
        return best;
    }
    function blocked(dx, dz) {
        var len = Math.hypot(dx, dz), far = len + R;
        ray.direction.set(dx / len, 0, dz / len);
        return [STEP + 0.05, 1.2].some(function (h) {
            ray.origin.set(pos.x, pos.y + h, pos.z);
            return [cell(pos.x, pos.z), cell(pos.x + ray.direction.x * far, pos.z + ray.direction.z * far)].some(function (list) {
                return list.some(function (t) {
                    return ray.intersectTriangle(t.a, t.b, t.c, false, hit) && hit.distanceTo(ray.origin) < far && Math.abs(t.getNormal(nrm).y) < 0.6;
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
        pos.set(SPAWN.x, floorAt(SPAWN.x, SPAWN.z, 40), SPAWN.z);
        if (!isFinite(pos.y)) pos.y = 0;
        vy = 0; ground = true; yaw = 0; pitch = 0.3;
    }

    function clearGhost(g) {
        scene.remove(g.group);
        g.group.children.forEach(function (m) { m.geometry.dispose(); });
        g.material.dispose();
    }
    function trail(dt, moving) {
        for (var i = ghosts.length - 1; i >= 0; i--) {
            var g = ghosts[i]; g.life -= dt; g.material.opacity = Math.max(0, g.life * 0.7);
            if (g.life <= 0) { clearGhost(g); ghosts.splice(i, 1); }
        }
        var id = localStorage.getItem("neonEquippedTrail") || "";
        if (!id || !moving || (ghostT -= dt) > 0) return;
        ghostT = 0.1;
        var mat = new THREE.MeshBasicMaterial({ color: 0x35dcff, transparent: true, depthWrite: false });
        if (id === "echo_arc") mat.color.setHSL(performance.now() / 1500 % 1, 1, 0.6);
        var group = new THREE.Group(), v = new THREE.Vector3();
        NeonAvatar.hero.updateMatrixWorld(true);
        NeonAvatar.hero.traverseVisible(function (o) {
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
            var a = Math.atan2(ix, iz) + yaw, d = SPEED * power * dt;
            step(Math.sin(a) * d, 0); step(0, Math.cos(a) * d);
            face += Math.atan2(Math.sin(a - face), Math.cos(a - face)) * Math.min(1, dt * 14);
            phase += dt * 14;
        }
        vy -= 22 * dt;
        var floor = floorAt(pos.x, pos.z, pos.y + STEP);
        pos.y += vy * dt;
        if (pos.y <= floor || (ground && vy < 0 && pos.y - floor < STEP)) { pos.y = floor; vy = 0; ground = true; }
        else ground = false;
        if (pos.y < -20) respawn();

        var hero = NeonAvatar.hero;
        hero.position.copy(pos); hero.rotation.y = face; hero.scale.setScalar(SIZE);
        NeonAvatar.tick(t, dt, !ground ? "jump" : moving ? "run" : "idle", phase, Math.max(0, Math.min(1, (8 - vy) / 16)));
        trail(dt, moving);
        if (mapMixer) mapMixer.update(dt);

        // caméra derrière le joueur, rapprochée si un mur la gêne
        var target = new THREE.Vector3(pos.x, pos.y + 1.2, pos.z);
        var dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
        var free = dist;
        ray.origin.copy(target); ray.direction.copy(dir);
        for (var s = 0; s <= dist; s += CELL / 2) cell(target.x + dir.x * s, target.z + dir.z * s).forEach(function (tri) {
            if (ray.intersectTriangle(tri.a, tri.b, tri.c, false, hit)) free = Math.min(free, Math.max(1.2, hit.distanceTo(target) - 0.3));
        });
        camera.position.copy(target).addScaledVector(dir, free);
        camera.lookAt(target);
        renderer.render(scene, camera);
    }

    function start() {
        if (open || !window.NeonAvatar) return;
        if (!ui) build();
        open = true; keys = {}; stick.x = stick.y = 0;
        menu.classList.add("hidden"); ui.style.display = "block";
        scene.add(NeonAvatar.hero);
        var info = ui.querySelector("[data-info]");
        var help = "ZQSD / flèches : bouger · Espace : sauter<br>Glisser : caméra · Molette : zoom";
        info.innerHTML = map ? help : "Chargement de la map...";
        if (map) respawn();
        else if (!loading) {
            loading = true;
            new THREE.GLTFLoader().load("openworld.glb", function (g) {
                map = g.scene; scene.add(map); index(map);
                if (g.animations.length) { mapMixer = new THREE.AnimationMixer(map); g.animations.forEach(function (c) { mapMixer.clipAction(c).play(); }); }
                info.innerHTML = help; respawn();
            }, undefined, function (e) { loading = false; info.textContent = "Impossible de charger la map."; console.error(e); });
        }
        clock.getDelta(); frame();
    }
    function close() {
        open = false;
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
        if (e.code === "Escape") close();
    }, true);
    window.addEventListener("keyup", function (e) { keys[e.code] = false; }, true);
    window.addEventListener("blur", function () { keys = {}; });
    window.openOpenWorld = start;
})();
