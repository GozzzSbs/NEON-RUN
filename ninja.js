/* ninja.js — skin NINJA : chargement et animations (jeu, menu, boutique, inventaire)
   ninja.glb contient une seule animation (~9,3 s). La course est calculée ici sur le
   squelette ; le salto et la position groupée sont repris de l'animation d'origine. */
(function () {
    "use strict";
    var STAND = 6.2;                 // pose debout dans l'animation
    var FLIP_A = 1.22, FLIP_B = 2.05; // salto avant
    var TUCK = 1.43;                 // position groupée (roulade)
    // mesures de la pose debout, en unités du fichier
    var GROUND = -1.283, TALL = 2.5, CX = -0.05, CZ = 0.15;

    function create(gltf, height) {
        var scene = gltf.scene, root = new THREE.Group(), inner = new THREE.Group();
        var k = height / TALL;
        inner.scale.setScalar(k);
        inner.add(scene);
        root.add(inner);

        var bones = {};
        scene.traverse(function (o) {
            // noms du type "L_Leg_jnt_018" -> "L_Leg"
            var m = /^(.*?)_jnt_\d+$/.exec(o.name);
            if (m) bones[m[1]] = o;
            if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; }
        });

        // Les pistes sont lues directement (sans AnimationMixer) : chaque pose écrase
        // complètement les os, y compris ceux modifiés par la course.
        var clip = gltf.animations[0];
        var tracks = clip.tracks.map(function (track) {
            return { value: track.createInterpolant(), bone: THREE.PropertyBinding.create(scene, track.name) };
        });

        var head = new THREE.Object3D();
        root.add(head);

        var v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
        var q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();

        // position d'un os dans le repère du personnage
        function local(bone, out) {
            bone.getWorldPosition(out);
            return inner.worldToLocal(out);
        }

        // applique une rotation exprimée dans le repère du personnage
        function turn(bone, delta) {
            inner.getWorldQuaternion(q1);
            q2.copy(q1).multiply(delta).multiply(q1.invert()); // rotation en repère monde
            bone.getWorldQuaternion(q3);
            q3.premultiply(q2);
            bone.parent.getWorldQuaternion(q1);
            bone.quaternion.copy(q1.invert().multiply(q3));
            bone.updateMatrixWorld(true);
        }

        // oriente un membre (os -> os enfant) dans la direction voulue
        function aim(bone, child, x, y, z) {
            if (!bone || !child) return;
            local(bone, v1);
            local(child, v2).sub(v1).normalize();
            v3.set(x, y, z).normalize();
            turn(bone, new THREE.Quaternion().setFromUnitVectors(v2, v3));
        }

        function at(t) {
            tracks.forEach(function (tr) { tr.bone.setValue(tr.value.evaluate(t), 0); });
            root.updateWorldMatrix(true, true);
        }

        // garde le personnage centré ; lift = hauteur voulue des hanches (null = pieds au sol)
        function place(hipY) {
            inner.position.set(0, 0, 0);
            inner.updateMatrixWorld(true);
            local(bones.Root, v1);
            var y;
            if (hipY === null) {
                var low = Math.min(local(bones.L_Foot, v2).y, local(bones.R_Foot, v3).y);
                y = -GROUND - (low + 1.07); // -1.07 : cheville quand le pied touche le sol
            } else {
                y = hipY - v1.y;
            }
            inner.position.set((CX - v1.x) * k, y * k, (CZ - v1.z) * k);
            if (hipY === null) inner.position.x = -CX * k, inner.position.z = -CZ * k;
            inner.updateMatrixWorld(true);
            if (bones.Head) {
                bones.Head.getWorldPosition(v2);
                root.worldToLocal(v2);
                head.position.copy(v2);
                head.position.y += 0.3 * k;
            }
        }

        function run(phase) {
            at(STAND);
            var lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.22);
            if (bones.LowerSpine) turn(bones.LowerSpine, lean);
            [["L", 1, 0], ["R", -1, Math.PI]].forEach(function (s) {
                var n = s[0], side = s[1], p = phase + s[2];
                var thigh = 0.75 * Math.sin(p);
                var shin = thigh - 0.2 - 1.2 * Math.max(0, Math.cos(p));
                var arm = -0.8 * Math.sin(p);
                var fore = arm + 1.4;
                aim(bones[n + "_Leg"], bones[n + "_Knee"], side * 0.08, -Math.cos(thigh), Math.sin(thigh));
                aim(bones[n + "_Knee"], bones[n + "_Foot"], side * 0.04, -Math.cos(shin), Math.sin(shin));
                aim(bones[n + "_Shoulder"], bones[n + "_Elbow"], side * 0.35, -Math.cos(arm), Math.sin(arm));
                aim(bones[n + "_Elbow"], bones[n + "_Hand"], side * 0.1, -Math.cos(fore), Math.sin(fore));
            });
            place(null);
        }

        // progress : 0 (décollage) -> 1 (atterrissage)
        function jump(progress) {
            var p = Math.max(0, Math.min(1, progress));
            at(FLIP_A + (FLIP_B - FLIP_A) * p);
            place(-0.18);
        }

        function slide() {
            at(TUCK);
            place(-0.18);
        }

        // toute la chorégraphie, en boucle (menu, boutique)
        var time = 0;
        function show(dt) {
            time = (time + dt) % clip.duration;
            at(time);
            inner.position.set(-CX * k, -GROUND * k, -CZ * k);
        }

        show(0);
        return { model: root, head: head, run: run, jump: jump, slide: slide, show: show,
                 still: function () { at(STAND); inner.position.set(-CX * k, -GROUND * k, -CZ * k); } };
    }

    window.NinjaSkin = { file: "ninja.glb", create: create };
})();
