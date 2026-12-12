window.LD = { failed: false };
(function () {
  var LD = window.LD;
  LD.$ = function (id) { return document.getElementById(id); };
  LD.LANES = [-2, 0, 2];
  LD.PLAYER_H = 1.05;
  LD.SPAWN_Z = -92;
  LD.START_SPEED = 15; LD.MAX_SPEED = 38; LD.ACCEL = 0.35;
  LD.GRAVITY = 34; LD.JUMP_V = 11;
  LD.reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  LD.store = {
    get: function (k, d) { try { var v = localStorage.getItem('lanedash-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('lanedash-' + k, JSON.stringify(v)); } catch (e) {} }
  };

  var defaults = { quality: 'auto', sound: true, vibrate: true, shake: true, voice: true };
  LD.settings = Object.assign({}, defaults, LD.store.get('settings', {}));
  LD.saveSettings = function () { LD.store.set('settings', LD.settings); };
  LD.soundOn = !!LD.settings.sound;

  /* ---------- randomness (seeded for the Daily Run) ---------- */
  var seeded = null;
  LD.seedRun = function (s) {
    var a = s >>> 0;
    seeded = function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  LD.unseed = function () { seeded = null; };
  LD.rand = function () { return seeded ? seeded() : Math.random(); };
  LD.r3 = function () { return (LD.rand() * 3) | 0; };
  LD.pick = function (a) { return a[(LD.rand() * a.length) | 0]; };

  LD.buzz = function (ms) {
    if (!LD.settings.vibrate || !navigator.vibrate) return;
    try { navigator.vibrate(ms); } catch (e) {}
  };

  /* ---------- sound ---------- */
  var ac = null;
  LD.ensureAudio = function () {
    try {
      if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
      if (ac && ac.state === 'suspended') ac.resume();
    } catch (e) {}
  };
  LD.audioCtx = function () { return ac; };
  LD.beep = function (f1, f2, dur, type, vol, delay) {
    if (!LD.soundOn || !ac) return;
    try {
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (delay || 0);
      o.type = type || 'square';
      o.frequency.setValueAtTime(f1, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
      g.gain.setValueAtTime(vol || 0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + dur);
    } catch (e) {}
  };
  var B = function () { return LD.beep.apply(LD, arguments); };
  var musicTimer = null, musicStep = 0;
  var musicThemes = {
    dusk: [392,494,587,494,440,523,659,523],
    neon: [523,659,784,659,587,698,880,698],
    ice: [330,392,494,392,349,440,523,440],
    magma: [294,370,440,554,440,370,330,440],
    canyon: [349,440,523,440,392,494,587,494],
    orbit: [440,554,659,880,659,554,494,659]
  };
  LD.startMusic = function (trackId) {
    LD.stopMusic();
    if (!LD.soundOn) return;
    var notes = musicThemes[trackId] || musicThemes.dusk;
    musicStep = 0;
    function tick() {
      if (!LD.soundOn || !ac) return;
      var n = notes[musicStep++ % notes.length];
      B(n, n * 0.995, 0.22, 'triangle', 0.018);
      if (musicStep % 2 === 0) B(n / 2, n / 2, 0.18, 'sine', 0.012);
      musicTimer = setTimeout(tick, 260);
    }
    tick();
  };
  LD.stopMusic = function () { if (musicTimer) clearTimeout(musicTimer); musicTimer = null; };

  LD.sfx = {
    jump: function () { B(300, 640, 0.14, 'sine', 0.06); },
    slide: function () { B(500, 120, 0.22, 'sawtooth', 0.03); },
    coin: function () { B(880, 1320, 0.12, 'square', 0.04); },
    lane: function () { B(220, 280, 0.05, 'triangle', 0.04); },
    crash: function () { B(200, 40, 0.45, 'sawtooth', 0.09); },
    pick: function () { B(500, 1100, 0.22, 'triangle', 0.07); },
    use: function () { B(180, 900, 0.32, 'sawtooth', 0.05); },
    shield: function () { B(700, 120, 0.28, 'square', 0.06); },
    smash: function () { B(320, 90, 0.18, 'sawtooth', 0.06); },
    blast: function () { B(120, 30, 0.7, 'sawtooth', 0.1); B(900, 200, 0.4, 'square', 0.04); },
    tick: function () { B(660, 900, 0.04, 'square', 0.025); },
    count: function () { B(440, 440, 0.14, 'sine', 0.07); },
    go: function () { B(660, 1320, 0.34, 'triangle', 0.09); },
    whoosh: function () { B(90, 1100, 0.9, 'sawtooth', 0.035); },
    boss: function () { B(110, 70, 0.5, 'sawtooth', 0.07); B(110, 70, 0.5, 'sawtooth', 0.07, 0.6); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { B(f, f, 0.22, 'triangle', 0.07, i * 0.12); }); }
  };
})();
