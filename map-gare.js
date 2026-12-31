/* map-gare.js — zone « gare de village » à la suite de la map Japon (modèles originaux) */
(function () {
    var J = T;   // objets partagés du jeu (jeu.js)
    var PAS = 38.5 * 1.36, SUITE = [0,0,0,0,4,4,4,0,0,5,5,5,1,2,2,2,2,3,3,3,3];   // 0 Japon, 1-2 gare, 3 tunnel, 4 bambous, 5 étang   // 8 tronçons Japon puis 5 de gare, en boucle
    var direct = /[?&](gare|tunnel|bambou|etang)/.exec(location.search); // ?gare : commence dans la gare (pour tester)
    var groupe = new THREE.Group(), pieces = [], etat = [], avant = [], compte = 0, decor = null;

    function canevas(texte) {
        var c = document.createElement("canvas"); c.width = 512; c.height = 128;
        var g = c.getContext("2d");
        g.fillStyle = "#f5ecd7"; g.fillRect(0, 0, 512, 128);
        g.fillStyle = "#c92a2a"; g.fillRect(0, 104, 512, 24);
        g.fillStyle = "#241c30"; g.font = "bold 68px sans-serif"; g.textAlign = "center";
        g.fillText(texte, 256, 78);
        return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) });
    }

    // toutes les formes d'une même couleur sont fusionnées : peu d'objets à dessiner
    function troncon(entree) {
        var lots = {};
        function ajoute(couleur, geo, x, y, z, rz) {
            if (rz) geo.rotateZ(rz);
            geo.translate(x, y, z);
            var p = geo.index ? geo.toNonIndexed() : geo, t = lots[couleur] || (lots[couleur] = []);
            Array.prototype.push.apply(t, p.attributes.position.array);
        }
        function bloc(c, l, h, p, x, y, z, rz) { ajoute(c, new THREE.BoxGeometry(l, h, p), x, y, z, rz); }
        [-1, 1].forEach(function (s) {
            bloc(0x2c2540, 30, 0.3, PAS, s * 20.5, -0.6, 0);              // sol
            bloc(0x8a5a36, 3.6, 1.3, PAS, s * 7.5, 0.15, 0);              // quai en bois
            bloc(0xffd34d, 0.25, 0.06, PAS, s * 5.9, 0.83, 0);            // bande de bord
            for (var z = -20; z <= 20; z += 13.3) {
                bloc(0x241c30, 0.2, 3.2, 0.2, s * 6.6, 2.4, z);           // lanterne
                bloc(0xffc766, 0.8, 0.9, 0.8, s * 6.6, 4.3, z);
                bloc(0xc92a2a, 1.1, 0.15, 1.1, s * 6.6, 4.85, z);
            }
            [-17, 0, 17].forEach(function (z, i) {                         // maisons à toit relevé
                var x = s * (14 + (i % 2) * 2), h = 4 + i % 2 * 1.5;
                bloc(i % 2 ? 0xe8dcc0 : 0xd9c8a8, 6, h, 10, x, h / 2 - 0.4, z);
                bloc(0xffc766, 0.1, 1.5, 2, x - s * 3.05, 2, z - 2.5);
                bloc(0xffc766, 0.1, 1.5, 2, x - s * 3.05, 2, z + 2.5);
                [-1, 1].forEach(function (k) {
                    bloc(0x24406e, 4.6, 0.35, 11.4, x + k * 2, h + 0.5, z, -k * 0.4);
                    bloc(0x24406e, 1.4, 0.35, 11.4, x + k * 4.5, h - 0.25, z, k * 0.15);
                });
                bloc(0xc92a2a, 0.5, 0.45, 11.6, x, h + 1.45, z);
            });
            [-9, 9].forEach(function (z) {                                  // cerisiers
                bloc(0x4a2f2a, 0.6, 4, 0.6, s * 10.5, 1.6, z);
                [[0, 4.6, 0, 1.9], [1, 3.8, 1.2, 1.3], [-0.8, 4, -1.3, 1.4]].forEach(function (b) {
                    ajoute(0xe9709f, new THREE.IcosahedronGeometry(b[3], 0), s * 10.5 + b[0], b[1], z + b[2]);
                });
            });
            ajoute(0x3d3566, new THREE.ConeGeometry(18, 22, 6), s * 36, 9, s * 8); // montagnes
        });
        if (entree) {                                                      // tunnel d'entrée
            [-1, 1].forEach(function (s) {
                bloc(0x5c5890, 9, 20, 6, s * 11, 9.5, PAS / 2 - 3);
                ajoute(0x3d3566, new THREE.ConeGeometry(12, 18, 6), s * 16, 17, PAS / 2 - 3);
            });
            bloc(0x5c5890, 31, 4, 6, 0, 21, PAS / 2 - 3);
            bloc(0xc92a2a, 14, 0.7, 6.4, 0, 19, PAS / 2 - 3);
        }
        var g = new THREE.Group();
        Object.keys(lots).forEach(function (c) {
            var geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.Float32BufferAttribute(lots[c], 3));
            g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: +c })));
        });
        var panneau = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), canevas("さくら駅"));
        panneau.position.set(-7.6, 3, 6);
        g.add(panneau);
        return g;
    }

    // tunnel : chaque paire de lanternes s'allume quand on arrive dessus
    var toile = document.createElement("canvas"); toile.width = toile.height = 64;
    var d = toile.getContext("2d"), r = d.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,210,120,1)"); r.addColorStop(1, "rgba(255,140,40,0)");
    d.fillStyle = r; d.fillRect(0, 0, 64, 64);
    var lueur = new THREE.CanvasTexture(toile);

    function tunnel() {
        var g = new THREE.Group(), R = 10.5, HAUT = 1.75;   // voûte étirée : la caméra sur les trains passe dessous
        function mat(c) { return new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }); }
        function pose(geo, m, x, y, z) { var o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; }
        // voûte arrondie, en dégradé : claire en bas, sombre en haut
        var voute = new THREE.CylinderGeometry(R, R, PAS, 40, 1, true, Math.PI / 2, Math.PI);
        voute.rotateX(Math.PI / 2);
        var p = voute.attributes.position, couleurs = [], bas = new THREE.Color(0x4a3d66), haut = new THREE.Color(0x140f24);
        for (var n = 0; n < p.count; n++) {
            var c = bas.clone().lerp(haut, Math.max(0, p.getY(n)) / R);
            couleurs.push(c.r, c.g, c.b);
        }
        voute.setAttribute("color", new THREE.Float32BufferAttribute(couleurs, 3));
        pose(voute, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0).scale.y = HAUT;
        [-1, 1].forEach(function (s) {
            pose(new THREE.BoxGeometry(4.4, 0.6, PAS), mat(0x2c2540), s * 8.1, -0.2, 0);
            pose(new THREE.BoxGeometry(0.15, 0.12, PAS), mat(0xffb35c), s * 5.9, 0.16, 0);   // liseré lumineux
        });
        g.userData.lampes = [];
        var boule = new THREE.SphereGeometry(0.75, 20, 14), chapeau = new THREE.CylinderGeometry(0.42, 0.42, 0.22, 16);
        for (var i = 0; i < 3; i++) {
            var z = PAS / 2 - PAS / 3 * (i + 0.5);
            pose(new THREE.TorusGeometry(R - 0.2, 0.22, 8, 40, Math.PI), mat(0x9e2b2b), 0, 0, z).scale.y = HAUT;   // arceau rouge
            var papier = mat(0x4a2430);
            var halo = new THREE.SpriteMaterial({ map: lueur, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
            [-1, 1].forEach(function (s) {
                var x = s * 7.2;
                pose(boule, papier, x, 5.4, z).scale.y = 1.25;
                pose(chapeau, mat(0x1c1420), x, 6.4, z);
                pose(chapeau, mat(0x1c1420), x, 4.4, z);
                pose(new THREE.BoxGeometry(0.06, 6.8, 0.06), mat(0x1c1420), x, 9.9, z);
                var h = new THREE.Sprite(halo); h.position.set(x, 5.4, z); h.scale.set(4.5, 4.5, 1); g.add(h);
            });
            g.userData.lampes.push({ z: z, papier: papier, halo: halo, feu: 0 });
        }
        return g;
    }

    // bambous (4) et étang avec pont et pagode (5)
    function nature(type) {
        var lots = {}, g = new THREE.Group();
        function ajoute(c, geo, x, y, z, rz) {
            if (rz) geo.rotateZ(rz);
            geo.translate(x, y, z);
            var p = geo.index ? geo.toNonIndexed() : geo, t = lots[c] || (lots[c] = []);
            Array.prototype.push.apply(t, p.attributes.position.array);
        }
        function bloc(c, l, h, p, x, y, z, rz) { ajoute(c, new THREE.BoxGeometry(l, h, p), x, y, z, rz); }
        [-1, 1].forEach(function (s) {
            if (type === 4) {
                bloc(0x1f3a34, 30, 0.3, PAS, s * 20.5, -0.6, 0);
                for (var n = 0; n < 70; n++) {
                    var x = s * (6.5 + (n * 7.3) % 13), z = -PAS / 2 + (n * 11.9) % PAS, h = 10 + n % 7;
                    var vert = [0x3f8f5a, 0x2f7350, 0x5aa668][n % 3];
                    ajoute(vert, new THREE.CylinderGeometry(0.16, 0.22, h, 6), x, h / 2 - 0.5, z);
                    for (var y = 2; y < h; y += 2.4) ajoute(0x9fd08a, new THREE.CylinderGeometry(0.25, 0.25, 0.1, 6), x, y, z);
                    for (var f = 0; f < 4; f++) {
                        var feuille = new THREE.OctahedronGeometry(1);
                        feuille.scale(1.1, 0.12, 0.28); feuille.rotateZ(-0.5); feuille.rotateY(f * 1.6 + n);
                        ajoute(vert, feuille, x + Math.cos(f * 1.6 + n) * 0.7, h - f * 0.7, z - Math.sin(f * 1.6 + n) * 0.7);
                    }
                }
            } else {
                bloc(0x1d4a86, 30, 0.3, PAS, s * 20.5, -0.6, 0);             // eau
                bloc(0x8a86a0, 0.8, 0.7, PAS, s * 5.9, -0.1, 0);             // bordure de pierre
                for (var k = 0; k < 9; k++) {                                // carpes
                    var koi = new THREE.SphereGeometry(0.5, 8, 6);
                    koi.scale(0.6, 0.15, 1.7); koi.rotateY(k);
                    ajoute(k % 3 ? 0xff8a3d : 0xf5ecd7, koi, s * (7.5 + k % 4 * 1.7), -0.4, -24 + k * 5.7);
                }
                for (var a = -6; a <= 6; a++) {                              // pont rouge arqué
                    var pz = 12 + a * 1.2, py = 2.6 * (1 - a * a / 36);
                    bloc(0xc92a2a, 4, 0.35, 1.3, s * 11, py, pz);
                    [-2, 2].forEach(function (dx) { bloc(0x8f1d1d, 0.18, 1.1, 0.18, s * 11 + dx, py + 0.7, pz); });
                }
            }
        });
        if (type === 5) for (var e = 0; e < 5; e++) {                        // pagode à 5 étages
            var l = 7 - e * 0.9, y = e * 3.4;
            bloc(0xe8dcc0, l * 0.7, 2.4, l * 0.7, -18, y + 1, -10);
            var toit = new THREE.ConeGeometry(l * 0.85, 1.5, 4);
            toit.rotateY(Math.PI / 4);
            ajoute(0x24406e, toit, -18, y + 2.9, -10);
            bloc(0xffc766, 0.1, 0.9, 1, -18 + l * 0.36, y + 1.2, -10);
        }
        Object.keys(lots).forEach(function (c) {
            var geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.Float32BufferAttribute(lots[c], 3));
            g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: +c })));
        });
        return g;
    }

    // mont Fuji au loin
    var fuji = new THREE.Group();
    [[0x3b3470, 8, 75, 55, 0], [0xdfe4ff, 8, 24, 17, 19.2]].forEach(function (f) {
        var m = new THREE.Mesh(new THREE.CylinderGeometry(f[1] * (f[4] ? 1.05 : 1), f[2], f[3], 40, 1),
            new THREE.MeshBasicMaterial({ color: f[0], fog: false }));
        m.position.y = f[4]; fuji.add(m);
    });
    fuji.position.set(0, 16, -260); fuji.scale.z = 0.2; groupe.add(fuji);

    // lanternes volantes et lucioles
    function nuee(n, taille, couleur, l, bas, haut) {
        var pos = [];
        for (var i = 0; i < n; i++) {
            var cote = Math.random() < 0.5 ? -1 : 1;
            pos.push(cote * (6 + Math.random() * l), bas + Math.random() * haut, -Math.random() * 160);
        }
        var geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        var p = new THREE.Points(geo, new THREE.PointsMaterial({ map: lueur, color: couleur, size: taille,
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        p.frustumCulled = false; groupe.add(p); return p;
    }
    var volantes = nuee(35, 3.2, 0xffb060, 40, 8, 30), lucioles = nuee(90, 0.45, 0xd8ff7a, 12, 0.5, 5);

    // dragon qui traverse le ciel toutes les 20 secondes
    var dragon = [];
    for (var q = 0; q < 24; q++) {
        var anneau = new THREE.Mesh(q ? new THREE.SphereGeometry(1.5 - q * 0.045, 10, 8) : new THREE.BoxGeometry(3.4, 2.4, 3),
            new THREE.MeshBasicMaterial({ color: q % 3 ? 0xc92a2a : 0xffc94d, fog: false }));
        groupe.add(anneau); dragon.push(anneau);
    }
    function animer() {
        var t = performance.now() / 1000;
        volantes.position.y = Math.sin(t * 0.5) * 1.5;
        lucioles.position.set(Math.sin(t * 1.7) * 0.4, Math.sin(t * 2.3) * 0.4, 0);
        dragon.forEach(function (a, i) {
            var u = (t % 20) - i * 0.13;
            a.visible = u > 0 && u < 12;
            a.position.set(-70 + u * 12, 30 + Math.sin(u * 2.4) * 4, -130);
        });
    }

    function recommencer() { compte = 0; avant = []; etat = []; }

    var demarrer = J.startGame;
    J.startGame = function () { recommencer(); return demarrer.apply(this, arguments); };

    var monde = J.NeonWorld.update;
    J.NeonWorld.update = function (sc, vitesse, map, visible) {
        monde.apply(this, arguments);
        if (map !== "sakura" || J.selectedMode === "lava") { groupe.visible = false; return; }
        if (!decor) {
            decor = sc.children.filter(function (o) {
                return o !== groupe && o.visible && o.children.length === 9 && o.children[8].position.z < -300;
            })[0];
            if (!decor) return;
            sc.add(groupe);
        }
        groupe.visible = decor.visible;
        animer();
        decor.children.forEach(function (p, i) {
            if (avant[i] === undefined) etat[i] = !direct ? 0 : direct[1] === "gare" ? (i < 2 ? 1 : 2) : { tunnel: 3, bambou: 4, etang: 5 }[direct[1]];
            else if (p.position.z < avant[i] - PAS) {      // le tronçon repart au fond
                etat[i] = SUITE[compte++ % SUITE.length];
            }
            avant[i] = p.position.z;
            var cle = i + "_" + etat[i];
            for (var t = 1; t <= 5; t++) if (pieces[i + "_" + t]) pieces[i + "_" + t].visible = false;
            if (etat[i]) {
                if (!pieces[cle]) groupe.add(pieces[cle] = etat[i] > 3 ? nature(etat[i]) : etat[i] === 3 ? tunnel() : troncon(etat[i] === 1));
                pieces[cle].visible = true;
                pieces[cle].position.z = p.position.z;
                (pieces[cle].userData.lampes || []).forEach(function (l) {
                    var proche = l.z + p.position.z > -45;          // à 45 m du joueur
                    l.feu = proche ? Math.min(1, l.feu + 0.08) : 0;
                    l.papier.color.setHex(0x4a2430).lerp(new THREE.Color(0xff9a4d), l.feu);
                    l.halo.opacity = l.feu * 0.75;
                });
            }
            p.visible = !etat[i];
        });
    };
})();
