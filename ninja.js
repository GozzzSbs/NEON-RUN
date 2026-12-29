/* ninja.js — skin NINJA : chargement et animations (jeu, menu, boutique, inventaire)
   ninja.glb contient une seule animation (~9,3 s). En jeu, course, saut et roulade
   sont calculés ici sur le squelette ; menu et boutique gardent l'animation d'origine. */
(function () {
    "use strict";
    var STAND = 6.2;                 // pose debout dans l'animation
    // mesures de la pose debout, en unités du fichier
    var GROUND = -1.283, TALL = 2.5, CX = -0.05, CZ = 0.15;

    // TRICKY : le fichier est un bloc figé (pose en T), sans squelette.
    // On lui en crée un, avec les mêmes noms d'os que les autres persos.
    // JAKE (départ) est dans le même cas : mêmes os, avec ses mesures à lui.
    var RIGS = {
        tricky: { hips: 0.43, head: 0.695, headCut: 0.677, armY: 0.652, armCut: 0.57, sh: 0.081, el: 0.245, ha: 0.385, tip: 0.475,
                  legCut: 0.44, lx: 0.067, ly: 0.41, kx: 0.095, ky: 0.226, fx: 0.112, fy: 0.072, ty: 0.025, boot: 0.06 },
        squelette: { hips: 0.39, head: 0.69, headCut: 0.656, armY: 0.614, armCut: 0.575, sh: 0.115, el: 0.232, ha: 0.36, tip: 0.427,
                  legCut: 0.36, lx: 0.055, ly: 0.38, kx: 0.061, ky: 0.222, fx: 0.063, fy: 0.042, ty: 0.02, boot: 0.06 },
        skull:  { hips: 0.43, head: 0.710, headCut: 0.695, armY: 0.601, armCut: 0.545, sh: 0.09, el: 0.178, ha: 0.280, tip: 0.368,
                  legCut: 0.44, lx: 0.045, ly: 0.41, kx: 0.071, ky: 0.265, fx: 0.090, fy: 0.085, ty: 0.03, boot: 0.115 },
        prince:{headW:.2,hips:.41,head:.70,headCut:.69,armY:.653,armCut:.57,sh:.10,el:.23,ha:.365,tip:.49,legCut:.40,lx:.065,ly:.39,kx:.075,ky:.245,fx:.082,fy:.085,ty:.03,boot:.07},jake:   { hips: 0.43, head: 0.71, headCut: 0.695, armY: 0.66, armCut: 0.58, sh: 0.095, el: 0.225, ha: 0.352, tip: 0.47,
                  legCut: 0.43, lx: 0.07, ly: 0.41, kx: 0.078, ky: 0.26, fx: 0.087, fy: 0.11, ty: 0.035, boot: 0.155 }
    };

    function rigStatic(model, m) {
        var jake = m === RIGS.jake;
        var mesh = null;
        model.updateMatrixWorld(true);
        model.traverse(function (o) { // le plus gros maillage = le personnage
            if (o.isMesh && (!mesh || o.geometry.attributes.position.count > mesh.geometry.attributes.position.count)) mesh = o;
        });

        var geo = mesh.geometry.clone();
        geo.applyMatrix4(mesh.matrixWorld);
        geo.computeBoundingBox();
        var box = geo.boundingBox, tall = box.max.y - box.min.y;
        // repère de travail : hauteur 1, pieds à 0, centré
        geo.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
        geo.scale(1 / tall, 1 / tall, 1 / tall);

        var bones = [], index = {};
        function bone(name, parent, x, y, z) {
            var b = new THREE.Bone();
            b.name = name + "_jnt_0";
            b.userData.at = new THREE.Vector3(x, y, z);
            b.position.copy(b.userData.at);
            if (parent) b.position.sub(parent.userData.at), parent.add(b);
            index[name] = bones.length;
            bones.push(b);
            return b;
        }
        var root = bone("Root", null, 0, m.hips, 0);
        var spine = bone("LowerSpine", root, 0, 0.50, 0);
        bone("Head", spine, 0, m.head, 0);
        [["L", 1], ["R", -1]].forEach(function (s) {
            var n = s[0] + "_", x = s[1];
            var sh = bone(n + "Shoulder", spine, x * m.sh, m.armY, 0);
            var el = bone(n + "Elbow", sh, x * m.el, m.armY, 0);
            var ha = bone(n + "Hand", el, x * m.ha, m.armY, 0);
            bone(n + "HandTip", ha, x * m.tip, m.armY, 0);
            var leg = bone(n + "Leg", root, x * m.lx, m.ly, 0);
            var kn = bone(n + "Knee", leg, x * m.kx, m.ky, -0.005);
            var ft = bone(n + "Foot", kn, x * m.fx, m.fy, -0.03);
            bone(n + "Toes", ft, x * m.fx, m.ty, 0.065);
        });

        // chaque point suit un os, avec un fondu aux articulations
        function ramp(a, b, v) { return Math.max(0, Math.min(1, (v - a) / (b - a))); }
        var pos = geo.attributes.position, joints = [], weights = [];
        for (var i = 0; i < pos.count; i++) {
            var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ax = Math.abs(x);
            var n = x > 0 ? "L_" : "R_", a = "Root", b = "Root", t = 0;
            if (y > m.headCut && Math.abs(x) < (m.headW || 9)) { a = b = "Head"; }
            else if (y > m.armCut && ax > m.sh - 0.016) {            // bras
                if (ax < (m.sh + m.el) / 2) { a = "LowerSpine"; b = n + "Shoulder"; t = ramp(m.sh - 0.016, m.sh + 0.029, ax); }
                else if (ax < (m.el + m.ha) / 2) { a = n + "Shoulder"; b = n + "Elbow"; t = ramp(m.el - 0.02, m.el + 0.02, ax); }
                else { a = n + "Elbow"; b = n + "Hand"; t = ramp(m.ha - 0.015, m.ha + 0.015, ax); }
            } else if (y < m.legCut) {                        // jambes
                if (y > 0.30) { a = n + "Leg"; b = "Root"; t = ramp(0.35, 0.44, y); }
                else if (y > 0.14) { a = n + "Knee"; b = n + "Leg"; t = ramp(0.19, 0.265, y); }
                else if (y > m.boot) { a = n + "Knee"; b = n + "Knee"; }
                else if (y > 0.06 || z < 0.035) { a = n + "Foot"; b = n + "Knee"; t = jake ? 0 : ramp(0.07, 0.10, y); } // bottes de Jake : d'un seul bloc
                else { a = n + "Foot"; b = n + "Toes"; t = ramp(0.035, 0.06, z); }
            } else { a = "Root"; b = "LowerSpine"; t = ramp(0.45, 0.55, y); }
            joints.push(index[a], index[b], 0, 0);
            weights.push(1 - t, t, 0, 0);
        }
        geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(joints, 4));
        geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));

        var old = mesh.material;
        var mat = new THREE.MeshStandardMaterial({ map: old.map, color: 0xffffff, roughness: 0.9, metalness: 0,
            side: old.side, alphaTest: old.alphaTest, skinning: true });
        var skinned = new THREE.SkinnedMesh(geo, mat);
        skinned.add(root);
        skinned.updateMatrixWorld(true);
        skinned.bind(new THREE.Skeleton(bones));

        // mêmes mesures que le ninja : hauteur, sol et centre
        var group = new THREE.Group();
        group.add(skinned);
        group.scale.setScalar(TALL);
        group.position.set(CX, GROUND, CZ);
        return group;
    }

    function create(gltf, height, kind) {
        var kareem = kind === "kareem"; // même squelette logique, mêmes animations de jeu
        var tricky = kind === "tricky" || kind === "squelette" || kind === "skull", jake = kind === "jake";
        var built = tricky || jake || kind === "prince"; // squelette fabriqué ici
        var scene = built ? rigStatic(gltf.scene, RIGS[kind]) : gltf.scene, root = new THREE.Group(), inner = new THREE.Group();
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

        var ANKLE = -GROUND - 1.07; // hauteur de la cheville quand le pied touche le sol
        var rest = [];
        if (built) {
            ANKLE = RIGS[kind].fy * TALL;
            scene.traverse(function (o) { if (o.isBone) rest.push([o, o.position.clone(), o.quaternion.clone()]); });
        }
        if (kareem) {
            var MIXAMO = { Hips: "Root", Spine: "LowerSpine", Head: "Head" };
            [["Left", "L"], ["Right", "R"]].forEach(function (s) {
                [["Arm", "Shoulder"], ["ForeArm", "Elbow"], ["Hand", "Hand"], ["HandIndex1", "HandTip"],
                 ["UpLeg", "Leg"], ["Leg", "Knee"], ["Foot", "Foot"], ["ToeBase", "Toes"]].forEach(function (p) {
                    MIXAMO[s[0] + p[0]] = s[1] + "_" + p[1];
                });
            });
            var raw = {};
            scene.traverse(function (o) {
                var m = /^mixamorig:?(\w+?)_0*\d+$/.exec(o.name);
                if (!m) return;
                raw[m[1]] = o;
                if (MIXAMO[m[1]]) bones[MIXAMO[m[1]]] = o;
            });
            // poings : on replie les doigts (mains à plat dans la pose d'origine)
            ["Left", "Right"].forEach(function (s) {
                [1, 2, 3].forEach(function (i) {
                    var f = raw[s + "HandIndex" + i];
                    if (!f) return;
                    root.updateMatrixWorld(true);
                    var q = f.getWorldQuaternion(new THREE.Quaternion());
                    q.premultiply(new THREE.Quaternion().setFromAxisAngle(
                        new THREE.Vector3(0, 0, 1), s === "Left" ? -1.25 : 1.25));
                    f.quaternion.copy(f.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
                });
            });
            // mise à l'échelle et au sol pour avoir les mêmes mesures que le ninja
            var where = function (o) {
                root.updateMatrixWorld(true);
                return inner.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
            };
            var norm = new THREE.Group();
            norm.add(scene);
            inner.add(norm);
            if (where(raw.LeftToeBase).z < where(raw.LeftFoot).z) norm.rotation.y = Math.PI;
            var low = where(raw.LeftToe_End || raw.LeftToeBase).y;
            var size = TALL / (where(raw.HeadTop_End || raw.Head).y - low);
            norm.scale.setScalar(size);
            var hips = where(raw.Hips);
            norm.position.set(CX - hips.x, GROUND - where(raw.LeftToe_End || raw.LeftToeBase).y, CZ - hips.z);
            ANKLE = where(raw.LeftFoot).y - GROUND;
            scene.traverse(function (o) {
                if (o.isBone || o.name.indexOf("mixamorig") === 0) rest.push([o, o.position.clone(), o.quaternion.clone()]);
            });
        }

        if (kareem) {
            // ses couleurs de sommets sont à zéro (corps transparent) : seule la texture doit compter
            scene.traverse(function (o) {
                if (!o.isMesh) return;
                if (o.geometry.attributes.color) o.geometry.deleteAttribute("color");
                o.material.vertexColors = false;
                o.material.transparent = false;
                o.material.emissiveIntensity = 0.3; // sinon il brille trop
                o.material.needsUpdate = true;
            });
        }

        // Les pistes sont lues directement (sans AnimationMixer) : chaque pose écrase
        // complètement les os, y compris ceux modifiés par la course.
        var clip = kareem || built ? { duration: built ? 12 : 10, tracks: [] } : gltf.animations[0];
        var tracks = clip.tracks.map(function (track) {
            return { value: track.createInterpolant(), bone: THREE.PropertyBinding.create(scene, track.name) };
        });

        if (kind === "squelette" && window.neonCouronne && bones.Head) window.neonCouronne(bones.Head);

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
            rest.forEach(function (r) { r[0].position.copy(r[1]); r[0].quaternion.copy(r[2]); });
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
                y = ANKLE - low;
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
                head.position.y += (built ? 0.68 : 0.3) * k;
            }
        }

        var X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

        function rot(bone, axis, angle) {
            if (bone) turn(bone, new THREE.Quaternion().setFromAxisAngle(axis, angle));
        }

        // Une jambe / un bras. Angles : 0 = vers le bas, positif = vers l'avant.
        // out = écartement sur le côté.
        function leg(n, side, thigh, shin, out) {
            aim(bones[n + "_Leg"], bones[n + "_Knee"], side * out, -Math.cos(thigh), Math.sin(thigh));
            aim(bones[n + "_Knee"], bones[n + "_Foot"], side * out * 0.7, -Math.cos(shin), Math.sin(shin));
        }
        function arm(n, side, upper, fore, out) {
            aim(bones[n + "_Shoulder"], bones[n + "_Elbow"], side * out, -Math.cos(upper), Math.sin(upper));
            aim(bones[n + "_Elbow"], bones[n + "_Hand"], side * out * 0.6, -Math.cos(fore), Math.sin(fore));
        }

        // Point d'accroche de la cape : haut du dos, orienté comme le torse.
        var capeAnchor = new THREE.Object3D();
        root.add(capeAnchor);
        var up = new THREE.Vector3(), right = new THREE.Vector3(), front = new THREE.Vector3();
        var basis = new THREE.Matrix4(), tiltQ = new THREE.Quaternion();

        function inRoot(bone, out) {
            bone.getWorldPosition(out);
            return root.worldToLocal(out);
        }

        // tilt : de combien le bas de la cape s'envole vers l'arrière
        function placeCape(tilt) {
            var l = bones.L_Shoulder, r = bones.R_Shoulder, spine = bones.LowerSpine;
            if (!l || !r || !spine) return;
            root.updateWorldMatrix(true, true);
            inRoot(l, v1);
            inRoot(r, v2);
            right.copy(v1).sub(v2).normalize();
            v1.add(v2).multiplyScalar(0.5);             // milieu des épaules
            up.copy(v1).sub(inRoot(spine, v3)).normalize();
            front.crossVectors(right, up).normalize();
            up.crossVectors(front, right).normalize();
            capeAnchor.position.copy(v1)
                .addScaledVector(front, -(jake ? 0.40 : 0.22) * height / 3) // Jake : dos plus épais, cape reculée
                .addScaledVector(up, 0.08 * height / 3);
            basis.makeBasis(right, up, front);
            capeAnchor.quaternion.setFromRotationMatrix(basis)
                .multiply(tiltQ.setFromAxisAngle(X, tilt * 0.75));   // cape proche du dos
        }

        // pose la boule sur le sol : ni enfoncée ni flottante pendant qu'elle tourne
        function settle() {
            var low = Infinity, s = height / 3;
            [["Head", 0.55], ["Root", 0.35], ["L_Foot", 0.2], ["R_Foot", 0.2],
             ["L_Knee", 0.2], ["R_Knee", 0.2], ["L_Hand", 0.15], ["R_Hand", 0.15]].forEach(function (b) {
                if (bones[b[0]]) low = Math.min(low, inRoot(bones[b[0]], v3).y - b[1] * s);
            });
            inner.position.y -= low;
            inner.updateMatrixWorld(true);
        }

        // poignet dans l'axe de l'avant-bras, pouce vers le haut
        function wrist(n, fore) {
            var hand = bones[n + "_Hand"], tip = bones[n + "_HandTip"], thumb = bones[n + "_Thumb"];
            if (!hand || !tip || !thumb) return;
            var axis = new THREE.Vector3(0, -Math.cos(fore), Math.sin(fore));
            aim(hand, tip, axis.x, axis.y, axis.z);
            var t = local(thumb, new THREE.Vector3()).sub(local(hand, v3)).projectOnPlane(axis).normalize();
            var u = Y.clone().projectOnPlane(axis).normalize();
            rot(hand, axis, Math.atan2(v3.crossVectors(t, u).dot(axis), t.dot(u)));
        }

        var landing = 0; // 1 juste après un saut, puis revient à 0

        // COURSE : un cycle = deux pas. 8 instants par jambe, à partir de la pose du pied :
        // appui, passage, poussée, décollage, talon vers les fesses, genou qui monte, pied qui se tend.
        var THIGH = [0.48, 0.08, -0.38, -0.62, -0.22, 0.48, 0.98, 0.82];
        var KNEE  = [0.35, 0.72,  0.35,  1.05,  1.90, 2.15, 1.45, 0.50];
        var FOOT  = [-0.2, 0.0,   0.45,  0.90,  0.65, 0.30, 0.0, -0.20]; // + = pointe vers le bas

        // courbe lisse et bouclée à travers les 8 instants (t : 0 -> 1)
        function cycle(k8, t) {
            var x = (t - Math.floor(t)) * 8, i = Math.floor(x), u = x - i;
            var a = k8[(i + 7) % 8], b = k8[i % 8], c = k8[(i + 1) % 8], d = k8[(i + 2) % 8];
            return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
        }

        function run(phase) {
            var t = phase * 0.6 / (Math.PI * 2); // cycle complet en environ 0,67 s
            var w = t * Math.PI * 2;
            // +1 = bras gauche devant (en même temps que la jambe droite), -1 = derrière
            var swingL = Math.cos(w - Math.PI * 2 * 0.25);

            at(STAND);
            var feet = ["L", "R"].map(function (n) {
                var f = bones[n + "_Foot"], toe = bones[n + "_Toes"];
                return f && toe ? local(toe, new THREE.Vector3()).sub(local(f, v3)).normalize() : null;
            });

            // buste penché, épaules qui tournent avec les bras, léger roulis
            rot(bones.LowerSpine, X, 0.22 + 0.03 * Math.cos(w * 2) + 0.3 * landing);
            rot(bones.LowerSpine, Y, -0.20 * swingL);
            rot(bones.LowerSpine, Z, 0.04 * Math.sin(w));
            // la tête reste droite et regarde devant
            rot(bones.Head, Y, 0.18 * swingL);
            rot(bones.Head, X, -0.14);

            [["L", 1, 0], ["R", -1, 0.5]].forEach(function (s, i) {
                var n = s[0], side = s[1], q = t + s[2];
                var thigh = cycle(THIGH, q) + 0.45 * landing;
                var knee = cycle(KNEE, q) + 0.8 * landing;
                leg(n, side, thigh, thigh - knee, 0.04);
                if (feet[i]) {
                    var d = feet[i].clone().applyAxisAngle(X, cycle(FOOT, q));
                    aim(bones[n + "_Foot"], bones[n + "_Toes"], d.x, d.y, d.z);
                }

                // bras : grand balancier, coude plié (plus fermé devant, plus ouvert derrière)
                var sw = swingL * side;
                var upper = -0.12 + 0.88 * sw;
                var fore = upper + 1.45 + 0.35 * sw;
                // coudes un peu écartés (visibles de dos), mains qui rentrent vers le torse devant
                aim(bones[n + "_Shoulder"], bones[n + "_Elbow"],
                    side * (0.34 - 0.08 * sw), -Math.cos(upper), Math.sin(upper));
                aim(bones[n + "_Elbow"], bones[n + "_Hand"],
                    -side * (0.05 + 0.20 * Math.max(0, sw)), -Math.cos(fore), Math.sin(fore));
                wrist(n, fore);
            });

            place(null);
            // petit temps de suspension juste après chaque poussée
            var air = Math.max(0, -Math.cos((t - 0.125) * Math.PI * 4));
            inner.position.y += 0.13 * air * air * (1 - landing) * height / 3;
            inner.updateMatrixWorld(true);
            placeCape(0.26 + 0.05 * Math.sin(w * 2));
            landing = Math.max(0, landing - 0.12);
            last = 1;
        }

        // position groupée (salto et roulade)
        function curl() {
            at(STAND);
            rot(bones.LowerSpine, X, 0.75);
            leg("L", 1, 2.0, -0.35, 0.18);
            leg("R", -1, 1.85, -0.5, 0.18);
            arm("L", 1, 0.9, 2.1, 0.3);
            arm("R", -1, 0.9, 2.1, 0.3);
        }

        function smooth(t) { return t * t * (3 - 2 * t); }

        // SAUT. progress : 0 (décollage) -> 1 (atterrissage)
        // Deux sauts en alternance. Chaque ligne : [instant, buste,
        //   cuisseG, tibiaG, cuisseD, tibiaD, écartJambes, brasG, avantBrasG, brasD, avantBrasD, écartBras]
        var JUMPS = [
            [   // salto avant : appel, corps groupé, réception
                [0.00, 0.28,  0.7, -0.2, -0.3, -1.1, 0.10,  0.5, 1.6, -0.5, 0.6, 0.6],
                [0.22, 0.55,  1.7, -0.3,  1.6, -0.4, 0.18,  1.2, 2.2,  1.2, 2.2, 0.4],
                [0.55, 0.75,  2.0, -0.35, 1.85, -0.5, 0.18, 0.9, 2.1,  0.9, 2.1, 0.3],
                [0.80, 0.40,  1.1, -0.3,  0.9, -0.5, 0.20,  1.2, 1.8,  1.2, 1.8, 1.0],
                [1.00, 0.35,  0.6, -0.3,  0.0, -0.8, 0.10,  0.4, 1.5, -0.3, 0.9, 0.7]
            ],
            [   // grande enjambée : un genou devant, l'autre jambe qui traîne
                [0.00, 0.28,  0.8, -0.2, -0.4, -1.2, 0.08, -0.6, 0.6,  0.6, 1.8, 0.6],
                [0.22, 0.25,  1.5,  0.0, -0.4, -1.6, 0.12,  0.2, 1.1,  0.4, 1.3, 1.5],
                [0.55, 0.20,  1.4,  0.1, -0.5, -1.4, 0.15,  0.3, 1.0,  0.3, 1.0, 1.7],
                [0.80, 0.22,  1.0, -0.1, -0.3, -1.1, 0.12,  0.2, 1.1,  0.2, 1.1, 1.3],
                [1.00, 0.30,  0.5, -0.3,  0.1, -0.7, 0.08,  0.3, 1.5, -0.3, 1.0, 0.7]
            ]
        ];
        var style = 1, last = 1;
        function jump(progress) {
            var p = Math.max(0, Math.min(1, progress));
            if (p < last - 0.3) style = 1 - style; // nouveau saut
            last = p;

            var keys = JUMPS[style], i = 1;
            while (i < keys.length - 1 && p > keys[i][0]) i++;
            var a = keys[i - 1], b = keys[i];
            var t = smooth((p - a[0]) / (b[0] - a[0]));
            var v = a.map(function (x, n) { return x + (b[n] - x) * t; });

            at(STAND);
            rot(bones.LowerSpine, X, v[1]);
            leg("L", 1, v[2], v[3], v[6]);
            leg("R", -1, v[4], v[5], v[6]);
            arm("L", 1, v[7], v[8], v[11]);
            arm("R", -1, v[9], v[10], v[11]);
            if (style === 0) { // un tour complet au milieu du saut
                rot(bones.Root, X, Math.PI * 2 * smooth(Math.max(0, Math.min(1, (p - 0.12) / 0.74))));
            }
            landing = p > 0.6 ? 1 : 0;
            place(1.25 * height / 3 / k); // hanches au-dessus du sol
            placeCape(0.45);
        }

        // ROULADE. progress : 0 -> 1 ; boule serrée près du sol, un tour complet
        function slide(progress) {
            var p = Math.max(0, Math.min(1, progress));
            curl();
            // la roulade démarre vite puis freine avant de se relever
            var turnP = Math.min(1, p / 0.85);
            rot(bones.Root, X, Math.PI * 2 * (1 - Math.pow(1 - turnP, 1.6)));
            landing = p > 0.7 ? 1 : 0; // on se relève en douceur dans la course
            place(0.8 * height / 3 / k);
            settle();
            placeCape(0.15);
        }

        // LÉVITATION sur l'overboard : genoux souples, bras écartés pour l'équilibre
        function float(t) {
            var a = Math.sin(t * 2.2), b = Math.sin(t * 3.1 + 1);
            at(STAND);
            rot(bones.LowerSpine, X, 0.2 + 0.07 * a);
            rot(bones.LowerSpine, Z, 0.09 * b);
            rot(bones.Head, X, -0.12);
            leg("L", 1, 0.5 + 0.14 * a, -0.3 - 0.14 * a, 0.24);
            leg("R", -1, 0.3 + 0.14 * a, -0.5 - 0.14 * a, 0.24);
            arm("L", 1, 0.25 + 0.2 * b, 0.7 + 0.25 * b, 1.3 + 0.35 * a);
            arm("R", -1, -0.15 - 0.2 * b, 0.35 - 0.25 * b, 1.3 - 0.35 * a);
            place(null);
            placeCape(0.6 + 0.15 * Math.sin(t * 7));
            landing = 0;
        }

        // LOBBY DE KAREEM (boucle de 10 s) : respire et regarde autour, salue, puis danse
        function fade(t, a, b) {
            return smooth(Math.max(0, Math.min(1, (t - a) / 0.5))) * smooth(Math.max(0, Math.min(1, (b - t) / 0.5)));
        }
        function mix(a, b, k) { return a + (b - a) * k; }

        function lobby(t) {
            var hello = fade(t, 2.2, 5.6), dance = fade(t, 6.0, 9.8);
            var breath = Math.sin(t * Math.PI * 0.8), beat = t * Math.PI * 3.6;
            var bounce = dance * Math.abs(Math.sin(beat)), sway = dance * Math.sin(beat);
            at(STAND);
            rot(bones.LowerSpine, X, 0.04 + 0.02 * breath + 0.12 * bounce);
            rot(bones.LowerSpine, Y, 0.22 * sway);
            rot(bones.LowerSpine, Z, 0.03 * Math.sin(t * Math.PI * 0.4) + 0.08 * sway - 0.06 * hello);
            rot(bones.Head, Y, 0.35 * Math.sin(t * Math.PI * 0.4) * (1 - hello) * (1 - dance));
            rot(bones.Head, Z, 0.12 * hello - 0.08 * sway);
            [["L", 1], ["R", -1]].forEach(function (s) {
                var n = s[0], side = s[1];
                var thigh = 0.42 * bounce;
                leg(n, side, thigh, -thigh, 0.11 + 0.05 * dance);
                var upper = mix(0.05 + 0.03 * breath, 0.35 + 0.55 * side * sway, dance);
                var fore = mix(0.3, 1.9 + 0.45 * side * sway, dance);
                var u = [side * mix(0.24, 0.45, dance), -Math.cos(upper), Math.sin(upper)];
                var f = [side * mix(0.12, 0.05, dance), -Math.cos(fore), Math.sin(fore)];
                if (n === "R") { // grand salut de la main droite
                    var w = [-0.95, 0.2, 0.2], h = [-0.15 + 0.5 * Math.sin(t * Math.PI * 4), 1, 0.2];
                    u = u.map(function (x, i) { return mix(x, w[i], hello); });
                    f = f.map(function (x, i) { return mix(x, h[i], hello); });
                }
                aim(bones[n + "_Shoulder"], bones[n + "_Elbow"], u[0], u[1], u[2]);
                aim(bones[n + "_Elbow"], bones[n + "_Hand"], f[0], f[1], f[2]);
            });
            place(null);
            placeCape(0.18);
        }

        // LOBBY DE TRICKY (boucle de 12 s) : main sur la hanche, signe de victoire,
        // saut avec un tour complet, puis danse bras en l'air
        function lobbyTricky(t) {
            var win = fade(t, 2.6, 5.4), spin = fade(t, 5.6, 7.6), dance = fade(t, 7.8, 11.8);
            var pose = 1 - Math.max(win, spin, dance);
            var sway = Math.sin(t * Math.PI), beat = t * Math.PI * 3;
            var hop = Math.max(0, Math.min(1, (t - 5.9) / 1.4));      // 0 -> 1 pendant le saut
            var air = Math.sin(hop * Math.PI), bob = dance * Math.abs(Math.sin(beat));
            at(STAND);
            rot(bones.LowerSpine, X, 0.03 + 0.1 * bob);
            rot(bones.LowerSpine, Z, 0.07 * pose * sway + 0.14 * dance * Math.sin(beat) - 0.08 * win);
            rot(bones.LowerSpine, Y, 0.3 * dance * Math.sin(beat / 2));
            rot(bones.Head, Z, -0.12 * pose * sway + 0.18 * win);
            rot(bones.Head, Y, 0.3 * pose * Math.sin(t * 1.3));
            [["L", 1], ["R", -1]].forEach(function (s) {
                var n = s[0], side = s[1];
                var thigh = 0.35 * bob + 0.8 * air * spin;
                leg(n, side, thigh, thigh - 0.7 * bob - 1.6 * air * spin, 0.08 + 0.06 * dance);

                // bras le long du corps
                var u = [side * 0.28, -1, 0.02], f = [side * 0.1, -1, 0.25];
                function go(k, u2, f2) {
                    u = u.map(function (v, i) { return mix(v, u2[i], k); });
                    f = f.map(function (v, i) { return mix(v, f2[i], k); });
                }
                if (n === "L") go(pose, [0.75, -0.65, -0.1], [-0.75, -0.55, 0.1]);     // main sur la hanche
                if (n === "R") go(win, [-0.85, -0.25, 0.35],
                    [-0.1 + 0.2 * Math.sin(t * 9), 1, 0.35]);                           // signe de victoire
                go(spin, [side, 0.25, 0], [side * 0.8, 0.6, 0]);                        // bras ouverts
                var up = Math.max(0, side * Math.sin(beat));
                go(dance, [side * 0.7, -0.2 + 1.1 * up, 0.2], [side * (0.3 - 0.5 * up), 0.7 + 0.3 * up, 0.4]);
                aim(bones[n + "_Shoulder"], bones[n + "_Elbow"], u[0], u[1], u[2]);
                aim(bones[n + "_Elbow"], bones[n + "_Hand"], f[0], f[1], f[2]);
                aim(bones[n + "_Hand"], bones[n + "_HandTip"], f[0], f[1], f[2]);
            });
            rot(bones.Root, Y, Math.PI * 2 * smooth(hop));
            place(null);
            inner.position.y += 0.45 * air * height / 3;
            inner.updateMatrixWorld(true);
            placeCape(0.18);
        }

        // LOBBY DE JAKE (boucle de 12 s) : mains sur les hanches, salut à la casquette,
        // deux sauts poing levé, puis petite danse en glissant d'un pied sur l'autre
        function lobbyJake(t) {
            var cap = fade(t, 2.4, 4.9), pump = fade(t, 5.1, 7.8), dance = fade(t, 8.1, 11.8);
            var breath = Math.sin(t * Math.PI), beat = t * Math.PI * 2.5;
            var hop = t > 5.5 && t < 7.5 ? Math.abs(Math.sin((t - 5.5) * Math.PI)) : 0;
            var step = dance * Math.sin(beat);
            at(STAND);
            rot(bones.LowerSpine, X, 0.02 + 0.02 * breath + 0.14 * cap);
            rot(bones.LowerSpine, Y, 0.35 * step);
            rot(bones.LowerSpine, Z, 0.1 * step - 0.08 * pump);
            rot(bones.Head, X, 0.18 * cap * (1 + Math.sin(t * 7)) / 2 - 0.12 * pump);
            rot(bones.Head, Y, 0.3 * Math.sin(t * 1.4) * (1 - cap) * (1 - pump));
            [["L", 1], ["R", -1]].forEach(function (s) {
                var n = s[0], side = s[1], lift = dance * Math.max(0, side * Math.sin(beat));
                leg(n, side, 0.7 * lift + 0.5 * hop, 0.7 * lift - 1.1 * lift - 0.7 * hop, 0.07 + 0.05 * pump);
                var u = [side * 0.75, -0.65, -0.1], f = [-side * 0.4, -0.9, 0.1]; // mains aux hanches
                function go(k, u2, f2) {
                    u = u.map(function (v, i) { return mix(v, u2[i], k); });
                    f = f.map(function (v, i) { return mix(v, f2[i], k); });
                }
                if (n === "R") go(cap, [-0.7, 0, 0.6], [0.55, 0.75, 0.3]);       // main à la visière
                if (n === "R") go(pump, [-0.35, 0.8, 0.2], [-0.05, 1, 0.1]);     // poing vers le ciel
                go(dance, [side * 0.8, -0.3 + 0.3 * step * side, 0.3], [side * 0.2, 0.3 + 0.6 * step * side, 0.9]);
                aim(bones[n + "_Shoulder"], bones[n + "_Elbow"], u[0], u[1], u[2]);
                aim(bones[n + "_Elbow"], bones[n + "_Hand"], f[0], f[1], f[2]);
                aim(bones[n + "_Hand"], bones[n + "_HandTip"], f[0], f[1], f[2]);
            });
            place(null);
            inner.position.x += 0.12 * step * height / 3;
            inner.position.y += 0.3 * hop * height / 3;
            inner.updateMatrixWorld(true);
            placeCape(0.18);
        }

        // LOBBY DE PRINCE K (boucle de 12 s) : montre, bâillement, pied qui tape
        function lobbyPrince(O){var w=fade(O,1,4.6),y=fade(O,5,8.2),h=fade(O,8.6,11.6),b=Math.sin(O*Math.PI),tap=h*Math.max(0,Math.sin(O*Math.PI*4));at(STAND);rot(bones.LowerSpine,X,.02+.02*b+.08*w-.16*y);rot(bones.LowerSpine,Z,.04*Math.sin(O*Math.PI*.5)*(1-w)*(1-y));rot(bones.Head,Y,.42*w-.12*y+.25*Math.sin(O*Math.PI*.5)*h);rot(bones.Head,X,.3*w-.32*y+.04*b);rot(bones.Head,Z,.1*y);[["L",1],["R",-1]].forEach(function(S){var n=S[0],s=S[1];var t=n==="L"?tap:0;leg(n,s,.3*t,-.1*t,.09);var U=[s*.28,-1,.03],F=[s*.1,-1,.22];function go(k,u,f){U=U.map(function(v,i){return mix(v,u[i],k)});F=F.map(function(v,i){return mix(v,f[i],k)})}if(n==="L"){go(w,[.35,-.85,.38],[-.8,.38,.55]);go(y,[.9,.15,-.1],[.35,.95,0])}else{go(y,[-.3,-.6,.72],[.72,.66,.2])}go(h,[s*.75,-.65,-.12],[-s*.75,-.62,.2]);aim(bones[n+"_Shoulder"],bones[n+"_Elbow"],U[0],U[1],U[2]);aim(bones[n+"_Elbow"],bones[n+"_Hand"],F[0],F[1],F[2]);aim(bones[n+"_Hand"],bones[n+"_HandTip"],F[0],F[1],F[2])});place(null);placeCape(.18)}

        // LOBBY SQUELETTE et SKULL : chorégraphies propres à chacun (boucles de 12 s)
        var lobbyOs=(function(rot,X,Y,Z,aim,leg,place,cape,fade,mix,smooth,bones,pose,inner,height){
            function bras(n,u,f){
                aim(bones[n+"_Shoulder"],bones[n+"_Elbow"],u[0],u[1],u[2]);
                aim(bones[n+"_Elbow"],bones[n+"_Hand"],f[0],f[1],f[2]);
                aim(bones[n+"_Hand"],bones[n+"_HandTip"],f[0],f[1],f[2]);
            }
            function vers(a,b,k){return a.map(function(v,i){return mix(v,b[i],k);});}
            function cote(fn){fn("L",1);fn("R",-1);}
            function fin(dy){
                place(null);
                if(dy){inner.position.y+=dy*height/3;inner.updateMatrixWorld(true);}
                cape(.18);
            }
            return {
                // bras qui ballottent, marche de zombie, tête qui fait un tour, effondrement puis remise en place
                squelette:function(t){
                    var zombie=fade(t,2,5),tour=fade(t,5.1,7.3),chute=fade(t,7.6,10);
                    var secoue=fade(t,10,11.7),bal=Math.sin(t*Math.PI),pas=Math.sin(t*Math.PI*2);
                    var clac=secoue*Math.sin(t*38);
                    pose();
                    rot(bones.LowerSpine,X,.08+.12*zombie+.85*chute);
                    rot(bones.LowerSpine,Z,.06*bal*(1-chute)+.1*zombie*pas+.12*clac);
                    rot(bones.Head,Y,Math.PI*2*smooth(Math.max(0,Math.min(1,(t-5.3)/1.8))));
                    rot(bones.Head,X,.5*chute);
                    rot(bones.Head,Z,.16*bal*(1-tour)*(1-chute)+.3*zombie*Math.sin(t*5)-.2*clac);
                    cote(function(n,s){
                        var marche=zombie*Math.max(0,s*pas);
                        leg(n,s,.5*marche+.75*chute,.5*marche-.8*marche-.75*chute,.1);
                        var u=[s*.25,-1,.14*s*bal],f=[s*.12,-1,.25*s*bal];
                        u=vers(u,[s*.2,-.05+.3*s*pas,1],zombie);
                        f=vers(f,[0,-.35+.3*s*pas,1],zombie);
                        u=vers(u,[s*.85,-.5,.1],tour);
                        f=vers(f,[s*.3,.95,.2],tour);
                        u=vers(u,[s*.15,-1,.55],chute);
                        f=vers(f,[s*.05,-1,.6],chute);
                        u=vers(u,[s,.15+.4*clac,.1],secoue);
                        f=vers(f,[s*.6,.2-.8*clac,.3],secoue);
                        bras(n,u,f);
                    });
                    fin(.08*secoue*Math.abs(Math.sin(t*19)));
                },
                // pas de danse, tour sur lui-même, accroupi, puis haussement d'épaules (bras toujours bas)
                skull:function(t){
                    var pas=fade(t,1.4,4.6),tour=fade(t,4.8,6.8),bas=fade(t,7,9.4),bof=fade(t,9.7,11.6);
                    var temps=t*Math.PI*2.5,balance=Math.sin(temps),rebond=Math.abs(balance);
                    pose();
                    rot(bones.LowerSpine,X,.03+.08*pas*rebond+.4*bas);
                    rot(bones.LowerSpine,Y,.3*pas*balance);
                    rot(bones.LowerSpine,Z,.04*Math.sin(t*Math.PI*.5)+.1*pas*balance);
                    rot(bones.Head,X,-.25*bas+.12*bas*Math.sin(t*Math.PI*3));
                    rot(bones.Head,Y,.4*Math.sin(t*Math.PI*.5)*(1-pas)*(1-bas)*(1-bof));
                    rot(bones.Head,Z,-.12*pas*balance+.25*bof);
                    cote(function(n,s){
                        var leve=pas*Math.max(0,s*balance);
                        leg(n,s,.8*leve+1.15*bas,-.4*leve-.55*bas,.08+.1*bas);
                        var u=[s*.25,-1,.03],f=[s*.1,-1,.2];
                        u=vers(u,[s*.35,-1,.1-.3*s*balance],pas);
                        f=vers(f,[s*.2,-.5,.7-.4*s*balance],pas);
                        u=vers(u,[s*.3,-.7,.65],bas);
                        f=vers(f,[-s*.1,-.35,1],bas);
                        u=vers(u,[s*.5,-.85,.05],bof);
                        f=vers(f,[s*.9,-.2,.45],bof);
                        bras(n,u,f);
                    });
                    rot(bones.Root,Y,Math.PI*2*smooth(Math.max(0,Math.min(1,(t-5)/1.6))));
                    fin(.05*pas*rebond+.02*bof);
                }
            };
        })(rot, X, Y, Z, aim, leg, place, placeCape, fade, mix, smooth, bones, function () { at(STAND); }, inner, height);

        // toute la chorégraphie, en boucle (menu, boutique)
        var time = 0;
        function show(dt) {
            time = (time + dt) % clip.duration;
            if (kareem) { lobby(time); return; }
            if (lobbyOs[kind]) { lobbyOs[kind](time); return; }
            if (tricky) { lobbyTricky(time); return; }
            if (kind === "prince") { lobbyPrince(time); return; } if (jake) { lobbyJake(time); return; }
            at(time);
            inner.position.set(-CX * k, -GROUND * k, -CZ * k);
            placeCape(0.18);
        }

        show(0);
        return { model: root, head: head, capeAnchor: capeAnchor, run: run, jump: jump, float: float, slide: slide, show: show,
                 still: function () { if (kareem) { lobby(0); return; } if (lobbyOs[kind]) { lobbyOs[kind](0); return; } if (tricky) { lobbyTricky(0); return; } if (kind === "prince") { lobbyPrince(0); return; } if (jake) { lobbyJake(0); return; } at(STAND); inner.position.set(-CX * k, -GROUND * k, -CZ * k); placeCape(0.18); } };
    }

    window.NinjaSkin = { file: "ninja.glb", create: create };
})();
