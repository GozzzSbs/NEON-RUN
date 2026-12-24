/* skin-reveal.js — animation de déblocage d'un skin : revealSkin("ninja") */
(function () {
  "use strict";
  var css = document.createElement("style");
  css.textContent =
    "#sr{position:fixed;inset:0;z-index:100001;overflow:hidden;background:#1b86e8;cursor:pointer;font-family:'Lilita One',system-ui,sans-serif;color:#fff;user-select:none}" +
    "#sr i{position:absolute;top:-70%;height:65%;background:#fff;opacity:.28;animation:srFall linear infinite}" +
    "@keyframes srFall{to{transform:translateY(270vh)}}" +
    "#sr canvas{position:absolute;inset:0;width:100%;height:100%}" +
    "#sr.win{background:#ffd21f}#sr.win i{display:none}" +
    "#sr.win::before{content:'';position:absolute;left:50%;top:50%;width:300vmax;height:300vmax;margin:-150vmax;background:repeating-conic-gradient(#fff6 0 8deg,#0000 8deg 20deg);animation:srSpin 18s linear infinite}" +
    "@keyframes srSpin{to{transform:rotate(360deg)}}" +
    "#sr .flash{position:absolute;inset:0;background:#fff;animation:srFlash .6s forwards;pointer-events:none}@keyframes srFlash{to{opacity:0}}" +
    "#sr .star{position:absolute;left:50%;top:50%;color:#f08a18;text-shadow:0 3px 0 #a9560a;animation:srStar 1.8s ease-out forwards;pointer-events:none}" +
    "@keyframes srStar{to{transform:translate(var(--x),var(--y)) rotate(400deg);opacity:0}}" +
    "#sr .card{position:absolute;right:5%;top:30%;width:min(360px,42vw);padding:18px;background:#0b1570;border:4px solid #050a3a;text-align:center;animation:srIn .5s .5s cubic-bezier(.2,1.5,.4,1) both}" +
    "@keyframes srIn{from{transform:translateX(120vw)}}" +
    "#sr .card b{display:block;font-weight:400;font-size:40px}#sr .card em{display:block;font-style:normal;color:#ffe23f;font-size:20px}#sr .card p{font:600 15px system-ui,sans-serif;color:#8fe8ff}" +
    "@media(orientation:portrait){#sr .card{left:6%;right:6%;width:auto;top:auto;bottom:4%}}";
  document.head.appendChild(css);

  window.revealSkin = function (id) {
    if (document.getElementById("sr") || !window.THREE || !window.NinjaSkin) return;
    var info = SHOP_CATALOG.skins.filter(function (s) { return s.id === id; })[0];
    if (!info) return;

    var box = document.createElement("div"); box.id = "sr";
    for (var n = 0; n < 7; n++) {
      var bar = document.createElement("i");
      bar.style.cssText = "left:" + (n * 15 + Math.random() * 8) + "%;width:" + (4 + Math.random() * 6) + "%;animation-duration:" + (.7 + Math.random()) + "s;animation-delay:-" + Math.random() + "s";
      box.appendChild(bar);
    }
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    box.appendChild(renderer.domElement);
    document.body.appendChild(box);

    var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .1, 50);
    cam.position.set(0, 1.3, 7); cam.lookAt(0, 1, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4cff, 1));
    var sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(3, 6, 5); scene.add(sun);

    var spin = new THREE.Group(), ninja = null, originals = [], start = 0, won = 0, last = 0, done = false, raf;
    scene.add(spin);
    var dark = new THREE.MeshBasicMaterial({ color: 0x06108f, skinning: true });
    var darkStatic = new THREE.MeshBasicMaterial({ color: 0x06108f });

    function win(now) {
      won = now;
      originals.forEach(function (o) { o[0].material = o[1]; });
      box.classList.add("win");
      var rarity = window.NEON_RARITIES[window.NEON_CHARACTERS[id].rarity];
      box.style.background = { epique: "#9646dc", legendaire: "#ffcd28", mythique: "#d71928" }[window.NEON_CHARACTERS[id].rarity] || "";
      var html = "<div class='flash'></div>";
      for (var k = 0; k < 24; k++) {
        var a = Math.random() * 6.28, r = 30 + Math.random() * 40;
        html += "<span class='star' style='font-size:" + (18 + Math.random() * 34) + "px;--x:" + Math.cos(a) * r + "vw;--y:" + Math.sin(a) * r + "vh'>★</span>";
      }
      box.insertAdjacentHTML("beforeend", html + "<div class='card'><b></b><em>Nouveau skin débloqué !</em><p></p></div>");
      box.querySelector(".card b").textContent = info.name;
      box.querySelector(".card em").textContent = "Nouveau skin " + rarity.name + " !";
      box.querySelector(".card em").style.color = rarity.color;
      box.querySelector(".card p").textContent = info.description;
    }

    function frame(now) {
      if (done) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min((now - (last || now)) / 1000, .05); last = now;
      if (!ninja) return;
      if (!start) start = now;
      if (!won) {
        var p = Math.min((now - start) / 3200, 1);
        spin.scale.setScalar(.08 + 1.07 * p * p);     // arrive de loin
        spin.rotation.y = p * p * Math.PI * 10;       // tourne de plus en plus vite
        if (p === 1) win(now);
      } else {
        var t = Math.min((now - won) / 900, 1), ease = 1 - Math.pow(1 - t, 3);
        spin.scale.setScalar(1.15);
        spin.rotation.y = (1 - ease) * Math.PI * 4;   // freine et s'arrête de face
        if (t === 1) ninja.show(dt);                  // puis le perso s'anime
      }
      var wide = innerWidth > innerHeight;
      var goal = won ? (wide ? -1.3 : 0) : 0;
      spin.position.x += (goal - spin.position.x) * .1;
      spin.position.y = won && !wide ? .45 : 0;
      renderer.render(scene, cam);
    }

    function close() {
      done = true; cancelAnimationFrame(raf);
      renderer.dispose(); renderer.forceContextLoss(); box.remove();
    }
    box.onclick = function () {
      var now = performance.now();
      if (!ninja) return;
      if (!won) win(now); else if (now - won > 900) close();
    };
    function resize() {
      if (done) return removeEventListener("resize", resize);
      cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
      renderer.setSize(innerWidth, innerHeight, false);
    }
    addEventListener("resize", resize);

    new THREE.GLTFLoader().load(id + ".glb", function (g) {
      if (done) return;
      ninja = NinjaSkin.create(g, 2, id);
      ninja.still();
      ninja.model.traverse(function (o) {
        if (!o.isMesh) return;
        o.frustumCulled = false;
        originals.push([o, o.material]);
        o.material = o.isSkinnedMesh ? dark : darkStatic;
      });
      spin.add(ninja.model);
    }, undefined, close);
    raf = requestAnimationFrame(frame);
  };
})();
