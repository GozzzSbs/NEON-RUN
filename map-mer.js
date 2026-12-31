/* map-mer.js — map « 0 DELAY » : la mer seule, de jour ou de nuit */
(function () {
    "use strict";
    var nuit = false, groupe = null, eau = null, vuA = 0;
    var U = { t: { value: 0 }, fond: { value: new THREE.Color() }, crete: { value: new THREE.Color() }, brume: { value: new THREE.Color() } };

    // tout est calculé par la carte graphique : aucun modèle à charger
    function construire() {
        groupe = new THREE.Group();
        var g = new THREE.PlaneGeometry(440, 440, 220, 150);
        g.rotateX(-Math.PI / 2);
        eau = new THREE.Mesh(g, new THREE.ShaderMaterial({
            uniforms: U,
            vertexShader: "uniform float t;varying float w;varying float h;varying float d;void main(){vec3 p=position;" +
                "h=sin(p.x*.28+t*1.3)*.22+sin(p.z*.42+t*2.1)*.18+sin((p.x+p.z)*.7+t*2.6)*.08;h*=smoothstep(4.5,12.,abs(p.x));p.y+=h;w=p.x;" +
                "vec4 v=modelViewMatrix*vec4(p,1.);d=-v.z;gl_Position=projectionMatrix*v;}",
            fragmentShader: "uniform vec3 fond;uniform vec3 crete;uniform vec3 brume;varying float w;varying float h;varying float d;void main(){if(abs(w)<4.4)discard;" +
                "vec3 c=mix(fond,crete,smoothstep(-.3,.45,h));c=mix(c,vec3(.95),smoothstep(.34,.48,h)*.6);" +
                "gl_FragColor=vec4(mix(c,brume,smoothstep(60.,210.,d)),1.);}"
        }));
        eau.position.y = -2;
        var ponton = new THREE.Mesh(new THREE.BoxGeometry(9, 2.2, 440), new THREE.MeshLambertMaterial({ color: 0x8a6440 }));
        ponton.position.y = floor.position.y - 1.12;
        groupe.add(eau, ponton);
        scene.add(groupe);
    }

    function habiller() {
        if (!groupe) construire();
        setStpeteNight(nuit);
        snow.visible = false;
        var ciel = nuit ? 0x0b1430 : 0x9fd6ff;
        scene.background = new THREE.Color(ciel);
        scene.fog = new THREE.Fog(ciel, 60, 210);
        U.brume.value.setHex(ciel);
        U.fond.value.setHex(nuit ? 0x04101f : 0x0a5c8f);
        U.crete.value.setHex(nuit ? 0x1d4a73 : 0x35c3d6);
        montrer(true);
    }

    function montrer(oui) {
        if (groupe) groupe.visible = oui;
        floor.visible = !oui;
        movingClouds.forEach(function (c) { c.visible = !oui && !isPotato(); });
    }

    var ciel = window.applyMapSky;
    window.applyMapSky = function () {
        var r = ciel.apply(this, arguments);
        if (selectedMap === "mer") habiller();
        else if (groupe && groupe.visible) montrer(false);
        return r;
    };

    var choisir = window.selectMap;
    window.selectMap = function (nom) {
        if (nom !== "mer") return choisir.apply(this, arguments);
        selectedMap = "mer";
        desertDecor.visible = fallGuysDecor.visible = subwayDecor.visible = stpeteDecor.visible = false;
        window.applyMapSky();
        closeMapSelection();
    };

    var monde = NeonWorld.update;
    NeonWorld.update = function (sc, vitesse, map, visible) {
        monde.call(this, sc, vitesse, map, visible && map !== "mer");
        if (map !== "mer") return;
        var oui = selectedMode !== "lava" && selectedMode !== "metro";
        montrer(oui);
        U.t.value = performance.now() / 1000;
        if (oui) vuA = performance.now();
    };

    // ---------- bruit des vagues : vagues.mp3 s'il existe, sinon son fabriqué ----------
    var piste = new Audio("vagues.mp3"), fichierOk = false, ctx = null, gain, filtre;
    piste.loop = true;
    piste.addEventListener("canplaythrough", function () { fichierOk = true; });

    function preparer() {
        if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        var buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0), v = 0;
        for (var i = 0; i < d.length; i++) { v = (v + .04 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3 + (Math.random() * 2 - 1) * .08; }
        var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        filtre = ctx.createBiquadFilter(); filtre.type = "lowpass";
        gain = ctx.createGain(); gain.gain.value = 0;
        src.connect(filtre); filtre.connect(gain); gain.connect(ctx.destination); src.start();
    }
    window.addEventListener("pointerdown", preparer);
    window.addEventListener("keydown", preparer);

    setInterval(function () {
        var c = window.NeonSettings ? NeonSettings.get() : { sfx: true, sfxVol: .9 };
        var coupe = false;
        try { coupe = localStorage.getItem("neonMuted") === "1"; } catch (e) {}
        var actif = !coupe && c.sfx && !document.hidden && performance.now() - vuA < 400;
        var vol = actif ? c.sfxVol : 0;
        if (fichierOk) {
            piste.volume = Math.min(1, vol * .7);
            if (actif && piste.paused) piste.play().catch(function () {});
            else if (!actif && !piste.paused) piste.pause();
        } else if (ctx) {
            var houle = Math.pow(.5 + .5 * Math.sin(ctx.currentTime * 1.1), 3);   // la vague monte et retombe
            gain.gain.setTargetAtTime(vol * (.08 + .4 * houle), ctx.currentTime, .25);
            filtre.frequency.setTargetAtTime(350 + 2200 * houle, ctx.currentTime, .25);
        }
    }, 150);

    // ---------- carte dans le menu des maps : choix jour / nuit ----------
    function carte() {
        var liste = document.querySelector("#map-screen .map-list");
        if (!liste) return;
        var a = document.createElement("article");
        a.className = "map-card map-subway"; a.dataset.map = "mer";
        a.innerHTML = '<div class="map-bar"><span class="map-emblem">★</span><span class="map-bar-text"></span></div>' +
            '<div class="map-head"><span class="map-icon">🌊</span><div><h3>0 DELAY</h3><p>En pleine mer</p></div></div>' +
            '<div class="mer-choix"><button type="button" data-n="0">☀️ Jour</button><button type="button" data-n="1">🌙 Nuit</button></div>';
        liste.appendChild(a);
        a.addEventListener("click", function (e) {
            var b = e.target.closest("button[data-n]");
            if (!b) return;
            nuit = b.dataset.n === "1";
            preparer();
            window.selectMap("mer");
        });
        var s = document.createElement("style");
        s.textContent = '#map-screen .map-list .map-card[data-map="mer"]{display:block!important}' +
            '#map-screen .map-list{grid-template-columns:repeat(auto-fit,minmax(260px,420px))!important;justify-content:center}' +
            '.mer-choix{display:flex;gap:10px;padding:14px}.mer-choix button{flex:1;padding:22px 8px;font:inherit;font-size:18px;cursor:pointer;border:2px solid #fff;border-radius:12px;color:#fff;background:#1186c4}' +
            '.mer-choix button[data-n="1"]{background:#0b1430}';
        document.head.appendChild(s);
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", carte);
    else carte();
})();
