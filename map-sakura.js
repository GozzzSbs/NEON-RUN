/* map-sakura.js — map JAPON (modèle japon-sakura.glb + pétales) */
(function () {
    var decor = new THREE.Group();
    decor.visible = false;
    scene.add(decor);
    var petales = NeonPetales(scene), horloge = new THREE.Clock();
    petales.visible(false);

    new THREE.GLTFLoader().load("japon-sakura.glb", function (gltf) {
        gltf.scene.updateMatrixWorld(true);
        var model = new THREE.Group(), materiaux = new Map();
        ["Object_12", "Japon_Decor"].forEach(function (nom) {
            var node = gltf.scene.getObjectByName(nom);
            if (!node) return console.error("Objet introuvable dans japon-sakura.glb :", nom);
            node.traverse(function (o) {
                if (!o.isMesh) return;
                if (!materiaux.has(o.material)) {
                    if (o.material.map) o.material.map.encoding = THREE.LinearEncoding;
                    var m = new THREE.MeshBasicMaterial({ map: o.material.map, side: THREE.DoubleSide,
                        color: nom === "Japon_Decor" ? 0xc0acd8 : 0x6f6aa8 });   // teintes de nuit
                    m.userData.shared = true;
                    materiaux.set(o.material, m);
                }
                var mesh = new THREE.Mesh(o.geometry, materiaux.get(o.material));
                mesh.applyMatrix4(o.matrixWorld);
                model.add(mesh);
            });
        });
        // ce modèle est agrandi 2,23 fois dans le fichier : on le remet à la taille des autres maps
        model.scale.setScalar(1 / 2.2348825931549072);
        model.position.set(109.6, -0.21, 23.65);
        var segment = new THREE.Group();
        segment.add(model);
        closeSides(segment, {
            rock: "#e8dcc0", shades: ["#e4d7bb", "#ebe0c5"],
            wallTint: 0x5c5890, ground: 0x2c2540, center: 0
        });
        // halo des lanternes, à l'emplacement de chacune
        var c = document.createElement("canvas");
        c.width = c.height = 64;
        var g = c.getContext("2d"), d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        d.addColorStop(0, "rgba(255,225,150,1)");
        d.addColorStop(1, "rgba(255,170,60,0)");
        g.fillStyle = d;
        g.fillRect(0, 0, 64, 64);
        var halo = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false });
        for (var k = 0; k < 5; k++) {
            [-4.6, 4.6].forEach(function (z) {
                var lumiere = new THREE.Sprite(halo);
                lumiere.position.set(-130.76 + 42.22 * (k + 0.5) / 5 + 3.82 + 109.6, 1.55, z);
                lumiere.scale.set(3, 3, 1);
                segment.add(lumiere);
            });
        }
        for (var i = 0; i < SUBWAY_COUNT; i++) {
            var piece = segment.clone();
            piece.rotation.y = Math.PI / 2;
            piece.scale.set(SUBWAY_SCALE, SUBWAY_SCALE * DECOR_HAUTEUR, SUBWAY_SCALE);
            piece.position.z = -i * SUBWAY_STEP;
            decor.add(piece);
        }
        NeonWorld.smooth(decor);
    }, undefined, function (e) { console.error("Impossible de charger japon-sakura.glb", e); });

    // ---------- trains japonais ----------
    function texture(l, h, dessin) {
        var c = document.createElement("canvas");
        c.width = l;
        c.height = h;
        dessin(c.getContext("2d"), l, h);
        return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xbdb4e6 });
    }
    function rect(g, couleur, x, y, l, h) { g.fillStyle = couleur; g.fillRect(x, y, l, h); }
    function fleur(g, x, y, r) {
        g.fillStyle = "#ff9fc6";
        for (var i = 0; i < 5; i++) {
            var a = i * Math.PI * 2 / 5;
            g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.7, 0, 7); g.fill();
        }
        rect(g, "#ffe27a", x - r / 3, y - r / 3, r * 2 / 3, r * 2 / 3);
    }
    function wagon(t) {
        var cote = texture(512, 300, function (g) {
            rect(g, t.corps, 0, 0, 512, 300);
            rect(g, "#1e1a22", 0, 0, 512, 26);
            rect(g, "#e8b84a", 0, 26, 512, 8);
            for (var i = 0; i < 4; i++) {                     // fenêtres en papier (shoji)
                if (i === 0 || i === 3) {                     // portes coulissantes
                    var p = i ? 402 : 18;
                    rect(g, "#1e1a22", p, 48, 92, 214);
                    rect(g, t.corps, p + 5, 53, 39, 209); rect(g, t.corps, p + 48, 53, 39, 209);
                    rect(g, "#fff1cf", p + 11, 68, 27, 82); rect(g, "#fff1cf", p + 54, 68, 27, 82);
                    continue;
                }
                var x = 24 + i * 122;
                rect(g, "#3a2a20", x, 58, 100, 104);
                rect(g, "#fff1cf", x + 7, 65, 86, 90);
                rect(g, "#3a2a20", x + 48, 65, 4, 90);
                rect(g, "#3a2a20", x + 7, 108, 86, 4);
            }
            rect(g, t.bande, 110, 180, 292, 62);
            g.fillStyle = t.texte;
            g.font = "bold 46px serif";
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillText(t.nom, 256, 212);
            [146, 366].forEach(function (x) { fleur(g, x, 211, 13); });
            rect(g, "#1e1a22", 0, 262, 512, 38);
        });
        var face = texture(256, 370, function (g) {
            rect(g, t.corps, 0, 0, 256, 370);
            rect(g, "#1e1a22", 0, 0, 256, 34);
            rect(g, "#e8b84a", 0, 34, 256, 10);
            rect(g, "#1e1a22", 30, 72, 196, 120);
            rect(g, "#9fd8ff", 40, 82, 83, 100);
            rect(g, "#9fd8ff", 133, 82, 83, 100);
            rect(g, t.bande, 0, 215, 256, 80);
            g.fillStyle = "#fff";
            g.beginPath(); g.arc(128, 255, 34, 0, 7); g.fill();
            g.fillStyle = "#d62d26";
            g.font = "bold 46px serif";
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillText(t.kanji, 128, 258);
            [42, 214].forEach(function (x) {
                g.fillStyle = "#ffe27a";
                g.beginPath(); g.arc(x, 320, 15, 0, 7); g.fill();
            });
            rect(g, "#1e1a22", 0, 344, 256, 26);
        });
        var toit = texture(128, 256, function (g) {           // tuiles
            rect(g, "#34425c", 0, 0, 128, 256);
            for (var y = 0; y < 256; y += 24) rect(g, "#1e1a22", 0, y, 128, 5);
            rect(g, "#e8b84a", 60, 0, 8, 256);
        });
        var dessous = new THREE.MeshBasicMaterial({ color: 0x1e1a22 });
        var materiaux = [cote, toit, face, dessous];
        materiaux.forEach(function (m) { m.vertexColors = true; m.side = THREE.DoubleSide; });   // ombrage qui donne le volume
        return { geometry: forme(), material: materiaux };
    }
    // vraie forme de train : toit arrondi, pare-brise incliné, roues (2,6 x 3,78 x 6,5)
    var cacheForme;
    function forme() {
        if (cacheForme) return cacheForme;
        var BAS = 0.5, EPAULE = 3.05, HAUT = 3.78, L = 1.3;
        var pos = [], uv = [], col = [], geo = new THREE.BufferGeometry(), debut = 0;
        // profil vu de face, du bas droit au bas gauche : [x, y, lumière]
        var profil = [[1.18, BAS, 0.55], [L, 0.8, 0.85], [L, EPAULE, 1]];
        for (var k = 1; k < 10; k++) {
            var a = Math.PI * k / 10;
            profil.push([L * Math.cos(a), EPAULE + (HAUT - EPAULE) * Math.sin(a), 0.75 + 0.45 * Math.sin(a)]);
        }
        profil.push([-L, EPAULE, 1], [-L, 0.8, 0.85], [-1.18, BAS, 0.55]);
        // les deux bouts reculent vers le haut : on voit le nez et le pare-brise
        function bout(y) { return 3.25 - (y > 1.9 ? 0.45 * Math.pow((y - 1.9) / (HAUT - 1.9), 1.5) : 0); }
        function point(x, y, z, u, v, c) { pos.push(x, y, z); uv.push(u, v); col.push(c, c, c); }
        function groupe(i) { var n = pos.length / 3; geo.addGroup(debut, n - debut, i); debut = n; }
        function panneau(p, q, uvs) {   // bande sur toute la longueur entre deux points du profil
            var c = [[p, 1, uvs[0]], [p, -1, uvs[1]], [q, -1, uvs[2]], [p, 1, uvs[0]], [q, -1, uvs[2]], [q, 1, uvs[3]]];
            c.forEach(function (s) { point(s[0][0], s[0][1], s[1] * bout(s[0][1]), s[2][0], s[2][1], s[0][2]); });
        }
        function v(y) { return (y - BAS) / (EPAULE - BAS); }
        // côtés
        [[0, 1], [1, 2]].forEach(function (s) {
            var p = profil[s[0]], q = profil[s[1]];
            panneau(p, q, [[0, v(p[1])], [1, v(p[1])], [1, v(q[1])], [0, v(q[1])]]);
            var n = profil.length, g = profil[n - 1 - s[1]], h = profil[n - 1 - s[0]];
            panneau(g, h, [[1, v(g[1])], [0, v(g[1])], [0, v(h[1])], [1, v(h[1])]]);   // texte à l'endroit
        });
        groupe(0);
        // toit arrondi
        for (var i = 2; i < profil.length - 3; i++) {
            var u0 = (i - 2) / 10, u1 = (i - 1) / 10;
            panneau(profil[i], profil[i + 1], [[u0, 0], [u0, 1], [u1, 1], [u1, 0]]);
        }
        groupe(1);
        // les deux faces
        [1, -1].forEach(function (s) {
            for (var j = 1; j < profil.length - 1; j++) {
                [profil[0], profil[j], profil[j + 1]].forEach(function (p) {
                    point(p[0], p[1], s * bout(p[1]), 0.5 + s * p[0] / (2 * L), (p[1] - BAS) / (HAUT - BAS), 1);
                });
            }
        });
        groupe(2);
        // dessous : châssis, tampons et roues
        function ajoute(g, x, y, z, lumiere) {
            g.translate(x, y, z);
            var t = g.toNonIndexed().attributes.position;
            for (var n = 0; n < t.count; n++) point(t.getX(n), t.getY(n), t.getZ(n), 0, 0, lumiere);
        }
        ajoute(new THREE.BoxGeometry(2.2, 0.25, 6.3), 0, 0.47, 0, 1);
        [1, -1].forEach(function (s) {
            ajoute(new THREE.BoxGeometry(2.3, 0.2, 0.25), 0, 0.62, s * 3.25, 2.5);
            [1.4, 2.3].forEach(function (z) {
                [1.05, -1.05].forEach(function (x) {
                    var roue = new THREE.CylinderGeometry(0.36, 0.36, 0.22, 14);
                    roue.rotateZ(Math.PI / 2);
                    ajoute(roue, x, 0.36, s * z, 2);
                    var moyeu = new THREE.CylinderGeometry(0.13, 0.13, 0.26, 10);
                    moyeu.rotateZ(Math.PI / 2);
                    ajoute(moyeu, x, 0.36, s * z, 6);
                });
            });
        });
        groupe(3);
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
        geo.computeVertexNormals();
        return cacheForme = geo;
    }
    var trains = [
        wagon({ corps: "#c92a2a", bande: "#f5ecd7", texte: "#8f1d1d", nom: "さくら", kanji: "桜" }),
        wagon({ corps: "#f5ecd7", bande: "#e9709f", texte: "#ffffff", nom: "はなみ", kanji: "花" }),
        wagon({ corps: "#24406e", bande: "#f5ecd7", texte: "#24406e", nom: "ふじ", kanji: "富" })
    ];

    var habiller = window.useSubwayTrain;
    window.useSubwayTrain = function (train) {
        if (selectedMap !== "sakura") return habiller.apply(this, arguments);
        var normaux = subwayObstacles.trains;
        subwayObstacles.trains = trains;
        habiller.apply(this, arguments);
        subwayObstacles.trains = normaux;
    };

    // le grand train devient une rame japonaise : 7 wagons collés de la même couleur
    var habillerLong = window.useLongTrain;
    window.useLongTrain = function (train) {
        habillerLong.apply(this, arguments);   // réglages du grand train (longueur, collisions)
        if (selectedMap !== "sakura") return;
        train.children.slice().forEach(function (child) {
            if (child !== train.userData.rampGroup) train.remove(child);
        });
        var modele = trains[Math.floor(Math.random() * trains.length)];
        var longueur = LONG_TRAIN_LENGTH / 7;
        for (var i = 0; i < 7; i++) {
            var w = subwayMesh(modele);
            w.scale.z = longueur / 6.5;
            w.position.z = 6.5 - longueur * (i + 0.5);   // l'avant au même endroit qu'avant
            train.add(w);
        }
    };

    // mode lave : on rehausse les portiques pour que la caméra passe toujours dessous
    var portiquesHauts = false;
    function rehausserPortiques(oui) {
        if (oui === portiquesHauts || !decor.children.length) return;
        portiquesHauts = oui;
        var faites = new Set(), v = new THREE.Vector3();
        decor.children.forEach(function (piece) {
            piece.traverse(function (o) {
                if (!o.isMesh || faites.has(o.geometry)) return;
                faites.add(o.geometry);
                var vers = new THREE.Matrix4();
                for (var p = o; p !== piece; p = p.parent) { p.updateMatrix(); vers.premultiply(p.matrix); }
                var retour = vers.clone().invert(), pos = o.geometry.attributes.position, g = o.geometry;
                if (!g.userData.origine) {
                    var hauts = [];
                    for (var i = 0; i < pos.count; i++) {
                        v.fromBufferAttribute(pos, i);
                        var brut = v.clone();
                        v.applyMatrix4(vers);
                        // sommets des portiques : au-dessus de la voie, très haut
                        if (v.y * SUBWAY_SCALE * DECOR_HAUTEUR > 12 && Math.abs(v.z * SUBWAY_SCALE) < 10) {
                            v.y += 10 / (SUBWAY_SCALE * DECOR_HAUTEUR);
                            hauts.push({ i: i, bas: brut, haut: v.clone().applyMatrix4(retour) });
                        }
                    }
                    g.userData.origine = hauts;
                }
                g.userData.origine.forEach(function (s) {
                    var c = oui ? s.haut : s.bas;
                    pos.setXYZ(s.i, c.x, c.y, c.z);
                });
                pos.needsUpdate = true;
                g.computeBoundingBox();
                g.computeBoundingSphere();
            });
        });
    }

    function afficher(oui) {
        decor.visible = oui && !isPotato();
        petales.visible(oui && !isPotato());
    }

    // TEMPORAIRE : on ne joue que sur la map Japon (solo et 1v1).
    // Mettre false pour revoir les autres maps.
    var SEULEMENT_JAPON = true;
    if (SEULEMENT_JAPON) {
        var cache = document.createElement("style");
        cache.textContent = '#map-screen .map-card:not([data-map="sakura"]){display:none!important}' +
            '#map-screen .map-list{grid-template-columns:minmax(0,560px)!important;justify-content:center}';
        document.head.appendChild(cache);
        selectedMap = "sakura";
    }

    var choisir = window.selectMap;
    window.selectMap = function (nom) {
        if (SEULEMENT_JAPON) nom = "sakura";
        if (nom !== "sakura") { afficher(false); return choisir.apply(this, arguments); }
        choisir.call(this, "subway");     // remet le ciel de jour et cache les autres décors
        selectedMap = "sakura";
        subwayDecor.visible = false;
        applyMapSky();
        afficher(true);
    };

    var ciel = window.applyMapSky;
    window.applyMapSky = function () {
        if (selectedMap !== "sakura") { afficher(false); return ciel.apply(this, arguments); }
        setStpeteNight(true);     // ciel sombre et lune
        snow.visible = false;     // sans la neige de St. Petersburg
        scene.background = new THREE.Color(0x2a1848);
        scene.fog = new THREE.Fog(0x2a1848, 60, 210);
        floor.material.color.setHex(0x3a3058);
        afficher(true);
    };

    // appelé à chaque image de la partie : on fait défiler le décor
    var monde = NeonWorld.update;
    NeonWorld.update = function (sc, vitesse, map, visible) {
        monde.call(this, sc, vitesse, map, visible && map !== "sakura");
        var dt = Math.min(horloge.getDelta(), 0.05);
        if (map !== "sakura") return;
        decor.position.y = selectedMode === "lava" ? -4 : 0;
        rehausserPortiques(selectedMode === "lava");
        afficher(selectedMode !== "metro");
        decor.children.forEach(function (piece) {
            piece.position.z += vitesse;
            if (piece.position.z > SUBWAY_STEP) piece.position.z -= SUBWAY_COUNT * SUBWAY_STEP;
        });
        petales.update(dt, camera);
    };
})();
