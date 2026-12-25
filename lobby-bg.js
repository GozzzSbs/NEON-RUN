/* lobby-bg.js — fond japonais du lobby : illustration + pétales de cerisier */
(function () {
    "use strict";
    var cv = document.getElementById("nr2Bg"), menu = document.getElementById("menu");
    if (!cv || !menu) return;
    var g = cv.getContext("2d"), petals = [], W = 0, H = 0, dpr = 1, last = 0, ready = false;
    var img = new Image();
    img.onload = function () { ready = true; W = 0; };
    img.src = "lobby-japon.jpg";

    function build() {
        petals = [];
        for (var i = 0; i < 55; i++) {
            petals.push({ x: Math.random() * W, y: Math.random() * H, s: 3 + Math.random() * 5, v: 22 + Math.random() * 38, p: Math.random() * 6 });
        }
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
            build();
        }
        var tt = now / 1000;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        // l'image remplit tout l'écran sans être déformée
        var k = Math.max(W / img.width, H / img.height), iw = img.width * k, ih = img.height * k;
        g.drawImage(img, (W - iw) / 2, (H - ih) * 0.45, iw, ih);
        g.fillStyle = "#f59ab8";
        petals.forEach(function (f) {
            f.y += f.v * dt; f.x += (14 + Math.sin(tt + f.p) * 20) * dt;
            if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; }
            if (f.x > W + 8) f.x = -8;
            g.beginPath();
            g.ellipse(f.x, f.y, f.s, f.s * (0.35 + 0.25 * Math.abs(Math.sin(tt * 2 + f.p))), tt + f.p, 0, 7);
            g.fill();
        });
    }
    requestAnimationFrame(draw);
})();
