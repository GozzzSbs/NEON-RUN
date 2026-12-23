/* lobby-bg.js — fond animé du lobby (jungle : temple, arbres, lianes, lucioles) */
(function () {
    "use strict";
    var cv = document.getElementById("nr2Bg"), menu = document.getElementById("menu");
    if (!cv || !menu) return;
    var g = cv.getContext("2d"), W = 0, H = 0, layers = [], last = 0;

    function rng(seed) {
        return function () {
            seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
            var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    var leaves = [], vines = [], flies = [];
    function build() {
        var r = rng(11), i;
        layers = []; leaves = []; vines = []; flies = [];
        // 3 rideaux d'arbres, du plus lointain au plus proche
        [["#3f8f63", 0.34], ["#1f6a43", 0.25], ["#0e4429", 0.16]].forEach(function (L) {
            var blobs = [];
            for (var x = -40; x < W + 40; x += 28 + r() * 34) {
                // plus bas au milieu pour laisser voir le temple et le perso
                var side = 0.45 + 1.1 * Math.abs(x / W - 0.5);
                blobs.push({ x: x, h: H * L[1] * side * (0.7 + r() * 0.6), r: 30 + r() * 46 });
            }
            layers.push({ color: L[0], blobs: blobs });
        });
        for (i = 0; i < 16; i++) vines.push({ x: r() * W, len: H * (0.08 + r() * 0.26), p: r() * 6 });
        for (i = 0; i < 90; i++) { // grandes feuilles qui encadrent l'écran
            var left = i % 2 === 0, top = i < 56;
            leaves.push({
                x: top ? r() * W : (left ? r() * W * 0.07 : W - r() * W * 0.07),
                y: top ? r() * H * 0.08 - 12 : H * (0.1 + r() * 0.9),
                s: 34 + r() * 52, a: top ? 0.6 + r() * 1.9 : (left ? -0.6 : 3.7) + r() * 1.2,
                p: r() * 6, c: ["#0b3d22", "#12582e", "#1c7438", "#2b8a3e"][Math.floor(r() * 4)]
            });
        }
        for (i = 0; i < 40; i++) flies.push({ x: r() * W, y: H * (0.25 + r() * 0.65), p: r() * 6 });
    }

    function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        var w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h) return false;
        if (w !== W || h !== H) {
            W = w; H = h;
            cv.width = W * dpr; cv.height = H * dpr;
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            build();
        }
        return true;
    }

    function draw(now) {
        requestAnimationFrame(draw);
        if (menu.classList.contains("hidden") || document.body.classList.contains("potato") || now - last < 33) return;
        last = now;
        if (!resize()) return;
        var tt = now / 1000, horizon = H * 0.64, i;

        // ciel chaud à travers la canopée
        var sky = g.createLinearGradient(0, 0, 0, horizon);
        sky.addColorStop(0, "#0f4a4a"); sky.addColorStop(0.55, "#4fae82"); sky.addColorStop(1, "#ffe9a3");
        g.fillStyle = sky; g.fillRect(0, 0, W, horizon);

        // rayons de soleil
        for (i = 0; i < 7; i++) {
            var x = W * (0.2 + i * 0.1) + Math.sin(tt * 0.3 + i) * 14;
            g.fillStyle = "rgba(255,244,180," + (0.06 + 0.04 * Math.sin(tt * 0.8 + i * 2)) + ")";
            g.beginPath(); g.moveTo(W / 2, -40); g.lineTo(x - 34, horizon); g.lineTo(x + 34, horizon); g.fill();
        }

        // temple à degrés au loin
        g.fillStyle = "#6f9a73";
        for (i = 0; i < 6; i++) {
            var tw = H * (0.62 - i * 0.085), th = H * 0.055;
            g.fillRect(W / 2 - tw / 2, horizon - (i + 1) * th, tw, th + 1);
        }
        g.fillStyle = "#4d7656"; g.fillRect(W / 2 - H * 0.035, horizon - H * 0.33, H * 0.07, H * 0.33);

        // arbres
        layers.forEach(function (L) {
            g.fillStyle = L.color;
            L.blobs.forEach(function (b) {
                g.fillRect(b.x - 6, horizon - b.h, 12, b.h);
                g.beginPath();
                g.arc(b.x, horizon - b.h, b.r, 0, 7);
                g.arc(b.x + b.r * 0.6, horizon - b.h + b.r * 0.5, b.r * 0.7, 0, 7);
                g.arc(b.x - b.r * 0.6, horizon - b.h + b.r * 0.5, b.r * 0.7, 0, 7);
                g.fill();
            });
            g.fillRect(0, horizon - H * 0.035, W, H * 0.035 + 1);
        });

        // sol : herbe et sentier de terre
        var floor = g.createLinearGradient(0, horizon, 0, H);
        floor.addColorStop(0, "#2f6b2c"); floor.addColorStop(1, "#0b2410");
        g.fillStyle = floor; g.fillRect(0, horizon, W, H - horizon);
        var path = g.createLinearGradient(0, horizon, 0, H);
        path.addColorStop(0, "#c9a45c"); path.addColorStop(1, "#5b3d1c");
        g.fillStyle = path;
        g.beginPath(); g.moveTo(W * 0.47, horizon); g.lineTo(W * 0.53, horizon);
        g.lineTo(W * 0.85, H); g.lineTo(W * 0.15, H); g.fill();

        // lianes
        g.lineWidth = 3; g.strokeStyle = "#1d5a2a"; g.fillStyle = "#2b8a3e";
        vines.forEach(function (v) {
            var sway = Math.sin(tt * 0.9 + v.p) * 14;
            g.beginPath(); g.moveTo(v.x, -5); g.quadraticCurveTo(v.x - sway, v.len * 0.5, v.x + sway, v.len); g.stroke();
            g.beginPath(); g.ellipse(v.x + sway, v.len, 6, 12, sway * 0.02, 0, 7); g.fill();
        });

        // feuillage au premier plan
        leaves.forEach(function (l) {
            g.save();
            g.translate(l.x, l.y); g.rotate(l.a + Math.sin(tt * 0.8 + l.p) * 0.07);
            g.fillStyle = l.c;
            g.beginPath(); g.moveTo(0, 0);
            g.quadraticCurveTo(l.s * 0.5, -l.s * 0.42, l.s * 1.4, 0);
            g.quadraticCurveTo(l.s * 0.5, l.s * 0.42, 0, 0);
            g.fill();
            g.strokeStyle = "rgba(190,255,150,0.25)"; g.lineWidth = 1.5;
            g.beginPath(); g.moveTo(0, 0); g.lineTo(l.s * 1.2, 0); g.stroke();
            g.restore();
        });

        // lucioles
        g.fillStyle = "#fff2a0";
        flies.forEach(function (f) {
            g.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(tt * 1.5 + f.p));
            g.beginPath();
            g.arc(f.x + Math.sin(tt * 0.6 + f.p) * 18, f.y + Math.cos(tt * 0.8 + f.p) * 12, 2.2, 0, 7);
            g.fill();
        });
        g.globalAlpha = 1;
    }

    requestAnimationFrame(draw);
})();
