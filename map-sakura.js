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
                    var m = new THREE.MeshBasicMaterial({ map: o.material.map, side: THREE.DoubleSide });
                    m.userData.shared = true;
                    materiaux.set(o.material, m);
                }
                var mesh = new THREE.Mesh(o.geometry, materiaux.get(o.material));
                mesh.applyMatrix4(o.matrixWorld);
                model.add(mesh);
            });
        });
        model.position.set(109.6, -0.21, 23.65);
        var segment = new THREE.Group();
        segment.add(model);
        closeSides(segment, {
            rock: "#e8dcc0", shades: ["#d9cbab", "#f2e8d0", "#cbbb98", "#eee2c6"],
            wallTint: 0xffffff, ground: 0x8a7458, center: 0
        });
        for (var i = 0; i < SUBWAY_COUNT; i++) {
            var piece = segment.clone();
            piece.rotation.y = Math.PI / 2;
            piece.scale.setScalar(SUBWAY_SCALE);
            piece.position.z = -i * SUBWAY_STEP;
            decor.add(piece);
        }
        NeonWorld.smooth(decor);
    }, undefined, function (e) { console.error("Impossible de charger japon-sakura.glb", e); });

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
        setStpeteNight(false);
        scene.background = new THREE.Color(0xffd9e8);
        scene.fog = new THREE.Fog(0xffd9e8, 70, 230);
        floor.material.color.setHex(0x8a7458);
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
