/* openworld.js — balade libre en 3D avec le skin, la cape et la traînée équipés */
(function () {
    "use strict";
    var SIZE = 0.72, SPEED = 6, R = 0.35, STEP = 0.55, CELL = 2;
    var SPAWN = { x: 10.5, z: 7 }, AREA = { x0: -10, x1: 31, z0: -20 };
    var menu = document.getElementById("menu");
    var ui, renderer, scene, camera, map, mapMixer, grid = {}, open = false, loading = false;
    var pos = new THREE.Vector3(), vy = 0, ground = true, yaw = 0, pitch = 0.3, dist = 6, face = 0, phase = 0;
    var keys = {}, stick = { x: 0, y: 0 }, ghosts = [], ghostT = 0, clock = new THREE.Clock();
    var ray = new THREE.Ray(), hit = new THREE.Vector3(), nrm = new THREE.Vector3();

    var TREE = { x: 10.5, z: -2 }, snow, bulbs = [];
    function mesh(geo, color, x, y, z, parent, glow) {
        var M = glow ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
        var m = new THREE.Mesh(geo, new M({ color: color }));
        m.position.set(x, y, z); parent.add(m); return m;
    }
    function ball(r, color, x, y, z, parent, glow) { return mesh(new THREE.SphereGeometry(r, 10, 8), color, x, y, z, parent, glow); }
    function bulb(x, y, z, parent) {
        var colors = [0xff3b3b, 0xffd23f, 0x3bd1ff, 0x52ff6a];
        var m = ball(0.11, colors[bulbs.length % 4], x, y, z, parent, true);
        m.userData.color = m.material.color.clone(); bulbs.push(m);
    }

    // couvre de neige toutes les surfaces tournées vers le haut
    function snowify(root) {
        root.traverse(function (o) {
            if (!o.isMesh) return;
            [].concat(o.material).forEach(function (m) {
                m.onBeforeCompile = function (sh) {
                    sh.vertexShader = "varying float vSnow;\n" + sh.vertexShader.replace("#include <begin_vertex>",
                        "#include <begin_vertex>\nvSnow = normalize(mat3(modelMatrix) * normal).y;");
                    sh.fragmentShader = "varying float vSnow;\n" + sh.fragmentShader.replace("#include <map_fragment>",
                        "#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.87, 0.95), smoothstep(0.55, 0.9, vSnow) * 0.92);");
                };
                m.needsUpdate = true;
            });
        });
    }

    function decorate() {
        var base = floorAt(SPAWN.x, SPAWN.z, 40);
        function y(x, z) { var f = floorAt(x, z, base + 1.5); return isFinite(f) ? f : base; }

        // sapin géant avec guirlande et étoile
        var tree = new THREE.Group(); tree.position.set(TREE.x, y(TREE.x, TREE.z), TREE.z); scene.add(tree);
        mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 10), 0x6b4226, 0, 0.6, 0, tree);
        [[2.6, 2.4, 2], [2.1, 2.2, 3.3], [1.6, 2, 4.5], [1.05, 1.7, 5.6]].forEach(function (c) {
            mesh(new THREE.ConeGeometry(c[0], c[1], 18), 0x136b35, 0, c[2], 0, tree);
        });
        for (var i = 0; i < 60; i++) {
            var k = i / 60, a = k * Math.PI * 11, r = 2.45 - 2.1 * k;
            bulb(Math.cos(a) * r, 1.15 + 4.9 * k, Math.sin(a) * r, tree);
        }
        mesh(new THREE.OctahedronGeometry(0.45), 0xffe066, 0, 6.7, 0, tree, true);

        // cadeaux au pied du sapin
        for (var g = 0; g < 9; g++) {
            var an = g / 9 * Math.PI * 2, size = 0.4 + (g % 3) * 0.12;
            var gift = new THREE.Group(); gift.position.set(Math.cos(an) * 2.3, size / 2, Math.sin(an) * 2.3); gift.rotation.y = g; tree.add(gift);
            mesh(new THREE.BoxGeometry(size, size, size), [0xd7263d, 0x2f6fed, 0x8a3fd1][g % 3], 0, 0, 0, gift);
            mesh(new THREE.BoxGeometry(size * 1.04, size * 1.04, size * 0.18), 0xffd23f, 0, 0, 0, gift);
            mesh(new THREE.BoxGeometry(size * 0.18, size * 1.04, size * 1.04), 0xffd23f, 0, 0, 0, gift);
        }

        // bonshommes de neige
        [[4, 6], [17, 7], [4, -7], [17, -6]].forEach(function (p) {
            var man = new THREE.Group(); man.position.set(p[0], y(p[0], p[1]), p[1]); scene.add(man);
            man.rotation.y = Math.atan2(SPAWN.x - p[0], SPAWN.z - p[1]);
            ball(0.6, 0xffffff, 0, 0.55, 0, man); ball(0.42, 0xffffff, 0, 1.35, 0, man); ball(0.3, 0xffffff, 0, 1.92, 0, man);
            ball(0.05, 0x111111, -0.1, 2, 0.27, man); ball(0.05, 0x111111, 0.1, 2, 0.27, man);
            mesh(new THREE.ConeGeometry(0.07, 0.35, 8), 0xff8a1f, 0, 1.9, 0.44, man).rotation.x = Math.PI / 2;
            mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.35, 12), 0xc41f38, 0, 2.32, 0, man);
        });

        // guirlandes lumineuses autour de la place
        var corners = [[2, 12], [19, 12], [19, -9], [2, -9]];
        corners.forEach(function (p, i) {
            var q = corners[(i + 1) % 4], h = y(p[0], p[1]), h2 = y(q[0], q[1]);
            mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), 0xc41f38, p[0], h + 1.8, p[1], scene);
            for (var j = 0; j < 24; j++) {
                var k = j / 24;
                bulb(p[0] + (q[0] - p[0]) * k, h + (h2 - h) * k + 3.5 - Math.sin(k * Math.PI) * 0.7, p[1] + (q[1] - p[1]) * k, scene);
            }
        });

        // flocons
        var pts = new Float32Array(1800 * 3);
        for (var n = 0; n < pts.length; n += 3) {
            pts[n] = Math.random() * 40 - 20; pts[n + 1] = Math.random() * 18; pts[n + 2] = Math.random() * 40 - 20;
        }
        var geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
        snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false }));
        snow.frustumCulled = false; scene.add(snow);
    }
    function winter(dt, t) {
        var p = snow.geometry.attributes.position, a = p.array;
        for (var i = 0; i < a.length; i += 3) {
            a[i] += Math.sin(t + i) * 0.3 * dt; a[i + 1] -= (1 + (i % 5) * 0.2) * dt;
            if (a[i + 1] < 0) a[i + 1] += 18;
        }
        p.needsUpdate = true;
        snow.position.set(pos.x, pos.y - 2, pos.z);
        bulbs.forEach(function (b, i) {
            b.material.color.copy(b.userData.color).multiplyScalar(Math.sin(t * 3 + i * 1.7) > -0.3 ? 1 : 0.35);
        });
    }

    // ----- agrandissement au sud : esplanade enneigée + terrain de foot -----
    var EXT = { x0: -25, x1: 45, z0: 36, z1: 92 }, G = -7.46; // G = hauteur du sol au bord de la map
    var PITCH = { x: 10.5, z: 65, w: 30, l: 42, gw: 8, gh: 3, gd: 2.2 }, BR = 0.45;
    var ball3d, bv = new THREE.Vector3(), owner = false, score = [0, 0], goalT = 0, ballT = 0, posts = [];

    function pitchTexture() {
        var c = document.createElement("canvas"); c.width = 600; c.height = 840; // 20 px par unité
        var x = c.getContext("2d");
        for (var i = 0; i < 12; i++) { x.fillStyle = i % 2 ? "#2f8f3e" : "#37a047"; x.fillRect(0, i * 70, 600, 70); }
        x.strokeStyle = x.fillStyle = "#fff"; x.lineWidth = 5;
        x.strokeRect(10, 10, 580, 820);
        x.beginPath(); x.moveTo(10, 420); x.lineTo(590, 420); x.stroke();
        x.beginPath(); x.arc(300, 420, 90, 0, Math.PI * 2); x.stroke();
        x.beginPath(); x.arc(300, 420, 8, 0, Math.PI * 2); x.fill();
        x.strokeRect(130, 10, 340, 140); x.strokeRect(130, 690, 340, 140);
        x.strokeRect(210, 10, 180, 60); x.strokeRect(210, 770, 180, 60);
        var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
        return t;
    }
    function ballTexture() {
        var c = document.createElement("canvas"); c.width = 256; c.height = 128;
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 256, 128); x.fillStyle = "#151515";
        for (var r = 0; r < 3; r++) for (var i = 0; i < 6; i++) { x.beginPath(); x.arc(i * 43 + (r % 2) * 21 + 10, 22 + r * 42, 11, 0, Math.PI * 2); x.fill(); }
        var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
        return t;
    }
    function buildPitch() {
        var d = EXT.z1 - 35.3;
        var ground3d = mesh(new THREE.PlaneGeometry(EXT.x1 - EXT.x0, d).rotateX(-Math.PI / 2), 0xd9e4f2, (EXT.x0 + EXT.x1) / 2, G, 35.3 + d / 2, scene);
        index(ground3d);

        var grass = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.w, PITCH.l).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: pitchTexture() }));
        grass.position.set(PITCH.x, G + 0.03, PITCH.z); scene.add(grass);

        // les deux cages : poteaux, barre et filet
        [-1, 1].forEach(function (side) {
            var line = PITCH.z + side * PITCH.l / 2;
            [-1, 1].forEach(function (k) {
                var px = PITCH.x + k * PITCH.gw / 2;
                mesh(new THREE.CylinderGeometry(0.13, 0.13, PITCH.gh, 10), 0xffffff, px, G + PITCH.gh / 2, line, scene);
                posts.push({ x: px, z: line });
            });
            mesh(new THREE.CylinderGeometry(0.13, 0.13, PITCH.gw, 10), 0xffffff, PITCH.x, G + PITCH.gh, line, scene).rotation.z = Math.PI / 2;
            var net = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 });
            function panel(w, h, sx, sy, x, y, z, rx, ry) {
                var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, sx, sy), net);
                m.position.set(x, y, z); m.rotation.set(rx, ry, 0); scene.add(m);
            }
            panel(PITCH.gw, PITCH.gh, 20, 8, PITCH.x, G + PITCH.gh / 2, line + side * PITCH.gd, 0, 0);
            panel(PITCH.gw, PITCH.gd, 20, 6, PITCH.x, G + PITCH.gh, line + side * PITCH.gd / 2, Math.PI / 2, 0);
            [-1, 1].forEach(function (k) { panel(PITCH.gd, PITCH.gh, 6, 8, PITCH.x + k * PITCH.gw / 2, G + PITCH.gh / 2, line + side * PITCH.gd / 2, 0, Math.PI / 2); });
        });

        // barrière autour de la nouvelle zone
        function fence(x0, z0, x1, z1) {
            var len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 3);
            for (var i = 0; i <= n; i++) mesh(new THREE.BoxGeometry(0.2, 1.3, 0.2), 0xc41f38, x0 + (x1 - x0) * i / n, G + 0.65, z0 + (z1 - z0) * i / n, scene);
            mesh(new THREE.BoxGeometry(len, 0.14, 0.1), 0xffffff, (x0 + x1) / 2, G + 1.1, (z0 + z1) / 2, scene).rotation.y = -Math.atan2(z1 - z0, x1 - x0);
        }
        fence(EXT.x0, EXT.z0, EXT.x0, EXT.z1); fence(EXT.x1, EXT.z0, EXT.x1, EXT.z1); fence(EXT.x0, EXT.z1, EXT.x1, EXT.z1);
        fence(EXT.x0, EXT.z0, -10, EXT.z0); fence(31, EXT.z0, EXT.x1, EXT.z0);

        // petits sapins sur les côtés
        [-20, 40].forEach(function (x) {
            for (var z = 42; z <= 87; z += 9) {
                mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.8, 8), 0x6b4226, x, G + 0.4, z, scene);
                mesh(new THREE.ConeGeometry(1.4, 2.2, 12), 0x136b35, x, G + 1.8, z, scene);
                mesh(new THREE.ConeGeometry(1, 1.8, 12), 0x136b35, x, G + 2.9, z, scene);
                bulb(x, G + 3.95, z, scene);
                posts.push({ x: x, z: z });
            }
        });

        ball3d = new THREE.Mesh(new THREE.SphereGeometry(BR, 24, 18), new THREE.MeshLambertMaterial({ map: ballTexture() }));
        scene.add(ball3d); resetBall();
    }
    function resetBall() { ball3d.position.set(PITCH.x, G + BR, PITCH.z); bv.set(0, 0, 0); goalT = 0; }
    function sendBall() {
        if (!online || !ball3d) return;
        var p = ball3d.position;
        channel.send({ type: "broadcast", event: "ball", payload: { x: p.x, y: p.y, z: p.z, vx: bv.x, vy: bv.y, vz: bv.z, a: score[0], b: score[1], g: goalT } });
    }
    function near() { return ball3d && Math.hypot(ball3d.position.x - pos.x, ball3d.position.z - pos.z) < 1.8 && Math.abs(ball3d.position.y - pos.y - BR) < 2; }
    function kick() {
        if (!open || goalT > 0 || !near()) return;
        owner = true;
        bv.set(Math.sin(face) * 19, 5.5, Math.cos(face) * 19);
        sendBall();
    }
    function updateBall(dt, moving) {
        var p = ball3d.position;
        if (goalT > 0 && (goalT -= dt) <= 0) { resetBall(); if (owner) sendBall(); }
        // dribble : le joueur pousse le ballon en le touchant
        var dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz), min = R + BR;
        if (goalT <= 0 && d < min && Math.abs(p.y - pos.y - BR) < 1.5) {
            var nx = d ? dx / d : Math.sin(face), nz = d ? dz / d : Math.cos(face), v = moving ? (riding ? BOARD_SPEED : SPEED) * 1.35 : 2;
            p.x = pos.x + nx * min; p.z = pos.z + nz * min;
            bv.x = nx * v; bv.z = nz * v; if (moving) bv.y = Math.max(bv.y, 1.5);
            owner = true;
        }
        var oldX = p.x, oldZ = p.z;
        bv.y -= 22 * dt;
        p.addScaledVector(bv, dt);
        if (p.y < G + BR) { p.y = G + BR; bv.y = bv.y < -2 ? -bv.y * 0.6 : 0; }
        var drag = Math.exp(-(goalT > 0 ? 4 : p.y <= G + BR + 0.01 ? 0.9 : 0.2) * dt);
        bv.x *= drag; bv.z *= drag;
        // barrière
        if (p.x < EXT.x0 + BR || p.x > EXT.x1 - BR) { p.x = Math.max(EXT.x0 + BR, Math.min(EXT.x1 - BR, p.x)); bv.x *= -0.7; }
        if (p.z < EXT.z0 + BR || p.z > EXT.z1 - BR) { p.z = Math.max(EXT.z0 + BR, Math.min(EXT.z1 - BR, p.z)); bv.z *= -0.7; }
        // poteaux et sapins
        posts.forEach(function (q) {
            var ex = p.x - q.x, ez = p.z - q.z, e = Math.hypot(ex, ez), m = BR + 0.15;
            if (!e || e >= m || p.y > G + PITCH.gh + BR) return;
            ex /= e; ez /= e; p.x = q.x + ex * m; p.z = q.z + ez * m;
            var dot = bv.x * ex + bv.z * ez;
            if (dot < 0) { bv.x -= 1.7 * dot * ex; bv.z -= 1.7 * dot * ez; }
        });
        // cages : but, filet et barre
        [-1, 1].forEach(function (side, i) {
            var line = PITCH.z + side * PITCH.l / 2, depth = (p.z - line) * side, before = (oldZ - line) * side;
            var inside = Math.abs(p.x - PITCH.x) < PITCH.gw / 2, wasInside = Math.abs(oldX - PITCH.x) < PITCH.gw / 2;
            if (depth < -BR || depth > PITCH.gd + BR || p.y > G + PITCH.gh + BR) return;
            if (depth > 0 && inside !== wasInside) { p.x = oldX; bv.x *= -0.3; inside = wasInside; } // filet des côtés
            if (!inside) return;
            if (before > PITCH.gd && depth <= PITCH.gd) { p.z = oldZ; bv.z *= -0.4; return; } // derrière la cage
            if (p.y > G + PITCH.gh - BR) { bv.z *= -0.6; bv.y = -Math.abs(bv.y); p.z = oldZ; return; } // barre
            if (depth > PITCH.gd - BR) { p.z = line + side * (PITCH.gd - BR); bv.z = 0; }
            if (depth > BR && before >= 0 && goalT <= 0 && owner) { score[i]++; goalT = 2.5; sendBall(); }
        });
        // rotation selon le roulement
        var roll = Math.hypot(bv.x, bv.z);
        if (roll > 0.05) ball3d.rotateOnWorldAxis(nrm.set(bv.z, 0, -bv.x).normalize(), roll * dt / BR);
        if (owner && (roll > 0.3 || Math.abs(bv.y) > 0.3) && (ballT -= dt) <= 0) { ballT = 0.1; sendBall(); }

        var onPitch = pos.z > EXT.z0;
        ui.querySelector("[data-kick]").style.display = onPitch ? "block" : "none";
        ui.querySelector("[data-score]").textContent = onPitch ? (goalT > 0 ? "⚽ BUT ! " : "⚽ ") + score[0] + " - " + score[1] : "";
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

    function build() {
        ui = document.createElement("div");
        ui.style.cssText = "position:fixed;inset:0;z-index:9000;background:#14234a;display:none;touch-action:none;user-select:none;font-family:'Lilita One',sans-serif;color:#fff";
        ui.innerHTML = '<canvas style="width:100%;height:100%;display:block"></canvas>' +
            '<button data-x style="position:absolute;top:14px;left:14px;padding:10px 18px;border:0;border-radius:99px;background:#c41f38;color:#fff;font:inherit;font-size:18px">← LOBBY</button>' +
            '<div style="position:absolute;top:16px;left:0;right:0;text-align:center;font-size:22px;text-shadow:0 2px 3px #000;pointer-events:none">🎄 JOYEUX NOËL 🎅</div>' +
            '<div data-online style="position:absolute;top:62px;left:16px;text-shadow:0 2px 3px #000"></div>' +
            '<div data-info style="position:absolute;top:52px;right:16px;text-shadow:0 2px 3px #000;text-align:right"></div>' +
            '<div data-stick style="position:absolute;left:24px;bottom:24px;width:120px;height:120px;border-radius:50%;background:#0004;border:3px solid #fff8"></div>' +
            '<button data-jump style="position:absolute;right:24px;bottom:34px;width:88px;height:88px;border-radius:50%;border:3px solid #fff8;background:#0004;color:#fff;font:inherit;font-size:18px">SAUT</button>' +
            '<div data-score style="position:absolute;top:96px;left:0;right:0;text-align:center;font-size:30px;text-shadow:0 2px 3px #000;pointer-events:none"></div>' +
            '<button data-kick style="display:none;position:absolute;right:128px;bottom:34px;width:88px;height:88px;border-radius:50%;border:3px solid #fff8;background:#c41f38;color:#fff;font:inherit;font-size:18px">TIR</button>' +
            '<button data-board style="position:absolute;right:24px;bottom:134px;width:88px;height:88px;border-radius:50%;border:3px solid #fff8;background:#0004;color:#fff;font:inherit;font-size:17px">BOARD</button>' +
            '<small style="position:absolute;bottom:4px;left:0;right:0;text-align:center;text-shadow:0 1px 2px #000;pointer-events:none">Map « Subway Surfers Environment » par Subs (Sketchfab), CC BY 4.0 · « OverBoard » par jackzerobear159 (Sketchfab), CC BY 4.0</small>';
        document.body.appendChild(ui);
        var canvas = ui.querySelector("canvas");
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
        renderer.outputEncoding = THREE.sRGBEncoding;
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x14234a);
        camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
        scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x5a4a6a, 0.8));
        var sun = new THREE.DirectionalLight(0xdfe8ff, 0.55); sun.position.set(10, 25, 12); scene.add(sun);

        ui.querySelector("[data-x]").onclick = close;
        ui.querySelector("[data-jump]").addEventListener("pointerdown", jump);
        ui.querySelector("[data-kick]").addEventListener("pointerdown", kick);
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
        var inTown = x >= AREA.x0 && x <= AREA.x1 && z >= AREA.z0 && z <= EXT.z0;
        var inExt = x >= EXT.x0 + R && x <= EXT.x1 - R && z > EXT.z0 && z <= EXT.z1 - R;
        if ((!inTown && !inExt) || blocked(dx, dz)) return;
        if (posts.some(function (q) { return Math.hypot(x - q.x, z - q.z) < R + 0.2; })) return;
        if (Math.hypot(x - TREE.x, z - TREE.z) < 2.8) return; // sapin et cadeaux
        if (floorAt(x, z, pos.y + STEP) === -Infinity) return;
        pos.x = x; pos.z = z;
    }
    function jump() { if (open && ground) { vy = 8; ground = false; } }
    function respawn() {
        pos.set(SPAWN.x, floorAt(SPAWN.x, SPAWN.z, 40), SPAWN.z);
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
            if (owner) sendBall(); // les nouveaux arrivants voient le ballon et le score
        });
        ch.on("broadcast", { event: "pos" }, function (msg) {
            var d = msg.payload, p = d && peers[d.id];
            if (ch !== channel || !p || ![d.x, d.y, d.z, d.f, d.ph, d.j].every(Number.isFinite)) return;
            if (!p.to) { p.rig.hero.position.set(d.x, d.y, d.z); p.rig.hero.visible = p.name.visible = true; }
            p.to = new THREE.Vector3(d.x, d.y, d.z);
            p.riding = d.b === true; p.face = d.f + (p.riding ? STANCE : 0); p.mode = d.m === "run" || d.m === "jump" || d.m === "float" ? d.m : "idle"; p.phase = d.ph; p.jump = d.j;
        });
        ch.on("broadcast", { event: "ball" }, function (msg) {
            var d = msg.payload;
            if (ch !== channel || !ball3d || !d || ![d.x, d.y, d.z, d.vx, d.vy, d.vz, d.a, d.b, d.g].every(Number.isFinite)) return;
            owner = false; // le dernier joueur qui touche le ballon le contrôle
            ball3d.position.set(d.x, d.y, d.z); bv.set(d.vx, d.vy, d.vz); score = [d.a, d.b]; goalT = d.g;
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
        var floor = floorAt(pos.x, pos.z, pos.y + STEP);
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
        updateBall(dt, moving);
        fade(dt);
        trail(pos, hero, localStorage.getItem("neonEquippedTrail") || "", dt, moving);
        sync(t, dt, mode, jumpP);
        if (mapMixer) mapMixer.update(dt);
        winter(dt, t);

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
        var help = "ZQSD / flèches : bouger · Espace : sauter · E : tirer · F : overboard<br>Glisser : caméra · Molette : zoom";
        info.innerHTML = map ? help : "Chargement de la map...";
        if (map) respawn();
        else if (!loading) {
            loading = true;
            new THREE.GLTFLoader().load("openworld.glb", function (g) {
                map = g.scene; scene.add(map); index(map); snowify(map); decorate(); buildPitch();
                if (g.animations.length) { mapMixer = new THREE.AnimationMixer(map); g.animations.forEach(function (c) { mapMixer.clipAction(c).play(); }); }
                info.innerHTML = help; respawn();
            }, undefined, function (e) { loading = false; info.textContent = "Impossible de charger la map."; console.error(e); });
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
        if (e.code === "KeyE" && !e.repeat) kick();
        if (e.code === "KeyF" && !e.repeat) toggleBoard();
        if (e.code === "Escape") close();
    }, true);
    window.addEventListener("keyup", function (e) { keys[e.code] = false; }, true);
    window.addEventListener("blur", function () { keys = {}; });
    window.openOpenWorld = start;
})();
