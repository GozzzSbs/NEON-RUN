/* lobby-bg.js — fond animé du lobby (soleil néon, ville, grille qui défile) */
(function () {
    "use strict";
    var cv = document.getElementById("nr2Bg"), menu = document.getElementById("menu");
    if (!cv || !menu) return;
    var g = cv.getContext("2d"), W = 0, H = 0, stars = [], layers = [], last = 0;

    function rng(seed) {
        return function () {
            seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
            var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function build() {
        var r = rng(11), horizon = H * 0.64, WIN = ["#00e0ff", "#ff3fd0", "#ffd23f"];
        stars = [];
        for (var i = 0; i < 140; i++) stars.push({ x: r() * W, y: r() * horizon * 0.95, s: r() * 1.3 + 0.3, p: r() * 6 });
        layers = [];
        [0, 1].forEach(function (L) {
            var arr = [], x = -10;
            while (x < W + 10) {
                var w = 26 + r() * 58, h = H * (L ? 0.1 : 0.17) * (0.5 + r() * 1.2), wins = [];
                for (var wy = 8; wy < h - 6; wy += 11) {
                    for (var wx = 5; wx < w - 6; wx += 9) {
                        if (r() < 0.28) wins.push({ x: wx, y: wy, c: WIN[Math.floor(r() * 3)], p: r() * 6 });
                    }
                }
                arr.push({ x: x, w: w, h: h, wins: wins });
                x += w + (L ? 2 : 4);
            }
            layers.push(arr);
        });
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
        var tt = now / 1000, horizon = H * 0.64;

        // ciel
        var sky = g.createLinearGradient(0, 0, 0, horizon);
        sky.addColorStop(0, "#07031c"); sky.addColorStop(0.55, "#251059"); sky.addColorStop(1, "#7a1f8f");
        g.fillStyle = sky; g.fillRect(0, 0, W, horizon);

        // étoiles
        stars.forEach(function (s) {
            g.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(tt * 1.2 + s.p));
            g.fillStyle = "#fff"; g.fillRect(s.x, s.y, s.s, s.s);
        });
        g.globalAlpha = 1;

        // soleil rayé
        var R = Math.min(W, H) * 0.27, cx = W * 0.5, cy = horizon - R * 0.28;
        g.save();
        g.beginPath(); g.rect(0, 0, W, horizon); g.clip();
        var sun = g.createLinearGradient(0, cy - R, 0, cy + R);
        sun.addColorStop(0, "#ffd23f"); sun.addColorStop(0.55, "#ff6a5a"); sun.addColorStop(1, "#ff2fa0");
        g.shadowColor = "#ff3fa0"; g.shadowBlur = 40;
        g.fillStyle = sun; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
        g.shadowBlur = 0;
        g.fillStyle = sky;
        for (var k = 1; k <= 8; k++) g.fillRect(cx - R, cy + R * (0.02 + k * 0.115), R * 2, k * R * 0.014 + 1);
        g.restore();

        // villes (2 plans)
        layers.forEach(function (arr, L) {
            g.fillStyle = L ? "#130830" : "#0a0420";
            arr.forEach(function (b) {
                var by = horizon - b.h;
                g.fillRect(b.x, by, b.w, b.h + 1);
                b.wins.forEach(function (w) {
                    g.globalAlpha = (L ? 0.55 : 0.85) * (0.55 + 0.45 * Math.sin(tt * 1.7 + w.p));
                    g.fillStyle = w.c; g.fillRect(b.x + w.x, by + w.y, 3, 4);
                });
                g.globalAlpha = 1; g.fillStyle = L ? "#130830" : "#0a0420";
            });
        });

        // sol
        var floor = g.createLinearGradient(0, horizon, 0, H);
        floor.addColorStop(0, "#2a0a52"); floor.addColorStop(1, "#06021a");
        g.fillStyle = floor; g.fillRect(0, horizon, W, H - horizon);

        // grille en perspective (défile vers nous)
        var fh = H - horizon, n = 14, off = (tt * 0.35) % 1, i;
        g.lineWidth = 1.5;
        for (i = -18; i <= 18; i++) {
            g.strokeStyle = "rgba(0,224,255,0.38)";
            g.beginPath(); g.moveTo(W / 2 + i * W * 0.012, horizon); g.lineTo(W / 2 + i * W * 0.11, H); g.stroke();
        }
        for (i = 0; i < n; i++) {
            var p = ((i + off) % n) / n, y = horizon + fh * p * p;
            g.strokeStyle = "rgba(255,63,208," + (0.15 + 0.7 * p) + ")";
            g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
        }

        // lueur d'horizon
        var glow = g.createLinearGradient(0, horizon - 40, 0, horizon + 30);
        glow.addColorStop(0, "rgba(255,63,160,0)"); glow.addColorStop(0.55, "rgba(255,63,160,0.55)"); glow.addColorStop(1, "rgba(255,63,160,0)");
        g.fillStyle = glow; g.fillRect(0, horizon - 40, W, 70);
    }

    requestAnimationFrame(draw);
})();
