/* Boss <-> hero conversation.
   Every line is a real recorded human voice (pwa/voices/*.mp3, mapped by voicepack.js), so there is no robot
   text-to-speech any more. A fight opens with a short back-and-forth scene (boss, hero, boss, hero...),
   and later in the fight the boss shouts and the hero answers back.
   Captions sit at the bottom of the screen like movie subtitles, one speaker at a time. */
(function () {
  var LD = window.LD;
  if (!LD || LD.failed) return;
  var $ = LD.$, G = LD.game, D = window.LD_DIALOGUE || null;

  function rnd(n) { return Math.floor(Math.random() * n); }
  var recent = {};
  function pick(pool, key) {
    if (!pool || !pool.length) return null;
    var seen = recent[key] || (recent[key] = []), s, tries = 0;
    do { s = pool[rnd(pool.length)]; tries++; } while (seen.indexOf(s) >= 0 && tries < 12);
    seen.push(s); if (seen.length > Math.min(5, pool.length - 1)) seen.shift();
    return s;
  }
  function hex(c) { return '#' + ('000000' + (c || 0).toString(16)).slice(-6); }

  /* ---------- audio ---------- */
  var bufCache = {};            // url -> Promise<AudioBuffer|null>
  var curSrc = null, curEl = null;

  function ctx() { try { if (LD.ensureAudio) LD.ensureAudio(); } catch (e) {} return LD.audioCtx && LD.audioCtx(); }
  function audible() { return !!(LD.soundOn && LD.settings.voice !== false); }

  // Fetch + decode a clip once. Resolves null (never rejects) if anything goes wrong.
  function load(url) {
    if (bufCache[url]) return bufCache[url];
    var ac = ctx();
    var p = new Promise(function (resolve) {
      if (!ac) { resolve(null); return; }
      fetch(url).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
        .then(function (buf) {
          // old WebViews only support the callback form of decodeAudioData
          return new Promise(function (ok, bad) { var r = ac.decodeAudioData(buf, ok, bad); if (r && r.then) r.then(ok, bad); });
        })
        .then(resolve, function () { delete bufCache[url]; resolve(null); });
    });
    bufCache[url] = p;
    return p;
  }

  // Play one clip. Calls cb exactly once, when it has finished (or failed, or took too long).
  function playClip(clip, cb) {
    var finished = false, guard = 0;
    function fin(ok) { if (finished) return; finished = true; clearTimeout(guard); curSrc = null; curEl = null; cb(ok); }
    guard = setTimeout(function () { fin(false); }, (clip.d || 3) * 1000 + 4000);
    if (!audible()) { clearTimeout(guard); guard = setTimeout(function () { fin(false); }, 0); return; }

    function viaElement() {
      try {
        var a = new Audio(clip.f); curEl = a; a.volume = 1;
        a.onended = function () { fin(true); };
        a.onerror = function () { fin(false); };
        var pr = a.play();
        if (pr && pr.catch) pr.catch(function () { fin(false); });
      } catch (e) { fin(false); }
    }
    var ac = ctx();
    if (!ac) { viaElement(); return; }
    load(clip.f).then(function (ab) {
      if (finished) return;
      if (!ab) { viaElement(); return; }
      try {
        var src = ac.createBufferSource(), g = ac.createGain();
        src.buffer = ab; g.gain.value = 1.15;
        src.connect(g); g.connect(ac.destination);
        src.onended = function () { fin(true); };
        curSrc = src; src.start(0);
      } catch (e) { viaElement(); }
    });
  }
  function stopAudio() {
    try { if (curSrc) curSrc.stop(0); } catch (e) {}
    try { if (curEl) { curEl.pause(); curEl.src = ''; } } catch (e) {}
    curSrc = null; curEl = null;
  }

  /* ---------- captions: bottom-of-screen subtitles ---------- */
  var box = $('talk'), hideT = 0;

  function caption(who, name, text, col, dur) {
    if (!box) return;
    clearTimeout(hideT);
    var card = document.createElement('div');
    card.className = 'cap ' + who;
    card.style.setProperty('--sc', col);
    var tag = document.createElement('span'); tag.className = 'cap-name'; tag.textContent = name;
    var line = document.createElement('p'); line.className = 'cap-text';
    var words = String(text).split(/\s+/), total = 0, i;
    for (i = 0; i < words.length; i++) total += words[i].length + 1;
    var run = 0, span = Math.max(0.5, dur * 0.82);
    for (i = 0; i < words.length; i++) {
      var w = document.createElement('span'); w.className = 'w';
      w.textContent = words[i] + (i < words.length - 1 ? ' ' : '');
      w.style.animationDelay = (run / total * span).toFixed(2) + 's';
      run += words[i].length + 1;
      line.appendChild(w);
    }
    card.appendChild(tag); card.appendChild(line);
    box.innerHTML = '';
    box.appendChild(card);
    box.classList.add('on');
  }
  function hideCaption(delay) {
    clearTimeout(hideT);
    hideT = setTimeout(function () {
      if (!box) return;
      box.classList.remove('on');
      hideT = setTimeout(function () { if (!box.classList.contains('on')) box.innerHTML = ''; }, 350);
    }, delay || 0);
  }

  /* ---------- the conversation ---------- */
  var seq = 0, busy = false, lastEnd = -1e9, starter = 0;

  function heroGroup() {
    var sk = LD.SKINS[LD.skinIndex] || { id: 'volt' };
    return (D && D.heroMap && D.heroMap[sk.id]) || 'liam';
  }
  function context(bossName, auraCol) {
    var sk = LD.SKINS[LD.skinIndex] || { id: 'volt', name: 'Hero', c1: 0x25f4ee };
    return { boss: bossName, bossCol: hex(auraCol), hero: sk.name, heroCol: hex(sk.c1), grp: heroGroup() };
  }
  // Turn a script entry into { who, t, f, d }. Hero entries hold one recording per hero voice.
  function clipOf(entry, who, grp) {
    if (!entry) return null;
    if (who === 'h') {
      var v = entry.v && (entry.v[grp] || entry.v[Object.keys(entry.v)[0]]);
      return v ? { who: 'h', t: entry.t, f: v[0], d: v[1] } : null;
    }
    return { who: 'b', t: entry.t, f: entry.f, d: entry.d };
  }
  function preload(lines) { if (audible()) lines.forEach(function (l) { if (l) load(l.f); }); }

  // lines: [{ who:'b'|'h', t, f, d }]
  function play(lines, c) {
    var my = ++seq, i = 0;
    busy = true;
    lines = lines.filter(Boolean);
    preload(lines);
    function next() {
      if (my !== seq) return;
      if (i >= lines.length) {
        busy = false; lastEnd = performance.now();
        hideCaption(audible() ? 700 : 1400);
        return;
      }
      var L = lines[i++], boss = L.who === 'b';
      caption(boss ? 'boss' : 'hero', boss ? c.boss : c.hero, L.t, boss ? c.bossCol : c.heroCol, L.d || 2.5);
      var t0 = performance.now();
      playClip(L, function () {
        if (my !== seq) return;
        // If the sound could not play (muted / blocked), keep the caption up long enough to read it.
        var need = Math.max(1100, (L.d || 2.5) * 1000 + 250), left = need - (performance.now() - t0);
        setTimeout(function () { if (my === seq) setTimeout(next, 260); }, Math.max(0, left));
      });
    }
    next();
  }

  function cancelAll() {
    seq++; busy = false; clearTimeout(starter);
    stopAudio();
    hideCaption(0);
  }

  function bossData(name) { return D && D.bosses && (D.bosses[name] || D.bosses.GRIM); }

  var V = LD.voice = {
    busy: function () { return busy; },
    // Opening scene: a real back-and-forth, e.g. boss / hero / boss / hero / boss.
    intro: function (info) {
      var B = bossData(info.name); if (!B) return;
      var c = context(info.name, info.aura);
      cancelAll();
      var scene = pick(B.scenes, 's' + info.name);
      if (!scene) return;
      var lines = scene.map(function (e) { return clipOf(e, e.w, c.grp); });
      preload(lines);
      busy = true;                       // reserve, so a spawn-time taunt cannot talk over the scene
      starter = setTimeout(function () { play(lines, c); }, 700);
    },
    // Mid-fight shout, usually answered.
    taunt: function (name, auraCol) {
      if (busy || performance.now() - lastEnd < 9000) return;
      var B = bossData(name); if (!B) return;
      var c = context(name, auraCol), lines = [clipOf(pick(B.taunt, 't' + name), 'b', c.grp)];
      if (Math.random() < 0.7) lines.push(clipOf(pick(D.hero.taunt, 'ht'), 'h', c.grp));
      play(lines, c);
    },
    // Boss drops to half health.
    half: function (name, auraCol) {
      var B = bossData(name); if (!B) return;
      var c = context(name, auraCol); cancelAll();
      var lines = [clipOf(pick(B.half, 'x' + name), 'b', c.grp)];
      if (Math.random() < 0.75) lines.push(clipOf(pick(D.hero.half, 'hh'), 'h', c.grp));
      play(lines, c);
    },
    // Last words, then the hero answers.
    defeat: function (name, auraCol) {
      var B = bossData(name); if (!B) return;
      var c = context(name, auraCol); cancelAll();
      play([clipOf(pick(B.die, 'd' + name), 'b', c.grp), clipOf(pick(D.hero.win, 'w'), 'h', c.grp)], c);
    },
    stop: cancelAll,
    // Settings > Test: plays one real clip and says what happened.
    test: function (report) {
      cancelAll();
      if (!D) { report('Voice pack missing (voicepack.js not loaded).'); return; }
      var was = LD.settings.voice, wasSnd = LD.soundOn;
      LD.settings.voice = true; LD.soundOn = true;
      var clip = clipOf(D.hero.test, 'h', heroGroup());
      if (!clip) { LD.settings.voice = was; LD.soundOn = wasSnd; report('Voice pack has no test clip.'); return; }
      var c = context('GRIM', 0xff4d6d);
      caption('hero', c.hero, clip.t, c.heroCol, clip.d);
      playClip(clip, function (ok) {
        LD.settings.voice = was; LD.soundOn = wasSnd;
        hideCaption(900);
        report(ok ? 'Human voice: working. You should have heard "' + clip.t + '"' : 'Could not play the voice file. Check media volume and that the phone is not on silent.');
      });
    },
    // Called every frame: stop the chat whenever the run is not actively going.
    tick: function () {
      var s = G.state;
      if (s !== 'playing' && s !== 'countdown' && s !== 'cutscene' && (busy || (box && box.classList.contains('on')))) cancelAll();
    }
  };
})();
