/* map-gare.js — zone « gare de village » à la suite de la map Japon (modèles originaux) */
(function () {
    var J = T;   // objets partagés du jeu (jeu.js)
    var PAS = 38.5 * 1.36, NORMAL = 8, GARE = 5;   // 8 tronçons Japon puis 5 de gare, en boucle
    var direct = /[?&]gare/.test(location.search); // ?gare : commence dans la gare (pour tester)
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
                bloc(0x5c5890, 9, 14, 6, s * 11, 6.5, PAS / 2 - 3);
                ajoute(0x3d3566, new THREE.ConeGeometry(12, 18, 6), s * 16, 17, PAS / 2 - 3);
            });
            bloc(0x5c5890, 31, 4, 6, 0, 15, PAS / 2 - 3);
            bloc(0xc92a2a, 14, 0.7, 6.4, 0, 13, PAS / 2 - 3);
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
        decor.children.forEach(function (p, i) {
            if (avant[i] === undefined) etat[i] = direct ? (i < 2 ? 1 : 2) : 0;
            else if (p.position.z < avant[i] - PAS) {      // le tronçon repart au fond
                var n = compte++ % (NORMAL + GARE);
                etat[i] = n < NORMAL ? 0 : (n === NORMAL ? 1 : 2);
            }
            avant[i] = p.position.z;
            var cle = i + "_" + etat[i];
            for (var t = 1; t <= 2; t++) if (pieces[i + "_" + t]) pieces[i + "_" + t].visible = false;
            if (etat[i]) {
                if (!pieces[cle]) groupe.add(pieces[cle] = troncon(etat[i] === 1));
                pieces[cle].visible = true;
                pieces[cle].position.z = p.position.z;
            }
            p.visible = !etat[i];
        });
    };
})();
