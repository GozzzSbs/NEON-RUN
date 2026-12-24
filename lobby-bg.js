/* lobby-bg.js — fond de Noël du lobby : illustration 2D à plat (papier découpé) + neige */
(function () {
    "use strict";
    var cv = document.getElementById("nr2Bg"), menu = document.getElementById("menu");
    if (!cv || !menu) return;
    var g = cv.getContext("2d"), art = document.createElement("canvas"), a = art.getContext("2d");
    var W = 0, H = 0, dpr = 1, flakes = [], windows = [], last = 0, seed = 5;
    function r() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

    function poly(points, color) {
        a.fillStyle = color;
        a.beginPath();
        points.forEach(function (p, i) { a[i ? "lineTo" : "moveTo"](p[0], p[1]); });
        a.closePath();
        a.fill();
    }
    // colline au bord légèrement tremblé, comme découpée aux ciseaux
    function hill(levels, color) {
        a.fillStyle = color;
        a.beginPath();
        a.moveTo(0, H);
        a.lineTo(0, H * levels[0]);
        for (var i = 1; i < levels.length; i++) {
            var x0 = W * (i - 1) / (levels.length - 1), x1 = W * i / (levels.length - 1);
            for (var s = 1; s <= 8; s++) {
                var t = s / 8, e = t * t * (3 - 2 * t);
                a.lineTo(x0 + (x1 - x0) * t, H * (levels[i - 1] + (levels[i] - levels[i - 1]) * e) + (r() - 0.5) * 3);
            }
        }
        a.lineTo(W, H);
        a.fill();
    }
    // sapin dessiné étage par étage, jamais deux pareils ; la neige est du côté de la lune
    function pine(x, base, h, color, snow) {
        var tiers = 4 + Math.floor(r() * 2), w = h * (0.24 + r() * 0.07), lean = (r() - 0.5) * h * 0.06;
        a.fillStyle = "#1b2233";
        a.fillRect(x - h * 0.025, base - h * 0.12, h * 0.05, h * 0.14);
        for (var i = 0; i < tiers; i++) {
            var k = i / tiers, y = base - h * 0.1 - h * 0.7 * k;
            var half = w * (1 - k * 0.72), top = y - h * (0.34 - k * 0.08);
            var cx = x + lean * k, l = [cx - half, y + (r() - 0.5) * h * 0.05];
            var rr = [cx + half * (0.88 + r() * 0.2), y + (r() - 0.5) * h * 0.05];
            var apex = [cx + lean * 0.3, top];
            poly([l, [cx - half * 0.4, y - h * 0.04], [cx, y + h * 0.015], [cx + half * 0.45, y - h * 0.035], rr, apex], color);
            if (snow) poly([apex, rr, [cx + half * 0.5, y - h * 0.09], [cx + half * 0.28, y - h * 0.065], [cx + half * 0.12, y - h * 0.15]], snow);
        }
    }
    function house(x, base, w, wall) {
        var h = w * 0.62, roof = w * 0.5;
        a.fillStyle = wall;
        a.fillRect(x, base - h, w, h);
        a.fillStyle = "#1b2233";
        a.fillRect(x + w * 0.68, base - h - roof * 0.85, w * 0.12, roof * 0.6);
        poly([[x - w * 0.1, base - h], [x + w * 0.48, base - h - roof], [x + w * 1.1, base - h]], "#e9eef2");
        poly([[x - w * 0.1, base - h], [x + w * 1.1, base - h], [x + w * 1.04, base - h + 5], [x - w * 0.04, base - h + 5]], "#aebdd0");
        [0.14, 0.62].forEach(function (p) {
            var win = { x: x + w * p, y: base - h * 0.68, s: w * 0.2, p: r() * 6 };
            windows.push(win);
            a.fillStyle = "#f2b95a";
            a.fillRect(win.x, win.y, win.s, win.s);
            a.fillStyle = wall;
            a.fillRect(win.x + win.s * 0.45, win.y, win.s * 0.1, win.s);
            a.fillRect(win.x, win.y + win.s * 0.45, win.s, win.s * 0.1);
        });
    }

    function build() {
        var i, x;
        seed = 5; windows = []; flakes = [];
        art.width = cv.width; art.height = cv.height;
        a.setTransform(dpr, 0, 0, dpr, 0, 0);

        var sky = a.createLinearGradient(0, 0, 0, H * 0.7);
        sky.addColorStop(0, "#141f38"); sky.addColorStop(1, "#4d6788");
        a.fillStyle = sky; a.fillRect(0, 0, W, H);
        a.fillStyle = "#dfe6ee";
        for (i = 0; i < 55; i++) a.fillRect(r() * W, r() * H * 0.45, r() < 0.15 ? 3 : 1.5, 1.5);
        a.fillStyle = "#f1e9cf";
        a.beginPath(); a.arc(W * 0.77, H * 0.21, H * 0.07, 0, 7); a.fill();
        a.fillStyle = "#e2d8ba";
        [[-0.025, -0.01, 0.015], [0.022, 0.025, 0.01], [0.012, -0.03, 0.007]].forEach(function (c) {
            a.beginPath(); a.arc(W * 0.77 + H * c[0], H * 0.21 + H * c[1], H * c[2], 0, 7); a.fill();
        });

        hill([0.55, 0.43, 0.58, 0.5, 0.62, 0.41, 0.54], "#6b84a3");
        hill([0.6, 0.64, 0.56, 0.66, 0.6, 0.64, 0.57], "#8ea3bd");
        for (x = 0; x < W; x += 16 + r() * 26) pine(x, H * (0.635 + r() * 0.025), H * (0.045 + r() * 0.05), "#3d5670");

        // village à gauche, avec son clocher
        hill([0.67, 0.65, 0.68, 0.7, 0.69, 0.66, 0.68], "#c3d0de");
        var u = Math.min(W * 0.055, H * 0.11);
        a.fillStyle = "#5b4a55"; a.fillRect(W * 0.2, H * 0.665 - u * 1.5, u * 0.55, u * 1.5);
        poly([[W * 0.2 - 4, H * 0.665 - u * 1.5], [W * 0.2 + u * 0.275, H * 0.665 - u * 2.5], [W * 0.2 + u * 0.55 + 4, H * 0.665 - u * 1.5]], "#2c3b52");
        house(W * 0.06, H * 0.685, u, "#8d3b3b");
        house(W * 0.125, H * 0.67, u * 0.8, "#3f5a55");
        house(W * 0.215, H * 0.69, u * 1.15, "#6e4a3c");
        house(W * 0.3, H * 0.678, u * 0.75, "#8d3b3b");

        hill([0.74, 0.78, 0.73, 0.75, 0.74, 0.72, 0.76], "#e4ebf1");
        // chemin qui mène au podium
        a.fillStyle = "#cbd7e4";
        a.beginPath(); a.moveTo(W * 0.245, H * 0.695);
        a.bezierCurveTo(W * 0.27, H * 0.76, W * 0.46, H * 0.77, W * 0.6, H);
        a.lineTo(W * 0.4, H);
        a.bezierCurveTo(W * 0.43, H * 0.82, W * 0.26, H * 0.76, W * 0.238, H * 0.695);
        a.fill();

        // grands sapins qui encadrent la scène
        [[-0.005, 0.92, 0.46], [0.045, 0.94, 0.22], [0.69, 0.76, 0.34], [0.74, 0.74, 0.22], [0.93, 0.88, 0.58], [0.995, 0.96, 0.46], [0.865, 0.79, 0.28]]
            .forEach(function (t) { pine(W * t[0], H * t[1], H * t[2], "#1f3d3a", "#dce5ec"); });
        hill([0.9, 0.93, 0.97, 1.01, 0.98, 0.95, 0.91], "#f2f5f7");

        // grain de papier
        for (i = 0; i < W * H / 260; i++) {
            a.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(10,20,40,0.06)";
            a.fillRect(r() * W, r() * H, 1.5, 1.5);
        }
        for (i = 0; i < 170; i++) {
            var near = i < 25;
            flakes.push({ x: r() * W, y: r() * H, s: near ? 2.5 + r() * 2 : 0.8 + r() * 1.3, v: near ? 55 + r() * 30 : 18 + r() * 22, p: r() * 6 });
        }
    }

    function draw(now) {
        requestAnimationFrame(draw);
        if ((!window.nrEndScreen && menu.classList.contains("hidden")) || document.body.classList.contains("potato") || now - last < 33) return;
        var dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        var w = cv.clientWidth, h = cv.clientHeight;
        if (!w || !h) return;
        if (w !== W || h !== H) {
            W = w; H = h;
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            cv.width = W * dpr; cv.height = H * dpr;
            build();
        }
        var tt = now / 1000;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(art, 0, 0);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        // les fenêtres vacillent à peine
        g.fillStyle = "#ffdc8a";
        windows.forEach(function (o) {
            g.globalAlpha = 0.12 + 0.1 * Math.sin(tt * 2 + o.p);
            g.fillRect(o.x - 3, o.y - 3, o.s + 6, o.s + 6);
        });
        g.globalAlpha = 0.9;
        g.fillStyle = "#fff";
        flakes.forEach(function (f) {
            f.y += f.v * dt;
            if (f.y > H) { f.y = -5; f.x = Math.random() * W; }
            g.beginPath();
            g.arc(f.x + Math.sin(tt * 0.8 + f.p) * 9, f.y, f.s, 0, 7);
            g.fill();
        });
        g.globalAlpha = 1;
    }
    requestAnimationFrame(draw);
})();
