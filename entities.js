(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, scene = LD.scene, M = LD.mats;

  LD.obstacles = []; LD.coins = []; LD.picks = [];
  var geoCache = {};
  function gbox(w, h, d, su, sv) {
    var k = [w, h, d, su, sv].join('_');
    return geoCache[k] || (geoCache[k] = LD.tileBox(w, h, d, su || 0.8, sv || 0.8));
  }
  function plain(w, h, d) { var k = 'p' + [w, h, d].join('_'); return geoCache[k] || (geoCache[k] = new T.BoxGeometry(w, h, d)); }
  function cast(o) { o.castShadow = true; o.receiveShadow = true; return o; }
  var spikeGeo = new T.ConeGeometry(0.16, 0.45, 4), discGeo = new T.CylinderGeometry(0.55, 0.55, 0.16, 18);
  var coinGeo = new T.CylinderGeometry(0.34, 0.34, 0.07, 20), rimGeo = new T.TorusGeometry(0.33, 0.04, 6, 20);
  var orbGeo = new T.SphereGeometry(0.46, 18, 12), ringGeo = new T.TorusGeometry(0.66, 0.04, 8, 28), beamGeo = new T.CylinderGeometry(0.28, 0.28, 7, 12, 1, true);
  var hornGeo = new T.ConeGeometry(0.22, 0.65, 8), headGeo = new T.SphereGeometry(0.78, 18, 14), eyeGeo = new T.SphereGeometry(0.12, 10, 8);

  // Unique scary boss characters (never reuses player heroes)
  LD.makeBossRig = function (variant) {
    var G = LD.rg, T0 = LD.toon, F = LD.flat, glow = LD.glow;
    var at = G.at, pv = G.pv, ell = G.ell, sph = G.sph, cone = G.cone, box = G.box, cyl = G.cyl, rot = G.rot;
    var HALF = Math.PI / 2;
    if (LD.extraBossRig && (variant === 'jester' || variant === 'scarab' || variant === 'drone')) return LD.extraBossRig(variant);
    var r, eyeGlow, horns = [];

    if (variant === 'stalker') {
      // WRAITH — void hunter, many glowing eyes, jagged horns
      r = LD.buildRig({
        skin: 0x1a2438, head: 0x121a28, suit: 0x0d1520, limb: 0x152030,
        pants: 0x0a1018, boot: 0x25f4ee, hands: 0x1a3050, bulk: 1.05
      });
      eyeGlow = glow(0x7ef9ff, 2.8);
      // Cluster of eyes
      [[-0.16, 0.42], [0.16, 0.42], [0, 0.5], [-0.22, 0.3], [0.22, 0.3]].forEach(function (p) {
        r.head.add(at(ell(0.05, 0.07, 0.03, eyeGlow), p[0], p[1], -0.38));
        r.head.add(at(sph(0.018, F(0x041018), 6, 4), p[0], p[1], -0.4));
      });
      // Jagged crown horns
      [-0.28, -0.1, 0.1, 0.28].forEach(function (hx, i) {
        var h = at(cone(0.07 - i % 2 * 0.015, 0.38 + (i % 2) * 0.08, glow(0x25f4ee, 1.6), 5), hx, 0.78, 0.02);
        h.rotation.z = hx * 0.9; r.head.add(h); horns.push(h);
      });
      // Shoulder blades / void fins
      [-1, 1].forEach(function (s) {
        r.chest.add(at(rot(box(0.08, 0.35, 0.22, T0(0x0d1520)), 0, 0, s * 0.5), s * 0.38, 0.35, 0.08));
      });
      // Glowing chest core
      r.chest.add(at(sph(0.09, eyeGlow, 10, 8), 0, 0.22, -0.22));
      // Tattered cape flap
      var cape = at(box(0.55, 0.55, 0.06, T0(0x0a1018)), 0, -0.1, 0.2);
      r.back.add(cape);
      LD.addBossWings(r, { n: 4, len: 1.35, mat: T0(0x0d1520), mat2: glow(0x25f4ee, 1.4), wide: 0.9 });
      r.bossParts = { horns: horns, cape: cape, core: r.chest.children[r.chest.children.length - 1] };
      r.tick = function (t, mode) {
        horns.forEach(function (h, i) { h.rotation.x = Math.sin(t * 6 + i) * 0.12; });
        if (cape) cape.rotation.x = Math.sin(t * 5) * 0.15 - 0.2;
        if (r.bossParts.core) r.bossParts.core.scale.setScalar(0.9 + Math.sin(t * 8) * 0.15);
      };
    } else if (variant === 'weaver') {
      // CINDER — cracked magma beast, ember crown, lava cracks
      r = LD.buildRig({
        skin: 0x3a1c0c, head: 0x2a1408, suit: 0x4a220f, limb: 0x3a1c0c,
        pants: 0x2a1408, boot: 0xff6a00, hands: 0xff9f1c, bulk: 1.15
      });
      eyeGlow = glow(0xff9f1c, 2.6);
      // Angry slit eyes + mouth
      [-0.14, 0.14].forEach(function (ex) {
        r.head.add(at(ell(0.07, 0.03, 0.025, eyeGlow), ex, 0.4, -0.38));
      });
      r.head.add(at(ell(0.1, 0.035, 0.02, F(0x1a0800)), 0, 0.2, -0.4));
      // Ember crown spikes
      [-0.3, -0.15, 0, 0.15, 0.3].forEach(function (cx, i) {
        var sp = at(cone(0.08, 0.32 + Math.abs(cx) * 0.15, glow(0xff6a00, 2.0), 5), cx, 0.78, 0);
        r.head.add(sp); horns.push(sp);
      });
      // Lava cracks on torso
      r.torso.add(at(box(0.06, 0.35, 0.02, eyeGlow), -0.08, 0.05, -0.22));
      r.torso.add(at(box(0.05, 0.28, 0.02, eyeGlow), 0.1, 0.02, -0.22));
      // Shoulder magma plates
      [-1, 1].forEach(function (s) {
        r.chest.add(at(sph(0.14, T0(0x5a2a10), 8, 6), s * 0.36, 0.38, 0));
        r.chest.add(at(sph(0.07, eyeGlow, 8, 6), s * 0.36, 0.42, -0.08));
      });
      // Ember tail
      var tail = pv(0, -0.2, 0.15);
      tail.add(at(ell(0.1, 0.1, 0.28, T0(0x4a220f)), 0, 0, 0.2));
      var tip = at(cone(0.1, 0.28, glow(0xff6a00, 2.2), 5), 0, 0, 0.48);
      tip.rotation.x = HALF; tail.add(tip);
      r.back.add(tail);
      LD.addBossWings(r, { n: 4, len: 1.3, mat: glow(0xff6a00, 2.0), mat2: T0(0x4a220f), wide: 1.1 });
      r.bossParts = { horns: horns, tail: tail, tip: tip };
      r.tick = function (t, mode) {
        horns.forEach(function (h, i) { h.scale.y = 1 + Math.sin(t * 7 + i * 0.8) * 0.12; });
        if (tail) { tail.rotation.y = Math.sin(t * 6) * 0.35; tail.rotation.x = -0.3 + Math.sin(t * 5) * 0.1; }
        if (tip) tip.scale.setScalar(0.9 + Math.sin(t * 10) * 0.2);
      };
    } else {
      // GRIM — bone titan, skull face, heavy horns, armored
      r = LD.buildRig({
        skin: 0xd8d0c0, head: 0xe8e0d0, suit: 0x3a1528, limb: 0x2a1020,
        pants: 0x241018, boot: 0x1a0c12, hands: 0xc8c0b0, bulk: 1.25
      });
      eyeGlow = glow(0xff2a4a, 2.8);
      // Skull sockets + glowing eyes
      [-0.15, 0.15].forEach(function (ex) {
        r.head.add(at(ell(0.09, 0.11, 0.04, F(0x1a080c)), ex, 0.4, -0.36));
        r.head.add(at(ell(0.055, 0.07, 0.03, eyeGlow), ex, 0.4, -0.38));
      });
      // Grin teeth bar
      r.head.add(at(box(0.28, 0.06, 0.04, T0(0xf0e8d8)), 0, 0.18, -0.4));
      // Big curved horns
      [-1, 1].forEach(function (s) {
        var h = at(cone(0.1, 0.55, T0(0xc8b8a0), 7), s * 0.32, 0.72, 0.05);
        h.rotation.z = -s * 0.55; h.rotation.x = -0.2;
        r.head.add(h); horns.push(h);
      });
      // Skull ridge
      r.head.add(at(box(0.35, 0.08, 0.12, T0(0xd8d0c0)), 0, 0.7, 0));
      // Spiked shoulder pads
      [-1, 1].forEach(function (s) {
        r.chest.add(at(box(0.2, 0.14, 0.22, T0(0x4a1f3a)), s * 0.38, 0.4, 0));
        r.chest.add(at(cone(0.07, 0.22, T0(0x6a2848), 5), s * 0.42, 0.52, 0));
      });
      // Chest plate with rune glow
      r.torso.add(at(box(0.35, 0.28, 0.08, T0(0x5a2040)), 0, 0.05, -0.2));
      r.torso.add(at(sph(0.08, eyeGlow, 10, 8), 0, 0.08, -0.24));
      r.bossParts = { horns: horns };
      r.tick = function (t, mode) {
        horns.forEach(function (h, i) { h.rotation.x = -0.2 + Math.sin(t * 4 + i) * 0.08; });
      };
    }
    return r;
  };

  LD.addObstacle = function (type, x, w, z) {
    var g = new T.Group(), o = { g: g, w: w, type: type, d: 0.7, y0: 0, y1: 0.8 }, m;
    if (type === 'block') {
      o.d = 1.4; o.y1 = 2.2;
      m = cast(new T.Mesh(gbox(w, 2.2, 1.4, 0.9, 0.9), M.block)); m.position.y = 1.1; g.add(m);
      m = new T.Mesh(plain(w + 0.04, 0.12, 1.44), M.cap); m.position.y = 2.2; g.add(m);
    } else if (type === 'bar') {
      m = cast(new T.Mesh(gbox(w, 0.8, 0.7, 0.9, 0.9), M.bar)); m.position.y = 0.4; g.add(m);
      m = new T.Mesh(plain(w + 0.04, 0.08, 0.74), M.cap); m.position.y = 0.8; g.add(m);
    } else if (type === 'gate') {
      // Overhead fence: jump it or slide under it.
      o.d = 0.65; o.y0 = 0.72; o.y1 = 1.42;
      [-1, 1].forEach(function (s) { var p = cast(new T.Mesh(plain(0.2, 2.4, 0.3), M.block)); p.position.set(s * (w / 2), 1.2, 0); g.add(p); });
      m = new T.Mesh(plain(w, 0.3, 0.3), M.gate); m.position.y = 1.35; g.add(m);
    } else if (type === 'boss') {
      // Unique scary rivals — NOT player heroes. Built on the chibi rig + custom horror parts.
      var v = (arguments[4] || 'titan');
      o.d = 1.0; o.y0 = 0; o.y1 = 2.4; o.boss = true; o.variant = v; o.baseX = x; o.w = 1.3;
      var rig = null;
      try { rig = LD.makeBossRig(v); } catch (err) { console.warn('makeBossRig failed', v, err); }
      if (!rig || !rig.root) {
        try { rig = LD.makeBossRig('titan'); } catch (err2) { console.warn('fallback boss rig failed', err2); }
      }
      if (rig && rig.root) {
        rig.root.rotation.y = Math.PI; // face the player
        rig.root.scale.setScalar(LD.BOSS_SCALE || 2);
        g.add(rig.root);
        o.rig = rig;
        o.head = rig.head;
        try { LD.shadowize(rig.root); } catch (e) {}
      } else {
        // Last-resort visible marker so the fight still works
        var fb = new T.Mesh(new T.SphereGeometry(0.8, 12, 10), new T.MeshBasicMaterial({ color: 0xff2a4a }));
        fb.position.y = 1.2; g.add(fb);
        o.rig = { root: g, head: g, tick: null };
      }
    } else {
      o.d = 0.8; o.y0 = 0.1; o.y1 = 1.25; o.dyn = true; o.ph = LD.rand() * 6.28; o.w = 1.0;
      var blade = new T.Group(); blade.position.y = 0.68;
      m = cast(new T.Mesh(discGeo, M.spin)); m.rotation.x = Math.PI / 2; blade.add(m);
      for (var i = 0; i < 6; i++) {
        var sp2 = new T.Mesh(spikeGeo, M.spin), a = i * Math.PI / 3;
        sp2.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0); sp2.rotation.z = a - Math.PI / 2; blade.add(sp2);
      }
      o.blade = blade; g.add(blade);
    }
    LD.outline(g, 0.06);
    g.position.set(x, 0, z);
    scene.add(g); LD.obstacles.push(o);
    return o;
  };

  LD.addCoin = function (x, y, z) {
    var g = new T.Group(), d = new T.Mesh(coinGeo, M.coin); d.rotation.x = Math.PI / 2;
    g.add(d, new T.Mesh(rimGeo, M.rim)); g.position.set(x, y, z);
    scene.add(g); LD.coins.push({ m: g });
  };

  LD.addPick = function (type, x, z) {
    var def = LD.PU[type] || { col: 0xffffff, name: type };
    var g = new T.Group(), c = LD.col(def.col);
    // Core crystal — faceted octahedron (fallback to sphere if geo missing)
    var crystalGeo = geoCache['pu_xtal'];
    if (!crystalGeo) {
      try { crystalGeo = new T.OctahedronGeometry(0.42, 0); }
      catch (e) { crystalGeo = new T.SphereGeometry(0.42, 10, 8); }
      geoCache['pu_xtal'] = crystalGeo;
    }
    var crystal = new T.Mesh(crystalGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95 }));
    crystal.rotation.y = Math.PI / 4;
    var shell = new T.Mesh(orbGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.18, depthWrite: false }));
    shell.scale.setScalar(1.35);
    var ringMat = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false });
    var ring = new T.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    var ring2Geo = geoCache['pu_ring2'] || (geoCache['pu_ring2'] = new T.TorusGeometry(0.78, 0.028, 8, 32));
    var ring2 = new T.Mesh(ring2Geo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
    ring2.rotation.x = Math.PI / 2.6; ring2.rotation.z = 0.4;
    var icon = null;
    try {
      var tx = new T.CanvasTexture(LD.puCanvas(type));
      icon = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }));
      icon.scale.set(0.72, 0.72, 1); icon.position.y = 0.02;
    } catch (e) { icon = new T.Group(); }
    var beam = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide }));
    beam.position.y = 3.1;
    var shards = new T.Group();
    var shardGeo = geoCache['pu_shard'];
    if (!shardGeo) {
      try { shardGeo = new T.TetrahedronGeometry(0.09, 0); }
      catch (e) { shardGeo = new T.SphereGeometry(0.08, 6, 4); }
      geoCache['pu_shard'] = shardGeo;
    }
    for (var si = 0; si < 3; si++) {
      var sh = new T.Mesh(shardGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.75 }));
      var ang = si * Math.PI * 2 / 3;
      sh.position.set(Math.cos(ang) * 0.55, 0.05, Math.sin(ang) * 0.55);
      shards.add(sh);
    }
    g.add(shell, crystal, ring, ring2, icon, beam, shards);
    g.position.set(x, 1.05, z);
    scene.add(g);
    LD.picks.push({ g: g, type: type, ring: ring, ring2: ring2, crystal: crystal, shards: shards, shell: shell });
  };

  function without(arr, v) { return arr.filter(function (i) { return i !== v; }); }
  LD.spawnRow = function (dist, R) {
    R = R || {};
    var z = LD.SPAWN_Z, L = LD.LANES, r = LD.rand(), free = [0, 1, 2], style = 'line', i, l, b;
    var hard = Math.min(0.12, dist / 12000);
    if (R.easy) r *= 0.72;
    if (r < 0.24) { l = LD.r3(); LD.addObstacle('block', L[l], 1.6, z); free = without(free, l); }
    else if (r < 0.38) { l = LD.r3(); for (i = 0; i < 3; i++) if (i !== l) LD.addObstacle('block', L[i], 1.6, z); free = [l]; }
    else if (r < 0.50) { LD.addObstacle('bar', 0, 6, z); free = []; style = 'arc'; }
    else if (r < 0.60) { l = LD.r3(); LD.addObstacle('bar', L[l], 1.8, z); free = without(free, l); }
    else if (r < 0.72) { LD.addObstacle('gate', 0, 6, z); style = 'under'; }
    else if (r < 0.84 + hard) { LD.addObstacle('spin', 0, 1, z); }
    else {
      l = LD.r3(); b = (l + 1 + ((LD.rand() * 2) | 0)) % 3;
      LD.addObstacle('block', L[l], 1.6, z); LD.addObstacle('bar', L[b], 1.8, z);
      free = free.filter(function (k) { return k !== l && k !== b; });
    }
    var lane = free.length ? free[(LD.rand() * free.length) | 0] : LD.r3();
    var cc = R.coin == null ? 0.8 : R.coin;
    if (LD.rand() < cc) {
      if (style === 'arc') { var cx = L[LD.r3()]; for (i = 0; i < 3; i++) LD.addCoin(cx, 1.55, z + (i - 1) * 1.4); }
      else {
        for (i = 0; i < 4; i++) LD.addCoin(L[lane], style === 'under' ? 0.45 : 0.8, z - 5 - i * 2.2);
        if (cc >= 1) { var l2 = LD.r3(); for (i = 0; i < 4; i++) LD.addCoin(L[l2], 0.8, z - 6 - i * 2.2); }
      }
    }
    var pc = R.pick == null ? 0.15 : R.pick;
    if (LD.rand() < pc && free.length) LD.addPick(LD.pick(LD.PU_KEYS), L[LD.pick(free)], z - 14);
  };

  LD.projectiles = [];
  LD.rewards = [];

  /* ---------- reward lanes: after a boss falls, each lane offers a different prize ---------- */
  function labelSprite(text, hex) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 144;
    var x = c.getContext('2d'), col = '#' + ('000000' + hex.toString(16)).slice(-6);
    x.fillStyle = 'rgba(12,8,34,0.82)'; x.beginPath();
    if (x.roundRect) x.roundRect(8, 8, 496, 128, 40); else x.rect(8, 8, 496, 128);
    x.fill(); x.lineWidth = 8; x.strokeStyle = col; x.stroke();
    x.fillStyle = '#ffffff'; x.font = '800 62px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, 256, 76);
    var sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
    sp.scale.set(1.9, 0.54, 1); return sp;
  }
  LD.addReward = function (kind, x, z, text, hex) {
    var g = new T.Group(), o = { g: g, kind: kind };
    if (kind === 'marker') {
      var sp = labelSprite(text, hex); sp.position.y = 2.7; g.add(sp); o.label = sp;
      var beam = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 6, 16, 1, true), new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.14, depthWrite: false, side: T.DoubleSide }));
      beam.position.y = 3; g.add(beam);
      var pad = new T.Mesh(new T.CircleGeometry(1.0, 24), new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide }));
      pad.rotation.x = -Math.PI / 2; pad.position.y = 0.05; g.add(pad);
      g.position.set(x, 0, z);
    } else {                                              // heart
      var mat = LD.glow(0xff3d5a, 2.2);
      [-1, 1].forEach(function (sd) { var b = new T.Mesh(new T.SphereGeometry(0.24, 14, 10), mat); b.position.set(sd * 0.15, 0.12, 0); g.add(b); });
      var tip = new T.Mesh(new T.ConeGeometry(0.36, 0.5, 4), mat); tip.rotation.x = Math.PI; tip.rotation.y = Math.PI / 4; tip.position.set(0, -0.2, 0); g.add(tip);
      var ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xff3d5a, transparent: true, opacity: 0.7 })); g.add(ring);
      g.position.set(x, 1.1, z);
    }
    scene.add(g); LD.rewards.push(o); return o;
  };
  LD.spawnRewardLanes = function () {
    var ln = [0, 1, 2].sort(function () { return Math.random() - 0.5; }), z0 = -28, i, j;
    var safe = ['shield', 'magnet', 'boost', 'double', 'jet', 'pogo'], pu = LD.pick(safe);
    var puName = (LD.PU[pu] && LD.PU[pu].name || 'POWER').toUpperCase();
    var kinds = [['COIN RAIN', 0xffd166], [puName, LD.PU[pu].col], ['+1 HEART', 0xff3d5a]];
    for (i = 0; i < 3; i++) {
      var x = LD.LANES[ln[i]];
      LD.addReward('marker', x, z0, kinds[i][0], kinds[i][1]);
      if (i === 0) for (j = 0; j < 18; j++) LD.addCoin(x, 0.8 + Math.sin(j * 0.5) * 0.35, z0 - 4 - j * 1.9);
      else if (i === 1) { LD.addPick(pu, x, z0 - 8); LD.addPick(pu, x, z0 - 15); }
      else { LD.addReward('heart', x, z0 - 8); LD.addReward('heart', x, z0 - 15); }
    }
    if (LD.ui && LD.ui.toast) LD.ui.toast('BOSS DOWN  -  PICK YOUR REWARD LANE!', false);
  };

  LD.bossFight = false;
  LD.BOSS_ARENA_Z = -16; // stands down the lane, never closes in
  LD.BOSS_SCALE = 2.0;   // big enough to read on a phone screen

  LD.clearArenaHazards = function () {
    // Wipe obstacles / coins / normal projectiles — keep only the boss arena
    for (var i = LD.obstacles.length - 1; i >= 0; i--) {
      if (!LD.obstacles[i].boss) {
        scene.remove(LD.obstacles[i].g);
        LD.obstacles.splice(i, 1);
      }
    }
    LD.rewards.forEach(function (r) { scene.remove(r.g); }); LD.rewards.length = 0;
    LD.coins.forEach(function (c) { scene.remove(c.m); });
    LD.coins.length = 0;
    LD.picks.forEach(function (p) { scene.remove(p.g); });
    LD.picks.length = 0;
    if (LD.projectiles) {
      LD.projectiles.forEach(function (p) { scene.remove(p.g); });
      LD.projectiles.length = 0;
    }
  };

  LD.endBossFight = function () {
    LD.bossFight = false;
  };

  // Track → boss identity (different menace on every world)
  LD.trackBoss = function () {
    var tid = (LD.track && LD.track.id) || 'dusk';
    var map = {
      dusk:  { v: 'titan',   name: 'GRIM',    hp: 16, aura: 0xff2a4a, taunts: ['Your run ends here...', 'I smell fear.', 'Kneel, little hero.'] },
      neon:  { v: 'jester',  name: 'JINX',    hp: 11, aura: 0xff4fae, taunts: ['Surprise! It is me again!', 'Ha ha ha! Catch me!', 'Smile while you can.'] },
      ice:   { v: 'stalker', name: 'WRAITH',  hp: 6,  aura: 0x7ec8ff, taunts: ['Freeze... and break.', 'The cold claims all.', 'Your warmth fades.'] },
      magma: { v: 'weaver',  name: 'CINDER',  hp: 13, aura: 0xff5a1f, taunts: ['Ash to ash.', 'The lava hungers.', 'Burn.'] },
      canyon:{ v: 'scarab',  name: 'KHEPRI',  hp: 18, aura: 0xffb347, taunts: ['The sands are hungry.', 'Buzz... buzz... dead.', 'The desert remembers.'] },
      orbit: { v: 'drone',   name: 'OMEGA',   hp: 9,  aura: 0xb44dff, taunts: ['Target acquired.', 'Resistance is inefficient.', 'Initiating deletion.'] }
    };
    return map[tid] || map.dusk;
  };

  LD.spawnBoss = function (atDist) {
    // Single arena boss — one unique rival, full HP, free to change lanes and dive.
    var info = LD.trackBoss();
    var v = info.v;
    atDist = atDist || 1000;

    LD.clearArenaHazards();
    LD.bossFight = true;

    var startLane = 1;
    var bossObj = LD.addObstacle('boss', LD.LANES[startLane], 1.2, LD.BOSS_ARENA_Z, v);
    bossObj.chasing = true;
    bossObj.phase = 'intro';
    bossObj.phaseT = 0;
    bossObj.mode = 'arena';
    bossObj.pattern = v;
    bossObj.arena = true;
    bossObj.laneLocked = false;
    bossObj.retreating = false;
    bossObj.threw = false;
    bossObj.cycles = 0;
    bossObj.throwCD = 1.65;
    bossObj.laneCD = 2.5;
    bossObj.lane = startLane;
    bossObj.targetLane = startLane;
    bossObj.sweepAmp = 0;
    bossObj.bossName = info.name;
    bossObj.anim = 'idle';
    bossObj.animT = 0;
    bossObj.taunts = info.taunts;
    bossObj.halfSaid = false;

    var beaten = (LD.getRun && LD.getRun().bosses) || 0;
    bossObj.maxHp = Math.max(3, Math.round((info.hp || 8) * (1 + Math.min(0.6, beaten * 0.12))));
    bossObj.hp = bossObj.maxHp;
    bossObj.frozen = 0;
    bossObj.dead = false;
    bossObj.bossPhase = 1;
    bossObj.rage = 1;
    bossObj.phaseLock = 0;
    bossObj.atk = null;
    bossObj.lastAtk = '';
    bossObj.baseScale = LD.BOSS_SCALE;

    if (bossObj.rig && bossObj.rig.root) {
      bossObj.rig.root.scale.setScalar(0.15);
      bossObj.introScale = 0.15;
    }
    bossObj.g.position.y = 0;

    var auraCol = info.aura;
    var aura = new T.Mesh(
      new T.TorusGeometry(1.9, 0.1, 8, 40),
      new T.MeshBasicMaterial({ color: auraCol, transparent: true, opacity: 0.85, depthWrite: false })
    );
    aura.rotation.x = Math.PI / 2;
    aura.position.y = 0.08;
    bossObj.g.add(aura);
    bossObj.aura = aura;
    bossObj.auraCol = auraCol;

    var combatPU = ['freeze', 'fireball', 'energy', 'strength', 'blast'];
    try {
      LD.addPick(LD.pick(combatPU), LD.LANES[0], -6);
      LD.addPick(LD.pick(combatPU), LD.LANES[1], -10);
      LD.addPick(LD.pick(combatPU), LD.LANES[2], -14);
      LD.addPick(LD.pick(combatPU), LD.LANES[1], -18);
    } catch (e) { console.warn('boss combat picks failed', e); }

    try {
      LD.burst(0, 1.2, LD.BOSS_ARENA_Z, auraCol, 30, 12);
      LD.burst(0, 0.4, LD.BOSS_ARENA_Z, 0x111111, 16, 6);
      if (LD.shockwave) LD.shockwave(0, LD.BOSS_ARENA_Z, auraCol);
    } catch (e) {}
    try { if (LD.onBossWarning) LD.onBossWarning(v, info); } catch (e) {}
    try { if (LD.onBossIntro) LD.onBossIntro(v, info); } catch (e) {}
    try { if (LD.onBossTaunt) LD.onBossTaunt(LD.pick(info.taunts), info.name); } catch (e) {}
  };

  // Fire a glowing projectile toward a target X (usually a lane)
  // kind: 'energy' | 'fire' | 'rock'
  LD.throwBossShot = function (boss, targetX, y, kind, exact) {
    kind = kind || (boss.variant === 'weaver' || boss.variant === 'cinder' ? 'fire' : (boss.variant === 'stalker' || boss.variant === 'wraith' ? 'energy' : 'rock'));
    var g = new T.Group();
    var col = kind === 'fire' ? 0xff5a1f : (kind === 'energy' ? 0xb44dff : 0xff2a4a);
    if (boss.auraCol && kind === 'rock') col = boss.auraCol;
    var mat = LD.glow ? LD.glow(col, 2.8) : (M.bossEye || M.gate);
    var ball = cast(new T.Mesh(new T.SphereGeometry(kind === 'energy' ? 0.3 : 0.26, 14, 12), mat));
    g.add(ball);
    var flames = [];
    if (kind === 'fire') {
      // Layered animated flame trail
      for (var i = 0; i < 6; i++) {
        var fMat = LD.glow ? LD.glow(i % 2 ? 0xffd166 : 0xff5a1f, 2.0) : mat;
        var f = new T.Mesh(new T.ConeGeometry(0.12 - i * 0.01, 0.34 + i * 0.03, 6), fMat);
        var a = i * Math.PI * 2 / 6;
        f.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.12 + i * 0.05);
        f.rotation.x = Math.PI; g.add(f); flames.push(f);
      }
      var heat = new T.Mesh(
        new T.CircleGeometry(0.5, 14),
        new T.MeshBasicMaterial({ color: 0xff6a00, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide })
      );
      heat.rotation.x = Math.PI / 2; g.add(heat);
    } else if (kind === 'energy') {
      var ring = new T.Mesh(new T.TorusGeometry(0.4, 0.045, 6, 22), mat);
      var ring2 = new T.Mesh(new T.TorusGeometry(0.52, 0.03, 6, 22), LD.glow ? LD.glow(0xe0a0ff, 1.4) : mat);
      ring.rotation.x = Math.PI / 2; ring2.rotation.y = Math.PI / 2;
      g.add(ring, ring2);
      g.userData.spinRing = ring; g.userData.spinRing2 = ring2;
    } else {
      for (var j = 0; j < 4; j++) {
        var sp = new T.Mesh(spikeGeo, M.rim);
        var a2 = j * Math.PI / 2;
        sp.position.set(Math.cos(a2) * 0.22, Math.sin(a2) * 0.22, 0);
        sp.rotation.z = a2; g.add(sp);
      }
    }
    LD.outline(g, 0.04);
    var z0 = boss.g.position.z + 0.6;
    g.position.set(boss.g.position.x, (y || 1.2) + boss.g.position.y, z0);
    scene.add(g);
    LD.projectiles.push({
      g: g, w: kind === 'energy' ? 0.65 : 0.55, d: 0.55,
      y0: (y || 1.2) - 0.35, y1: (y || 1.2) + 0.35,
      vx: exact ? (targetX - boss.g.position.x) / Math.max(0.35, Math.abs(z0) / ((LD.getRun ? LD.getRun().speed : 18) + 7.2)) : (targetX - boss.g.position.x) * 0.45,
      vz: kind === 'energy' ? 7.0 : (kind === 'fire' ? 7.5 : 7.2),
      life: 4.5, bossShot: true, kind: kind, ty: y || 1.2, flames: flames, t: 0
    });
    LD.burst(boss.g.position.x, y || 1.2, z0, col, 8, 4);
    if (LD.sfx && LD.sfx.whoosh) LD.sfx.whoosh();
    boss.anim = 'laugh';
    boss.animT = 0;
  };

  LD.clearEntities = function () {
    LD.obstacles.forEach(function (o) { scene.remove(o.g); });
    LD.coins.forEach(function (c) { scene.remove(c.m); });
    LD.picks.forEach(function (p) { scene.remove(p.g); });
    if (LD.projectiles) LD.projectiles.forEach(function (p) { scene.remove(p.g); });
    LD.rewards.forEach(function (r) { scene.remove(r.g); }); LD.rewards.length = 0;
    LD.obstacles.length = 0; LD.coins.length = 0; LD.picks.length = 0;
    if (LD.projectiles) LD.projectiles.length = 0;
    LD.particles.forEach(function (p) { p.m.visible = false; p.life = 0; });
    LD.rings.forEach(function (r) { r.m.visible = false; r.t = 0; });
    LD.bossFight = false;
  };

  /* ---------- boss phases + attack library ----------
     Phase 1 (100-67% hp): blasts, twin-blasts
     Phase 2 (66-34%)    : + shockwave (JUMP), laser sweep (SLIDE), meteor rings (MOVE)
     Phase 3 (33-0%)     : + lane CHARGE, everything faster ("enraged") */
  function nearestLane(x) { var b = 1, bd = 99; for (var i = 0; i < 3; i++) { var dd = Math.abs(LD.LANES[i] - x); if (dd < bd) { bd = dd; b = i; } } return b; }
  var ELEM = {
    titan:   ['fire', 'fire', 'rock'],
    weaver:  ['fire', 'fire', 'fire'],
    stalker: ['energy', 'energy', 'energy'],
    jester:  ['energy', 'rock', 'fire'],
    scarab:  ['rock', 'rock', 'fire'],
    drone:   ['energy', 'energy', 'rock']
  };
  function elemOf(o) { var e = ELEM[o.variant] || ELEM.titan; return e[(Math.random() * e.length) | 0]; }
  var ATK_W = {
    titan:   { shot: 2, fan: 1, wave: 4, sweep: 1, rain: 1, charge: 4 },
    weaver:  { shot: 2, fan: 2, wave: 1, sweep: 1, rain: 3, charge: 2 },
    stalker: { shot: 3, fan: 3, wave: 1, sweep: 2, rain: 1, charge: 1 },
    jester:  { shot: 2, fan: 4, wave: 1, sweep: 2, rain: 1, charge: 2 },
    scarab:  { shot: 1, fan: 1, wave: 2, sweep: 1, rain: 3, charge: 3 },
    drone:   { shot: 3, fan: 2, wave: 1, sweep: 3, rain: 2, charge: 1 }
  };
  var ATK_PHASE = { shot: 1, fan: 1, wave: 2, sweep: 2, rain: 2, charge: 3 };
  LD.bossPickAttack = function (o) {
    var w = ATK_W[o.variant] || ATK_W.titan, ph = o.bossPhase || 1, pool = [], tot = 0, k;
    for (k in w) if (ATK_PHASE[k] <= ph && k !== o.lastAtk) { pool.push(k); tot += w[k]; }
    var r = Math.random() * tot;
    for (var i = 0; i < pool.length; i++) { r -= w[pool[i]]; if (r <= 0) return pool[i]; }
    return 'shot';
  };
  LD.bossStartAttack = function (o, kind, px) {
    var hint = { wave: 'SHOCKWAVE  -  JUMP!', sweep: 'LASER SWEEP  -  SLIDE!', rain: 'METEORS  -  LEAVE THE RINGS!', charge: 'CHARGE  -  CHANGE LANE!', fan: 'TWIN BLAST  -  FIND THE GAP!' };
    if (kind === 'shot' || kind === 'fan') { LD.bossFire(o, kind, px); }
    else if (kind === 'wave' || kind === 'sweep') { o.atk = { kind: kind, t: 1.0 }; o.anim = 'laugh'; o.animT = 0; LD.burst(o.g.position.x, 1.6 + o.g.position.y, o.g.position.z, o.auraCol, 12, 6); if (LD.sfx.whoosh) LD.sfx.whoosh(); }
    else if (kind === 'rain') { LD.bossFire(o, kind, px); }
    else if (kind === 'charge' && o.mv) {
      var ln = nearestLane(px); o.lane = ln; o.targetLane = ln; o.laneCD = 4;
      o.mv.st = 'ctele'; o.mv.t = 0; LD.bossStrip(o, true);
    }
    if (hint[kind] && LD.ui && LD.ui.toast) LD.ui.toast('⚠ ' + hint[kind], true);
    if (LD.onBossTaunt && Math.random() < 0.3) LD.onBossTaunt(LD.pick(o.taunts || ['Burn.']), o.bossName || 'BOSS');
  };
  LD.bossFire = function (o, kind, px) {
    var ph = o.bossPhase || 1;
    if (kind === 'shot') {
      var el = elemOf(o);
      LD.throwBossShot(o, px + (Math.random() - 0.5) * 0.4, 1.15, el, ph >= 2);
      if (LD.onBossAttack) LD.onBossAttack(o.variant, el);
    } else if (kind === 'fan') {       // two blasts, one lane is safe
      var safe = (Math.random() * 3) | 0, el2 = elemOf(o);
      for (var l = 0; l < 3; l++) if (l !== safe) LD.throwBossShot(o, LD.LANES[l], 1.15, el2, true);
    } else if (kind === 'wave' || kind === 'sweep') { LD.spawnBarrier(o, kind); }
    else if (kind === 'rain') {
      var safe1 = (Math.random() * 3) | 0, i;
      for (i = 0; i < 3; i++) if (i !== safe1) LD.spawnStrike(o, LD.LANES[i], 1.25);
      if (ph >= 3) {                  // second volley, different safe lane
        var safe2 = (safe1 + 1 + ((Math.random() * 2) | 0)) % 3;
        for (i = 0; i < 3; i++) if (i !== safe2) LD.spawnStrike(o, LD.LANES[i], 2.4);
      }
      o.anim = 'laugh'; o.animT = 0; if (LD.sfx.whoosh) LD.sfx.whoosh();
    }
  };
  LD.spawnBarrier = function (o, kind) {
    var col = o.auraCol || 0xff2a4a, mat = LD.glow ? LD.glow(col, 2.4) : new T.MeshBasicMaterial({ color: col });
    var wave = kind === 'wave', g = new T.Group(), i;
    g.add(cast(new T.Mesh(new T.BoxGeometry(7.4, wave ? 0.5 : 0.26, wave ? 0.9 : 0.5), mat)));
    if (wave) for (i = -3; i <= 3; i++) { var sp = new T.Mesh(new T.ConeGeometry(0.2, 0.6, 5), mat); sp.position.set(i, 0.5, 0); g.add(sp); }
    else [-1, 1].forEach(function (sd) { var e = new T.Mesh(new T.SphereGeometry(0.3, 10, 8), mat); e.position.set(sd * 3.7, 0, 0); g.add(e); });
    var y = wave ? 0.3 : 1.1, z0 = o.g.position.z + 0.6;
    g.position.set(0, y, z0); scene.add(g);
    LD.projectiles.push({ g: g, w: 7.4, d: wave ? 1.0 : 0.6, y0: wave ? 0 : 0.72, y1: wave ? 0.75 : 1.5, vx: 0, vz: 2, life: 4.5, bossShot: true, kind: kind, barrier: true, ty: y });
    LD.burst(0, y, z0, col, 14, 7); if (LD.sfx.boss) LD.sfx.boss();
    o.anim = 'laugh'; o.animT = 0;
  };
  LD.spawnStrike = function (o, x, warn) {
    var col = o.auraCol || 0xff2a4a, g = new T.Group();
    function bm(op, side) { return new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: side || T.FrontSide }); }
    var ring = new T.Mesh(new T.TorusGeometry(0.95, 0.07, 8, 32), bm(0.9)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    var disc = new T.Mesh(new T.CircleGeometry(0.95, 28), bm(0.2, T.DoubleSide)); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05; g.add(disc);
    var beam = new T.Mesh(new T.CylinderGeometry(0.8, 0.8, 7, 16, 1, true), bm(0.8, T.DoubleSide)); beam.position.y = 3.5; beam.visible = false; g.add(beam);
    g.position.set(x, 0, 0); scene.add(g);
    LD.projectiles.push({ g: g, w: 1.4, d: 0.8, y0: 0, y1: 3.6, vx: 0, vz: 0, life: warn + 0.4, bossShot: true, kind: 'strike', strike: true, warn: warn, ring: ring, disc: disc, beam: beam, col: col });
  };
  LD.bossStrip = function (o, on) {      // red lane marker for the charge, rides along with the boss
    if (on && !o.strip) {
      var m = new T.Mesh(new T.PlaneGeometry(1.9, Math.abs(LD.BOSS_ARENA_Z)), new T.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide }));
      m.rotation.x = -Math.PI / 2; o.g.add(m); o.strip = m;
    } else if (!on && o.strip) { o.g.remove(o.strip); o.strip = null; }
  };
  LD.bossEnterPhase = function (o, ph) {
    o.bossPhase = ph; o.rage = ph === 2 ? 1.3 : 1.7; o.phaseLock = 1.5; o.atk = null; o.throwCD = 1.4;
    var base = o.baseScale || LD.BOSS_SCALE;
    // Grow a bit each phase but stay relative to the spawn scale (important for multi-lane bosses)
    o.baseScale = base * (1 + (ph - 1) * 0.06);
    if (o.rig && o.rig.root) o.rig.root.scale.setScalar(o.baseScale);
    var pc = ph === 2 ? 0xffb347 : 0xff1a2a;
    if (o.aura) o.aura.material.color.setHex(pc);
    LD.bossStrip(o, false);
    if (o.mv) { o.mv.st = 'idle'; o.mv.t = 0; o.mv.wait = 2.5; }
    LD.shockwave(o.g.position.x, o.g.position.z, pc);
    LD.burst(o.g.position.x, 1.4, o.g.position.z, pc, 36, 14);
    if (LD.game) LD.game.shake = 1.0;
    if (LD.sfx.boss) LD.sfx.boss();
    if (LD.ui && LD.ui.toast) LD.ui.toast('⚠ PHASE ' + ph + '  -  ' + (o.bossName || 'BOSS') + (ph === 3 ? ' IS ENRAGED!' : ' POWERS UP!'), true);
    var cp = ['freeze', 'fireball', 'energy', 'strength', 'blast'];
    LD.addPick(LD.pick(cp), LD.LANES[LD.r3()], -9);          // help drops in for the next phase
  };
  LD.bossPhaseCheck = function (o) {
    var k = o.hp / (o.maxHp || 1), ph = k <= 0.34 ? 3 : (k <= 0.67 ? 2 : 1);
    if (ph > (o.bossPhase || 1)) LD.bossEnterPhase(o, ph);
  };

  /* ---------- boss movement: each boss moves in its own way ----------
     GRIM   (titan)   : heavy brute - stomps, then LEAPS at you and slams the ground.
     CINDER (weaver)  : floats in a figure-8, bobs like a flame, DIVES at you in a fiery swoop.
     WRAITH (stalker) : ghost - hovers high, flickers, glides side to side and FLIES at you.
     Only visuals move (x/y/z offsets). Hit-boxes for your shots/projectiles stay fair. */
  function ease(t) { return t * t * (3 - 2 * t); }
  var FLY = { weaver: 1, stalker: 1, scarab: 1, drone: 1 };
  LD.BOSS_FLY = FLY;
  LD.bossMotion = function (o, time, dt) {
    var m = o.mv || (o.mv = { st: 'idle', t: 0, wait: 2.0 + Math.random() * 1.5, zOff: 0, y: 0, lean: 0, roll: 0, dx: 0, spin: 0, from: null });
    var v = o.variant, rage = o.rage || 1, H = -(LD.BOSS_ARENA_Z || -16);
    var air = { stalker: 1.9, weaver: 1.3, scarab: 1.5, drone: 2.1 }[v] || 0;
    // Lane-locked bosses charge a bit closer so the dive feels threatening in their lane
    var swoopZ = o.laneLocked
      ? ((v === 'titan' || v === 'jester') ? H * 0.55 : H * 0.72)
      : ((v === 'titan' || v === 'jester') ? H * 0.42 : H * 0.62);
    var K = Math.min(1, dt * 6);
    m.t += dt;
    if (o.frozen > 0) { LD.bossStrip(o, false); m.st = 'idle'; m.spin = 0; m.zOff += -m.zOff * Math.min(1, dt * 3); m.lean *= 0.9; m.roll *= 0.9; m.dx *= 0.9; m.y += (air * 0.5 - m.y) * Math.min(1, dt * 3); return m; }
    if (o.phaseLock > 0 && m.st !== 'idle') { LD.bossStrip(o, false); m.st = 'idle'; m.t = 0; m.spin = 0; }
    var idleLike = (m.st === 'idle' || m.st === 'retreat');

    if (m.st === 'idle') {
      if (!(o.phaseLock > 0) && !o.atk) m.wait -= dt;
      if (m.wait <= 0 && o.phase === 'arena') {
        m.st = 'windup'; m.t = 0;
        if (LD.sfx && LD.sfx.whoosh) LD.sfx.whoosh();
        LD.burst(o.g.position.x, 0.6 + air, o.g.position.z, o.auraCol || 0xff2a4a, 10, 5);
        // Telegraph which lane is about to charge
        if (o.laneLocked && LD.bossStrip) LD.bossStrip(o, true);
      }
    } else if (m.st === 'windup') {                    // coil back, telegraph
      var wu = Math.min(1, m.t / 0.55);
      m.zOff = -1.8 * ease(wu); m.lean = -0.3 * wu; m.y = (v === 'titan' ? -0.15 : (air ? air + 0.3 : 0)) * wu + (1 - wu) * m.y;
      if (m.t >= 0.55) { m.st = 'swoop'; m.t = 0; }
    } else if (m.st === 'swoop') {                     // leap / dive / dash at the player
      var dur = (v === 'titan') ? 0.95 : 0.75, k = Math.min(1, m.t / dur);
      m.zOff = -1.8 + (swoopZ + 1.8) * ease(k);
      if (v === 'titan') m.y = Math.sin(k * Math.PI) * 3.6;
      else if (v === 'jester') { m.y = Math.sin(k * Math.PI) * 2.8; m.spin = k * Math.PI * 4; }
      else if (v === 'drone') m.y = air * (1 - 0.5 * k);
      else m.y = Math.max(0.2, air * (1 - k) + Math.sin(k * Math.PI) * 0.5);
      if (v === 'scarab') m.dx = Math.sin(k * 14) * 1.3;
      m.lean = 0.55 * k; m.roll = (v === 'stalker' ? Math.sin(k * 6.28) * 0.6 : 0);
      if (k >= 1) {
        m.st = 'hold'; m.t = 0; m.spin = 0;
        if (v === 'titan' || v === 'jester') {
          LD.shockwave(o.g.position.x, o.g.position.z, o.auraCol || 0xff2a4a);
          LD.burst(o.g.position.x, 0.2, o.g.position.z, 0xd8d0c0, 20, 9);
          if (LD.game) LD.game.shake = 0.6;
        } else LD.burst(o.g.position.x, 1.0, o.g.position.z, o.auraCol || 0xff6a00, 16, 8);
      }
    } else if (m.st === 'hold') {                      // glare at you
      if (m.t >= 0.45) { m.st = 'retreat'; m.t = 0; m.from = m.zOff; }
    } else if (m.st === 'ctele') {                     // CHARGE telegraph: lane is locked and glowing red
      m.zOff += (-2.2 - m.zOff) * Math.min(1, dt * 4); m.lean = -0.3; m.y += ((v === 'titan' || v === 'jester' ? -0.05 : 0.5) - m.y) * K;
      if (o.strip) o.strip.material.opacity = 0.25 + (Math.sin(m.t * 22) * 0.5 + 0.5) * 0.4;
      if (m.t >= 1.1 / Math.min(1.3, rage)) { m.st = 'rush'; m.t = 0; if (LD.sfx.boss) LD.sfx.boss(); }
    } else if (m.st === 'rush') {                      // full-speed run down the locked lane
      var rk = Math.min(1, m.t / 0.42);
      m.zOff = -2.2 + (H - 0.2 + 2.2) * rk * rk; m.lean = 0.6 * rk; m.y += ((v === 'titan' || v === 'jester' ? 0 : 0.5) - m.y) * Math.min(1, dt * 10);
      if (o.strip) o.strip.material.opacity = 0.65;
      if (rk >= 1) {
        m.st = 'crash'; m.t = 0; LD.bossStrip(o, false);
        LD.shockwave(o.g.position.x, o.g.position.z, o.auraCol || 0xff2a4a);
        LD.burst(o.g.position.x, 0.4, o.g.position.z, o.auraCol || 0xff2a4a, 22, 10);
        if (LD.game) LD.game.shake = 0.7;
      }
    } else if (m.st === 'crash') {
      if (m.t >= 0.35) { m.st = 'retreat'; m.t = 0; m.from = m.zOff; }
    } else if (m.st === 'retreat') {                   // drift back to the arena
      var rtk = Math.min(1, m.t / 1.2), e = ease(rtk);
      m.zOff = (m.from != null ? m.from : swoopZ) * (1 - e); m.lean *= 0.94; m.roll *= 0.9;
      if (rtk >= 1) {
        m.st = 'idle'; m.t = 0; m.zOff = 0; m.from = null;
        // Lane-locked: longer staggered recovery so the three lanes take turns diving
        var baseWait = o.laneLocked ? (2.8 + (o.lane || 0) * 0.55 + Math.random() * 1.4) : (2.6 + Math.random() * 2.2);
        m.wait = baseWait / rage;
        if (o.laneLocked && LD.bossStrip) LD.bossStrip(o, false);
      }
    }
    if (!idleLike) m.dx *= (v === 'scarab' && m.st === 'swoop' ? 1 : (1 - Math.min(1, dt * 3)));

    // ---- always-on movement layered on top (this is what keeps them alive) ----
    if (idleLike) {
      var T2 = time * (0.9 + 0.25 * rage), zo = 0;
      if (v === 'weaver') {            // CINDER: figure-8 float, flame bob
        m.dx = Math.sin(T2 * 1.3) * 1.0; zo = Math.sin(T2 * 2.6) * 1.1;
        m.y += (air + Math.sin(T2 * 2.4) * 0.45 + Math.sin(T2 * 5) * 0.1 - m.y) * K;
        m.roll = Math.sin(T2 * 1.3) * 0.22; m.lean = 0.15 + Math.cos(T2 * 2.4) * 0.08;
      } else if (v === 'stalker') {    // WRAITH: glides high, drifts, ghostly sway
        m.dx = Math.sin(T2 * 0.9) * 0.9; zo = Math.sin(T2 * 0.8) * 1.8;
        m.y += (air + Math.sin(T2 * 1.7) * 0.55 - m.y) * K;
        m.roll = Math.cos(T2 * 0.9) * 0.3; m.lean = 0.22 + Math.sin(T2 * 1.7) * 0.1;
      } else if (v === 'scarab') {     // KHEPRI: buzzing, darts side to side
        m.dx = Math.sin(T2 * 2.2) * 1.4; zo = Math.sin(T2 * 1.4) * 1.4;
        m.y += (air + Math.sin(T2 * 2.4) * 0.35 + Math.sin(time * 19) * 0.06 - m.y) * K;
        m.roll = Math.cos(T2 * 2.2) * 0.35; m.lean = 0.2;
      } else if (v === 'drone') {      // OMEGA: steady hover, scanning left and right
        m.dx = Math.sin(T2 * 0.8) * 1.2; zo = Math.sin(T2 * 0.55) * 1.0;
        m.y += (air + Math.sin(T2 * 1.5) * 0.25 - m.y) * K;
        m.roll = Math.cos(T2 * 0.8) * 0.18; m.lean = 0.1;
      } else if (v === 'jester') {     // JINX: pogo hops, zig-zag
        var ph = time * 4.6;
        m.dx = Math.sin(T2 * 2.0) * 1.4; zo = Math.sin(T2 * 1.2) * 1.4;
        m.y = Math.abs(Math.sin(ph)) * 1.15;
        m.roll = Math.sin(ph * 0.5) * 0.18; m.lean = 0.1;
      } else {                         // GRIM: heavy stalking walk forward and back
        var st = Math.sin(time * 3.0);
        m.dx = Math.sin(T2 * 0.7) * 0.5; zo = Math.sin(T2 * 0.6) * 2.0;
        m.y += (Math.abs(st) * 0.15 - m.y) * Math.min(1, dt * 12);
        m.roll = st * 0.06; m.lean = 0.08;
        if ((time * 3.0 / Math.PI | 0) !== ((time - dt) * 3.0 / Math.PI | 0)) {
          LD.burst(o.g.position.x + (Math.random() - 0.5), 0.1, o.g.position.z, 0x8a7a6a, 3, 3);
          if (LD.game && Math.abs(o.g.position.z - LD.BOSS_ARENA_Z) < 3) LD.game.shake = Math.max(LD.game.shake || 0, 0.12);
        }
      }
      if (m.st === 'idle') m.zOff += (zo - m.zOff) * Math.min(1, dt * 2.5);
    }
    // Lane-locked: clamp lateral motion so dives stay in-lane (position code also uses tiny sway)
    if (o.laneLocked) m.dx = Math.max(-0.16, Math.min(0.16, m.dx * 0.2));
    if (o.strip) { o.strip.position.set(0, 0.04 - o.g.position.y, -LD.BOSS_ARENA_Z / 2 - m.zOff); }
    return m;
  };

    LD.moveEntities = function (d, dt, time, px, pull) {
    var i, o, c, p;
    for (i = LD.obstacles.length - 1; i >= 0; i--) {
      o = LD.obstacles[i];
      if (o.boss) {
        // Arena boss: locked far down the lane, feet on the ground, no chase.
        var holdZ = LD.BOSS_ARENA_Z || -22;
        o.phaseT = (o.phaseT || 0) + dt;
        var mv = (o.phase === 'intro') ? null : LD.bossMotion(o, time, dt);
        o.g.position.z = holdZ + (mv ? mv.zOff : 0);
        o.g.position.y = mv ? mv.y : 0;

        // Intro: grow + aura surge (cap at each boss's own baseScale so multi-lane fits)
        if (o.phase === 'intro') {
          var targetSc = (o.baseScale || LD.BOSS_SCALE) * 1.02;
          o.introScale = Math.min(targetSc, (o.introScale || 0.12) + dt * 1.5);
          if (o.rig && o.rig.root) o.rig.root.scale.setScalar(o.introScale);
          if (o.aura) {
            o.aura.scale.setScalar(0.55 + o.introScale * 0.55);
            o.aura.material.opacity = 0.5 + Math.sin(time * 14) * 0.35;
          }
          // intimidation particles
          if ((o.phaseT * 10 | 0) !== ((o.phaseT - dt) * 10 | 0)) {
            LD.burst(o.g.position.x, 0.3 + Math.random(), holdZ, o.auraCol || 0xff2a4a, 3, 4);
          }
          if (o.phaseT >= 1.6) {
            o.phase = 'arena';
            o.phaseT = 0;
            if (o.rig && o.rig.root) o.rig.root.scale.setScalar(o.baseScale || LD.BOSS_SCALE);
            if (LD.onBossChase) LD.onBossChase(o.variant);
          }
        } else {
          // Lane change (still grounded, far away) — skipped when laneLocked (one-boss-per-lane mode)
          o.laneCD = (o.laneCD || 0) - dt;
          if (!o.laneLocked && o.frozen <= 0 && o.laneCD <= 0) {
            o.laneCD = (1.0 + Math.random() * 1.4) / (o.rage || 1);
            var nl = (o.lane + (Math.random() < 0.5 ? 1 : 2)) % 3;
            o.targetLane = nl;
            o.lane = nl;
            o.anim = 'lane';
            o.animT = 0;
            if (LD.onBossTaunt && Math.random() < 0.4) {
              LD.onBossTaunt(LD.pick(o.taunts || ['You cannot hide.']), o.bossName || 'BOSS');
            }
          }
          var laneX = LD.LANES[o.targetLane != null ? o.targetLane : 1];
          o.baseXs = (o.baseXs == null ? o.g.position.x : o.baseXs);
          // Lane-locked bosses only get a tiny idle sway so they feel alive without leaving their lane
          var sway = o.laneLocked ? (Math.sin((time || 0) * 1.8 + (o.lane || 0)) * 0.12) : (mv ? mv.dx : 0);
          o.baseXs += (laneX - o.baseXs) * (1 - Math.exp(-5.5 * dt));
          o.g.position.x = o.baseXs + sway;

          // Anim state timer
          if (o.anim && o.anim !== 'idle') {
            o.animT = (o.animT || 0) + dt;
            if (o.animT > 0.7) { o.anim = 'idle'; o.animT = 0; }
          }

          if (o.frozen > 0) {
            o.frozen -= dt;
            if (o.rig) {
              o.rig.root.visible = true; o.rig.root.rotation.x = 0; o.rig.root.rotation.z = 0;
              o.rig.root.rotation.y = Math.PI + Math.sin(time * 18) * 0.06;
              if (o.rig.tick) o.rig.tick(time, 'idle');
            }
            if (o.aura) o.aura.material.opacity = 0.9;
          } else if (o.rig) {
            var r = o.rig;
            var b = Math.sin(time * 2.4);
            var fly = FLY[o.variant] === 1;
            var sw = mv ? mv.st : 'idle';
            var rg = o.rage || 1;
            var atk = (sw === 'swoop' || sw === 'hold' || sw === 'rush' || sw === 'crash');
            var coil = (sw === 'windup' || sw === 'ctele');
            var spd = (o.variant === 'jester' ? 7.5 : 5.4) * (0.85 + 0.15 * rg);
            var cy = Math.sin(time * spd), cx = Math.cos(time * spd);
            var calm = (sw === 'hold' || sw === 'crash') ? 0.3 : 1;
            var aloft = mv && mv.y > 0.6 && !fly;
            r.root.position.y = 0;
            if (fly) {                                       // legs stream behind and flutter
              var fa = atk ? -1.0 : -0.5, fw = Math.sin(time * 9);
              r.legL.hip.rotation.x = fa + fw * 0.25; r.legR.hip.rotation.x = fa * 0.8 - fw * 0.25;
              r.legL.knee.rotation.x = -0.45 - fw * 0.35; r.legR.knee.rotation.x = -0.45 + fw * 0.35;
            } else if (aloft || coil) {                      // leaping: legs tucked / coiled
              r.legL.hip.rotation.x = coil ? 0.5 : 0.9; r.legR.hip.rotation.x = coil ? 0.3 : 0.5;
              r.legL.knee.rotation.x = coil ? -1.2 : -1.3; r.legR.knee.rotation.x = coil ? -1.0 : -0.9;
            } else {                                         // heavy run cycle
              r.legL.hip.rotation.x = cy * 0.85 * calm; r.legR.hip.rotation.x = -cy * 0.85 * calm;
              r.legL.knee.rotation.x = -(0.15 + Math.max(0, cx) * 1.25 * calm); r.legR.knee.rotation.x = -(0.15 + Math.max(0, -cx) * 1.25 * calm);
              r.root.position.y = Math.abs(cy) * 0.11 * calm;
            }
            if (atk) {                                       // claws forward
              r.armL.sh.rotation.x = -1.7 + b * 0.05; r.armR.sh.rotation.x = -1.7 - b * 0.05;
              r.armL.el.rotation.x = 0.2; r.armR.el.rotation.x = 0.2;
              if ((o.variant === 'titan' || o.variant === 'jester') && sw === 'hold') { r.armL.sh.rotation.x = -2.8; r.armR.sh.rotation.x = -2.8; }
            } else if (coil) {
              r.armL.sh.rotation.x = 0.7; r.armR.sh.rotation.x = 0.7; r.armL.el.rotation.x = 1.1; r.armR.el.rotation.x = 1.1;
            } else if (fly) {
              r.armL.sh.rotation.x = -0.7 + Math.sin(time * 4.4) * 0.3; r.armR.sh.rotation.x = -0.7 - Math.sin(time * 4.4) * 0.3;
              r.armL.el.rotation.x = 0.5; r.armR.el.rotation.x = 0.5;
            } else {                                         // pump the arms with the stride
              r.armL.sh.rotation.x = -0.45 - cy * 0.9; r.armR.sh.rotation.x = -0.45 + cy * 0.9;
              r.armL.el.rotation.x = 0.9; r.armR.el.rotation.x = 0.9;
            }
            // look at the player, twist the body toward them
            var look = Math.max(-0.7, Math.min(0.7, (px - o.g.position.x) * 0.14));
            r.chest.rotation.set(0.05 + (fly ? 0.1 : 0), look * 0.45 + b * 0.06, 0);
            r.head.rotation.set(0.05, look + Math.sin(time * 1.3) * 0.12, 0);
            // flight / lunge posture; roll also follows how fast the boss slides sideways
            var vxl = o.pxPrev == null ? 0 : (o.g.position.x - o.pxPrev) / Math.max(dt, 0.001); o.pxPrev = o.g.position.x;
            r.root.rotation.x = mv ? -mv.lean : 0;
            r.root.rotation.z = (mv ? mv.roll + mv.spin : 0) + Math.max(-0.45, Math.min(0.45, -vxl * 0.05));
            if (r.wings) LD.flapBossWings(r, time, atk ? 0.35 : 0.75, (atk ? 16 : 10) * (0.85 + 0.15 * rg));
            if (o.variant === 'stalker') r.root.visible = !(Math.sin(time * 37) > 0.93 && sw === 'idle');
            // Laugh when shooting / lane hop
            if (o.anim === 'laugh') {
              r.head.rotation.x = -0.25 + Math.sin(o.animT * 20) * 0.12;
              r.chest.rotation.x = -0.15 + Math.sin(o.animT * 18) * 0.08;
              r.armL.sh.rotation.x = -2.1;
              r.armR.sh.rotation.x = -2.3;
              r.root.position.y = Math.abs(Math.sin(o.animT * 16)) * 0.04;
            } else if (o.anim === 'lane') {
              r.chest.rotation.z = Math.sin(o.animT * 10) * 0.2;
              r.head.rotation.y = Math.sin(o.animT * 8) * 0.4;
              r.armL.sh.rotation.x = -1.0;
              r.armR.sh.rotation.x = -1.0;
            }
            if (r.tick) r.tick(time, o.anim || 'idle');
          }
          if (o.aura) {
            var pulse = 1 + Math.sin(time * 5) * 0.12 + (o.mv && o.mv.st === 'ctele' ? 0.25 : 0);
            o.aura.scale.setScalar(pulse);
            o.aura.material.opacity = 0.55 + Math.sin(time * 7) * 0.25;
            o.aura.rotation.z += dt * 0.8;
            o.aura.position.y = 0.08 - o.g.position.y;          // ring stays on the floor under a flying boss
            o.aura.scale.multiplyScalar(1 / (1 + o.g.position.y * 0.12));   // gets smaller the higher it is, like a shadow
          }
          if ((time * 2 | 0) !== ((time - dt) * 2 | 0) && Math.random() < 0.3) {
            LD.burst(o.g.position.x, 0.2, holdZ, o.auraCol || 0xff2a4a, 2, 2.5);
          }
          // Attacks (phase-aware): shot, fan, wave, sweep, rain, charge
          if (o.phaseLock > 0) { o.phaseLock -= dt; o.anim = 'laugh'; o.animT = 0; o.atk = null; }
          o.throwCD = (o.throwCD || 0) - dt;
          if (o.atk && o.frozen <= 0) {
            o.atk.t -= dt;
            if (o.atk.t <= 0) { var ak0 = o.atk.kind; o.atk = null; LD.bossFire(o, ak0, px); }
          }
          var calm = !o.mv || o.mv.st === 'idle' || o.mv.st === 'retreat';
          if (o.frozen <= 0 && o.throwCD <= 0 && o.phase === 'arena' && calm && !o.atk && !(o.phaseLock > 0)) {
            var ak = LD.bossPickAttack(o);
            o.lastAtk = ak;
            o.throwCD = (1.9 + Math.random() * 0.45) / (o.rage || 1) + (ak === 'rain' ? 1.2 : 0);
            LD.bossStartAttack(o, ak, px);
          }
        }
      } else {
        o.g.position.z += d;
      }
      if (o.dyn) { o.g.position.x = Math.sin(time * 1.9 + o.ph) * 2.3; o.blade.rotation.z += dt * 9; }
      // Boss is held at arena Z — never auto-despawn by z > 8
      if (!o.boss && o.g.position.z > 8) { scene.remove(o.g); LD.obstacles.splice(i, 1); }
    }

    // Projectiles (boss throws) — slow travel
    if (LD.projectiles) {
      for (i = LD.projectiles.length - 1; i >= 0; i--) {
        p = LD.projectiles[i];
        p.life -= dt;
        if (p.strike) {                       // meteor ring: telegraph, then a column of light
          if (p.warn > 0) {
            p.warn -= dt;
            p.ring.scale.setScalar(1 + Math.max(0, p.warn) * 0.35 + Math.sin(time * 24) * 0.05);
            p.disc.material.opacity = 0.18 + (Math.sin(time * 18) * 0.5 + 0.5) * 0.25;
            if (p.warn <= 0) {
              p.beam.visible = true; p.ring.scale.setScalar(1.2);
              LD.burst(p.g.position.x, 0.5, 0, p.col, 14, 8); if (LD.game) LD.game.shake = Math.max(LD.game.shake || 0, 0.3);
              if (LD.sfx.smash) LD.sfx.smash();
            }
          } else { p.beam.material.opacity = Math.max(0, p.life / 0.4) * 0.8; p.disc.material.opacity = 0.5; }
          if (p.life <= 0) { scene.remove(p.g); LD.projectiles.splice(i, 1); }
          continue;
        }
        p.g.position.x += p.vx * dt;
        p.g.position.z += d + p.vz * dt;
        if (p.ty != null) p.g.position.y += (p.ty - p.g.position.y) * Math.min(1, dt * 2.5);
        p.t = (p.t || 0) + dt;
        if (!p.barrier) { p.g.rotation.x += dt * 4; p.g.rotation.y += dt * 3; }
        if (p.g.userData && p.g.userData.spinRing) p.g.userData.spinRing.rotation.z += dt * 10;
        if (p.g.userData && p.g.userData.spinRing2) p.g.userData.spinRing2.rotation.x += dt * 8;
        // Flicker flame cones on fire projectiles
        if (p.flames && p.flames.length) {
          for (var fi = 0; fi < p.flames.length; fi++) {
            var fl = p.flames[fi];
            var pulse = 0.7 + Math.sin(p.t * 20 + fi * 1.5) * 0.4;
            fl.scale.set(pulse, 0.65 + Math.sin(p.t * 16 + fi) * 0.45, pulse);
          }
        }
        if (p.life <= 0 || p.g.position.z > 10) {
          if (p.g.position.z > 10 && LD.missions) LD.missions.event('dodge', 1);
          scene.remove(p.g);
          LD.projectiles.splice(i, 1);
        }
      }
    }

    for (i = LD.coins.length - 1; i >= 0; i--) {
      c = LD.coins[i]; c.m.position.z += d; c.m.rotation.y += dt * 4;
      if (pull && c.m.position.z > -18 && c.m.position.z < 1) {
        c.m.position.x += (px - c.m.position.x) * Math.min(1, dt * 7);
        c.m.position.y += (0.7 - c.m.position.y) * Math.min(1, dt * 5);
      }
      if (c.m.position.z > 8) { scene.remove(c.m); LD.coins.splice(i, 1); }
    }
    for (i = LD.rewards.length - 1; i >= 0; i--) {
      c = LD.rewards[i]; c.g.position.z += d;
      if (c.kind === 'heart') { c.g.rotation.y += dt * 2.5; c.g.position.y = 1.1 + Math.sin(time * 4 + i) * 0.15; c.g.scale.setScalar(1 + Math.sin(time * 6 + i) * 0.08); }
      if (c.kind === 'marker' && c.g.position.z > -5) c.g.visible = false;     // don't block the view once you reach it
      if (c.g.position.z > 8) { scene.remove(c.g); LD.rewards.splice(i, 1); }
    }
    for (i = LD.picks.length - 1; i >= 0; i--) {
      p = LD.picks[i]; p.g.position.z += d;
      var bob = 1.05 + Math.sin(time * 3.6 + i) * 0.14;
      p.g.position.y = bob;
      if (p.ring) { p.ring.rotation.z += dt * 1.8; p.ring.rotation.y += dt * 0.6; }
      if (p.ring2) { p.ring2.rotation.z -= dt * 2.4; p.ring2.rotation.x = Math.PI / 2.6 + Math.sin(time * 2 + i) * 0.15; }
      if (p.crystal) { p.crystal.rotation.y += dt * 1.5; p.crystal.rotation.x = Math.sin(time * 2.2 + i) * 0.12; }
      if (p.shards) { p.shards.rotation.y += dt * 2.8; }
      if (p.shell) { p.shell.scale.setScalar(1.3 + Math.sin(time * 5 + i) * 0.08); }
      if (p.g.position.z > 8) { scene.remove(p.g); LD.picks.splice(i, 1); }
    }
  };

  LD.hitObstacle = function (o, px, py, sliding) {
    var ph = sliding ? 0.58 : LD.PLAYER_H;
    return Math.abs(o.g.position.z) < o.d / 2 + 0.35 && Math.abs(px - o.g.position.x) < o.w / 2 + 0.3 && py + ph > o.y0 && py < o.y1;
  };

  /* ---------- particles and shockwave rings ---------- */
  LD.particles = []; LD.rings = [];
  var pGeo = new T.BoxGeometry(0.16, 0.16, 0.16), colCache = {};
  function pc(h) { return colCache[h] || (colCache[h] = LD.col(h)); }
  for (var n = 0; n < 90; n++) {
    var pm = new T.Mesh(pGeo, new T.MeshBasicMaterial({ color: 0xffffff }));
    pm.visible = false; scene.add(pm);
    LD.particles.push({ m: pm, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  var pi = 0;
  LD.burst = function (x, y, z, color, count, spd) {
    for (var i = 0; i < count; i++) {
      var p = LD.particles[pi]; pi = (pi + 1) % LD.particles.length;
      p.m.position.set(x, y, z); p.m.material.color.copy(pc(color)); p.m.visible = true; p.m.scale.setScalar(1);
      p.vx = (Math.random() - 0.5) * spd; p.vy = Math.random() * spd * 0.8; p.vz = (Math.random() - 0.5) * spd;
      p.life = 0.5 + Math.random() * 0.4;
    }
  };
  var ringGeo2 = new T.TorusGeometry(1, 0.07, 8, 48);
  for (var q = 0; q < 3; q++) {
    var rm = new T.Mesh(ringGeo2, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
    rm.rotation.x = Math.PI / 2; rm.visible = false; scene.add(rm);
    LD.rings.push({ m: rm, t: 0 });
  }
  var ri = 0;
  LD.shockwave = function (x, z, color) {
    var r = LD.rings[ri]; ri = (ri + 1) % LD.rings.length;
    r.m.position.set(x, 0.3, z); r.m.material.color.copy(pc(color)); r.m.visible = true; r.t = 0.001;
  };
  LD.tickParticles = function (dt, scroll) {
    var i, p;
    for (i = 0; i < LD.particles.length; i++) {
      p = LD.particles[i]; if (p.life <= 0) continue;
      p.life -= dt; p.vy -= 12 * dt;
      p.m.position.x += p.vx * dt; p.m.position.y = Math.max(0.05, p.m.position.y + p.vy * dt); p.m.position.z += p.vz * dt + scroll;
      p.m.scale.setScalar(Math.max(0.05, p.life * 1.6));
      if (p.life <= 0) p.m.visible = false;
    }
    for (i = 0; i < LD.rings.length; i++) {
      p = LD.rings[i]; if (p.t <= 0) continue;
      p.t += dt * 1.6; var s = 1 + p.t * 46;
      p.m.scale.set(s, s, s); p.m.material.opacity = Math.max(0, 0.85 - p.t);
      if (p.t >= 0.85) { p.t = 0; p.m.visible = false; }
    }
  };
})();
