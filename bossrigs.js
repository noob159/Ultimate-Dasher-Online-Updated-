(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, G = LD.rg, at = G.at, pv = G.pv, ell = G.ell, sph = G.sph, cone = G.cone, box = G.box, cyl = G.cyl, rot = G.rot;
  var glow = G.glow, F = G.flat, T0 = G.toon, HALF = Math.PI / 2;

  /* Wings: pivots on the back of the chest. o = { n feathers, len, mat, mat2, wide, y }.
     LD.flapBossWings(rig, time, amount, speed) flaps them. */
  LD.addBossWings = function (r, o) {
    r.wings = [];
    [-1, 1].forEach(function (s) {
      var piv = pv(s * 0.14, o.y == null ? 0.36 : o.y, 0.12), i;
      for (i = 0; i < o.n; i++) {
        var len = o.len * (1 - i * 0.12), a = (i - (o.n - 1) / 2) * 0.3;
        var f = cone(0.17 * (o.wide || 1), len, i % 2 ? (o.mat2 || o.mat) : o.mat, 6); f.scale.z = 0.28;
        f.rotation.z = -s * (HALF - a);
        f.position.set(s * Math.cos(a) * len / 2, Math.sin(a) * len / 2, 0);
        piv.add(f);
      }
      piv.rotation.y = -s * 0.1;
      r.chest.add(piv); r.wings.push({ p: piv, s: s });
    });
  };
  LD.flapBossWings = function (r, t, amt, spd) {
    if (!r.wings) return;
    var f = Math.sin(t * spd) * amt;
    r.wings.forEach(function (w) { w.p.rotation.z = w.s * (0.45 + f); });
  };

  LD.extraBossRig = function (variant) {
    var r, i;
    if (variant === 'jester') {
      // JINX - candy jester. Floppy two-horn hat with bells, huge grin, ruff collar.
      r = LD.buildRig({ skin: 0xfff0e0, head: 0xfff0e0, suit: 0xff3fa8, limb: 0x25f4ee, pants: 0x7a2bff, boot: 0xffd166, hands: 0xffffff, bulk: 1.05 });
      var gold = glow(0xffd166, 2.2), hats = [];
      [-1, 1].forEach(function (s) {
        r.head.add(at(ell(0.1, 0.13, 0.03, F(0xffffff)), s * 0.15, 0.42, -0.37));
        r.head.add(at(sph(0.05, F(0x2a0a3a), 8, 6), s * 0.15, 0.42, -0.39));
        var hat = pv(s * 0.2, 0.7, 0);
        hat.add(at(cone(0.17, 0.7, T0(s < 0 ? 0xff3fa8 : 0x25f4ee), 6), 0, 0.35, 0));
        hat.add(at(sph(0.1, gold, 8, 6), 0, 0.74, 0));
        r.head.add(hat); hats.push({ p: hat, s: s });
      });
      r.head.add(at(box(0.36, 0.08, 0.04, F(0x2a0a3a)), 0, 0.2, -0.4));
      r.head.add(at(box(0.3, 0.04, 0.05, F(0xffffff)), 0, 0.2, -0.41));
      r.chest.add(at(ell(0.36, 0.1, 0.34, T0(0xffffff)), 0, 0.46, 0));
      r.torso.add(at(rot(box(0.2, 0.2, 0.04, T0(0x25f4ee)), 0, 0, Math.PI / 4), 0, 0.05, -0.23));
      r.bossParts = { hats: hats };
      r.tick = function (t) { hats.forEach(function (h, i) { h.p.rotation.z = h.s * (0.85 + Math.sin(t * 7 + i) * 0.4); h.p.rotation.x = Math.sin(t * 5 + i) * 0.2; }); };
    } else if (variant === 'scarab') {
      // KHEPRI - sand scarab. Buzzing insect wings, elytra shell, mandibles, antennae, stinger tail.
      r = LD.buildRig({ skin: 0x14403c, head: 0x0e302e, suit: 0x1b5a52, limb: 0x14403c, pants: 0x0e302e, boot: 0xffc24a, hands: 0xffc24a, bulk: 1.2 });
      var amber = glow(0xffb02e, 2.6), ants = [];
      [[-0.16, 0.42], [0.16, 0.42], [0, 0.5], [-0.22, 0.3], [0.22, 0.3]].forEach(function (p) { r.head.add(at(sph(0.06, amber, 8, 6), p[0], p[1], -0.38)); });
      [-1, 1].forEach(function (s) {
        r.head.add(at(rot(cone(0.06, 0.34, T0(0xffc24a), 5), -1.1, 0, s * 0.35), s * 0.1, 0.1, -0.42));    // mandibles
        var an = pv(s * 0.12, 0.74, -0.05);
        an.add(at(cone(0.025, 0.6, T0(0xffc24a), 4), 0, 0.3, 0), at(sph(0.05, amber, 6, 5), 0, 0.62, 0));
        r.head.add(an); ants.push({ p: an, s: s });
        r.chest.add(at(rot(ell(0.27, 0.42, 0.1, T0(0x1b6a5e)), 0, 0, s * 0.22), s * 0.2, 0.22, 0.27));   // elytra shell halves
        r.chest.add(at(rot(box(0.05, 0.6, 0.03, T0(0xffc24a)), 0, 0, s * 0.22), s * 0.2, 0.22, 0.37));
      });
      r.torso.add(at(sph(0.1, amber, 8, 6), 0, 0.08, -0.24));
      var tail = pv(0, -0.15, 0.18);
      tail.add(at(ell(0.12, 0.12, 0.2, T0(0x1b5a52)), 0, 0, 0.18), at(ell(0.1, 0.1, 0.16, T0(0x1b5a52)), 0, 0.12, 0.38), at(ell(0.08, 0.08, 0.14, T0(0x1b5a52)), 0, 0.3, 0.5));
      tail.add(at(rot(cone(0.07, 0.3, amber, 5), -HALF * 0.4, 0, 0), 0, 0.5, 0.52));
      r.back.add(tail);
      LD.addBossWings(r, { n: 4, len: 1.45, mat: glow(0xffe08a, 1.1), mat2: glow(0xffb02e, 1.4), wide: 1.5, y: 0.4 });
      r.tick = function (t) {
        ants.forEach(function (a, i) { a.p.rotation.z = a.s * (0.35 + Math.sin(t * 6 + i) * 0.2); a.p.rotation.x = Math.sin(t * 4.5 + i) * 0.2; });
        tail.rotation.x = -0.5 + Math.sin(t * 5) * 0.25; tail.rotation.y = Math.sin(t * 3) * 0.3;
      };
    } else {
      // OMEGA - hover-drone mech. Spinning rotors, orbit ring, visor, thrusters.
      r = LD.buildRig({ skin: 0x8b96ad, head: 0x6c7790, suit: 0x39425a, limb: 0x56607a, pants: 0x2b3248, boot: 0xb44dff, hands: 0xb44dff, bulk: 1.15 });
      var neon = glow(0xb44dff, 2.6);
      r.head.add(at(box(0.5, 0.13, 0.08, neon), 0, 0.38, -0.37));
      r.head.add(at(cyl(0.015, 0.015, 0.4, T0(0x39425a), 5), 0.2, 0.9, 0), at(sph(0.05, neon, 6, 5), 0.2, 1.1, 0));
      r.torso.add(at(sph(0.11, neon, 10, 8), 0, 0.06, -0.23));
      var rotors = [], ring = new T.Mesh(new T.TorusGeometry(0.66, 0.035, 8, 40), neon);
      ring.rotation.x = HALF; ring.position.set(0, 0.22, 0); r.chest.add(ring);
      [-1, 1].forEach(function (s) {
        var rp = pv(s * 0.46, 0.7, 0.02);
        rp.add(at(cyl(0.03, 0.03, 0.18, T0(0x39425a), 6), 0, -0.08, 0), at(box(0.95, 0.025, 0.1, T0(0xd7dcec)), 0, 0, 0), at(box(0.1, 0.025, 0.95, T0(0xd7dcec)), 0, 0.001, 0));
        r.chest.add(rp); rotors.push(rp);
      });
      var jets = [r.legL.knee, r.legR.knee].map(function (k) { var j = at(rot(cone(0.1, 0.32, neon, 6), Math.PI, 0, 0), 0, -0.42, 0); k.add(j); return j; });
      r.tick = function (t) {
        rotors.forEach(function (p, i) { p.rotation.y = t * (22 + i * 3); });
        ring.rotation.z = t * 3; ring.rotation.x = HALF + Math.sin(t * 2) * 0.25;
        jets.forEach(function (j, i) { j.scale.set(1, 0.8 + Math.sin(t * 30 + i) * 0.3, 1); });
      };
    }
    return r;
  };
})();
