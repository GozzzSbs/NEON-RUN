/* petales.js — pétales de sakura qui tombent (three.js r128)
   const petales = NeonPetales(scene);
   à chaque image : petales.update(dt, camera);   petales.visible(true / false); */
window.NeonPetales = function (scene, nombre) {
    nombre = nombre || 350;
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d");
    g.fillStyle = "#ffb3d1";
    g.beginPath(); g.ellipse(16, 16, 14, 8, 0.6, 0, Math.PI * 2); g.fill();

    const pos = new Float32Array(nombre * 3), phase = [];
    for (let i = 0; i < nombre; i++) {
        pos.set([(Math.random() - .5) * 30, Math.random() * 16, -Math.random() * 60], i * 3);
        phase.push(Math.random() * 6.28);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
        map: new THREE.CanvasTexture(c), size: .28, transparent: true, alphaTest: .3, depthWrite: false
    }));
    points.frustumCulled = false;
    scene.add(points);
    let temps = 0;

    return {
        visible: function (v) { points.visible = v; },
        update: function (dt, camera) {
            temps += dt;
            points.position.z = camera.position.z;
            for (let i = 0; i < nombre; i++) {
                const k = i * 3;
                pos[k] += Math.sin(temps * 1.5 + phase[i]) * dt * 1.2;
                pos[k + 1] -= dt * (1.2 + (i % 5) * .2);
                if (pos[k + 1] < 0) pos[k + 1] = 16;
            }
            geo.attributes.position.needsUpdate = true;
        }
    };
};
