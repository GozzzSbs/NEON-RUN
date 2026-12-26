/* PARCOURS VIDÉO (temporaire) : rejoue les obstacles relevés à l'oeil sur ta vidéo.
   Pour revenir aux patterns normaux : mettre ACTIF à false. */
(function () {
    "use strict";
    var ACTIF = true;
    var FIN = 45.5;   // durée du parcours (s), puis il recommence

    // [seconde, voie gauche, voie milieu, voie droite]
    // T = train qui arrive, S3 = wagons à l'arrêt (3 s/10 de long), R3 = pareil avec pente
    // h = grand panneau (glisser), b = barrière basse (sauter), - = libre
    var P = [
        [2.2, "S16", "-", "-"], [2.5, "-", "R12", "-"],
        [5.4, "T", "h", "-"], [7.0, "T", "-", "T"], [8.2, "b", "h", "S8"],
        [10.9, "T", "-", "-"], [11.7, "T", "h", "h"], [12.6, "-", "h", "b"],
        [13.8, "h", "h", "T"], [15.0, "S3", "-", "-"], [15.5, "-", "T", "R24"],
        [16.3, "b", "h", "-"], [17.2, "-", "b", "-"], [18.1, "-", "R3", "-"],
        [18.9, "h", "b", "T"], [19.6, "-", "R3", "-"], [20.2, "-", "T", "h"],
        [20.9, "b", "-", "S5"], [21.6, "-", "R22", "-"], [24.4, "-", "R8", "-"],
        [25.6, "-", "S6", "R8"], [26.6, "T", "-", "T"], [27.4, "T", "R9", "-"],
        [28.6, "-", "R10", "S4"], [30.6, "b", "h", "T"], [31.1, "T", "-", "-"],
        [31.6, "b", "h", "h"], [32.1, "T", "-", "-"], [33.7, "-", "-", "T"],
        [34.3, "-", "h", "h"], [35.3, "T", "T", "-"], [36.1, "-", "R4", "b"],
        [36.8, "-", "h", "S5"], [37.3, "h", "-", "T"], [37.9, "-", "R3", "S3"],
        [38.7, "-", "R4", "h"], [39.7, "-", "T", "-"], [40.6, "T", "-", "b"],
        [41.3, "b", "h", "S4"], [42.2, "T", "-", "b"], [42.8, "-", "R6", "h"]
    ];
    // pièces au sol : [début, fin, voies]
    var PIECES = [[4.0, 4.5, [0, 1, 2]], [6.0, 6.4, [1]], [9.0, 9.4, [1]], [9.8, 10.2, [0, 2]],
        [14.2, 14.5, [1]], [29.8, 30.1, [1]], [32.6, 33.2, [1]], [34.7, 35.0, [1]]];

    var LONG = 13.6;       // longueur d'un wagon
    var HORIZON = 200;     // distance d'apparition
    var file = [], image = 0, tour = 0;

    function preparer() {
        var base = tour * FIN;
        P.forEach(function (r) {
            [0, 1, 2].forEach(function (voie) {
                if (r[voie + 1] !== "-") file.push({ f: (base + r[0]) * 60, voie: voie, code: r[voie + 1] });
            });
        });
        PIECES.forEach(function (p) {
            p[2].forEach(function (voie) {
                for (var s = p[0]; s <= p[1]; s += 0.1) file.push({ f: (base + s) * 60, voie: voie, code: "c" });
            });
        });
        file.sort(function (a, b) { return a.f - b.f; });
        tour++;
    }

    function creer(e, dist) {
        var c = e.code.charAt(0);
        if (c === "h") createBarrier(e.voie, -dist, 0);
        else if (c === "b") createBarrier(e.voie, -dist, 1);
        else if (c === "c") createCoin(e.voie, -dist);
        else if (c === "T") createTrain(e.voie, -dist * 1.8, false);   // vitesse x1,8 : arrive au même instant
        else {
            var longueur = Number(e.code.slice(1)) / 10 * 60 * speed;
            var n = Math.max(1, Math.round(longueur / LONG));
            for (var i = 0; i < n; i++) {
                var pente = c === "R" && i === 0;
                var t = createTrain(e.voie, -dist - 7 - i * LONG, pente);
                t.userData.speedFactor = 1;
                if (c === "R") for (var k = 0; k < 3; k++) createCoin(e.voie, t.position.z + 4 - k * 3, 5.08, true, t);
            }
        }
    }

    window.ParcoursVideo = {
        actif: function () { return ACTIF && selectedMode !== "lava" && selectedMode !== "metro"; },
        step: function () {
            if (score <= 1) { file = []; image = 0; tour = 0; }   // nouvelle partie
            image++;
            if (!file.length || file[file.length - 1].f - image < 600) preparer();
            // placé d'après le temps restant : même rythme que la vidéo quelle que soit la vitesse
            while (file.length && (file[0].f - image) * speed < HORIZON) {
                var e = file.shift();
                creer(e, Math.max(0, e.f - image) * speed);
            }
        }
    };
})();
