/* lobby-bg.js — fond volcan animé du lobby : dragon qui vole, lave qui coule, fumée, braises */
(function () {
    "use strict";
    var cv = document.getElementById("nr2Bg"), menu = document.getElementById("menu");
    if (!cv || !menu) return;
    var g = cv.getContext("2d"), W = 0, H = 0, dpr = 1, last = 0, ready = false, braises = [];
    var img = new Image();
    img.onload = function () { ready = true; W = 0; };
    img.src = "rs-volcan.svg?v=anime";

    // tout est dessiné dans le repère de l'image (1920 x 1080)
    function P(d) { return new Path2D(d); }
    var coulees = [
        ["M590 395C575 470 610 500 560 580S520 690 440 760 400 850 360 900", 8],
        ["M660 398C690 470 650 540 710 610S730 730 830 790 870 870 910 910", 10],
        ["M632 405C640 450 615 480 635 540", 4], ["M560 580C600 640 570 700 590 770", 3],
        ["M710 610C780 650 790 690 850 700", 3], ["M1612 650C1630 700 1590 730 1640 800S1660 870 1700 900", 5]
    ].map(function (c) { return [P(c[0]), c[1]]; });

    var aileArriere = P("M-30 -5C-90 -90-130 -170-215 -215C-130 -215-60 -200-20 -175C-30 -140-10 -120 10 -110C25 -75 40 -40 50 0Z");
    var queue = P("M60 -10C140 10 180 80 260 80C310 80 345 50 360 10C365 70 330 125 260 128C170 130 120 70 40 40Z M360 10L335 -30L385 -18L405 -55L400 20L370 35Z");
    var corps = P("M-60 -10C-30 -40 40 -40 80 -5C95 30 50 60 0 55C-50 55-80 30-100 0C-125 -35-150 -55-185 -62L-200 -40L-235 -28L-290 -34L-250 -48L-292 -58L-240 -78L-215 -100L-160 -132L-188 -98L-135 -118L-170 -84C-120 -70-95 -40-60 -10Z");
    var oeil = P("M-232 -74L-208 -72L-220 -64Z");
    var pattes = P("M-35 45L-55 90L-72 100L-50 98L-52 115L-35 95L-10 55Z M40 48L45 95L30 112L52 104L58 120L65 92L70 42Z");
    var aile = P("M-25 -12C-20 -100 10 -200 100 -275C150 -285 230 -275 300 -240C245 -225 215 -200 215 -165C180 -170 150 -150 148 -105C115 -120 85 -100 80 -60C62 -55 50 -35 48 -5Z");
    var os = P("M-25 -12C-10 -130 30 -215 100 -275L300 -240M100 -275L215 -165M100 -275L148 -105M100 -275L80 -60");
    var feu = [["M-288 -46C-350 -40-420 -5-520 -15C-480 15-500 35-540 55C-440 60-370 25-286 -36Z", "#ff4a0a"],
        ["M-288 -45C-340 -35-390 -10-465 5C-420 15-440 28-460 35C-390 30-340 5-288 -40Z", "#ffab1f"],
        ["M-288 -44C-320 -36-350 -20-390 -8C-350 -6-320 -20-288 -42Z", "#fff27a"]].map(function (f) { return [P(f[0]), f[1]]; });

    function rond(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    function halo(x, y, r, a) {
        var h = g.createRadialGradient(x, y, 0, x, y, r);
        h.addColorStop(0, "rgba(255,170,40," + a + ")"); h.addColorStop(1, "rgba(255,50,0,0)");
        rond(x, y, r, h);
    }

    function lave(t) {
        halo(640, 370, 300 + Math.sin(t * 2) * 30, 0.45 + 0.15 * Math.sin(t * 3.1));
        halo(1610, 640, 140, 0.3 + 0.2 * Math.sin(t * 2.3 + 2));
        g.lineCap = "round";
        coulees.forEach(function (c) { // des paquets de lave qui descendent
            g.setLineDash([30, 55]); g.lineDashOffset = -t * 45;
            g.strokeStyle = "#fffbd0"; g.lineWidth = c[1]; g.stroke(c[0]);
        });
        g.setLineDash([]);
        // reflets et bulles sur le lac (pas sur les rochers du premier plan)
        g.save(); g.clip(P("M185 885H1720L1500 1020L1440 1080H470L420 1010L300 960L240 880Z"));
        g.fillStyle = "#fff3a0";
        for (var i = 0; i < 26; i++) {
            g.globalAlpha = 0.25 + 0.25 * Math.sin(t * 2 + i);
            g.fillRect((i * 263 + t * (12 + i % 5 * 4)) % 2000 - 60, 892 + (i * 47) % 175, 50 + i % 4 * 18, 4);
        }
        for (var j = 0; j < 9; j++) {
            var v = (t * 0.45 + j * 0.37) % 1;
            g.globalAlpha = 1 - v;
            rond(150 + (j * 617) % 1600, 920 + (j * 53) % 130, 3 + v * 20, "#ffd23f");
        }
        g.restore();
    }

    function fumee(t) {
        for (var i = 0; i < 14; i++) {
            var v = (t * 0.07 + i / 14) % 1;
            g.globalAlpha = Math.min(1, v * 6) * (1 - v) * 0.85;
            rond(645 + Math.sin(i * 2.4 + t * 0.6) * 25 + v * v * 180, 350 - v * 420, 35 + v * 140, "#1c0b0d");
        }
        // projections du cratère
        for (var j = 0; j < 22; j++) {
            var u = (t * 0.6 + j * 0.137) % 1, dx = ((j * 73) % 41 - 20) * 11;
            g.globalAlpha = 1 - u;
            rond(640 + dx * u, 375 - (260 + j % 7 * 35) * u + 330 * u * u, 6 - u * 3, j % 2 ? "#ffd23f" : "#ff6a12");
        }
        g.globalAlpha = 1;
    }

    function dragon(t) {
        var bat = Math.sin(t * 3.2), c = t % 6; // crache du feu 2,5 s toutes les 6 s
        var force = c < 2.5 ? Math.min(1, c * 4, (2.5 - c) * 4) : 0;
        g.save();
        g.translate(1400 + Math.sin(t * 0.45) * 70, 330 - bat * 16 + Math.sin(t * 0.8) * 22);
        g.scale(1.12, 1.12);
        halo(0, 0, 320, 0.2);
        g.save(); g.scale(1, 0.75 + 0.35 * bat); g.fillStyle = "#3a0a0c"; g.fill(aileArriere); g.restore();
        g.fillStyle = "#1d0507"; g.fill(queue); g.fill(pattes); g.fill(corps);
        g.strokeStyle = "#ff6a1a"; g.lineWidth = 3; g.lineJoin = "round"; g.stroke(corps);
        g.fillStyle = "#ffe36a"; g.fill(oeil);
        g.save(); g.translate(10, -5); g.scale(1, 0.72 + 0.38 * bat); g.translate(-10, 5);
        g.fillStyle = "#5c100d"; g.fill(aile); g.lineWidth = 4; g.stroke(aile);
        g.strokeStyle = "#c0391b"; g.lineWidth = 6; g.stroke(os); g.restore();
        if (force) {
            halo(-380, 0, 190, 0.5 * force);
            g.translate(-288, -42); g.scale(force * (1 + 0.08 * Math.sin(t * 31)), force * (1 + 0.15 * Math.sin(t * 23))); g.translate(288, 42);
            feu.forEach(function (f) { g.fillStyle = f[1]; g.fill(f[0]); });
        }
        g.restore();
    }

    function draw(now) {
        requestAnimationFrame(draw);
        if ((!window.nrEndScreen && menu.classList.contains("hidden")) || document.body.classList.contains("potato") || now - last < 33) return;
        var dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        var w = cv.clientWidth, h = cv.clientHeight;
        if (!ready || !w || !h) return;
        if (w !== W || h !== H) {
            W = w; H = h;
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            cv.width = W * dpr; cv.height = H * dpr;
            braises = [];
            for (var i = 0; i < 90; i++) braises.push({ x: Math.random() * W, y: Math.random() * H, s: 1 + Math.random() * 3, v: 25 + Math.random() * 60, p: Math.random() * 6 });
        }
        var t = now / 1000;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        var k = Math.max(W / 1920, H / 1080), ox = (W - 1920 * k) / 2, oy = (H - 1080 * k) * 0.45;
        g.drawImage(img, ox, oy, 1920 * k, 1080 * k);
        g.save(); g.translate(ox, oy); g.scale(k, k);
        lave(t); fumee(t); dragon(t);
        g.restore();
        braises.forEach(function (f) {
            f.y -= f.v * dt; f.x += (10 + Math.sin(t + f.p) * 25) * dt;
            if (f.y < -8) { f.y = H + 8; f.x = Math.random() * W; }
            if (f.x > W + 8) f.x = -8;
            g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4 + f.p);
            rond(f.x, f.y, f.s, "#ffa630");
        });
        g.globalAlpha = 1;
    }
    requestAnimationFrame(draw);
})();
