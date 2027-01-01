/* audio.js — musique + bruitages de RETRAC SURFER (tout est synthétisé, aucun fichier audio) */
(function () {
    "use strict";
    var AC = window.AudioContext || window.webkitAudioContext;
    var muted = false;
    try { muted = localStorage.getItem("neonMuted") === "1"; } catch (e) {}

    var ctx = null, master, musicBus, sfxBus, analyser, noiseBuf, timer = null;
    var mode = "menu", ducked = false, step = 0, nextTime = 0;

    // réglages (musique / bruitages, volumes) venant de settings.js
    function cfg() {
        return window.NeonSettings ? window.NeonSettings.get() : { music: true, sfx: true, musicVol: 0.8, sfxVol: 0.9 };
    }
    function musicScale() { var c = cfg(); return c.music ? Math.min(1.25, c.musicVol / 0.8) : 0; }
    function sfxScale() { var c = cfg(); return c.sfx ? Math.min(1.1, c.sfxVol / 0.9) : 0; }
    function applySettings() {
        if (!ctx) return;
        musicBus.gain.setTargetAtTime((ducked ? 0.12 : 0.45) * musicScale(), ctx.currentTime, 0.05);
        sfxBus.gain.setTargetAtTime(0.9 * sfxScale(), ctx.currentTime, 0.05);
    }
    window.addEventListener("neon-settings", applySettings);

    function refreshButtons() {
        var t = muted ? "🔇" : "🔊";
        document.querySelectorAll(".nr-sound-btn").forEach(function (b) {
            b.textContent = t;
            b.setAttribute("aria-label", muted ? "Activer le son" : "Couper le son");
            b.title = muted ? "Activer le son (M)" : "Couper le son (M)";
        });
    }

    function addGameButton() {
        var f = document.querySelector(".gameFooter");
        if (!f || f.querySelector(".nr-sound-btn")) return;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "nr-sound-btn nr-sound-game";
        f.insertBefore(b, f.lastElementChild);
        refreshButtons();
    }

    // ---------- musique du lobby : le fichier lobby-music.mp3 posé à côté de index.html ----------
    // S'il est absent, l'ancienne musique synthétisée continue de jouer.
    var lobbyTrack = new Audio(), lobbyReady = false;
    lobbyTrack.loop = false;
    lobbyTrack.preload = "auto";
    lobbyTrack.addEventListener("canplay", function () { lobbyReady = true; });
    lobbyTrack.addEventListener("error", function () { lobbyReady = false; });
    // les musiques du lobby passent chacune leur tour
    var LOBBY = ["lobby-volcan.mp3", "lobby-volcan-2.mp3"], lobbyIndex = 0;
    function nextLobbyTrack() {
        lobbyIndex = (lobbyIndex + 1) % LOBBY.length;
        lobbyTrack.src = LOBBY[lobbyIndex];
    }
    lobbyTrack.addEventListener("ended", nextLobbyTrack);
    // si la 2e musique manque, on revient à la 1re
    lobbyTrack.addEventListener("error", function () { if (lobbyIndex !== 0) nextLobbyTrack(); });
    lobbyTrack.src = LOBBY[0];

    // ---------- musique de l'open world : japon-music.mp3, sinon une mélodie koto jouée par le jeu ----------
    var japon = false, japonReady = false, japonTrack = new Audio();
    japonTrack.loop = true;
    japonTrack.preload = "auto";
    japonTrack.addEventListener("canplay", function () { japonReady = true; });
    japonTrack.addEventListener("error", function () { japonReady = false; });
    japonTrack.src = "japon-music.mp3";

    function updateJaponTrack() {
        var wanted = japon && japonReady && !lobbyReady && !muted && cfg().music && !document.hidden;
        japonTrack.volume = Math.min(1, 0.45 * musicScale()) * (ducked ? 0.3 : 1);
        if (wanted && japonTrack.paused) {
            var p = japonTrack.play();
            if (p) p.catch(function () {});
        } else if (!wanted && !japonTrack.paused) japonTrack.pause();
    }

    // gamme japonaise (miyako-bushi), phrases lentes ; 0 = silence
    var KOTO = [440, 0, 466, 0, 587, 0, 0, 0, 659, 0, 587, 0, 466, 0, 0, 0,
                440, 0, 0, 0, 349, 0, 330, 0, 440, 0, 0, 0, 0, 0, 0, 0,
                659, 0, 698, 0, 880, 0, 0, 0, 698, 0, 659, 0, 587, 0, 0, 0,
                466, 0, 587, 0, 466, 0, 440, 0, 330, 0, 0, 0, 0, 0, 0, 0];
    function playKoto(i, t) {
        var f = KOTO[i % KOTO.length];
        if (f) {
            tone(f, "triangle", t, 1.4, 0.2, { bus: musicBus });
            tone(f * 2, "sine", t, 0.5, 0.05, { bus: musicBus });
        }
        if (i % 32 === 0) tone(i % 64 ? 147 : 110, "sine", t, 4.5, 0.12, { bus: musicBus });
    }

    // ---------- musique de course (saison Volcan) ----------
    var gameTrack = new Audio(), gameReady = false;
    var GAME = ["game-music.mp3", "game-music-2.mp3"], gameIndex = 0;
    function setGameTrack(i) { gameIndex = i; gameTrack.src = GAME[i]; }
    gameTrack.loop = false;
    // les deux musiques de course s'enchaînent
    gameTrack.addEventListener("ended", function () { setGameTrack(1 - gameIndex); updateLobbyTrack(); });
    gameTrack.preload = "auto";
    gameTrack.addEventListener("canplay", function () { gameReady = true; });
    gameTrack.addEventListener("error", function () { if (gameIndex) setGameTrack(0); else gameReady = false; });
    setGameTrack(0);

    function updateLobbyTrack() {
        // menu, parties et open world : les nouvelles musiques partout
        var on = !muted && cfg().music && !document.hidden, enCourse = mode === "game" && gameReady;
        gameTrack.volume = Math.min(1, 0.5 * musicScale()) * (ducked ? 0.3 : 1);
        if (on && enCourse) {
            if (gameTrack.paused) { var q = gameTrack.play(); if (q) q.catch(function () {}); }
        } else if (!gameTrack.paused) gameTrack.pause();
        var wanted = lobbyReady && on && !enCourse;
        lobbyTrack.volume = Math.min(1, 0.5 * musicScale()) * (ducked ? 0.3 : 1);
        if (wanted && lobbyTrack.paused) {
            var p = lobbyTrack.play();
            if (p) p.catch(function () {});   // réessayé au prochain passage
        } else if (!wanted && !lobbyTrack.paused) {
            lobbyTrack.pause();
        }
    }

    // ---------- briques de base ----------
    function tone(freq, type, t, len, vol, o) {
        o = o || {};
        var osc = ctx.createOscillator(), g = ctx.createGain(), node = osc;
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (o.detune) osc.detune.value = o.detune;
        if (o.lp) {
            var f = ctx.createBiquadFilter();
            f.type = "lowpass"; f.frequency.value = o.lp;
            osc.connect(f); node = f;
        }
        node.connect(g); g.connect(o.bus || musicBus);
        var a = o.attack || 0.005;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + a);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        osc.start(t); osc.stop(t + len + 0.05);
    }

    function sweep(type, f0, f1, t, len, vol, bus) {
        var osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, t);
        osc.frequency.exponentialRampToValueAtTime(f1, t + len);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        osc.connect(g); g.connect(bus || sfxBus);
        osc.start(t); osc.stop(t + len + 0.05);
    }

    function noise(t, len, vol, ftype, f0, f1, bus, pan) {
        var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        src.buffer = noiseBuf;
        f.type = ftype;
        f.frequency.setValueAtTime(f0, t);
        f.frequency.exponentialRampToValueAtTime(f1, t + len);
        if (ftype === "bandpass") f.Q.value = 1.2;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + len * 0.2);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        src.connect(f); f.connect(g);
        var out = g;
        if (pan && ctx.createStereoPanner) {
            var p = ctx.createStereoPanner();
            p.pan.value = pan; g.connect(p); out = p;
        }
        out.connect(bus || sfxBus);
        src.start(t, Math.random() * 0.5); src.stop(t + len + 0.05);
    }

    // ---------- musique de Noël du lobby : « Vive le vent » (air du domaine public) ----------
    var C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99;
    var A = [[E5, 4], [E5, 4], [E5, 8]], B = [[E5, 4], [G5, 4], [C5, 6], [D5, 2]];
    var F_BAR = [[F5, 4], [F5, 4], [F5, 6], [F5, 2]], E_BAR = [[F5, 4], [E5, 4], [E5, 4], [E5, 2], [E5, 2]];
    var BARS = [
        A, A, B, [[E5, 16]], F_BAR, E_BAR, [[E5, 4], [D5, 4], [D5, 4], [E5, 4]], [[D5, 8], [G5, 8]],
        A, A, B, [[E5, 16]], F_BAR, E_BAR, [[G5, 4], [G5, 4], [F5, 4], [D5, 4]], [[C5, 16]]
    ];
    var CAROL = [];   // une case par double croche : la note qui commence là
    BARS.forEach(function (bar, b) {
        var at = b * 16;
        bar.forEach(function (n) { CAROL[at] = n; at += n[1]; });
    });
    var X_C = [130.81, 261.63, 329.63, 392.00], X_F = [87.31, 261.63, 349.23, 440.00],
        X_D = [73.42, 261.63, 293.66, 369.99], X_G = [98.00, 246.94, 293.66, 392.00];
    var CAROL_CHORDS = [X_C, X_C, X_C, X_C, X_F, X_C, X_D, X_G, X_C, X_C, X_C, X_C, X_F, X_C, X_G, X_C];

    // ---------- musique de Noël en course : « Deck the Halls » (air du domaine public) ----------
    var B4 = 493.88, FS5 = 739.99, A5 = 880.00, B5 = 987.77, C6 = 1046.50;
    var D1 = [[G5, 6], [F5, 2], [E5, 4], [D5, 4]], D2 = [[C5, 4], [D5, 4], [E5, 4], [C5, 4]];
    var D3 = [[D5, 2], [E5, 2], [F5, 2], [D5, 2], [E5, 6], [D5, 2]], D4 = [[C5, 4], [B4, 4], [C5, 8]];
    var RUN_BARS = [
        D1, D2, D3, D4, D1, D2, D3, D4,
        [[D5, 6], [E5, 2], [F5, 4], [D5, 4]], [[E5, 6], [F5, 2], [G5, 4], [D5, 4]],
        [[E5, 2], [FS5, 2], [G5, 4], [A5, 2], [B5, 2], [C6, 4]], [[B5, 4], [A5, 4], [G5, 8]],
        D1, D2, [[A5, 2], [A5, 2], [A5, 2], [A5, 2], [G5, 6], [F5, 2]], [[E5, 4], [D5, 4], [C5, 8]]
    ];
    var RUN = [];
    RUN_BARS.forEach(function (bar, b) {
        var at = b * 16;
        bar.forEach(function (n) { RUN[at] = n; at += n[1]; });
    });
    var RUN_CHORDS = [X_C, X_C, X_G, X_G, X_C, X_C, X_G, X_C, X_G, X_C, X_C, X_G, X_C, X_C, X_F, X_C];

    function playCarol(s, t, dur) {
        var game = mode === "game";
        var i = s % 16, ch = (game ? RUN_CHORDS : CAROL_CHORDS)[Math.floor(s / 16)], note = (game ? RUN : CAROL)[s];
        if (game) {   // batterie pour donner du rythme à la course
            if (i % 4 === 0) sweep("sine", 150, 45, t, 0.16, 0.45, musicBus);
            if (i === 4 || i === 12) noise(t, 0.14, 0.18, "bandpass", 1800, 1200, musicBus);
        }
        if (note) {   // carillon
            var len = dur * note[1] * 1.3;
            tone(note[0], "sine", t, len, 0.16);
            tone(note[0] * 2, "triangle", t, len * 0.6, 0.04);
            tone(note[0] * 2.76, "sine", t, 0.18, 0.025);
        }
        if (i === 0 || i === 8) tone(i ? ch[0] * 1.5 : ch[0], "triangle", t, dur * 6, 0.2, { lp: 600 });
        if (i === 4 || i === 12) [1, 2, 3].forEach(function (k) { tone(ch[k], "triangle", t, dur * 3, 0.045, { attack: 0.02 }); });
        if (i % 2 === 0) noise(t, 0.07, i % 4 === 0 ? 0.07 : 0.04, "highpass", 8000, 10000, musicBus);   // grelots
    }

    // ---------- musique ----------
    function tick() {
        if (!ctx) return;
        // map JAPON choisie : on passe sur la musique japonaise (menu et course)
        var sakura = typeof selectedMap !== "undefined" && selectedMap === "sakura";
        if (sakura !== japon) { step = 0; japon = sakura; }
        var dur = japon ? 0.27 : 60 / (mode === "game" ? 132 : 108) / 4;
        updateLobbyTrack();
        updateJaponTrack();
        var musicOn = cfg().music && !lobbyReady && !(japon && japonReady);
        while (nextTime < ctx.currentTime + 0.15) {
            if (musicOn) {
                if (japon) playKoto(step, nextTime);
                else playCarol(step, nextTime, dur);
            }
            nextTime += dur;
            step = (step + 1) % 256;
        }
    }

    // ---------- bruitages ----------
    var SFX = {
        swish: function (t, pan) { noise(t, 0.17, 0.55, "bandpass", 700, 2800, sfxBus, pan || 0); },
        jump:  function (t) { sweep("triangle", 280, 760, t, 0.17, 0.3); noise(t, 0.1, 0.15, "bandpass", 900, 2200, sfxBus, 0); },
        slide: function (t) { noise(t, 0.28, 0.5, "lowpass", 2600, 300, sfxBus, 0); },
        coin:  function (t) { tone(988, "square", t, 0.07, 0.14, { bus: sfxBus }); tone(1319, "square", t + 0.065, 0.16, 0.14, { bus: sfxBus }); },
        crash: function (t) { noise(t, 0.65, 0.8, "lowpass", 2400, 120, sfxBus, 0); sweep("sawtooth", 190, 38, t, 0.55, 0.35); },
        click: function (t) { tone(740, "triangle", t, 0.05, 0.12, { bus: sfxBus }); }
    };

    // ---------- API ----------
    function init() {
        if (!AC) return;
        if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
        analyser = ctx.createAnalyser(); analyser.fftSize = 512;
        master.connect(analyser); analyser.connect(ctx.destination);
        musicBus = ctx.createGain(); musicBus.gain.value = 0.45 * musicScale(); musicBus.connect(master);
        sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9 * sfxScale(); sfxBus.connect(master);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        nextTime = ctx.currentTime + 0.1;
        timer = setInterval(tick, 30);
    }

    function sfx(name, pan) {
        if (!ctx || muted || ctx.state !== "running" || !SFX[name] || !cfg().sfx) return;
        SFX[name](ctx.currentTime + 0.001, pan);
    }

    function toggleMute() {
        muted = !muted;
        try { localStorage.setItem("neonMuted", muted ? "1" : "0"); } catch (e) {}
        if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05);
        refreshButtons();
    }

    function setDuck(on) {
        ducked = !!on;
        if (ctx) musicBus.gain.setTargetAtTime((ducked ? 0.12 : 0.45) * musicScale(), ctx.currentTime, 0.1);
    }

    function level() {
        if (!analyser) return 0;
        var a = new Uint8Array(analyser.fftSize), s = 0;
        analyser.getByteTimeDomainData(a);
        for (var i = 0; i < a.length; i++) { var v = (a[i] - 128) / 128; s += v * v; }
        return Math.sqrt(s / a.length);
    }

    window.NeonAudio = {
        init: init, sfx: sfx, toggleMute: toggleMute, level: level,
        setMode: function (m) {
            if (m !== mode) {   // la musique repart du début
                step = 0;
                if (m === "game" && gameReady) { if (gameIndex) setGameTrack(0); else gameTrack.currentTime = 0; }
            }
            mode = m;
            if (ctx) updateLobbyTrack();
        },
        duck: setDuck,
        japon: function (on) { if (!!on !== japon) step = 0; japon = !!on; },
        isMuted: function () { return muted; }
    };

    // le navigateur n'autorise le son qu'après un clic / une touche
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
        window.addEventListener(ev, init, true);
    });
    document.addEventListener("visibilitychange", function () {
        if (!ctx) return;
        updateLobbyTrack();
        if (document.hidden) ctx.suspend(); else ctx.resume();
    });
    document.addEventListener("click", function (e) {
        var b = e.target.closest && e.target.closest("button");
        if (!b) return;
        if (b.classList.contains("nr-sound-btn")) { toggleMute(); return; }
        sfx("click");
    });
    window.addEventListener("keydown", function (e) {
        var tag = e.target && e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        if (e.key === "m" || e.key === "M") toggleMute();
    });
    document.addEventListener("DOMContentLoaded", function () { addGameButton(); refreshButtons(); });
    if (document.readyState !== "loading") { addGameButton(); refreshButtons(); }
})();
