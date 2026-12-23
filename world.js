/* world.js — horizon courbé (comme un tapis qui plonge au loin) + ponts, tunnels
   et blocs sur les côtés. À charger après three.js et AVANT game.js. */
(function () {
    "use strict";
    var CURVE = 0.0012;   // plus grand = l'horizon plonge plus fort
    var START = 25;       // distance devant la caméra avant que ça courbe
    var SEG = 5;          // longueur maxi d'un morceau, pour que les longs objets plient

    // 1) COURBURE : seulement les matériaux avec brouillard (pas le soleil ni les aperçus)
    var line = "gl_Position = projectionMatrix * mvPosition;";
    THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace(line,
        "#ifdef USE_FOG\n\tfloat neonD = max( - mvPosition.z - " + START.toFixed(1) + ", 0.0 );\n" +
        "\tmvPosition.y -= " + CURVE + " * neonD * neonD;\n#endif\n" + line);

    // les grands plans et boîtes sont découpés, sinon ils resteraient droits
    function cut(size, n) { return Math.max(n || 1, Math.min(80, Math.ceil(size / SEG))); }
    var Plane = THREE.PlaneGeometry, Box = THREE.BoxGeometry;
    THREE.PlaneGeometry = THREE.PlaneBufferGeometry = class extends Plane {
        constructor(w = 1, h = 1, ws, hs) { super(w, h, cut(w, ws), cut(h, hs)); }
    };
    THREE.BoxGeometry = THREE.BoxBufferGeometry = class extends Box {
        constructor(w = 1, h = 1, d = 1, ws, hs, ds) { super(w, h, d, cut(w, ws), cut(h, hs), cut(d, ds)); }
    };

    // même découpage pour les modèles 3D chargés (décor subway)
    function split(geometry, matrix) {
        var g = geometry.index ? geometry.toNonIndexed() : geometry;
        var names = Object.keys(g.attributes), out = {};
        names.forEach(function (n) { out[n] = []; });
        var a = new THREE.Vector3(), b = new THREE.Vector3();
        function read(i) {
            var p = {};
            names.forEach(function (n) {
                var at = g.attributes[n], get = ["getX", "getY", "getZ", "getW"];
                p[n] = [];
                for (var k = 0; k < at.itemSize; k++) p[n].push(at[get[k]](i));
            });
            return p;
        }
        function length(p, q) {
            a.fromArray(p.position).applyMatrix4(matrix);
            return a.distanceTo(b.fromArray(q.position).applyMatrix4(matrix));
        }
        function middle(p, q) {
            var m = {};
            names.forEach(function (n) { m[n] = p[n].map(function (x, k) { return (x + q[n][k]) / 2; }); });
            return m;
        }
        function triangle(p, q, r, depth) {
            var l = [length(p, q), length(q, r), length(r, p)];
            var max = Math.max(l[0], l[1], l[2]);
            if (max <= SEG * 1.5 || depth > 8) {
                [p, q, r].forEach(function (s) { names.forEach(function (n) { out[n].push.apply(out[n], s[n]); }); });
                return;
            }
            if (l[1] === max) { var t = p; p = q; q = r; r = t; }
            else if (l[2] === max) { var u = r; r = q; q = p; p = u; }
            var m = middle(p, q);
            triangle(p, m, r, depth + 1);
            triangle(m, q, r, depth + 1);
        }
        for (var i = 0; i < g.attributes.position.count; i += 3) triangle(read(i), read(i + 1), read(i + 2), 0);
        var result = new THREE.BufferGeometry();
        names.forEach(function (n) {
            result.setAttribute(n, new THREE.Float32BufferAttribute(out[n], g.attributes[n].itemSize));
        });
        return result;
    }
    function smooth(root) {
        var done = new Map();
        root.updateMatrixWorld(true);
        root.traverse(function (o) {
            if (!o.isMesh) return;
            if (!done.has(o.geometry)) done.set(o.geometry, split(o.geometry, o.matrixWorld));
            o.geometry = done.get(o.geometry);
        });
    }

    // 2) DÉCOR QUI FERME L'ESPACE
    var COUNT = 5, STEP = 65;
    var COLORS = {
        city: { bridge: 0x4a5568, trim: 0xffb020, blocks: [0xc94f32, 0x276b70, 0x435b91, 0x80518f] },
        subway: { bridge: 0x8a5a44, trim: 0xffd447, blocks: [0xb5651d, 0x9c4a32, 0x328b83, 0xb88a27] },
        desert: { bridge: 0xa8743f, trim: 0x7a4f28, blocks: [0xc08a4d, 0xa86f3a, 0xd1a062] },
        fallguys: { bridge: 0xff5fb0, trim: 0xffe14d, blocks: [0x7ad7ff, 0xb68cff, 0xff9bd2] }
    };
    var group = null, theme = "";

    function add(parent, w, h, d, color, x, y, z) {
        var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: color }));
        m.position.set(x, y, z);
        parent.add(m);
    }
    function build(scene, map) {
        if (group) {
            scene.remove(group);
            group.traverse(function (o) { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
        }
        var c = COLORS[map] || COLORS.city;
        group = new THREE.Group();
        theme = map;
        for (var i = 0; i < COUNT; i++) {
            var part = new THREE.Group();
            var depth = i % COUNT === 2 ? 24 : 5;   // un sur cinq est un tunnel
            [-1, 1].forEach(function (s) {
                add(part, 1.6, 15, depth, c.bridge, s * 9, 7, 0);
                for (var j = 0; j < 3; j++) {
                    var h = 9 + ((i * 7 + j * 5 + s + 1) % 9);
                    add(part, 7, h, 14, c.blocks[(i + j + s + 1) % c.blocks.length], s * 15, h / 2 - 0.5, -12 - j * 17);
                }
            });
            add(part, 19.6, 2, depth, c.bridge, 0, 15.5, 0);
            add(part, 19.6, 0.35, 0.3, c.trim, 0, 14.6, depth / 2 + 0.1);
            part.position.z = -90 - i * STEP;
            group.add(part);
        }
        scene.add(group);
    }
    // appelée à chaque pas de jeu
    function update(scene, speed, map, visible) {
        if (!group || theme !== map) build(scene, map);
        group.visible = visible;
        group.children.forEach(function (p) {
            p.position.z += speed;
            if (p.position.z > 40) p.position.z -= COUNT * STEP;
        });
    }
    function reset() { theme = ""; }

    window.NeonWorld = { update: update, reset: reset, smooth: smooth };
})();
