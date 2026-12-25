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
                var x = 24 + i * 122;
                rect(g, "#3a2a20", x, 58, 100, 104);
                rect(g, "#fff1cf", x + 7, 65, 86, 90);
                rect(g, "#3a2a20", x + 48, 65, 4, 90);
                rect(g, "#3a2a20", x + 7, 108, 86, 4);
            }
            rect(g, t.bande, 0, 180, 512, 62);
            g.fillStyle = t.texte;
            g.font = "bold 46px serif";
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillText(t.nom, 256, 212);
            [50, 118, 394, 462].forEach(function (x) { fleur(g, x, 211, 13); });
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
        var geometry = new THREE.BoxGeometry(2.6, 3.78, 6.5);
        geometry.translate(0, 1.89, 0);
        return { geometry: geometry, material: [cote, cote, toit, dessous, face, face] };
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

    function afficher(oui) {
        decor.visible = oui && !isPotato();
        petales.visible(oui && !isPotato());
    }

    var choisir = window.selectMap;
    window.selectMap = function (nom) {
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
        afficher(selectedMode !== "metro");
        decor.children.forEach(function (piece) {
            piece.position.z += vitesse;
            if (piece.position.z > SUBWAY_STEP) piece.position.z -= SUBWAY_COUNT * SUBWAY_STEP;
        });
        petales.update(dt, camera);
    };
})();
