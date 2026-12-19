/* decor.js — Décor style Fall Guys pour Three.js (r128)
 *
 * Utilisation :
 *   <script src="decor.js"></script>
 *   const decor = createFallGuysDecor(scene);          // une fois, après avoir créé la scène
 *   decor.update(dt, vitesse);                          // à chaque frame (vitesse du monde, 0 = à l'arrêt)
 *
 * Options : createFallGuysDecor(scene, { trackHalfWidth:4.8, length:180, density:1, colors:[...] })
 * Le décor reste sur les côtés (|x| > trackHalfWidth) pour ne pas gêner la piste.
 */
function createFallGuysDecor(scene, opts) {
  const o = Object.assign({
    trackHalfWidth: 4.8,   // largeur libre au centre
    length: 180,           // longueur de la zone de décor devant le joueur
    density: 1,            // 0.5 = moins d'objets, 2 = plus
    colors: [0xff5fa2, 0x4dd0ff, 0xffd23f, 0x7cff6b, 0xb67cff, 0xff8a3d]
  }, opts || {});

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const mat = c => new THREE.MeshLambertMaterial({ color: c });
  const G = new THREE.Group();
  scene.add(G);

  // ---- Ciel dégradé + brouillard pastel ----
  const cv = document.createElement('canvas');
  cv.width = 2; cv.height = 256;
  const cx = cv.getContext('2d'), gr = cx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#5cc8ff'); gr.addColorStop(.6, '#b9e8ff'); gr.addColorStop(1, '#ffd6f0');
  cx.fillStyle = gr; cx.fillRect(0, 0, 2, 256);
  scene.background = new THREE.CanvasTexture(cv);
  scene.fog = new THREE.Fog(0xcdeeff, 35, o.length * .55);

  // ---- Constructeurs d'objets (modifie / ajoute les tiens ici) ----
  const builders = {
    pillar() {            // gros pilier rayé avec une boule au sommet
      const g = new THREE.Group(), h = rnd(4, 9), c = pick(o.colors);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, h, 14), mat(c));
      p.position.y = h / 2; g.add(p);
      for (let y = 1; y < h; y += 1.6) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(.72, .12, 8, 16), mat(0xffffff));
        r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r);
      }
      const b = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 12), mat(pick(o.colors)));
      b.position.y = h + .6; g.add(b);
      return { g, y: 0 };
    },
    mushroom() {          // champignon rebondissant
      const g = new THREE.Group(), c = pick(o.colors);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1.1, 2, 14), mat(0xfff2c9));
      s.position.y = 1; g.add(s);
      const t = new THREE.Mesh(new THREE.SphereGeometry(2.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(c));
      t.scale.y = .7; t.position.y = 2; g.add(t);
      for (let i = 0; i < 6; i++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(.3, 8, 6), mat(0xffffff));
        const a = i * 1.05; d.position.set(Math.cos(a) * 1.3, 3.2 - (i % 2) * .4, Math.sin(a) * 1.3); g.add(d);
      }
      return { g, y: 0 };
    },
    donut() {             // anneau géant qui tourne
      const g = new THREE.Group();
      const m = new THREE.Mesh(new THREE.TorusGeometry(rnd(2, 3.2), .8, 12, 24), mat(pick(o.colors)));
      g.add(m);
      return { g, y: rnd(5, 11), spin: [rnd(-.8, .8), rnd(.3, 1.2), 0] };
    },
    balloon() {           // ballon géant qui flotte
      const g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), mat(pick(o.colors)));
      b.scale.y = 1.2; b.position.y = 3; g.add(b);
      const k = new THREE.Mesh(new THREE.ConeGeometry(.3, .5, 8), mat(0xffffff));
      k.rotation.x = Math.PI; k.position.y = 1.1; g.add(k);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 3, 4), mat(0xffffff));
      s.position.y = -.4; g.add(s);
      return { g, y: rnd(3, 9), bob: rnd(.5, 1.2) };
    },
    cloud() {             // gros nuage (lent, en hauteur)
      const g = new THREE.Group(), m = mat(0xffffff);
      for (let i = 0; i < 5; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(rnd(2, 3.4), 12, 10), m);
        b.position.set(i * 2.2 - 4, rnd(-.5, .8), rnd(-1, 1)); g.add(b);
      }
      return { g, y: rnd(16, 26), far: true, par: .35 };
    },
    block() {             // gros bloc "jouet" empilé
      const g = new THREE.Group(), s = rnd(2.5, 4.5);
      const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat(pick(o.colors)));
      b.position.y = s / 2; g.add(b);
      const t = new THREE.Mesh(new THREE.BoxGeometry(s * .6, s * .6, s * .6), mat(pick(o.colors)));
      t.position.y = s + s * .3; t.rotation.y = rnd(0, 1); g.add(t);
      return { g, y: 0 };
    }
  };
  const near = ['pillar', 'mushroom', 'block', 'balloon', 'donut'];

  // ---- Placement des objets ----
  const items = [];
  const total = Math.round(40 * o.density);
  function place(it, z) {
    const side = Math.random() < .5 ? -1 : 1;
    const far = it.far;
    it.g.position.set(side * (o.trackHalfWidth + rnd(far ? 8 : 2.5, far ? 30 : 16)), it.y, z);
    it.baseY = it.y; it.t = Math.random() * 6;
  }
  function spawnOne(z, kind) {
    const it = builders[kind || pick(near)]();
    it.par = it.par || 1;
    place(it, z); G.add(it.g); items.push(it);
  }
  for (let i = 0; i < total; i++) spawnOne(20 - (i / total) * o.length);
  for (let i = 0; i < 6; i++) spawnOne(20 - Math.random() * o.length, 'cloud');

  // ---- Confettis ----
  const N = Math.round(350 * o.density), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    pos.set([rnd(-30, 30), rnd(0, 25), rnd(-o.length, 20)], i * 3);
    tmp.setHex(pick(o.colors)); col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  cg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const confetti = new THREE.Points(cg, new THREE.PointsMaterial({ size: .28, vertexColors: true }));
  G.add(confetti);

  // ---- Mise à jour (appelle à chaque frame) ----
  let time = 0;
  function update(dt, speed) {
    time += dt;
    items.forEach(it => {
      it.g.position.z += speed * dt * it.par;
      if (it.spin) { it.g.rotation.x += it.spin[0] * dt; it.g.rotation.y += it.spin[1] * dt; }
      if (it.bob) it.g.position.y = it.baseY + Math.sin(time * it.bob + it.t) * .8;
      if (it.g.position.z > 25) place(it, it.g.position.z - o.length - 25);
    });
    const p = cg.attributes.position.array;
    for (let i = 0; i < N; i++) {
      p[i * 3 + 1] -= dt * 1.5;
      p[i * 3 + 2] += speed * dt;
      p[i * 3] += Math.sin(time + i) * dt * .5;
      if (p[i * 3 + 1] < 0) p[i * 3 + 1] = 25;
      if (p[i * 3 + 2] > 20) p[i * 3 + 2] -= o.length + 20;
    }
    cg.attributes.position.needsUpdate = true;
  }

  return { group: G, update, builders };
}
