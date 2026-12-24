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

    function remove(g) {
        if (g.group.parent) g.group.parent.remove(g.group);
        g.group.children.forEach(function (m) { m.geometry.dispose(); });
        g.material.dispose();
    }
    function clear() { ghosts.forEach(remove); ghosts = []; tick = 0; made = 0; lastTarget = null; }

    // photographie la pose actuelle du personnage, en coordonnées du monde
    function snapshot(scene, player) {
        var source = player.userData.characterModel || player;
        var material = new THREE.MeshBasicMaterial({
            color: COLORS[equipped()] || new THREE.Color().setHSL(performance.now() / 1500 % 1, 1, 0.6), transparent: true, opacity: OPACITY, depthWrite: false
        });
        var group = new THREE.Group();
        player.updateMatrixWorld(true);
        source.traverseVisible(function (o) {
            if (!o.isMesh) return;
            var src = o.geometry.attributes.position;
            var out = new Float32Array(src.count * 3);
            for (var i = 0; i < src.count; i++) {
                if (o.isSkinnedMesh) o.boneTransform(i, v);
                else v.fromBufferAttribute(src, i);
                v.applyMatrix4(o.matrixWorld).toArray(out, i * 3);
            }
            var geo = new THREE.BufferGeometry();
            geo.setAttribute("position", new THREE.BufferAttribute(out, 3));
            if (o.geometry.index) geo.setIndex(o.geometry.index.clone());
            var mesh = new THREE.Mesh(geo, material);
            mesh.frustumCulled = false;
            group.add(mesh);
        });
        scene.add(group);
        ghosts.push({ group: group, material: material, life: LIFE });
    }

    // appelée à chaque pas de jeu
    function update(scene, player, targetX) {
        for (var i = ghosts.length - 1; i >= 0; i--) {
            var g = ghosts[i];
            g.life--;
            g.group.position.z += DRIFT;
            g.material.opacity = OPACITY * g.life / LIFE;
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
