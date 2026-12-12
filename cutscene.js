(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var $ = LD.$;

  // Match intro: letterbox, vote result, roster, portal charge, white-out teleport, reveal.
  // The world switches to the voted track while the screen is white, then the 3-2-1 begins.
  var el = $('cut'), cv = $('cutFx'), ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  var timers = [], raf = 0, speed = 1, goal = 1, stars = [], W = 0, H = 0, last = 0, running = false;

  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function size() {
    if (!cv) return;
    W = cv.width = Math.max(2, Math.floor(el.clientWidth / 2)); H = cv.height = Math.max(2, Math.floor(el.clientHeight / 2));
  }
  function seedStars() {
    stars = [];
    for (var i = 0; i < 170; i++) stars.push({ a: Math.random() * 6.2832, r: Math.random() * 0.9 + 0.02, z: Math.random() * 0.8 + 0.2, c: Math.random() < 0.3 ? 1 : 0 });
  }
  function drawFx(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    speed += (goal - speed) * Math.min(1, dt * 3);
    ctx.fillStyle = 'rgba(6,4,22,' + (0.28 + Math.min(0.5, 0.45 / (0.4 + speed * 0.2))) + ')';
    ctx.fillRect(0, 0, W, H);
    var cx = W / 2, cy = H * 0.48, R = Math.max(W, H) * 0.75;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], r0 = s.r;
      s.r += (0.05 + s.r * 1.4) * s.z * speed * dt * 0.55;
      if (s.r > 1.1) { s.r = 0.015; s.a = Math.random() * 6.2832; }
      var x0 = cx + Math.cos(s.a) * r0 * R, y0 = cy + Math.sin(s.a) * r0 * R, x1 = cx + Math.cos(s.a) * s.r * R, y1 = cy + Math.sin(s.a) * s.r * R;
      ctx.strokeStyle = s.c ? 'rgba(37,244,238,' + Math.min(1, 0.4 + s.r) + ')' : 'rgba(255,200,170,' + Math.min(1, 0.35 + s.r) + ')';
      ctx.lineWidth = 0.6 + s.r * 2.2;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    raf = requestAnimationFrame(drawFx);
  }
  function startFx() {
    if (!ctx || LD.reduceMotion) return;
    size(); seedStars(); speed = 0.7; goal = 1.2; last = performance.now(); running = true;
    ctx.fillStyle = '#060416'; ctx.fillRect(0, 0, W, H);
    raf = requestAnimationFrame(drawFx);
  }
  function stopFx() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  function clearAll() { timers.forEach(clearTimeout); timers = []; stopFx(); }

  function roster(cfg) {
    var me = LD.multi.me && LD.multi.me.id, box = $('cutRoster');
    box.innerHTML = ''; box.className = 'cut-roster' + (cfg.players.length > 3 ? ' many' : '');
    cfg.players.forEach(function (p, i) {
      var sk = LD.SKINS[p.skin] || LD.SKINS[0], col = LD.MP_COLORS[p.slot % LD.MP_COLORS.length];
      var d = document.createElement('div');
      d.className = 'cut-p ' + (i % 2 ? 'r' : 'l') + (p.id === me ? ' me' : '');
      d.style.setProperty('--pc', col); d.style.animationDelay = (i * 0.14) + 's';
      d.innerHTML = '<i></i><span><b>' + esc(p.name) + '</b><small>' + esc(sk.name) + (p.host ? ' · host' : '') + '</small></span>' + (p.id === me ? '<em>YOU</em>' : '');
      box.appendChild(d);
    });
  }

  LD.cutscene = {
    cancel: function () { clearAll(); if (el) { el.hidden = true; el.className = 'cut'; } },
    play: function (cfg, onTeleport) {
      clearAll();
      var fast = LD.reduceMotion, k = fast ? 0.45 : 1;
      var mode = LD.ONLINE_MODES[cfg.mode] || LD.ONLINE_MODES.race, trk = LD.TRACKS[cfg.track] || LD.TRACKS[0];
      $('cutKick').textContent = 'MATCH FOUND';
      $('cutMode').textContent = mode.name.toUpperCase();
      $('cutModeSub').textContent = cfg.modeVotes > 0 ? (cfg.modeVotes + ' of ' + cfg.total + ' voted for this') : 'Host’s pick';
      $('cutDestName').textContent = trk.name;
      $('cutDestSub').textContent = cfg.trackVotes > 0 ? (cfg.trackVotes + ' of ' + cfg.total + ' votes') : 'Host’s pick';
      $('cutVs').textContent = cfg.mode === 'coop' ? 'TEAM UP' : 'VS';
      roster(cfg);
      el.hidden = false; el.className = 'cut';
      void el.offsetWidth;
      el.classList.add('on');
      startFx();
      LD.sfx.whoosh && LD.sfx.whoosh();
      at(300 * k, function () { el.classList.add('t-mode'); LD.sfx.pick && LD.sfx.pick(); });
      at(1000 * k, function () { el.classList.add('t-roster'); LD.sfx.lane && LD.sfx.lane(); });
      at(2500 * k, function () { el.classList.add('t-dest'); LD.sfx.tick && LD.sfx.tick(); });
      at(3400 * k, function () {
        el.classList.add('t-charge'); goal = 9;
        LD.beep && LD.beep(120, 1500, 0.95, 'sawtooth', 0.05);
        LD.buzz && LD.buzz(60);
      });
      at(4500 * k, function () {
        // White-out. Everything heavy happens while the screen is white.
        el.classList.add('t-flash');
        LD.sfx.blast && LD.sfx.blast();
        LD.buzz && LD.buzz(120);
        at(120, function () {
          try { onTeleport(); } catch (e) { if (window.console) console.error(e); }
          el.classList.add('t-out');
          stopFx();
        });
      });
      at(4500 * k + 380, function () { el.classList.add('t-reveal'); });
      at(4500 * k + 1400, function () { el.hidden = true; el.className = 'cut'; });
    }
  };
  window.addEventListener('resize', function () { if (running) size(); });
})();
