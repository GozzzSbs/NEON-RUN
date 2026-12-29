/* couronne.js : couronne noire en option sur le skin squelette */
(function () {
    "use strict";
    var CLE = "neonCouronne", modele = null, poses = [];
    function portee() { return localStorage.getItem(CLE) === "1"; }
    function squelette() { return localStorage.getItem("neonEquippedSkin") === "squelette"; }

    // appelé par ninja.js pour chaque squelette créé (course, menu, boutique, inventaire)
    window.neonCouronne = function (tete) {
        modele = modele || new Promise(function (ok, non) { new THREE.GLTFLoader().load("couronne-noire.glb", ok, undefined, non); });
        modele.then(function (gltf) {
            var c = gltf.scene.clone(true);
            c.position.set(0.0000, 0.9599 - 0.69, -0.0197);
            c.scale.setScalar(0.5286);
            c.traverse(function (o) { o.frustumCulled = false; o.castShadow = true; });
            c.visible = portee();
            tete.add(c);
            poses.push(c);
        }).catch(function (e) { console.error("Couronne :", e); });
    };

    function choisir(avec) {
        localStorage.setItem(CLE, avec ? "1" : "0");
        poses.forEach(function (c) { c.visible = avec; });
        afficher();
    }

    var STYLE = "background:#14244d;color:#fff;border:2px solid #fff6;border-radius:12px;cursor:pointer;font:18px 'Lilita One',system-ui;padding:8px 18px";
    var bouton = document.createElement("div");
    bouton.style.cssText = STYLE + ";position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:20";
    bouton.onclick = function () { choisir(!portee()); };
    function afficher() {
        bouton.style.display = squelette() ? "block" : "none";
        bouton.textContent = "👑 Couronne : " + (portee() ? "oui" : "non");
    }

    function demander() {
        if (document.getElementById("choixCouronne")) return;
        var fond = document.createElement("div");
        fond.id = "choixCouronne";
        fond.style.cssText = "position:fixed;inset:0;z-index:100005;display:flex;align-items:center;justify-content:center;background:#0009";
        var boite = document.createElement("div");
        boite.style.cssText = "background:#0a0f2e;color:#fff;border-radius:18px;padding:24px;text-align:center;font:24px 'Lilita One',system-ui";
        boite.innerHTML = "<div style='margin-bottom:16px'>Jouer le squelette…</div>";
        [["👑 Avec couronne", true], ["Sans couronne", false]].forEach(function (c) {
            var b = document.createElement("div");
            b.textContent = c[0];
            b.style.cssText = STYLE + ";display:inline-block;margin:6px";
            b.onclick = function () { choisir(c[1]); fond.remove(); };
            boite.appendChild(b);
        });
        fond.appendChild(boite);
        document.body.appendChild(fond);
    }

    var menu = document.getElementById("menu");
    if (menu) menu.appendChild(bouton);
    var avant = localStorage.getItem("neonEquippedSkin");
    setInterval(function () {
        var skin = localStorage.getItem("neonEquippedSkin");
        if (skin !== avant && skin === "squelette") demander();
        avant = skin;
        afficher();
    }, 300);
    afficher();
})();
