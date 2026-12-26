/* Patterns ajoutés d'après ta vidéo, tirés au hasard avec les anciens.
   [seconde, gauche, milieu, droite]
   T = train, S6 = wagons à l'arrêt (0,6 s de long), h = grand panneau (glisser),
   b = barrière basse (sauter), c = pièces, - = libre */
(function () {
    "use strict";
    var MORCEAUX = {
        video1: [[0, "-", "-", "S14"], [1.6, "b", "h", "S8"], [2.8, "-", "h", "b"], [4.2, "T", "-", "-"]],
        video2: [[0, "-", "-", "T"], [1.0, "-", "T", "b"], [2.0, "h", "-", "T"], [3.0, "-", "T", "h"], [3.8, "b", "-", "T"]],
        video3: [[0, "c", "c", "c"], [0.9, "-", "h", "T"], [2.2, "-", "-", "T"], [3.2, "S8", "h", "T"]],
        video4: [[0, "b", "T", "T"], [1.3, "-", "h", "T"], [2.6, "h", "-", "T"], [3.8, "h", "T", "T"]],
        video5: [[0, "S16", "-", "-"], [2.2, "b", "b", "b"], [3.6, "b", "b", "h"], [5.0, "T", "T", "-"]],
        video6: [[0, "h", "b", "h"], [1.3, "-", "c", "T"], [2.4, "T", "b", "S8"], [3.8, "S6", "-", "-"], [4.6, "-", "h", "T"]],
        video7: [[0, "b", "T", "T"], [1.2, "h", "-", "T"], [2.2, "h", "T", "h"], [3.4, "b", "b", "S10"], [4.9, "T", "h", "h"], [6.0, "h", "h", "T"]],
        video8: [[0, "h", "h", "S8"], [1.5, "-", "b", "T"], [2.5, "T", "b", "b"], [3.8, "b", "b", "S10"], [5.3, "h", "h", "T"]],
        video9: [[0, "T", "h", "-"], [1.2, "h", "S8", "T"], [2.6, "T", "h", "h"], [4.0, "h", "T", "-"], [5.0, "T", "b", "T"]],
        video10: [[0, "T", "T", "-"], [1.6, "-", "S8", "T"], [3.0, "T", "T", "-"], [4.6, "c", "c", "c"], [5.8, "h", "b", "h"]]
    };

    function creer(voie, code, z) {
        var c = code.charAt(0);
        if (c === "h") createBarrier(voie, z, 0);
        else if (c === "b") createBarrier(voie, z, 1);
        else if (c === "c") for (var d = -4; d <= 4; d += 2) createCoin(voie, z + d);
        else {
            var n = c === "S" ? Math.max(1, Math.round(Number(code.slice(1)) / 10 * 60 * speed / 13.6)) : 1;
            for (var i = 0; i < n; i++) createTrain(voie, z - i * 13.6, false).userData.speedFactor = 1;
        }
    }

    window.PatternsVideo = {
        noms: Object.keys(MORCEAUX),
        spawn: function (nom) {
            var sortie = 1;
            MORCEAUX[nom].forEach(function (r) {
                var z = -110 - r[0] * 60 * Math.max(speed, 0.5);
                [0, 1, 2].forEach(function (voie) {
                    if (r[voie + 1] !== "-") creer(voie, r[voie + 1], z);
                });
                var libre = r.indexOf("-", 1);
                if (libre > 0) sortie = libre - 1;
            });
            return sortie; // voie libre à la fin (mode No Coin)
        }
    };
})();
