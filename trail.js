/* trail.js — traînées. ÉCHO DE VOIE : des doubles translucides du perso
   restent derrière lui quand il change de voie. */
(function () {
    "use strict";
    var LIFE = 30, EVERY = 4, MAX_PER_MOVE = 3, DRIFT = 0.09, COLOR = 0x35dcff, OPACITY = 0.35;
    var ghosts = [], tick = 0, made = 0, lastTarget = null, v = new THREE.Vector3();

    function equipped() { return localStorage.getItem("neonEquippedTrail") || ""; }
    var COLORS = { lane_echo: 0x35dcff, echo_arc: null };
    // un ancien écho supprimé qui était équipé est remplacé par l'écho de base
    if (equipped() && !(equipped() in COLORS)) localStorage.setItem("neonEquippedTrail", "lane_echo");
    function equip(id) { localStorage.setItem("neonEquippedTrail", id); clear(); }

    var keep = {}; // une matière gardée par type : évite de recompiler le shader à chaque fois
    function remove(g) {
        if (g.group.parent) g.group.parent.remove(g.group);
        // la géométrie est celle du perso : on ne la détruit pas
        g.group.children.forEach(function (m) { if (m.isSkinnedMesh && m.skeleton.dispose) m.skeleton.dispose(); });
        g.materials.forEach(function (m) { if (m !== keep[m.skinning]) m.dispose(); });
    }
    function clear() { ghosts.forEach(remove); ghosts = []; tick = 0; made = 0; lastTarget = null; }

    // fige la pose actuelle : on recopie seulement les os, la carte graphique fait le reste
    function snapshot(scene, player) {
        var source = player.userData.characterModel || player;
        var color = COLORS[equipped()] || new THREE.Color().setHSL(performance.now() / 1500 % 1, 1, 0.6);
        var group = new THREE.Group(), materials = {};
        function material(skinned) {
            if (!materials[skinned]) {
                materials[skinned] = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: OPACITY, depthWrite: false, skinning: skinned });
                if (!keep[skinned]) keep[skinned] = materials[skinned];
            }
            return materials[skinned];
        }
        player.updateMatrixWorld(true);
        source.traverseVisible(function (o) {
            if (!o.isMesh) return;
            var mesh;
            if (o.isSkinnedMesh) {
                var bones = o.skeleton.bones.map(function (b) {
                    var copy = new THREE.Object3D();
                    copy.matrixWorld.copy(b.matrixWorld);
                    return copy;
                });
                mesh = new THREE.SkinnedMesh(o.geometry, material(true));
                mesh.bind(new THREE.Skeleton(bones, o.skeleton.boneInverses), o.bindMatrix);
                mesh.bindMode = "detached";
                mesh.matrix.copy(o.bindMatrix);
            } else {
                mesh = new THREE.Mesh(o.geometry, material(false));
                mesh.matrix.copy(o.matrixWorld);
            }
            mesh.matrixAutoUpdate = false;
            mesh.frustumCulled = false;
            group.add(mesh);
        });
        scene.add(group);
        ghosts.push({ group: group, materials: Object.keys(materials).map(function (k) { return materials[k]; }), life: LIFE });
    }

    // appelée à chaque pas de jeu
    function update(scene, player, targetX) {
        for (var i = ghosts.length - 1; i >= 0; i--) {
            var g = ghosts[i];
            g.life--;
            g.group.position.z += DRIFT;
            g.materials.forEach(function (m) { m.opacity = OPACITY * g.life / LIFE; });
            if (g.life <= 0) { remove(g); ghosts.splice(i, 1); }
        }
        if (!(equipped() in COLORS) || !player) return;
        // nouveau changement de voie : on repart de zéro (3 traces par déplacement)
        if (lastTarget !== targetX) { lastTarget = targetX; tick = 0; made = 0; }
        if (Math.abs(targetX - player.position.x) < 0.25) { tick = 0; return; }
        if (made < MAX_PER_MOVE && tick++ % EVERY === 0) { snapshot(scene, player); made++; }
    }

    window.NeonTrail = { update: update, clear: clear, equip: equip, equipped: equipped };
})();
