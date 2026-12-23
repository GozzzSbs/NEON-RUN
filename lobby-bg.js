/* lobby-bg.js — fond 3D de Noël du lobby (neige, sapins, chalet, bonhomme de neige) */
(function () {
    "use strict";
    var cv = document.getElementById("nr2Bg"), menu = document.getElementById("menu");
    if (!cv || !menu || !window.THREE) return;

    var renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1a3a);
    scene.fog = new THREE.Fog(0x1c3562, 22, 70);
    var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camera.position.set(0, 3, 6);

    scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x46608f, 0.85));
    var moonLight = new THREE.DirectionalLight(0xdce8ff, 0.55);
    moonLight.position.set(-6, 10, 5);
    scene.add(moonLight);

    function lambert(c, glow) {
        return new THREE.MeshLambertMaterial({ color: c, emissive: glow || 0 });
    }
    var snow = lambert(0xeef6ff, 0x1a2540), green = lambert(0x14583a), wood = lambert(0x6b4226),
        red = lambert(0xc8243a, 0x300008), gold = lambert(0xffd45a, 0xaa7a10), black = lambert(0x151515),
        orange = lambert(0xff8a1f), lit = new THREE.MeshBasicMaterial({ color: 0xffd676 });

    function add(geo, mat, x, y, z, parent) {
        var m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        (parent || scene).add(m);
        return m;
    }
    var cone = new THREE.ConeGeometry(1, 1, 10), ball = new THREE.SphereGeometry(1, 14, 10),
        cube = new THREE.BoxGeometry(1, 1, 1), tube = new THREE.CylinderGeometry(1, 1, 1, 10);
    function shape(geo, mat, x, y, z, sx, sy, sz, parent) {
        var m = add(geo, mat, x, y, z, parent);
        m.scale.set(sx, sy, sz);
        return m;
    }

    // sol et collines enneigés
    add(new THREE.PlaneGeometry(300, 200), snow, 0, 0, -60).rotation.x = -Math.PI / 2;
    [[-30, -55, 22, 8], [0, -68, 30, 10], [32, -52, 24, 7], [-48, -35, 18, 6], [48, -34, 18, 6]]
        .forEach(function (h) { shape(ball, snow, h[0], -1, h[1], h[2], h[3], 12); });

    // sapin : 3 étages avec de la neige sur chacun
    function pine(x, z, s) {
        var g = new THREE.Group();
        shape(tube, wood, 0, 0.3, 0, 0.18, 0.6, 0.18, g);
        for (var i = 0; i < 3; i++) {
            var r = 1.2 - i * 0.28, y = 1.05 + i * 0.75;
            shape(cone, green, 0, y, 0, r, 1.3, r, g);
            shape(cone, snow, 0, y + 0.36, 0, r * 0.52, 0.62, r * 0.52, g);
        }
        g.position.set(x, 0, z);
        g.scale.setScalar(s);
        scene.add(g);
        return g;
    }
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 70; i++) {
        var side = i % 2 ? 1 : -1;
        pine(side * (7 + rnd() * 28), -14 - rnd() * 36, 0.9 + rnd() * 1.1);
    }
    for (i = 0; i < 14; i++) pine(-14 + i * 2.2, -44 - rnd() * 6, 1 + rnd());

    // grand sapin de Noël décoré
    var bulbs = [], big = pine(7.2, -17, 2.7);
    var colors = [0xff3b4e, 0xffd23f, 0x3fc8ff, 0xff6ad5];
    var bulbMats = colors.map(function (c) { return new THREE.MeshBasicMaterial({ color: c }); });
    for (i = 0; i < 46; i++) {
        var t = i / 46, a = i * 2.4, y = 0.55 + t * 2.3;
        var rr = 1.16 * (1 - t) + 0.14;
        bulbs.push(shape(ball, bulbMats[i % 4], Math.cos(a) * rr, y, Math.sin(a) * rr, 0.07, 0.07, 0.07, big));
    }
    shape(new THREE.OctahedronGeometry(1), lit, 0, 3.4, 0, 0.24, 0.36, 0.14, big);

    // chalet aux fenêtres allumées
    var house = new THREE.Group();
    shape(cube, wood, 0, 1.3, 0, 4.4, 2.6, 3, house);
    var roof = new THREE.ConeGeometry(1, 1, 4);
    roof.rotateY(Math.PI / 4);
    shape(roof, red, 0, 3.3, 0, 3.6, 1.5, 2.6, house);
    shape(roof, snow, 0, 3.65, 0, 2.6, 1.1, 1.9, house);
    [-1.3, 1.3].forEach(function (x) {
        shape(cube, lit, x, 1.5, 1.52, 0.85, 0.85, 0.05, house);
        shape(cube, wood, x, 1.5, 1.56, 0.07, 0.85, 0.02, house);
        shape(cube, wood, x, 1.5, 1.56, 0.85, 0.07, 0.02, house);
    });
    shape(cube, red, 0, 0.8, 1.52, 0.8, 1.6, 0.08, house);
    shape(cube, black, 1.3, 3.5, -0.4, 0.5, 1.3, 0.5, house);
    house.position.set(-9.5, 0, -22);
    house.rotation.y = 0.35;
    scene.add(house);
    var glow = new THREE.PointLight(0xffb14a, 1.2, 14);
    glow.position.set(-9, 2, -18.5);
    scene.add(glow);

    // bonhomme de neige
    var man = new THREE.Group();
    [[0.65, 0.8], [1.6, 0.58], [2.35, 0.4]].forEach(function (b) {
        shape(ball, snow, 0, b[0], 0, b[1], b[1], b[1], man);
    });
    shape(tube, black, 0, 2.72, 0, 0.42, 0.07, 0.42, man);
    shape(tube, black, 0, 3, 0, 0.27, 0.52, 0.27, man);
    shape(cone, orange, 0, 2.34, 0.6, 0.09, 0.5, 0.09, man).rotation.x = Math.PI / 2;
    shape(tube, red, 0, 2.02, 0, 0.42, 0.15, 0.42, man);
    [-0.14, 0.14].forEach(function (x) { shape(ball, black, x, 2.47, 0.36, 0.05, 0.05, 0.05, man); });
    man.position.set(-4.8, 0, -10);
    man.rotation.y = 0.35;
    scene.add(man);

    // cadeaux au pied du grand sapin
    [[5, -13.5, 0.9, red], [6.1, -12.8, 0.6, gold], [9.4, -13.5, 0.8, bulbMats[2]]].forEach(function (p) {
        shape(cube, p[3], p[0], p[2] / 2, p[1], p[2], p[2], p[2]);
        shape(cube, snow, p[0], p[2] / 2, p[1], p[2] * 1.03, p[2] * 1.03, p[2] * 0.18);
    });

    // lune et étoiles
    shape(ball, new THREE.MeshBasicMaterial({ color: 0xfff4cf, fog: false }), 17, 22, -75, 3.2, 3.2, 3.2);
    function cloud(n, place, size, opacity, fog) {
        var pos = new Float32Array(n * 3);
        for (var k = 0; k < n; k++) pos.set(place(), k * 3);
        var geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        var dot = document.createElement("canvas");
        dot.width = dot.height = 32;
        var d = dot.getContext("2d");
        d.fillStyle = "#fff"; d.beginPath(); d.arc(16, 16, 14, 0, 7); d.fill();
        var pts = new THREE.Points(geo, new THREE.PointsMaterial({
            map: new THREE.CanvasTexture(dot), size: size, transparent: true,
            opacity: opacity, depthWrite: false, fog: fog
        }));
        pts.frustumCulled = false;
        scene.add(pts);
        return pts;
    }
    cloud(260, function () { return [-70 + rnd() * 140, 6 + rnd() * 40, -80]; }, 0.35, 0.8, false);
    // neige qui tombe
    var flakes = cloud(1100, function () {
        return [-22 + rnd() * 44, rnd() * 16, 2 - rnd() * 36];
    }, 0.12, 0.9, true);

    var W = 0, H = 0, last = 0;
    function draw(now) {
        requestAnimationFrame(draw);
        if (menu.classList.contains("hidden") || document.body.classList.contains("potato") || now - last < 33) return;
        var dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        var w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h) return;
        if (w !== W || h !== H) {
            W = w; H = h;
            renderer.setSize(W, H, false);
            camera.aspect = W / H;
            camera.setViewOffset(W, H, 0, -H * 0.1, W, H); // horizon un peu sous le milieu
        }
        var tt = now / 1000, a = flakes.geometry.attributes.position;
        for (var k = 0; k < a.count; k++) {
            var y = a.getY(k) - dt * (0.7 + (k % 5) * 0.18);
            a.setY(k, y < 0 ? y + 16 : y);
            a.setX(k, a.getX(k) + Math.sin(tt + k) * dt * 0.25);
        }
        a.needsUpdate = true;
        bulbs.forEach(function (b, k) { b.scale.setScalar(0.06 + 0.025 * Math.abs(Math.sin(tt * 2 + k))); });
        camera.position.x = Math.sin(tt * 0.15) * 0.5;
        renderer.render(scene, camera);
    }
    requestAnimationFrame(draw);
})();
