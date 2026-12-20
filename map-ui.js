/* map-ui.js — écran de choix de map : carte active, clavier, retour */
(function () {
    "use strict";
    // l'écran des maps est en bas de la page : on attend qu'elle soit chargée
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();

    function init() {
    var screen = document.getElementById("map-screen");
    if (!screen) return;
    var ON = "✔ MAP ACTIVE", OFF = "Toucher pour jouer";

    function mark() {
        var cur = typeof selectedMap !== "undefined" ? selectedMap : "city";
        screen.querySelectorAll(".map-card").forEach(function (c) {
            var on = c.dataset.map === cur;
            c.classList.toggle("active", on);
            var t = c.querySelector(".map-bar-text");
            if (t && !c.classList.contains("locked")) t.textContent = on ? ON : OFF;
        });
    }

    // à chaque ouverture, on remet à jour la carte active
    var open = window.openMapSelection;
    if (typeof open === "function") {
        window.openMapSelection = function () { open.apply(this, arguments); mark(); };
    }

    screen.addEventListener("keydown", function (e) {
        var card = e.target.closest && e.target.closest(".map-card");
        if (card && (e.key === "Enter" || e.key === " ") && e.target === card) {
            e.preventDefault();
            card.click();
        }
    });
    window.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !screen.classList.contains("hidden") && window.closeMapSelection) window.closeMapSelection();
    });
    screen.addEventListener("click", function (e) {
        var card = e.target.closest && e.target.closest(".map-card");
        if (card && !card.classList.contains("locked") && !e.target.closest(".map-info") && window.NeonAudio) window.NeonAudio.sfx("click");
    });

    mark();
    }
})();
