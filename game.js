(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, scene = LD.scene, pg = LD.playerGroup;

  var G = LD.game = { state: 'intro', view: 'menu', introT: 0, cd: 0, cdLen: 2.4, overT: 0, px: 0, py: 0, shake: 0, time: 0, win: false };
  var fx = LD.fx = { shield: 0, magnet: 0, boost: 0, slow: 0, jet: 0, double: 0, pogo: 0, strength: 0 };
  LD.slot = null;
  var px = 0, py = 0, vy = 0, lane = 1, speed = LD.START_SPEED, dist = 0, sdist = 0, cscore = 0, coins = 0, bonus = 0, bosses = 0;
  var runTime = 0, timeLeft = 0, untilRow = 30, nextBoss = 1e9, invul = 0, slideT = 0, lastCount = 4, trailT = 0, rules = {}, lastMult = 1;
  var bossHurt = false, milestoneIdx = 0, playerShots = [], playerHp = 3, playerMaxHp = 3, rowIdx = 0;
  var death = null, dizzy = new T.Group(), dizzyStars = [];
  (function () {
    var sg = new T.OctahedronGeometry(0.11, 0), sm = new T.MeshBasicMaterial({ color: 0xffd23d });
    for (var i = 0; i < 5; i++) { var m = new T.Mesh(sg, sm); dizzy.add(m); dizzyStars.push(m); }
    dizzy.visible = false; scene.add(dizzy);
  })();

  var shadow = new T.Mesh(new T.CircleGeometry(0.5, 20), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; scene.add(shadow);
  var bubble = new T.Mesh(new T.SphereGeometry(0.95, 24, 16), new T.MeshBasicMaterial({ color: LD.col(0x38e0f0), transparent: true, opacity: 0.26, depthWrite: false }));
  bubble.position.y = 0.6; bubble.visible = false; pg.add(bubble);

  function perk() { return LD.perk || {}; }
  function durOf(t) {
    var p = perk(), m = 1;
    if (p.dur) { if (p.dur.all) m *= p.dur.all; if (p.dur[t]) m *= p.dur[t]; }
    return LD.PU[t].dur * m;
  }
  LD.score = function () { return Math.floor(sdist) + Math.round(cscore * 10) + bonus; };
  LD.getCoins = function () { return coins; };
  LD.getPlayerHealth = function () { return { hp: playerHp, max: playerMaxHp }; };
  LD.getRun = function () { return { dist: dist, time: runTime, left: timeLeft, bosses: bosses, speed: speed }; };

  function nextMilestone(idx) {
    var list = rules.milestones || LD.BOSS_MILESTONES || [1000, 2000, 5000, 10000, 15000];
    if (idx < list.length) return list[idx];
    // After the table, keep stepping by 5000
    var last = list[list.length - 1];
    return last + (idx - list.length + 1) * 5000;
  }
  function resetRun() {
    LD.clearEntities();
    rules = LD.mode.rules;
    lane = G.startLane != null ? G.startLane : 1; px = LD.LANES[lane]; py = 0; vy = 0; speed = LD.START_SPEED; dist = 0; sdist = 0; cscore = 0; coins = 0; bonus = 0; bosses = 0;
    playerHp = playerMaxHp; runTime = 0; timeLeft = rules.time || 0; untilRow = 30; invul = 0; slideT = 0; G.shake = 0; G.overT = 0;
    milestoneIdx = 0; rowIdx = 0;
    if (rules.bossMilestones) nextBoss = nextMilestone(0);
    else nextBoss = rules.bossEvery || 1e9;
    playerShots.forEach(function (s) { if (s.g && s.g.parent) scene.remove(s.g); });
    playerShots = [];
    for (var k in fx) fx[k] = 0;
    LD.slot = null;
    var p = perk(); if (p.start) for (var s in p.start) fx[s] = p.start[s];
    pg.rotation.set(0, 0, 0); pg.position.set(0, 0, 0); pg.scale.set(1, 1, 1);
    death = null; dizzy.visible = false;
    if (G.matchSeed != null) LD.seedRun(G.matchSeed); else if (rules.seeded) LD.seedRun(LD.dailySeed()); else LD.unseed();
  }

  G.start = function () {
    if (G.match) G.exitMatch();
    LD.ensureAudio(); if (LD.startMusic) LD.startMusic((LD.track && LD.track.id) || 'dusk'); resetRun();
    G.state = 'countdown'; G.cd = 0; G.cdLen = 2.4; lastCount = 4; G.goText = null;
    LD.ui.show(null); if (LD.ui.playerHealth) LD.ui.playerHealth(playerHp, playerMaxHp);
  };
  G.pause = function () { if (G.match) return; if (G.state === 'playing' || G.state === 'countdown') { G.pausedFrom = G.state; G.state = 'paused'; LD.ui.show('paused'); } };
  G.resume = function () {
    if (G.state !== 'paused') return;
    G.state = 'countdown'; G.cd = 0; G.cdLen = 1.5; lastCount = 4; LD.ui.show(null);
  };
  G.toMenu = function () {
    if (G.match) G.exitMatch();
    if (LD.stopMusic) LD.stopMusic(); resetRun(); G.state = 'menu'; G.view = 'menu'; G.px = 0; G.py = 0;
    LD.ui.show('menu');
  };
  /* ---------- online match ---------- */
  function pauseBtn(hide) { var b = LD.$('pauseBtn'); if (b) b.hidden = !!hide; }
  // Plays the teleport cutscene, then drops everyone on the voted track for a shared 3-2-1.
  G.startMatch = function (cfg) {
    LD.ensureAudio();
    if (!G.match) { G.prevTrack = LD.trackIndex; G.prevPaused = null; }
    G.match = cfg; LD.mode = LD.ONLINE_MODES[cfg.mode] || LD.ONLINE_MODES.race; G.matchSeed = cfg.seed; G.goText = LD.mode.go;
    var me = LD.multiMe && LD.multiMe();
    G.startLane = ((me ? me.slot : 0) % 3 + 3) % 3;
    if (LD.stopMusic) LD.stopMusic();
    G.state = 'cutscene'; G.view = 'menu';
    LD.ui.show(null); pauseBtn(true);
    if (LD.onMatchCut) LD.onMatchCut(cfg);
    LD.cutscene.play(cfg, function () { G.beginMatchRun(cfg); });
  };
  G.beginMatchRun = function (cfg) {
    if (G.match !== cfg) return;
    LD.applyTrack(cfg.track);
    if (LD.startMusic) LD.startMusic((LD.track && LD.track.id) || 'dusk');
    resetRun();
    LD.ghosts.setup(cfg, LD.multi.me.id);
    G.state = 'countdown'; G.cd = -0.75; G.cdLen = 3.3; lastCount = 4;
    LD.ui.show(null); if (LD.ui.playerHealth) LD.ui.playerHealth(playerHp, playerMaxHp);
    if (LD.camSnap) LD.camSnap([px * 0.4, 30, 30], [px * 0.3, 0, -8], 78);
    if (LD.onMatchBegin) LD.onMatchBegin(cfg);
  };
  G.exitMatch = function () {
    if (!G.match) return;
    G.match = null; G.matchSeed = null; G.startLane = null; G.goText = null;
    if (LD.cutscene) LD.cutscene.cancel();
    if (LD.ghosts) LD.ghosts.clear();
    LD.setMode(LD.modeIndex || 0);
    if (G.prevTrack != null) { LD.applyTrack(G.prevTrack); G.prevTrack = null; }
    LD.unseed(); pauseBtn(false);
    if (LD.onMatchExit) LD.onMatchExit();
  };
  // A friend downed their boss: ours takes a hit too (co-op).
  G.assistBoss = function () {
    if (G.state !== 'playing') return false;
    for (var i = 0; i < LD.obstacles.length; i++) {
      var o = LD.obstacles[i];
      if (o.boss && !o.dead) { damageBoss(o, 1, 0x7ec8ff); return true; }
    }
    return false;
  };
  // Host ended the match early.
  G.forceFinish = function () { if (G.match && (G.state === 'playing' || G.state === 'countdown')) finish('end'); };

  G.endIntro = function () { if (G.state !== 'intro') return; G.state = 'menu'; G.view = 'menu'; G.ignoreUntil = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 450; LD.ui.show('menu'); };

  function smash(o) {
    LD.burst(o.g.position.x, 0.8, o.g.position.z, 0xffb347, 14, 8);
    LD.sfx.smash(); scene.remove(o.g);
    var i = LD.obstacles.indexOf(o); if (i >= 0) LD.obstacles.splice(i, 1);
  }
  function damageBoss(o, dmg, col) {
    if (!o || !o.boss || o.dead) return false;
    o.hp = (o.hp == null ? 3 : o.hp) - dmg;
    LD.burst(o.g.position.x, 1.2, o.g.position.z, col || 0xff5f5f, 12, 7);
    G.shake = 0.35; LD.sfx.smash(); LD.buzz(25);
    if (o.hp <= 0) {
      o.dead = true;
      bonus += 150 + Math.floor(dist / 100);
      bosses++;
      if (LD.missions) { LD.missions.event('boss', 1); if (!bossHurt) LD.missions.event('bossPerfect', 1); }
      if (G.match && LD.multiBossDown) LD.multiBossDown();
      LD.burst(o.g.position.x, 1.2, o.g.position.z, 0xffd166, 28, 11);
      LD.burst(o.g.position.x, 1.0, o.g.position.z, 0x25f4ee, 18, 9);
      LD.sfx.win(); LD.shockwave(o.g.position.x, o.g.position.z, 0xffd166);
      if (LD.ui && LD.ui.toast) LD.ui.toast('BOSS DEFEATED  +' + (150 + Math.floor(dist / 100)), true);
      if (LD.voice) LD.voice.defeat(o.bossName, o.auraCol);
      scene.remove(o.g);
      var ix = LD.obstacles.indexOf(o); if (ix >= 0) LD.obstacles.splice(ix, 1);
      if (LD.endBossFight) LD.endBossFight();
      if (LD.clearArenaHazards) LD.clearArenaHazards();
      if (LD.spawnRewardLanes) LD.spawnRewardLanes();
      untilRow = Math.max(untilRow, 30);
      return true;
    }
    if (LD.bossPhaseCheck) LD.bossPhaseCheck(o);
    if (!o.halfSaid && o.hp <= (o.maxHp || 3) / 2) { o.halfSaid = true; if (LD.voice) LD.voice.half(o.bossName, o.auraCol); }
    if (o.rig && o.rig.root) {
      o.rig.root.scale.setScalar((o.baseScale || 1.5) * 1.1);
      setTimeout(function () { if (o.rig && o.rig.root) o.rig.root.scale.setScalar(o.baseScale || 1.5); }, 120);
    }
    return false;
  }
  function freezeBosses(sec) {
    for (var i = 0; i < LD.obstacles.length; i++) {
      var o = LD.obstacles[i];
      if (o.boss && !o.dead) {
        o.frozen = Math.max(o.frozen || 0, sec || 3.5);
        LD.burst(o.g.position.x, 1.2, o.g.position.z, 0x7ec8ff, 16, 5);
        if (LD.ui && LD.ui.toast) LD.ui.toast('BOSS FROZEN!', true);
      }
    }
  }
  function firePlayerShot(kind) {
    var col = kind === 'fireball' ? 0xff5a1f : 0xb44dff;
    var col2 = kind === 'fireball' ? 0xffd166 : 0xe0a0ff;
    var g = new T.Group();
    var coreMat = new T.MeshBasicMaterial({ color: col });
    var outerMat = new T.MeshBasicMaterial({ color: col2, transparent: true, opacity: 0.35, depthWrite: false });
    if (LD.glow) {
      try { coreMat = LD.glow(col, 3.2); } catch (e) {}
    }
    var core = new T.Mesh(new T.SphereGeometry(kind === 'fireball' ? 0.28 : 0.22, 14, 12), coreMat);
    var shell = new T.Mesh(new T.SphereGeometry(kind === 'fireball' ? 0.4 : 0.34, 12, 10), outerMat);
    g.add(shell, core);
    var flames = [], sparks = [];
    if (kind === 'fireball') {
      // Layered flame cones trailing behind the core
      for (var i = 0; i < 7; i++) {
        var fc = i % 2 ? 0xffd166 : 0xff5a1f;
        var fMat = new T.MeshBasicMaterial({ color: fc });
        try { if (LD.glow) fMat = LD.glow(fc, 2.0); } catch (e) {}
        var f = new T.Mesh(new T.ConeGeometry(Math.max(0.04, 0.14 - i * 0.012), 0.38 + i * 0.04, 6), fMat);
        f.rotation.x = Math.PI;
        f.position.set((i % 3 - 1) * 0.06, (i % 2) * 0.05, 0.18 + i * 0.08);
        g.add(f); flames.push(f);
      }
      // Outer heat glow disc
      var heat = new T.Mesh(
        new T.CircleGeometry(0.55, 16),
        new T.MeshBasicMaterial({ color: 0xff6a00, transparent: true, opacity: 0.25, depthWrite: false, side: T.DoubleSide })
      );
      heat.rotation.x = Math.PI / 2; g.add(heat);
    } else {
      // Energy: dual spinning rings + lightning spines
      var ring1 = new T.Mesh(new T.TorusGeometry(0.36, 0.04, 6, 24), coreMat);
      var ring2 = new T.Mesh(new T.TorusGeometry(0.48, 0.03, 6, 24), outerMat);
      ring1.rotation.x = Math.PI / 2; ring2.rotation.y = Math.PI / 2;
      g.add(ring1, ring2);
      g.userData.spinRing = ring1; g.userData.spinRing2 = ring2;
      for (var ei = 0; ei < 6; ei++) {
        var spine = new T.Mesh(new T.ConeGeometry(0.04, 0.32, 4), coreMat);
        var ea = ei * Math.PI / 3;
        spine.position.set(Math.cos(ea) * 0.28, Math.sin(ea) * 0.28, 0);
        spine.rotation.z = ea - Math.PI / 2;
        g.add(spine); sparks.push(spine);
      }
    }
    g.position.set(px, 1.15, -0.5);
    scene.add(g);
    playerShots.push({
      g: g, kind: kind, col: col, life: 2.4, seek: kind === 'energy',
      flames: flames, sparks: sparks, shell: shell, core: core, t: 0
    });
    LD.sfx.whoosh && LD.sfx.whoosh();
    LD.burst(px, 1.1, -0.4, col, 10, 5);
  }
  function blast() {
    LD.sfx.blast(); G.shake = 0.9;
    // Multi-ring shockwave + heavy particle burst so it reads as a real AOE
    if (LD.shockwave) {
      LD.shockwave(px, 0, LD.PU.blast.col);
      setTimeout(function () { if (LD.shockwave) LD.shockwave(px, 0, 0xffd166); }, 80);
      setTimeout(function () { if (LD.shockwave) LD.shockwave(px, 0, LD.PU.blast.col); }, 160);
    }
    LD.burst(px, 0.6, 0, LD.PU.blast.col, 36, 14);
    LD.burst(px, 1.2, -2, 0xffd166, 20, 10);
    for (var i = LD.obstacles.length - 1; i >= 0; i--) {
      var o = LD.obstacles[i];
      if (o.g.position.z > -55) {
        if (o.boss) damageBoss(o, 2, LD.PU.blast.col);
        else { bonus += 20; smash(o); }
      }
    }
  }
  G.usePower = function () {
    if (G.state !== 'playing' || !LD.slot) return;
    var t = LD.slot, def = LD.PU[t]; LD.slot = null;
    LD.sfx.use(); LD.buzz(20); LD.ui.flash(def.hex);
    LD.burst(px, 0.8, 0, def.col, 18, 6);
    if (t === 'blast') { blast(); return; }
    if (t === 'freeze') { freezeBosses(4); return; }
    if (t === 'fireball') { firePlayerShot('fireball'); return; }
    if (t === 'energy') { firePlayerShot('energy'); return; }
    fx[t] = durOf(t);
    if (t === 'boost') G.shake = 0.3;
    if (t === 'strength') { G.shake = 0.25; if (LD.ui && LD.ui.toast) LD.ui.toast('STRENGTH  smash & boss hits!', true); }
  };

  function damagePlayer() {
    if (G.state !== 'playing' || invul > 0) return;
    playerHp = Math.max(0, playerHp - 1);
    bossHurt = true;
    invul = 1.15;
    G.shake = 0.42; LD.buzz(35);
    if (LD.ui && LD.ui.playerHealth) LD.ui.playerHealth(playerHp, playerMaxHp);
    if (playerHp <= 0) finish('crash');
    else if (LD.ui && LD.ui.toast) LD.ui.toast('HIT! ' + playerHp + ' HEARTS LEFT', true);
  }
  // Knock-back death: the hero is launched backwards, tumbles, bounces twice, flops on its back and sees stars.
  function startDeath() {
    var side = px > 0.3 ? -1 : (px < -0.3 ? 1 : (Math.random() < 0.5 ? -1 : 1));
    death = { x: px, y: Math.max(py, 0), z: 0, vx: side * (1.0 + Math.random() * 1.2), vy: 8.6, vz: 4.6,
              rx: 0, rz: 0, wx: 9.5, wz: (Math.random() - 0.5) * 7, bounces: 0, settled: false, rxT: 0, t: 0 };
  }
  function updateDeath(dt) {
    var D = death, i;
    D.t += dt;
    if (!D.settled) {
      D.vy -= 26 * dt; D.x += D.vx * dt; D.y += D.vy * dt; D.z += D.vz * dt; D.rx += D.wx * dt; D.rz += D.wz * dt;
      D.x = Math.max(-3.4, Math.min(3.4, D.x));
      if (D.y <= 0 && D.vy < 0) {
        D.y = 0; D.bounces++;
        LD.burst(D.x, 0.15, D.z, 0xf2ead8, 10, 5);
        if (D.bounces === 1) LD.shockwave(D.x, D.z, 0xffffff);
        G.shake = Math.max(G.shake, 0.4 / D.bounces); LD.sfx.smash(); LD.buzz(25);
        if (D.bounces >= 3 || Math.abs(D.vy) < 3.4) {
          D.settled = true; D.vy = 0;
          D.rxT = Math.round((D.rx - Math.PI / 2) / (Math.PI * 2)) * Math.PI * 2 + Math.PI / 2;   // lie on the back
        } else { D.vy = -D.vy * 0.45; D.vx *= 0.6; D.vz *= 0.55; D.wx *= 0.6; D.wz *= 0.5; }
      }
    } else {
      var f = Math.exp(-5 * dt);
      D.vx *= f; D.vz *= f; D.x += D.vx * dt; D.z += D.vz * dt;
      D.rx += (D.rxT - D.rx) * (1 - Math.exp(-9 * dt)); D.rz *= Math.exp(-8 * dt);
      D.y += (0.2 - D.y) * (1 - Math.exp(-12 * dt));
    }
    pg.position.set(D.x, D.y, D.z); pg.rotation.set(D.rx, 0, D.rz);
    // dizzy stars circling the head
    var show = D.t > 0.45 && D.t < 3.2;
    dizzy.visible = show;
    if (show) {
      var pop = Math.min(1, (D.t - 0.45) * 4), cy = D.settled ? 0.85 : D.y + 1.5, cz = D.settled ? D.z + 0.95 : D.z;
      for (i = 0; i < dizzyStars.length; i++) {
        var a = G.time * 5 + i * 1.2566;
        dizzyStars[i].position.set(D.x + Math.cos(a) * 0.5, cy + Math.sin(G.time * 7 + i) * 0.06, cz + Math.sin(a) * 0.5);
        dizzyStars[i].rotation.y = a * 2; dizzyStars[i].scale.setScalar(pop);
      }
    }
  }

  function finish(reason) {
    if (G.state === 'over') return;
    G.state = 'over'; G.overT = 0; G.win = reason !== 'crash';
    var run = { reason: reason, score: LD.score(), coins: coins, dist: dist, time: runTime, bosses: bosses };
    bubble.visible = false;
    if (LD.missions) LD.missions.endRun(run);
    // Save wallet coins + XP (persistent progress)
    if (LD.addRunRewards) {
      var reward = LD.addRunRewards(run);
      run.reward = reward;
    }
    var inMatch = !!G.match;
    if (inMatch) {
      LD.multiSync({ d: dist, x: px, y: 0, s: run.score, hp: playerHp, b: bosses, st: 'o' });
      LD.multiFinish(run);
    }
    if (reason === 'crash') {
      G.shake = 0.7; LD.sfx.crash(); LD.buzz(90); LD.ui.flash('#ff4d6d'); startDeath();
      LD.burst(px, 0.7, 0, 0xff4d6d, 26, 9); LD.burst(px, 0.7, 0, 0xffd166, 14, 7);
    } else {
      LD.sfx.win(); LD.burst(px, 1.5, 0, 0xffd166, 24, 9); LD.burst(px, 1.5, 0, 0x25f4ee, 18, 9);
    }
    var res = inMatch ? null : LD.makeResult(run);
    setTimeout(function () {
      if (G.state !== 'over') return;
      if (inMatch) { if (LD.onMatchOver) LD.onMatchOver(run); }
      else LD.ui.showResult(res, run);
    }, reason === 'crash' ? 2300 : 900);
  }
  function hit(o) {
    if (fx.boost > 0 || fx.strength > 0) {
      if (o.boss) { damageBoss(o, fx.boost > 0 ? 2 : 1, fx.boost > 0 ? 0xffa01f : 0xff6b4a); invul = 0.5; }
      else { bonus += 5; smash(o); }
    }
    else if (invul > 0) { /* grace period */ }
    else if (fx.shield > 0) {
      fx.shield = 0; invul = 0.9; G.shake = 0.45; LD.sfx.shield(); LD.buzz(40);
      if (o.boss) damageBoss(o, 1, 0x38e0f0);
      else smash(o);
    }
    else if (o.boss) damagePlayer();
    else finish('crash');          // run into a wall = instant KO (hearts only protect you from boss shots)
  }

  G.moveLane = function (d) {
    if (G.state !== 'playing') return;
    var n = Math.max(0, Math.min(2, lane + d));
    if (n !== lane) { lane = n; LD.sfx.lane(); }
  };
  G.jump = function () {
    if (G.state !== 'playing' || py > 0.001 || fx.jet > 0) return;
    slideT = 0;
    vy = LD.JUMP_V * 1.18 * (perk().jump || 1) * (fx.pogo > 0 ? 1.45 : 1); py = 0.001; LD.sfx.jump(); if (LD.missions) LD.missions.event('jump', 1);
  };
  G.slide = function () {
    if (G.state !== 'playing' || fx.jet > 0) return;
    if (py > 0.08) { vy = Math.min(vy, -17); return; }
    slideT = 0.9; LD.sfx.slide(); if (LD.missions) LD.missions.event('slide', 1);
  };

  function collide() {
    var i, o, c, p, flying = fx.jet > 0;
    if (!flying) {
      for (i = LD.obstacles.length - 1; i >= 0 && G.state === 'playing'; i--) {
        o = LD.obstacles[i];
        if (LD.hitObstacle(o, px, py, slideT > 0)) hit(o);
      }
      // Boss projectiles
      if (LD.projectiles) {
        for (i = LD.projectiles.length - 1; i >= 0 && G.state === 'playing'; i--) {
          p = LD.projectiles[i];
          if (p.warn > 0) continue;
          var ph = slideT > 0 ? 0.58 : LD.PLAYER_H;
          if (Math.abs(p.g.position.z) < p.d / 2 + 0.4 &&
              Math.abs(px - p.g.position.x) < p.w / 2 + 0.35 &&
              py + ph > p.y0 && py < p.y1) {
            // Treat like a normal hit (shield/boost can save you)
            var fake = { boss: false, g: p.g };
            if (fx.boost > 0) {
              bonus += 15; scene.remove(p.g); LD.projectiles.splice(i, 1);
              LD.burst(p.g.position.x, p.g.position.y, 0, 0xffb347, 10, 6); LD.sfx.smash();
            } else if (invul > 0) { /* grace */ }
            else if (fx.shield > 0) {
              fx.shield = 0; invul = 0.9; G.shake = 0.4; LD.sfx.shield(); LD.buzz(40);
              scene.remove(p.g); LD.projectiles.splice(i, 1);
              LD.burst(p.g.position.x, p.g.position.y, 0, 0x38e0f0, 12, 5);
            } else {
              scene.remove(p.g); LD.projectiles.splice(i, 1);
              damagePlayer();
            }
          }
        }
      }
    }
    for (i = LD.coins.length - 1; i >= 0; i--) {
      c = LD.coins[i];
      var okY = flying || Math.abs(c.m.position.y - (py + 0.5)) < 0.95;
      if (Math.abs(c.m.position.z) < 0.9 && Math.abs(c.m.position.x - px) < (flying ? 1.2 : 0.85) && okY) {
        scene.remove(c.m); LD.coins.splice(i, 1); coins++; if (LD.missions) LD.missions.event('coin', 1); cscore += (perk().coin || 1) * (fx.double > 0 ? 2 : 1);
        LD.sfx.coin(); LD.burst(c.m.position.x, c.m.position.y, 0, 0xffd166, 4, 3);
      }
    }
    for (i = LD.rewards.length - 1; i >= 0; i--) {
      var rw = LD.rewards[i];
      if (rw.kind !== 'heart') continue;
      if (Math.abs(rw.g.position.z) < 1.0 && Math.abs(rw.g.position.x - px) < 0.95 && (py < 1.8 || flying)) {
        scene.remove(rw.g); LD.rewards.splice(i, 1);
        LD.burst(px, 1.1, 0, 0xff3d5a, 18, 7); LD.sfx.pick(); LD.buzz(20);
        if (playerHp < playerMaxHp) { playerHp++; if (LD.ui && LD.ui.playerHealth) LD.ui.playerHealth(playerHp, playerMaxHp); LD.ui.toast('+1 HEART', false); }
        else { bonus += 300; LD.ui.toast('FULL HEALTH  -  BONUS +300', false); }
      }
    }
    for (i = LD.picks.length - 1; i >= 0; i--) {
      p = LD.picks[i];
      if (Math.abs(p.g.position.z) < 1.0 && Math.abs(p.g.position.x - px) < 0.95 && (py < 1.8 || flying)) {
        LD.slot = p.type; if (LD.missions) LD.missions.event('power', 1); scene.remove(p.g); LD.picks.splice(i, 1);
        LD.sfx.pick(); LD.buzz(15); LD.burst(p.g.position.x, 1, 0, LD.PU[p.type].col, 16, 6);
      }
    }
  }

  function update(dt) {
    var realDt = dt;
    // Impact: a frozen beat, then slow motion, so the hit really lands.
    if (G.state === 'over' && !G.win) dt *= G.overT < 0.12 ? 0.04 : (G.overT < 0.8 ? 0.4 : 1);
    G.time += dt;
    var st = G.state, v = 0, mult = 1;
    if (st === 'playing') {
      speed = Math.min(LD.MAX_SPEED, speed + LD.ACCEL * dt);
      mult = fx.boost > 0 ? 1.7 : (fx.slow > 0 ? 0.62 : 1); lastMult = mult;
      // +3% movement speed while any boss is actively engaged
      var chaseMult = 1;
      for (var bi = 0; bi < LD.obstacles.length; bi++) {
        if (LD.obstacles[bi].boss && LD.obstacles[bi].chasing) { chaseMult = 1.03; break; }
      }
      v = speed * mult * chaseMult * 0.78;
      for (var k in fx) if (fx[k] > 0) {
        fx[k] = Math.max(0, fx[k] - dt);
        if (k === 'jet' && fx[k] === 0) invul = 1.2;
      }
      if (invul > 0) invul -= dt;
      if (slideT > 0) slideT = Math.max(0, slideT - dt);
      runTime += dt;
      if (timeLeft > 0 || rules.time) { timeLeft = Math.max(0, timeLeft - dt); }
    } else if (st === 'countdown') v = 4 + G.cd * 4;
    else if (st === 'intro') { G.introT += dt; v = Math.max(7, 26 - G.introT * 4.5); }
    else if (st === 'menu') v = 6;
    else if (st === 'cutscene') v = 34;
    else if (st === 'over') { G.overT += realDt; v = Math.max(0, speed * lastMult * (1 - G.overT * 2.2)); }
    var d = v * dt;
    LD.scrollWorld(d);

    if (st === 'countdown') {
      G.cd += dt;
      var n = 3 - Math.floor(G.cd / (G.cdLen / 3));
      if (G.cd >= G.cdLen) { G.state = 'playing'; LD.ui.count(0, G.goText); LD.sfx.go(); }
      else if (n !== lastCount && n >= 1) { lastCount = n; LD.ui.count(n); LD.sfx.count(); }
    }

    if (st === 'playing') {
      dist += d; sdist += d * (fx.double > 0 ? 2 : 1);
      // During boss arena: no obstacle rows — only combat powers on the lane
      if (!LD.bossFight) {
        untilRow -= d;
        if (untilRow <= 0) {
          // Online: every row is built from (match seed, row number) and spaced by distance only,
          // so every player gets exactly the same course whatever their speed or power-ups.
          var inM = G.matchSeed != null;
          if (inM) LD.seedRun((G.matchSeed + rowIdx * 7919) >>> 0);
          rowIdx++;
          LD.spawnRow(dist, rules);
          untilRow = (20 + (inM ? Math.min(LD.MAX_SPEED, LD.START_SPEED + dist * 0.012) : speed) * 0.45 + LD.rand() * 6) * (rules.gap || 1);
        }
      } else {
        // Refresh combat power-ups if the lane is empty
        untilRow -= d;
        if (untilRow <= 0) {
          untilRow = 18;
          if (LD.picks.length < 2) {
            var combatPU = ['freeze', 'fireball', 'energy', 'strength', 'blast'];
            LD.addPick(LD.pick(combatPU), LD.LANES[LD.r3()], -12);
          }
        }
      }
      // Milestone bosses (1000 / 2000 / 5000 / 10000 / ...) — only one active fight at a time
      if (dist >= nextBoss) {
        var activeBoss = false;
        for (var bi2 = 0; bi2 < LD.obstacles.length; bi2++) if (LD.obstacles[bi2].boss && !LD.obstacles[bi2].dead) activeBoss = true;
        if (!activeBoss) {
          bossHurt = false;
          LD.spawnBoss(dist);
          playerHp = playerMaxHp; if (LD.ui && LD.ui.playerHealth) LD.ui.playerHealth(playerHp, playerMaxHp);
          LD.sfx.boss(); LD.buzz(60);
          milestoneIdx++;
          if (rules.bossMilestones) nextBoss = nextMilestone(milestoneIdx);
          else nextBoss += (rules.bossEvery || 1e9);
        } else {
          nextBoss = dist + 40; // retry shortly after current boss leaves
        }
      }
      LD.moveEntities(d, dt, G.time, px, fx.magnet > 0 || fx.jet > 0);
      // Player fireball / energy shots — animated flames & rings
      for (var si = playerShots.length - 1; si >= 0; si--) {
        var sh = playerShots[si];
        sh.life -= dt;
        sh.t = (sh.t || 0) + dt;
        var targetBoss = null, bestZ = 999;
        for (var bj = 0; bj < LD.obstacles.length; bj++) {
          var bo = LD.obstacles[bj];
          if (bo.boss && !bo.dead && bo.g.position.z < bestZ) { bestZ = bo.g.position.z; targetBoss = bo; }
        }
        if (sh.seek && targetBoss) {
          sh.g.position.x += (targetBoss.g.position.x - sh.g.position.x) * Math.min(1, dt * 6);
          sh.g.position.z += (targetBoss.g.position.z - sh.g.position.z) * Math.min(1, dt * 4) - d * 0.3;
        } else {
          sh.g.position.z -= 28 * dt;
        }
        sh.g.rotation.y += dt * 10;
        // Flame flicker / energy spin
        if (sh.flames && sh.flames.length) {
          for (var fi = 0; fi < sh.flames.length; fi++) {
            var fl = sh.flames[fi];
            var pulse = 0.75 + Math.sin(sh.t * 22 + fi * 1.7) * 0.35;
            fl.scale.set(pulse, 0.7 + Math.sin(sh.t * 18 + fi) * 0.4, pulse);
            fl.position.z = 0.16 + fi * 0.07 + Math.sin(sh.t * 14 + fi) * 0.03;
          }
          if (sh.shell) sh.shell.scale.setScalar(1 + Math.sin(sh.t * 16) * 0.15);
          if (sh.core) sh.core.scale.setScalar(0.9 + Math.sin(sh.t * 20) * 0.12);
          // Trail sparks
          if ((sh.t * 20 | 0) !== ((sh.t - dt) * 20 | 0)) {
            LD.burst(sh.g.position.x, sh.g.position.y, sh.g.position.z + 0.3, sh.col, 2, 2);
          }
        }
        if (sh.g.userData && sh.g.userData.spinRing) sh.g.userData.spinRing.rotation.z += dt * 14;
        if (sh.g.userData && sh.g.userData.spinRing2) sh.g.userData.spinRing2.rotation.x += dt * 11;
        if (sh.sparks && sh.sparks.length) {
          for (var spi = 0; spi < sh.sparks.length; spi++) {
            sh.sparks[spi].scale.y = 0.7 + Math.sin(sh.t * 16 + spi) * 0.5;
          }
        }
        // Hit boss?
        if (targetBoss && Math.abs(sh.g.position.z - targetBoss.g.position.z) < 1.2 &&
            Math.abs(sh.g.position.x - targetBoss.g.position.x) < 1.3) {
          damageBoss(targetBoss, sh.kind === 'energy' ? 2 : 1, sh.col);
          LD.burst(sh.g.position.x, sh.g.position.y, sh.g.position.z, sh.col, 18, 9);
          scene.remove(sh.g); playerShots.splice(si, 1);
          continue;
        }
        if (sh.life <= 0 || sh.g.position.z < -90) {
          scene.remove(sh.g); playerShots.splice(si, 1);
        }
      }
      // Escaped boss (retreated without defeat) — small consolation, no full clear credit
      for (var i = 0; i < LD.obstacles.length; i++) {
        var o = LD.obstacles[i];
        if (o.boss && !o.passed && !o.dead && o.retreating && o.g.position.z > 1.6) {
          o.passed = true; bonus += 25; LD.ui.toast('Boss escaped  +25', true);
        }
      }
      if (fx.jet > 0) { py += (3.3 - py) * (1 - Math.exp(-6 * dt)); vy = 0; trailT -= dt; if (trailT <= 0) { trailT = 0.04; LD.burst(px, py + 0.1, 0.4, 0x5dffb0, 2, 3); } }
      else if (py > 0 || vy > 0) {
        vy -= LD.GRAVITY * (fx.pogo > 0 ? 0.72 : 1) * dt; py += vy * dt;
        if (py <= 0) { py = 0; vy = 0; }
      }
      px += (LD.LANES[lane] - px) * (1 - Math.exp(-10 * dt));
      collide();
      if (fx.boost > 0 || fx.strength > 0) { trailT -= dt; if (trailT <= 0) { trailT = 0.03; LD.burst(px, 0.5, 0.8, fx.boost > 0 ? 0xffa01f : 0xff6b4a, 2, 2); } }
      if (G.state === 'playing') {
        if (rules.target && dist >= rules.target) finish('goal');
        else if (rules.time && timeLeft <= 0) finish('time');
        // Online: tell the room where we are (10 times a second)
        if (G.match && (G.time * 10 | 0) !== ((G.time - dt) * 10 | 0)) {
          LD.multiSync({ d: dist, x: px, y: py, s: LD.score(), hp: playerHp, b: bosses, st: 'p', v: v });
        }
      }
    } else if (st === 'menu' || st === 'intro') {
      px += (0 - px) * (1 - Math.exp(-10 * dt));
    }
    LD.tickParticles(dt, d);
    if (G.match && (st === 'playing' || st === 'countdown' || st === 'over')) LD.ghosts.update(dt, dist, G.time);

    // character pose
    var mode = 'idle';
    if (st === 'playing') mode = slideT > 0 ? 'slide' : ((py > 0.02 || fx.jet > 0) ? 'air' : 'run');
    else if (st === 'countdown' || st === 'intro' || st === 'cutscene') mode = 'run';
    else if (st === 'over') mode = G.win ? 'cheer' : 'dead';
    if (st === 'over' && !G.win) { if (!death) startDeath(); updateDeath(dt); }
    else if (st === 'over') { pg.rotation.y += (Math.PI - pg.rotation.y) * Math.min(1, dt * 3); pg.position.set(px, 0, 0); }
    else {
      pg.position.set(px, py, 0);
      pg.rotation.z = -(LD.LANES[lane] - px) * 0.12;
      pg.rotation.x = py > 0 ? -vy * 0.01 : 0;
      var menuRy = G.view === 'heroes' ? G.time * 1.1 : Math.sin(G.time * 0.7) * 0.9;
      pg.rotation.y = (st === 'menu' || st === 'paused') ? menuRy : pg.rotation.y * (1 - Math.min(1, dt * 8));
    }
    LD.animChar(G.time, mode, Math.min(1, speed / LD.MAX_SPEED));
    bubble.visible = fx.shield > 0 && st !== 'over';
    if (bubble.visible) { var bs = 1 + Math.sin(G.time * 6) * 0.04; bubble.scale.set(bs, bs, bs); bubble.material.opacity = (fx.shield < 2 && Math.floor(G.time * 8) % 2) ? 0.08 : 0.26; }
    var ss = death ? Math.max(0.4, 1.1 - death.y * 0.18) : Math.max(0.35, 1 - py * 0.3);
    shadow.position.set(death ? death.x : px, 0.03, death ? death.z + (death.settled ? 0.5 : 0) : 0); shadow.scale.set(ss, ss, ss);
    G.px = death ? death.x : px; G.py = py; G.pz = death ? death.z : 0;
  }
  LD.updateGame = update;
})();
