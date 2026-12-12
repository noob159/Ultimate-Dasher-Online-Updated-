(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var $ = LD.$, G = LD.game, ov = $('overlay'), hud = $('hud'), pwr = $('power'), root = document.documentElement;
  var screens = Array.prototype.slice.call(ov.querySelectorAll('.screen'));
  var SHEETS = { missions: 1, tracks: 1, modes: 1, powerups: 1, settings: 1, online: 1, lobby: 1, mpresult: 1, heroes: 1 };

  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function txt(e, s) { e.textContent = s; return e; }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  LD.ui = {
    show: function (name) {
      ov.hidden = !name;
      screens.forEach(function (s) {
        var on = s.getAttribute('data-screen') === name;
        s.hidden = !on;
        if (on) restart(s, 'enter');
      });
      var st = G.state, run = st === 'playing' || st === 'countdown' || st === 'paused';
      hud.hidden = !(run || st === 'over'); pwr.hidden = !run;
      if (!run && st !== 'over') { var b1 = $('bossBar'), b2 = $('playerBar'); if (b1) b1.hidden = true; if (b2) b2.hidden = true; }
      G.view = name === 'heroes' ? 'heroes' : (SHEETS[name] ? 'sheet' : 'menu');
      if (name !== null && st !== 'intro') $('intro').classList.add('done');
      if (name) { var b = ov.querySelector('[data-screen="' + name + '"] .focus'); if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} } }
    },
    count: function (n, label) {
      var c = $('count'), word = n === 0 ? (label || 'GO') : String(n); c.hidden = false; c.textContent = word;
      c.className = 'count pop' + (n === 0 ? ' go' : '') + (word.length > 3 ? ' word' : ''); void c.offsetWidth; restart(c, 'pop');
      if (n === 0) setTimeout(function () { c.hidden = true; }, label ? 900 : 650);
    },
    flash: function (hex) { var f = $('flash'); f.style.setProperty('--fc', hex); restart(f, 'on'); },
    toast: function (msg, warn) {
      var t = $('toast'); t.textContent = msg; t.className = 'toast' + (warn ? ' warn' : ''); restart(t, 'show');
    },
    showResult: function (res, run) {
      $('rTitle').textContent = res.title; $('rLead').textContent = res.lead;
      $('result').classList.toggle('win', !!res.win || res.isBest);
      var box = $('rStats'); box.innerHTML = '';
      res.stats.forEach(function (s) { var d = h('div', 'stat'); d.appendChild(txt(h('small'), s[0])); d.appendChild(txt(h('b'), String(s[1]))); box.appendChild(d); });
      pwr.hidden = true;
      LD.ui.show('result');
    }
  };
  function bossLabel(v, info) {
    if (info && info.name) return info.name;
    var map = { stalker: 'WRAITH', weaver: 'CINDER', titan: 'GRIM', jester: 'JINX', scarab: 'KHEPRI', drone: 'OMEGA' };
    return map[v] || 'BOSS';
  }
  LD.onBossWarning = function (v, info) {
    LD.ui.toast('⚠ ' + bossLabel(v, info) + ' AWAKENS...', true);
  };
  LD.onBossIntro = function (v, info) {
    LD.ui.toast(bossLabel(v, info) + ' — DEFEAT IT WITH POWERS', true);
    if (LD.voice) LD.voice.intro(info || LD.trackBoss());   // boss speaks, hero answers
  };
  LD.onBossChase = function (v) {
    var label = bossLabel(v, LD.trackBoss());
    LD.ui.toast(label + ' STANDS READY  +3% SPEED', true);
  };
  LD.onBossAttack = function (v, kind) {
    var name = bossLabel(v, LD.trackBoss());
    var map = {
      fire: 'FIRE BLAST!', energy: 'ENERGY BLAST!', rock: 'ROCK BLAST!',
      wave: 'SHOCKWAVE!', sweep: 'LASER SWEEP!', rain: 'METEOR RAIN!',
      charge: 'LANE CHARGE!', fan: 'TWIN BLAST!', shot: 'BLAST!'
    };
    LD.ui.toast(name + ' ' + (map[kind] || 'ATTACKS!'), true);
  };
  // Mid-fight taunts are spoken (and sometimes answered) instead of shown as a toast.
  LD.onBossTaunt = function (line, name) {
    var info = LD.trackBoss();
    if (LD.voice) LD.voice.taunt(info.name, info.aura);
  };

  /* ---------- menu ---------- */
  function paintMenu() {
    var m = LD.mode, sk = LD.SKINS[LD.skinIndex], tr = LD.track;
    $('mpTag').textContent = m.tag; $('mpName').textContent = m.name; $('mpBest').textContent = LD.modeBestText(m);
    $('tileHero').textContent = sk.name; $('tileTrack').textContent = tr.name;
    $('tileHeroDot').style.background = LD.hex(sk.c1); $('tileHeroDot').style.borderColor = LD.hex(sk.c2);
    $('tileTrackDot').style.background = 'linear-gradient(160deg,' + LD.hex(tr.sky[0]) + ',' + LD.hex(tr.sky[2]) + ')';
  }
  LD.onTrack = function (t) { root.style.setProperty('--ac', LD.hex(t.accent)); if (LD.ui.ready) { paintMenu(); paintTracks(); } };

  /* ---------- heroes (locked / buy with coins) ---------- */
  var dots = $('heroDots');
  function paintWallet() {
    var p = LD.progress || { coins: 0, level: 1 };
    if ($('walletCoins')) $('walletCoins').textContent = p.coins || 0;
    if ($('walletLevel')) $('walletLevel').textContent = 'Lv ' + (p.level || 1);
  }
  function paintHero() {
    var s = LD.SKINS[LD.skinIndex];
    $('heroName').textContent = s.name; $('heroDesc').textContent = s.desc; $('heroPerk').textContent = s.perk.txt;
    $('heroCard').style.setProperty('--h1', LD.hex(s.c1)); $('heroCard').style.setProperty('--h2', LD.hex(s.c2));
    dots.innerHTML = '';
    LD.SKINS.forEach(function (sk, i) {
      var owned = LD.isSkinUnlocked ? LD.isSkinUnlocked(sk.id) : true;
      dots.appendChild(h('i', (i === LD.skinIndex ? 'on' : '') + (owned ? '' : ' locked')));
    });
    var lockEl = $('heroLock'), act = $('heroAction');
    var owned = LD.isSkinUnlocked ? LD.isSkinUnlocked(s.id) : true;
    if (owned) {
      if (lockEl) lockEl.textContent = 'Owned — ready to race';
      if (act) { act.textContent = 'Select hero'; act.onclick = function () { LD.ui.show('menu'); }; }
    } else {
      var needLv = s.unlockLevel || 1, cost = s.cost || 0;
      var can = LD.canUnlockSkin ? LD.canUnlockSkin(s) : { ok: false, reason: 'Locked' };
      if (lockEl) lockEl.textContent = '🔒 Lv ' + needLv + ' · ' + cost + ' coins' + (can.ok ? '' : ' — ' + can.reason);
      if (act) {
        act.textContent = can.ok ? ('Buy for ' + cost + ' coins') : 'Locked';
        act.onclick = function () {
          if (!can.ok) { LD.ui.toast(can.reason || 'Locked', true); return; }
          var res = LD.buySkin(s.id);
          if (res.ok) { LD.sfx.pick(); LD.ui.toast(s.name + ' unlocked!', true); paintHero(); paintWallet(); }
          else LD.ui.toast(res.reason || 'Cannot buy', true);
        };
      }
    }
    paintMenu();
    paintWallet();
  }
  function stepHero(d) {
    var n = (LD.skinIndex + d + LD.SKINS.length) % LD.SKINS.length;
    // Preview any hero; only equip if owned
    LD.skinIndex = n;
    var s = LD.SKINS[n];
    if (LD.isSkinUnlocked && LD.isSkinUnlocked(s.id)) {
      LD.setSkin(n); LD.store.set('skin', n);
    } else if (LD.setSkin) {
      // still preview model
      LD.setSkin(n);
    }
    paintHero(); LD.sfx.lane();
  }
  $('heroPrev').addEventListener('click', function () { stepHero(-1); });
  $('heroNext').addEventListener('click', function () { stepHero(1); });
  LD.onProgress = function () { paintWallet(); };

  /* ---------- tracks and modes ---------- */
  function paintTracks() {
    var list = $('trackList'); list.innerHTML = '';
    LD.TRACKS.forEach(function (t, i) {
      var b = h('button', 'opt'); b.type = 'button'; b.setAttribute('aria-pressed', String(i === LD.trackIndex));
      var sw = h('span', 'sw'); sw.style.background = 'linear-gradient(170deg,' + LD.hex(t.sky[0]) + ' 0%,' + LD.hex(t.sky[1]) + ' 45%,' + LD.hex(t.sky[2]) + ' 100%)';
      var tx = h('span', 'tx'); tx.appendChild(txt(h('b'), t.name)); tx.appendChild(txt(h('small'), t.tag));
      b.appendChild(sw); b.appendChild(tx);
      b.addEventListener('click', function () { LD.applyTrack(i); LD.store.set('track', i); LD.sfx.pick(); });
      list.appendChild(b);
    });
  }
  function paintModes() {
    var list = $('modeList'); list.innerHTML = '';
    LD.MODES.forEach(function (m, i) {
      var b = h('button', 'opt'); b.type = 'button'; b.setAttribute('aria-pressed', String(i === LD.modeIndex));
      var tag = txt(h('span', 'tag'), m.tag);
      var tx = h('span', 'tx'); tx.appendChild(txt(h('b'), m.name)); tx.appendChild(txt(h('small'), m.desc));
      var best = txt(h('span', 'best'), LD.modeBestText(m));
      b.appendChild(tag); b.appendChild(tx); b.appendChild(best);
      b.addEventListener('click', function () { LD.setMode(i); LD.sfx.pick(); paintModes(); paintMenu(); });
      list.appendChild(b);
    });
  }

  /* ---------- power-up guide ---------- */
  function buildPowerGuide() {
    var list = $('puList'); list.innerHTML = '';
    LD.PU_KEYS.forEach(function (k) {
      var d = LD.PU[k], li = h('li', 'pu'); li.style.setProperty('--pc', d.hex);
      var im = h('img'); im.alt = ''; im.src = LD.puURL(k); li.appendChild(h('span', 'ic')); li.firstChild.appendChild(im);
      var tx = h('span', 'tx'); tx.appendChild(txt(h('b'), d.name + (d.dur ? '  ' + d.dur + 's' : ''))); tx.appendChild(txt(h('small'), d.desc)); li.appendChild(tx);
      list.appendChild(li);
    });
  }

  /* ---------- settings ---------- */
  function paintSettings() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-q]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-q') === LD.settings.quality)); });
    ['sound', 'voice', 'vibrate', 'shake'].forEach(function (k) { var b = $('set-' + k); b.setAttribute('aria-pressed', String(!!LD.settings[k])); b.textContent = LD.settings[k] ? 'On' : 'Off'; });
    $('hudSound').textContent = LD.settings.sound ? 'Sound on' : 'Sound off';
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-q]'), function (b) {
    b.addEventListener('click', function () { LD.settings.quality = b.getAttribute('data-q'); LD.saveSettings(); LD.setLevel(LD.initialLevel()); paintSettings(); });
  });
  ['voice', 'vibrate', 'shake'].forEach(function (k) {
    $('set-' + k).addEventListener('click', function () { LD.settings[k] = !LD.settings[k]; LD.saveSettings(); paintSettings(); if (k === 'vibrate') LD.buzz(30); if (k === 'voice' && !LD.settings.voice && LD.voice) LD.voice.stop(); });
  });
  $('voiceTest').addEventListener('click', function () {
    var st = $('voiceStatus'); st.textContent = 'Testing...';
    if (!LD.voice) { st.textContent = 'Voice engine not loaded.'; return; }
    LD.voice.test(function (msg) { st.textContent = msg; });
  });
  function toggleSound() {
    LD.settings.sound = !LD.settings.sound; LD.soundOn = LD.settings.sound; LD.saveSettings(); paintSettings();
    if (LD.soundOn) { LD.ensureAudio(); LD.sfx.lane(); }
  }
  $('set-sound').addEventListener('click', toggleSound);
  $('hudSound').addEventListener('click', toggleSound);

  /* ---------- navigation ---------- */
  Array.prototype.forEach.call(ov.querySelectorAll('[data-go]'), function (b) {
    b.addEventListener('click', function () { LD.ensureAudio(); LD.sfx.lane(); var n = b.getAttribute('data-go'); if (n === 'modes') paintModes(); LD.ui.show(n); });
  });
  $('playBtn').addEventListener('click', function () { G.start(); });
  $('againBtn').addEventListener('click', function () { G.start(); });
  $('resumeBtn').addEventListener('click', function () { G.resume(); });
  $('quitBtn').addEventListener('click', function () { G.toMenu(); });
  $('menuBtn2').addEventListener('click', function () { G.toMenu(); });
  $('pauseBtn').addEventListener('click', function () { G.pause(); });
  pwr.addEventListener('click', function () { G.usePower(); });
  $('skip').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); G.endIntro(); });
  $('skip').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); G.endIntro(); });

  /* ---------- HUD ---------- */
  var last = { s: -1, c: -1, chip: '', fx: '', slot: 'x' }, fxEl = $('fx'), pIcon = $('pIcon');
  /* ---------- boss health bar ---------- */
  var bb = $('bossBar'), bbFill = $('bbFill'), bbGhost = $('bbGhost'), bbName = $('bbName'), bbNum = $('bbNum');
  var bbLast = { hp: -1, max: -1, frozen: false, boss: null };
  function hexCol(c) { return '#' + ('000000' + (c || 0xff4d6d).toString(16)).slice(-6); }
  function paintBossBar() {
    var boss = null, i;
    for (i = 0; i < LD.obstacles.length; i++) if (LD.obstacles[i].boss && !LD.obstacles[i].dead) { boss = LD.obstacles[i]; break; }
    var pbar = $('playerBar');
    // Both health bars exist only while a boss is alive.
    if (!boss) { if (!bb.hidden) { bb.hidden = true; bbLast.boss = null; } if (pbar && !pbar.hidden) pbar.hidden = true; return; }
    if (pbar && pbar.hidden) { pbar.hidden = false; var ph = LD.getPlayerHealth(); LD.ui.playerHealth(ph.hp, ph.max); }
    var max = boss.maxHp || 1, hp = Math.max(0, boss.hp == null ? max : boss.hp), frozen = boss.frozen > 0;
    if (bbLast.boss !== boss) {
      bbLast = { hp: -1, max: -1, frozen: false, boss: boss };
      bb.hidden = false;
      bb.style.setProperty('--bc', hexCol(boss.auraCol));
      bbName.textContent = boss.bossName || 'BOSS';
      bbGhost.style.transition = 'none'; bbFill.style.transition = 'none';
      bbFill.style.transform = bbGhost.style.transform = 'scaleX(1)';
      void bb.offsetWidth; bbGhost.style.transition = ''; bbFill.style.transition = '';
    }
    var bph = boss.bossPhase || 1;
    if (bph !== bbLast.ph) {
      bbName.textContent = (boss.bossName || 'BOSS') + (bph > 1 ? '  \u00B7  PHASE ' + bph : '');
      bb.classList.toggle('enraged', bph >= 3); if (bbLast.ph) restart(bb, 'hit'); bbLast.ph = bph;
    }
    if (hp !== bbLast.hp || max !== bbLast.max) {
      var k = hp / max;
      bbFill.style.transform = 'scaleX(' + k.toFixed(3) + ')';
      bbGhost.style.transform = 'scaleX(' + k.toFixed(3) + ')';
      bbNum.textContent = hp + ' / ' + max;
      bb.classList.toggle('low', k <= 0.5 && k > 0.25);
      bb.classList.toggle('crit', k <= 0.25);
      if (bbLast.hp > hp) restart(bb, 'hit');
      bbLast.hp = hp; bbLast.max = max;
    }
    if (frozen !== bbLast.frozen) { bb.classList.toggle('frozen', frozen); bbLast.frozen = frozen; }
  }
  LD.ui.playerHealth = function (hp, max) {
    var fill = $('playerHpFill'), num = $('playerHpNum');
    if (fill) fill.style.transform = 'scaleX(' + Math.max(0, hp / max).toFixed(3) + ')';
    if (num) num.textContent = hp + ' / ' + max;
  };
  LD.hud = function () {
    if (hud.hidden) return;
    paintBossBar();
    if (LD.mpHud && LD.game.match) LD.mpHud.update();
    var s = LD.score(), c = LD.getCoins(), r = LD.getRun(), m = LD.mode;
    if (s !== last.s) { $('score').textContent = s; last.s = s; }
    if (c !== last.c) { $('coins').textContent = c; last.c = c; }
    var chip;
    if (m.id === 'sprint') chip = Math.min(1000, Math.floor(r.dist)) + ' / 1000 m  ' + LD.fmtTime(r.time);
    else if (m.id === 'coinrush') chip = Math.ceil(r.left) + ' s left';
    else if (m.id === 'race') chip = Math.min(1500, Math.floor(r.dist)) + ' / 1500 m';
    else if (m.id === 'bossrush' || m.id === 'coop') chip = 'Bosses ' + r.bosses + '   ' + Math.floor(r.dist) + ' m';
    else chip = Math.floor(r.dist) + ' m';
    if (chip !== last.chip) { $('modeChip').textContent = chip; last.chip = chip; }
    var key = LD.PU_KEYS.map(function (k) { return LD.fx[k] > 0 ? k + Math.ceil(LD.fx[k]) : ''; }).join('|');
    if (key !== last.fx) {
      last.fx = key; fxEl.innerHTML = '';
      LD.PU_KEYS.forEach(function (k) {
        if (!(LD.fx[k] > 0)) return;
        var p = h('div', 'pill'); p.style.setProperty('--pc', LD.PU[k].hex);
        p.appendChild(h('i')); p.appendChild(txt(h('span'), LD.PU[k].name + ' ' + Math.ceil(LD.fx[k]) + 's')); fxEl.appendChild(p);
      });
    }
    if (LD.slot !== last.slot) {
      last.slot = LD.slot; var def = LD.slot ? LD.PU[LD.slot] : null;
      pwr.setAttribute('data-ready', String(!!def)); pwr.style.setProperty('--pc', def ? def.hex : '#ffffff');
      $('pLabel').textContent = def ? def.name : 'Empty';
      if (def) { pIcon.src = LD.puURL(LD.slot); pIcon.hidden = false; restart(pwr, 'grab'); } else pIcon.hidden = true;
    }
  };

  LD.ui.init = function () {
    LD.ui.ready = true;
    var gear = document.querySelector('.svg-gear'); if (gear) gear.innerHTML = LD.SVG.gear;
    buildPowerGuide(); paintTracks(); paintModes(); paintHero(); paintSettings(); paintMenu();
    pIcon.hidden = true;
    $('hudSound').textContent = LD.settings.sound ? 'Sound on' : 'Sound off';
    ov.hidden = true; hud.hidden = true; pwr.hidden = true;
    $('intro').classList.add('on');
  };
})();
