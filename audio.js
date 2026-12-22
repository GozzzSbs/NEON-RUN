/* audio.js — musique + bruitages de NEON RUN (tout est synthétisé, aucun fichier audio) */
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

    // Do mineur : Am - F - C - G
    var CHORDS = [
        { root: 110.00, notes: [220.00, 261.63, 329.63, 440.00] },
        { root: 87.31,  notes: [174.61, 220.00, 261.63, 349.23] },
        { root: 130.81, notes: [196.00, 261.63, 329.63, 392.00] },
        { root: 98.00,  notes: [196.00, 246.94, 293.66, 392.00] }
    ];
    var ARP = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 2, 1];
    var BASS = { 0: 1, 3: 1, 6: 1, 8: 1, 11: 1, 14: 1 };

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

    // ---------- musique ----------
    function playStep(s, t, dur) {
        var bar = Math.floor(s / 16) % 4, i = s % 16, ch = CHORDS[bar], game = mode === "game";

        if (i === 0) {
            [0, 1, 2].forEach(function (k, n) {
                tone(ch.notes[k], "triangle", t, dur * 16, 0.05, { attack: 0.35, detune: (n - 1) * 7 });
            });
        }
        tone(ch.notes[ARP[i]], "square", t, dur * 1.7, game ? 0.05 : 0.035, { lp: 2200 });
        if (BASS[i]) tone(ch.root, "sawtooth", t, dur * 2.3, 0.15, { lp: 380 });

        if (game) {
            if (i % 4 === 0) {
                sweep("sine", 150, 45, t, 0.16, 0.5, musicBus);
            }
            if (i === 4 || i === 12) noise(t, 0.14, 0.22, "bandpass", 1800, 1200, musicBus);
            if (i % 2 === 0) noise(t, 0.05, 0.09, "highpass", 7000, 9000, musicBus);
        }
    }

    function tick() {
        if (!ctx) return;
        var dur = 60 / (mode === "game" ? 118 : 92) / 4;
        var musicOn = cfg().music;
        while (nextTime < ctx.currentTime + 0.15) {
            if (musicOn) playStep(step, nextTime, dur);
            nextTime += dur;
            step = (step + 1) % 64;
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
        setMode: function (m) { mode = m; },
        duck: setDuck,
        isMuted: function () { return muted; }
    };

    // le navigateur n'autorise le son qu'après un clic / une touche
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
        window.addEventListener(ev, init, true);
    });
    document.addEventListener("visibilitychange", function () {
        if (!ctx) return;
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
