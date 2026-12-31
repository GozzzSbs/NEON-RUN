// Chemin de 5 quêtes pour débloquer Skye. Une seule étape active à la fois.
(function () {
  var CLE = "neonQueteSkyeChemin";
  var ETAPES = [ // mode "" = tous les modes ; une: true = en une seule course
    { nom: "Échauffement", texte: "Cours 3 000 m au total, peu importe le mode", mode: "", but: 3000 },
    { nom: "Les poches vides", texte: "Fais 1 500 m en une course en Sans Pièces", mode: "m_normal", but: 1500, une: true },
    { nom: "Vitesse folle", texte: "Cumule 8 000 m en Blitz", mode: "m_blitz", but: 8000 },
    { nom: "Pieds brûlants", texte: "Fais 2 500 m en une course en Lave", mode: "m_lave", but: 2500, une: true },
    { nom: "L'enfer de Skye", texte: "Fais 6 000 m en une seule course en Lave", mode: "m_lave", but: 6000, une: true }
  ];
  var PRIX = [
    { txt: "30 diamants", gems: 30 },
    { txt: "Méga Boîte", box: "mega", img: "coffre-mega.webp" },
    { txt: "Boîte Cadeau", box: "big", img: "coffre-big.webp" },
    { txt: "100 diamants", gems: 100 },
    { txt: "Skin Skye", img: "carte-skye.webp?v=2" }
  ];
  var RECUS = "neonQueteSkyeRecus";
  function recus() {
    try { return JSON.parse(localStorage.getItem(RECUS)) || []; } catch (e) { return []; }
  }
  function recuperer(i) {
    var r = PRIX[i], pris = recus();
    if (pris.indexOf(i) >= 0) return;
    if (r.box ? !window.neonFreeBox : !window.neonDiamants) { annonce("Réessaie dans un instant"); return; }
    pris.push(i);
    localStorage.setItem(RECUS, JSON.stringify(pris));
    if (r.box) { fermer(); window.neonFreeBox(r.box, ouvrir); return; }
    updateShopWallet(); shopDiamonds += r.gems; saveShop();
    // envoyé par paquets de 40 au plus, comme les gains des boîtes
    for (var reste = r.gems; reste > 0; reste -= 40) window.neonDiamants.gagner("boite", "", Math.min(40, reste));
    updateShopWallet();
    annonce("+" + r.gems + " diamants !");
    ouvrir();
  }
  function lire() {
    try { var q = JSON.parse(localStorage.getItem(CLE)); if (q) return q; } catch (e) {}
    return { etape: 0, val: 0 };
  }
  function possede() {
    try { return JSON.parse(localStorage.getItem("neonOwnedSkins") || "[]").indexOf("skye") >= 0; } catch (e) { return false; }
  }
  function nb(n) { return n.toLocaleString("fr-FR"); }
  function annonce(t) {
    var d = document.createElement("div");
    d.className = "qs-toast"; d.textContent = t;
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 3500);
  }
  // Appelé à la fin d'une course. Renvoie true quand la dernière quête est finie.
  function ajouter(mode, dist) {
    var q = lire(), e = ETAPES[q.etape];
    if (possede() || !e || !mode || !(dist > 0) || (e.mode && e.mode !== mode)) return false;
    q.val = e.une ? Math.max(q.val, dist) : q.val + dist;
    if (q.val >= e.but) {
      q.etape++; q.val = 0;
      if (q.etape < ETAPES.length) annonce("Quête " + q.etape + "/5 réussie !");
    }
    localStorage.setItem(CLE, JSON.stringify(q));
    bouton();
    return q.etape >= ETAPES.length;
  }
  function texte() {
    var q = lire(), e = ETAPES[q.etape];
    return e ? "Quête " + (q.etape + 1) + "/5 : " + e.texte : "Terminé";
  }
  function fermer() { var f = document.getElementById("qsFond"); if (f) f.remove(); }
  // Skye en 3D, debout : les bras sont baissés depuis la pose en T du modèle.
  function perso(zone) {
    if (!window.THREE || !THREE.GLTFLoader) return;
    new THREE.GLTFLoader().load("skye.glb", function (gltf) {
      if (!zone.isConnected) return;
      var m = gltf.scene, os = [], v = new THREE.Vector3();
      m.traverse(function (o) {
        if (o.isBone) os.push(o);
        if (!o.isMesh) return;
        o.frustumCulled = false;
        if (o.geometry.attributes.color) o.geometry.deleteAttribute("color");
        o.material.vertexColors = false; o.material.needsUpdate = true;
      });
      function trouve(nom) { return os.find(function (b) { return b.name.indexOf(nom) === 0; }); }
      function vise(a, b, x, y, z) {
        var A = trouve(a), B = trouve(b); if (!A || !B) return;
        m.updateMatrixWorld(true);
        var d = B.getWorldPosition(new THREE.Vector3()).sub(A.getWorldPosition(v)).normalize();
        var r = new THREE.Quaternion().setFromUnitVectors(d, new THREE.Vector3(x, y, z).normalize());
        var monde = r.multiply(A.getWorldQuaternion(new THREE.Quaternion()));
        A.quaternion.copy(A.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(monde));
      }
      vise("L_Shoulder_jnt", "L_Elbow_jnt", 0.35, -1, 0);
      vise("L_Elbow_jnt", "L_Hand_jnt", 0.15, -1, 0.2);
      vise("R_Shoulder_jnt", "R_Elbow_jnt", -0.75, -0.65, -0.1); // main sur la hanche
      vise("R_Elbow_jnt", "R_Hand_jnt", 0.8, -0.6, 0.15);
      m.updateMatrixWorld(true);
      var boite = new THREE.Box3();
      m.traverse(function (o) {
        if (!o.isSkinnedMesh) return;
        o.skeleton.update();
        var p = o.geometry.attributes.position;
        for (var i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i); o.boneTransform(i, v); boite.expandByPoint(v.applyMatrix4(o.matrixWorld)); }
      });
      var c = boite.getCenter(new THREE.Vector3()), t = boite.getSize(new THREE.Vector3());
      m.position.sub(c);
      var pivot = new THREE.Group(), scene = new THREE.Scene();
      pivot.add(m); scene.add(pivot);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x555577, 1.1));
      var l = new THREE.DirectionalLight(0xffffff, 0.7); l.position.set(1, 2, 3); scene.add(l);
      var rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      rendu.outputEncoding = THREE.sRGBEncoding;
      rendu.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      var W = zone.clientWidth, H = zone.clientHeight;
      rendu.setSize(W, H);
      zone.appendChild(rendu.domElement);
      var cam = new THREE.PerspectiveCamera(25, W / H, 0.01, 1000);
      var demi = Math.tan(12.5 * Math.PI / 180);
      cam.position.z = Math.max(t.y, t.x * H / W) * 1.1 / 2 / demi + t.z / 2;
      cam.near = cam.position.z / 100; cam.far = cam.position.z * 10; cam.updateProjectionMatrix();
      (function boucle() {
        if (!zone.isConnected) { rendu.dispose(); rendu.forceContextLoss(); return; }
        pivot.rotation.y = -0.2 + Math.sin(performance.now() / 1400) * 0.15;
        rendu.render(scene, cam);
        requestAnimationFrame(boucle);
      })();
    });
  }
  function ouvrir() {
    fermer();
    var q = lire(), fini = possede() || q.etape >= ETAPES.length, n = fini ? 5 : q.etape;
    var f = document.createElement("div");
    f.id = "qsFond"; f.setAttribute("role", "dialog"); f.setAttribute("aria-label", "Défi Skye");
    var ronds = "", cartes = "", confettis = "";
    ETAPES.forEach(function (e, i) {
      var etat = i < n ? "ok" : i === n ? "actif" : "ferme", v = etat === "ok" ? e.but : etat === "actif" ? Math.min(q.val, e.but) : 0;
      ronds += '<i class="' + etat + '">' + (etat === "ok" ? "✔" : "") + "</i>";
      cartes += '<div class="qs-carte ' + etat + '"><h3>QUÊTE ' + (i + 1) + '</h3><div class="qs-corps"><em>' + (PRIX[i].img ? '<img alt="" src="' + PRIX[i].img + '">' : "💎") +
        "</em><b>" + e.nom + "</b><p>" + e.texte + '</p><div class="qs-barre"><u style="width:' + v / e.but * 100 + '%"></u></div><small>' + nb(v) + " / " + nb(e.but) + " m</small>" +
        '<div class="qs-lot">' + PRIX[i].txt + "</div>" +
        (etat !== "ok" ? "" : !PRIX[i].gems && !PRIX[i].box ? '<span class="qs-pris">✔ Obtenu</span>' :
          recus().indexOf(i) >= 0 ? '<span class="qs-pris">✔ Récupéré</span>' :
          '<button type="button" class="qs-get" data-i="' + i + '">RÉCUPÉRER</button>') +
        "</div></div>";
    });
    if (fini) for (var i = 0; i < 28; i++) confettis += '<s style="left:' + (i * 37 % 100) + "%;background:" + ["#4ade55", "#38bdf8", "#ffd34d", "#ff4d8d"][i % 4] + ";animation-delay:-" + (i * 7 % 30) / 10 + 's"></s>';
    f.innerHTML = '<header><button type="button" class="qs-x" aria-label="Retour">❮</button><h2>DÉFI SKYE</h2><span>' + (fini ? "Terminé" : "Quête " + (n + 1) + " sur 5") +
      '</span></header><div class="qs-suivi"><b>QUÊTES</b><div>' + ronds + '</div></div><main><div class="qs-piste">' + cartes +
      '</div><div class="qs-prix">' + confettis + '<strong>' + (fini ? "Défi réussi !" : "Skye à débloquer") + "</strong><div class=\"qs-perso\" role=\"img\" aria-label=\"Skye\"></div></div></main>";
    f.querySelector(".qs-x").onclick = fermer;
    f.querySelectorAll(".qs-get").forEach(function (b) { b.onclick = function () { recuperer(Number(b.dataset.i)); }; });
    for (var k = 0; k < 24; k++) {
      var p = document.createElement("span");
      p.className = "qs-petale";
      p.style.left = (k * 41 % 100) + "%"; p.style.animationDelay = "-" + (k * 17 % 90) / 10 + "s";
      f.appendChild(p);
    }
    document.body.appendChild(f);
    perso(f.querySelector(".qs-perso"));
  }
  function bouton() {
    var b = document.getElementById("qsBouton");
    if (b) b.textContent = possede() ? "✔ Skye obtenue" : "🔓 Débloquer Skye";
  }
  function installer() {
    var tuile = document.querySelector("#menu .nr2-player");
    if (!tuile) return;
    var col = document.createElement("div"), b = document.createElement("button");
    col.className = "qs-col"; b.id = "qsBouton"; b.type = "button"; b.onclick = ouvrir;
    tuile.parentNode.insertBefore(col, tuile);
    col.appendChild(tuile); col.appendChild(b);
    bouton();
    setInterval(bouton, 2000);
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") fermer(); });
  }
  var st = document.createElement("style");
  st.textContent = `.qs-col{display:flex;flex-direction:column;align-items:center;gap:6px}
#menu #qsBouton{box-sizing:border-box;width:140px!important;min-height:36px;margin:0!important;padding:8px 6px!important;border:2px solid #ffd700!important;border-radius:12px!important;background:linear-gradient(135deg,#402500,#a66b00)!important;color:#fff2a0!important;font:900 12px system-ui,sans-serif!important;text-shadow:none!important;white-space:nowrap;cursor:pointer;box-shadow:0 0 18px #ffcc00aa!important}
#qsFond{position:fixed;inset:0;z-index:100001;display:flex;flex-direction:column;overflow:auto;color:#fff;font-family:'Lilita One',system-ui,sans-serif;background:linear-gradient(180deg,rgba(20,8,48,.72),rgba(60,14,66,.35) 45%,rgba(14,6,34,.92)),url(rs-tokyo.svg) center/cover,#232c44;text-shadow:0 2px 0 #000}
#qsFond header{position:relative;text-align:center;padding:14px 70px 18px;background:none;border:0;box-shadow:none}
#qsFond h2{margin:2px 0 8px;font-family:'Lilita One',system-ui,sans-serif;font-weight:400;font-size:clamp(44px,8vw,78px);line-height:1;letter-spacing:3px;color:#fff;-webkit-text-stroke:8px #2a0719;paint-order:stroke fill;text-shadow:0 7px 0 #d6293e,0 0 34px #ff5fa2}#qsFond header span{background:#0007;padding:3px 14px;font-size:14px}
#qsFond .qs-x{position:absolute;left:0;top:0;width:66px;height:54px;margin:0;padding:0;border:3px solid #000;border-radius:0 0 12px 0;background:#3b4560;box-shadow:none;color:#fff;font-size:28px;cursor:pointer}
.qs-suivi{align-self:flex-start;background:#1e9bf0;border:3px solid #000;border-left:0;padding:6px 18px 10px;text-align:center}
.qs-suivi div{display:flex;gap:10px;margin-top:4px}.qs-suivi i{width:36px;height:36px;border-radius:50%;background:#14538a;display:grid;place-items:center;font-style:normal}.qs-suivi i.ok{background:#2fbf3f}.qs-suivi i.actif{box-shadow:0 0 0 3px #ffd34d}
#qsFond main{flex:1;display:flex;align-items:center;gap:24px;padding:20px;min-width:0}
.qs-piste{flex:1;min-width:0;display:flex;gap:10px;overflow-x:auto;background:#3d5580;border:3px solid #000;padding:14px;transform:skewX(-2deg)}
.qs-carte{flex:1 0 148px;display:flex;flex-direction:column;text-align:center}.qs-carte h3{margin:0 0 6px;font-size:18px}
.qs-corps{flex:1;display:flex;flex-direction:column;align-items:center;background:#ff8a1f;border:3px solid #000;border-radius:6px;padding:12px 8px;box-shadow:inset 0 -8px 0 #0003}
.qs-corps em{display:flex;align-items:center;justify-content:center;width:100%;height:84px;font-size:58px;font-style:normal}.qs-corps em img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px}.qs-corps b{font-size:17px;margin-top:6px}.qs-corps p{flex:1;font:700 13px system-ui,sans-serif;margin:8px 0}
.qs-carte.ok .qs-corps{background:#2fbf3f}.qs-carte.ferme .qs-corps{background:#66708c}.qs-carte.actif .qs-corps{border-color:#ffd34d}
.qs-barre{width:100%;height:12px;background:#0008;border-radius:6px;overflow:hidden;margin-bottom:4px}.qs-barre u{display:block;height:100%;background:#ffd34d}
.qs-prix{position:relative;flex:0 0 min(38%,520px);height:min(62vh,500px);overflow:hidden}
.qs-perso{position:absolute;left:0;top:0;bottom:0;width:56%}#qsFond .qs-perso canvas{display:block;background:none;border:0;border-radius:0;box-shadow:none}
.qs-prix strong{position:absolute;left:24%;right:2%;top:27%;height:42%;display:flex;align-items:center;justify-content:center;padding-left:30%;background:#111;font-size:24px;transform:skewX(-5deg)}
.qs-prix s{position:absolute;top:-12px;width:8px;height:14px;animation:qsChute 3s linear infinite}@keyframes qsChute{to{top:100%;transform:rotate(540deg)}}
@media(max-width:800px){#qsFond main{flex-direction:column;align-items:stretch}.qs-piste{flex:none;order:2}.qs-prix{flex:none;height:300px}}
@media(prefers-reduced-motion:reduce){.qs-prix s{display:none}}
#qsFond main{box-sizing:border-box;width:100%;max-width:1560px;margin:0 auto}
#qsFond .qs-piste{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));overflow:visible;background:#3a1430e6;border-color:#ffb3d1}
#qsFond .qs-prix{flex-basis:min(30%,440px)}
.qs-carte{min-width:0}
#qsFond .qs-petale{position:fixed;top:-20px;width:14px;height:10px;border-radius:100% 0 100% 0;background:#ffb3d1;pointer-events:none;animation:qsPetale 9s linear infinite}
@keyframes qsPetale{to{transform:translate(90px,105vh) rotate(600deg)}}
@media(max-width:1100px){#qsFond main{flex-direction:column;align-items:stretch}#qsFond .qs-piste{flex:none;order:2}#qsFond .qs-prix{flex:none;height:300px}}
@media(max-width:700px){#qsFond .qs-piste{grid-template-columns:repeat(2,minmax(0,1fr));transform:none}}
@media(prefers-reduced-motion:reduce){#qsFond .qs-petale{display:none}}
#neonDeveloperBadge{margin-top:60px}body:has(#qsFond) #neonDeveloperBadge{display:none!important}
#qsFond .qs-x{position:fixed!important;left:0!important;top:0!important;margin:0!important;z-index:2}
.qs-lot{margin-top:8px;font-size:15px}
#qsFond .qs-get{width:100%;margin:6px 0 0;padding:8px 2px;border:3px solid #000;border-radius:8px;background:#ffd34d;color:#2a1500;font:400 15px 'Lilita One',system-ui,sans-serif;text-shadow:none;cursor:pointer}
.qs-pris{margin-top:6px;font:800 13px system-ui,sans-serif}
.qs-toast{position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:100003;background:#2fbf3f;color:#fff;padding:12px 20px;border-radius:12px;font:800 16px system-ui,sans-serif}`;
  document.head.appendChild(st);
  window.QueteSkye = { ajouter: ajouter, texte: texte, ouvrir: ouvrir };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installer); else installer();
})();
