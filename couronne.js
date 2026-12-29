/* couronne.js : couronne noire en option sur le skin squelette */
(function () {
    "use strict";
    var CLE = "neonCouronne", modele = null, poses = [], forcer = null;
    function portee() { return localStorage.getItem(CLE) === "1"; }
    function squelette() { return localStorage.getItem("neonEquippedSkin") === "squelette"; }

    // appelé par ninja.js pour chaque squelette créé (course, menu, boutique, inventaire)
    window.neonCouronne = function (tete) {
        var fixe = forcer; // dans la fenêtre de choix : un avec, un sans
        modele = modele || new Promise(function (ok, non) { new THREE.GLTFLoader().load("couronne-noire.glb", ok, undefined, non); });
        modele.then(function (gltf) {
            var c = gltf.scene.clone(true);
            c.position.set(0.0000, 0.9599 - 0.69, -0.0197);
            c.scale.setScalar(0.5286);
            c.traverse(function (o) { o.frustumCulled = false; o.castShadow = true; });
            c.visible = fixe === null ? portee() : fixe;
            tete.add(c);
            if (fixe === null) poses.push(c);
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
    bouton.onclick = function () { demander(); };
    function afficher() {
        bouton.style.display = squelette() ? "block" : "none";
        bouton.textContent = "👑 Couronne : " + (portee() ? "oui" : "non");
    }

    // fenêtre de choix : les deux squelettes en 3D qui tournent
    function demander() {
        if (document.getElementById("choixCouronne")) return;
        var fond = document.createElement("div");
        fond.id = "choixCouronne";
        fond.style.cssText = "position:fixed;inset:0;z-index:100005;display:flex;align-items:center;justify-content:center;background:#000b";
        var boite = document.createElement("div");
        boite.style.cssText = "background:#0a0f2e;color:#fff;border:2px solid #fff3;border-radius:22px;padding:22px;text-align:center;font:28px 'Lilita One',system-ui;width:min(620px,94vw)";
        boite.innerHTML = "<div style='margin-bottom:14px'>Jouer le squelette…</div><div style='display:flex;gap:14px'></div>";
        var fini = false;
        function fermer() { fini = true; fond.remove(); }
        [["Sans couronne", false], ["👑 Avec couronne", true]].forEach(function (choix) {
            var carte = document.createElement("div");
            carte.style.cssText = "flex:1;min-width:0;cursor:pointer;border-radius:16px;overflow:hidden;background:linear-gradient(#7a3fd0,#2a1a5e);border:4px solid " +
                (portee() === choix[1] ? "#ffd36b" : "#ffffff33");
            carte.innerHTML = "<canvas style='display:block;width:100%;aspect-ratio:3/4'></canvas><div style='padding:10px 4px;font-size:20px;background:#14244d'>" + choix[0] + "</div>";
            carte.onclick = function () { choisir(choix[1]); fermer(); };
            boite.lastChild.appendChild(carte);
            animer(carte.querySelector("canvas"), choix[1], function () { return fini; });
        });
        fond.onclick = function (e) { if (e.target === fond) fermer(); };
        fond.appendChild(boite);
        document.body.appendChild(fond);
    }

    function animer(canvas, avec, termine) {
        var rendu = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
        rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        rendu.setSize(300, 400, false);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(28, 3 / 4, 0.1, 50);
        camera.position.set(0, 1.2, 5.4);
        camera.lookAt(0, 1.15, 0);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x6a4cff, 1.0));
        var soleil = new THREE.DirectionalLight(0xffffff, 1.1);
        soleil.position.set(3, 6, 5);
        scene.add(soleil);
        var socle = new THREE.Group(), perso = null, avant = performance.now();
        scene.add(socle);
        new THREE.GLTFLoader().load("squelette.glb", function (gltf) {
            if (termine()) return;
            forcer = avec;
            try {
                perso = window.NinjaSkin.create(gltf, 2, "squelette");
            } finally {
                forcer = null;
            }
            socle.add(perso.model);
        });
        (function image(maintenant) {
            if (termine()) { rendu.dispose(); rendu.forceContextLoss(); return; }
            var dt = Math.min(((maintenant || avant) - avant) / 1000, 0.05);
            avant = maintenant || avant;
            socle.rotation.y += dt * 1.2;
            if (perso) perso.show(dt);
            rendu.render(scene, camera);
            requestAnimationFrame(image);
        })();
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
