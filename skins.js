(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, G = LD.rg, T0 = G.toon, F = G.flat, glow = G.glow, cyl = G.cyl, sph = G.sph, box = G.box, ell = G.ell, cone = G.cone, rot = G.rot, at = G.at, pv = G.pv;
  var HALF = Math.PI / 2;

  function clearHead(r) { r.head.remove(r.headMesh); }
  function torus(R, tube, m, arc) { return new T.Mesh(new T.TorusGeometry(R, tube, 8, 28, arc || Math.PI * 2), m); }

  /* ---- Bolt: little TV-head robot ---- */
  function volt() {
    var r = LD.buildRig({ skin: 0xe6edff, suit: 0xeef3ff, limb: 0xc3d0f2, pants: 0x3f7bff, boot: 0x3f7bff, hands: 0x3f7bff });
    var white = T0(0xeef3ff), blue = T0(0x3f7bff), core = glow(0x25f4ee, 2.2), red = glow(0xff4d6d, 2.6), screen = F(0x141a42);
    clearHead(r);
    r.head.add(at(box(0.86, 0.68, 0.76, white), 0, 0.36, 0));
    r.head.add(at(box(0.72, 0.52, 0.04, screen), 0, 0.37, -0.385));
    [-1, 1].forEach(function (s) {
      r.head.add(at(ell(0.07, 0.095, 0.02, glow(0x25f4ee, 2.4)), s * 0.16, 0.42, -0.41));
      r.head.add(at(ell(0.06, 0.035, 0.012, F(0xff7aa8)), s * 0.29, 0.29, -0.405));
      r.head.add(at(rot(cyl(0.1, 0.1, 0.1, blue, 12), 0, 0, HALF), s * 0.47, 0.36, 0));
    });
    r.head.add(at(box(0.16, 0.035, 0.02, glow(0x25f4ee, 2.4)), 0, 0.28, -0.41));
    r.head.add(at(cyl(0.022, 0.022, 0.22, white, 6), 0, 0.82, 0));
    var bulb = at(sph(0.075, red, 10, 8), 0, 0.96, 0); r.head.add(bulb);
    r.chest.add(at(box(0.34, 0.24, 0.04, blue), 0, 0.28, -0.22), at(sph(0.075, core, 10, 8), 0, 0.28, -0.25));
    r.back.add(at(box(0.38, 0.4, 0.14, blue), 0, 0, 0.04));
    [-0.1, 0, 0.1].forEach(function (x) { r.back.add(at(box(0.05, 0.28, 0.04, core), x, 0, 0.12)); });
    r.tick = function (t, m) { bulb.scale.setScalar(0.85 + Math.sin(t * 8) * 0.3); r.head.rotation.z = Math.sin(t * 5) * (m === 'run' ? 0.05 : 0.02); };
    return r;
  }

  /* ---- Luna: space bunny in a bubble helmet ---- */
  function astro() {
    var r = LD.buildRig({ skin: 0xffffff, suit: 0xff8a3d, limb: 0xffffff, pants: 0xff8a3d, boot: 0x6b7cff, hands: 0xffffff });
    var white = T0(0xffffff), pink = T0(0xffa6c1), navy = T0(0xb6bfe6), orange = T0(0xff8a3d), blue = T0(0x6b7cff);
    LD.rg.face(r, { blush: 0xffa6c1 });
    var ears = [-1, 1].map(function (s) {
      var e = pv(s * 0.2, 0.7, 0.02);
      e.add(at(ell(0.1, 0.34, 0.07, white), 0, 0.3, 0), at(ell(0.055, 0.24, 0.03, pink), 0, 0.3, -0.05));
      e.rotation.z = -s * 0.16; r.head.add(e); return e;
    });
    var glass = new T.Mesh(new T.SphereGeometry(0.58, 20, 14), new T.MeshBasicMaterial({ color: LD.col(0xbfe8ff), transparent: true, opacity: 0.2, depthWrite: false }));
    glass.position.set(0, 0.38, 0); r.head.add(glass);
    r.head.add(at(rot(torus(0.46, 0.06, blue), HALF, 0, 0), 0, -0.04, 0));
    r.head.add(at(ell(0.07, 0.03, 0.012, F(0xffffff)), -0.26, 0.7, -0.34));
    r.chest.add(at(sph(0.07, glow(0x4aa8ff, 2), 10, 8), 0, 0.3, -0.22));
    r.torso.add(at(ell(0.31, 0.05, 0.25, white), 0, 0.05, 0));
    [-0.12, 0.12].forEach(function (x) { r.back.add(at(cyl(0.09, 0.09, 0.4, navy, 10), x, 0, 0.1), at(cyl(0.095, 0.095, 0.07, orange, 10), x, 0.2, 0.1)); });
    var tail = at(sph(0.14, white, 12, 8), 0, -0.32, 0.12); r.back.add(tail);
    r.tick = function (t, m) {
      var f = m === 'run' ? 0.22 : 0.06;
      ears[0].rotation.x = Math.sin(t * 10) * f + (m === 'air' ? 0.5 : 0); ears[1].rotation.x = Math.sin(t * 10 + 1) * f + (m === 'air' ? 0.5 : 0);
      tail.position.y = -0.32 + Math.abs(Math.sin(t * 10)) * 0.03;
    };
    return r;
  }

  /* ---- Shade: ninja cat ---- */
  function shade() {
    var r = LD.buildRig({ skin: 0x3d3d5c, suit: 0x303048, limb: 0x303048, pants: 0x24243a, boot: 0x16161f, hands: 0x3d3d5c });
    var dark = T0(0x3d3d5c), red = T0(0xe63946), red2 = T0(0xb92d3a), pink = T0(0xff7a95), steel = T0(0xdfe4f5), white = T0(0xffffff);
    [-1, 1].forEach(function (s) {
      r.head.add(at(rot(cone(0.16, 0.34, dark, 4), 0, 0.78, -s * 0.3), s * 0.27, 0.78, 0), at(rot(cone(0.09, 0.22, pink, 4), 0, 0.78, -s * 0.3), s * 0.27, 0.76, -0.05));
      r.head.add(at(ell(0.07, 0.092, 0.03, F(0xffe14a)), s * 0.15, 0.37, -0.355), at(ell(0.017, 0.075, 0.034, F(0x120a1e)), s * 0.15, 0.37, -0.36));
      r.head.add(at(ell(0.06, 0.03, 0.012, F(0xff8fa8)), s * 0.27, 0.23, -0.305));
    });
    r.head.add(at(ell(0.16, 0.11, 0.11, white), 0, 0.2, -0.31), at(sph(0.035, F(0xff7a95), 8, 6), 0, 0.25, -0.42));
    r.head.add(at(torus(0.42, 0.05, red), 0, 0.52, 0)); r.head.children[r.head.children.length - 1].rotation.x = HALF;
    var knotA = pv(0.05, 0.52, 0.4), knotB = pv(-0.05, 0.5, 0.4);
    knotA.add(at(box(0.09, 0.04, 0.42, red), 0, 0, 0.2)); knotB.add(at(box(0.09, 0.04, 0.34, red2), 0, 0, 0.17));
    r.head.add(knotA, knotB);
    var scarf = at(torus(0.27, 0.07, red), 0, 0.02, 0); scarf.rotation.x = HALF; r.head.add(scarf);
    var sw = at(box(0.05, 0.8, 0.05, steel), 0, 0, 0.14); sw.rotation.z = 0.7; r.back.add(sw, at(box(0.07, 0.2, 0.07, red), -0.28, -0.28, 0.14));
    var tail = pv(0, -0.3, 0.2), tip = pv(0, 0, 0.45);
    tail.add(at(ell(0.07, 0.07, 0.26, dark), 0, 0, 0.22), tip); tip.add(at(ell(0.07, 0.07, 0.2, dark), 0, 0, 0.15), at(sph(0.075, white, 8, 6), 0, 0, 0.36)); r.back.add(tail);
    r.tick = function (t, m) {
      var f = m === 'run' ? 0.5 : 0.12;
      knotA.rotation.y = Math.sin(t * 14) * f; knotB.rotation.y = Math.sin(t * 14 + 1.4) * f; knotA.rotation.x = -0.15; knotB.rotation.x = -0.05;
      tail.rotation.y = Math.sin(t * 8) * (f + 0.1); tail.rotation.x = -0.4; tip.rotation.y = Math.sin(t * 8 + 1) * f; tip.rotation.x = -0.4;
    };
    return r;
  }

  /* ---- Ember: goggle fox with a blazing tail ---- */
  function ember() {
    var r = LD.buildRig({ skin: 0xff8a2b, suit: 0x2f8fd8, limb: 0x2f8fd8, pants: 0x3a2a50, boot: 0x3a2314, hands: 0xfff1de });
    var orange = T0(0xff8a2b), cream = T0(0xfff1de), dark = T0(0x2a1810), gold = T0(0xffc83d);
    LD.rg.face(r, { blush: false, noMouth: true });
    [-1, 1].forEach(function (s) {
      r.head.add(at(rot(cone(0.17, 0.38, orange, 4), 0, 0.78, -s * 0.28), s * 0.28, 0.8, 0), at(rot(cone(0.1, 0.24, dark, 4), 0, 0.78, -s * 0.28), s * 0.28, 0.78, -0.06));
      r.head.add(at(ell(0.2, 0.13, 0.15, cream), s * 0.22, 0.2, -0.27));
      var lens = rot(cyl(0.11, 0.11, 0.06, glow(0x25f4ee, 1.6), 14), HALF, 0, 0);
      r.head.add(at(lens, s * 0.16, 0.62, -0.26), at(rot(torus(0.11, 0.035, gold), 0, 0, 0), s * 0.16, 0.62, -0.3));
    });
    r.head.add(at(ell(0.15, 0.11, 0.13, cream), 0, 0.23, -0.34), at(sph(0.045, dark, 8, 6), 0, 0.29, -0.46));
    var strap = at(torus(0.43, 0.035, dark), 0, 0.6, 0); strap.rotation.x = HALF; r.head.add(strap);
    r.chest.add(at(ell(0.18, 0.2, 0.05, cream), 0, 0.2, -0.22));
    var tail = pv(0, -0.12, 0.2), tip = pv(0, 0, 0.5);
    tail.add(at(ell(0.17, 0.17, 0.36, orange), 0, 0, 0.3), tip); tip.add(at(ell(0.14, 0.14, 0.24, cream), 0, 0, 0.12), at(rot(cone(0.09, 0.26, glow(0xffa030, 1.8), 6), HALF, 0, 0), 0, 0, 0.3)); r.back.add(tail);
    r.tick = function (t, m) { var f = m === 'run' ? 0.5 : 0.25; tail.rotation.y = Math.sin(t * 9) * f; tail.rotation.x = -0.3; tip.rotation.y = Math.sin(t * 9 + 1) * f; };
    return r;
  }

  /* ---- Nova: pop idol with twin tails and headphones ---- */
  function nova() {
    var r = LD.buildRig({ skin: 0xffdcc0, suit: 0x2c2646, limb: 0x2c2646, pants: 0xff4fae, boot: 0xffffff, hands: 0xffdcc0 });
    var pink = T0(0xff4fae), cyan = glow(0x25f4ee, 2.2), pinkG = glow(0xff4fae, 1.4);
    LD.rg.face(r, { eye: 0x2a1b4a });
    r.head.add(at(ell(0.47, 0.45, 0.46, pink), 0, 0.42, 0.07));
    r.head.add(at(ell(0.4, 0.1, 0.12, pink), 0, 0.6, -0.3));
    [-1, 1].forEach(function (s) {
      r.head.add(at(ell(0.07, 0.2, 0.07, pink), s * 0.4, 0.28, -0.14));
      r.head.add(at(rot(cyl(0.12, 0.12, 0.09, cyan, 14), 0, 0, HALF), s * 0.47, 0.36, 0));
    });
    var band = at(torus(0.5, 0.035, T0(0x1a1530), Math.PI), 0, 0.36, 0); r.head.add(band);
    var tw = [-1, 1].map(function (s) {
      var p = pv(s * 0.46, 0.58, 0.1);
      p.add(at(sph(0.085, cyan, 8, 6), 0, 0, 0), at(cyl(0.09, 0.03, 0.62, pink, 8), 0, -0.34, 0), at(sph(0.04, pink, 8, 6), 0, -0.66, 0));
      r.head.add(p); return p;
    });
    r.torso.add(at(box(0.62, 0.045, 0.4, cyan), 0, 0.2, 0), at(box(0.6, 0.06, 0.4, cyan), 0, -0.18, 0));
    var star = at(rot(cyl(0.12, 0.12, 0.04, pinkG, 5), HALF, 0, 0), 0, 0, 0.08); r.back.add(star);
    r.tick = function (t, m) { var f = m === 'run' ? 0.4 : 0.1; tw[0].rotation.z = -(0.32 + Math.sin(t * 12) * f); tw[1].rotation.z = 0.32 + Math.sin(t * 12 + 1) * f; tw[0].rotation.x = tw[1].rotation.x = 0.3; star.rotation.z = t * 2; };
    return r;
  }

  /* ---- Titan: round little knight with a plume, cape and shield ---- */
  function titan() {
    var r = LD.buildRig({ skin: 0xaab6cf, suit: 0xaab6cf, limb: 0x8f9ab4, pants: 0x6a4a2a, boot: 0x7a5a38, hands: 0x8f9ab4, bulk: 1.12 });
    var steel = T0(0xaab6cf), steel2 = T0(0x8895b3), red = T0(0xd62f3a), gold = T0(0xffc83d);
    r.head.add(at(ell(0.34, 0.17, 0.14, F(0x1a1428)), 0, 0.36, -0.3));
    [-1, 1].forEach(function (s) { r.head.add(at(ell(0.06, 0.05, 0.02, F(0xffb84a)), s * 0.12, 0.36, -0.44)); });
    var rim = at(torus(0.42, 0.04, gold), 0, 0.2, 0); rim.rotation.x = HALF; r.head.add(rim);
    var plume = pv(0, 0.72, 0.02); plume.add(at(ell(0.07, 0.2, 0.32, red), 0, 0.12, 0.05)); r.head.add(plume);
    [r.armL, r.armR].forEach(function (a) { a.sh.add(at(ell(0.17, 0.12, 0.17, steel2), 0, 0.04, 0)); });
    r.chest.add(at(ell(0.1, 0.12, 0.035, gold), 0, 0.26, -0.23));
    var cape = pv(0, 0.5, 0.22); cape.add(at(box(0.56, 0.9, 0.04, red), 0, -0.46, 0.02)); r.chest.add(cape);
    r.back.add(at(rot(cyl(0.3, 0.3, 0.06, steel2, 20), HALF, 0, 0), 0, -0.06, 0.12), at(box(0.07, 0.36, 0.03, gold), 0, -0.06, 0.16), at(box(0.36, 0.07, 0.03, gold), 0, -0.06, 0.16));
    r.tick = function (t, m) { var f = m === 'run' ? 0.35 : 0.06; cape.rotation.x = 0.12 + Math.abs(Math.sin(t * 9)) * f; plume.rotation.x = 0.25 + Math.sin(t * 10) * f; };
    return r;
  }

  /* ---- Rex: grinning baby dino ---- */
  function rex() {
    var r = LD.buildRig({ skin: 0x4ccf6a, suit: 0x4ccf6a, limb: 0x3fb35a, pants: 0x3fb35a, boot: 0x2f8f46, hands: 0x4ccf6a });
    var green = T0(0x4ccf6a), cream = T0(0xf4f0b8), orange = T0(0xff9f1c), white = T0(0xffffff);
    LD.rg.face(r, { eyeY: 0.45, eyeX: 0.17, noMouth: true, blush: false });
    r.head.add(at(ell(0.24, 0.17, 0.22, green), 0, 0.24, -0.34));
    [-1, 1].forEach(function (s) {
      r.head.add(at(sph(0.028, F(0x1b4a2a), 6, 4), s * 0.07, 0.3, -0.545));
      r.head.add(at(box(0.04, 0.05, 0.02, white), s * 0.09, 0.145, -0.5));
    });
    r.head.add(at(ell(0.13, 0.016, 0.02, F(0x1b4a2a)), 0, 0.17, -0.53));
    for (var i = 0; i < 3; i++) r.head.add(at(cone(0.075 - i * 0.01, 0.2, orange, 4), 0, 0.86 - i * 0.02, -0.12 + i * 0.17));
    r.chest.add(at(ell(0.2, 0.24, 0.06, cream), 0, 0.2, -0.2));
    for (var j = 0; j < 3; j++) r.back.add(at(rot(cone(0.09 - j * 0.012, 0.24, orange, 4), HALF - 0.3, 0, 0), 0, 0.18 - j * 0.2, 0.1));
    var t1 = pv(0, -0.15, 0.2), t2 = pv(0, 0, 0.5);
    t1.add(at(ell(0.13, 0.13, 0.34, green), 0, 0, 0.3), t2); t2.add(at(ell(0.08, 0.08, 0.24, green), 0, 0, 0.13), at(rot(cone(0.06, 0.14, orange, 4), HALF, 0, 0), 0, 0, 0.3)); r.back.add(t1);
    r.tick = function (t, m) { var f = m === 'run' ? 0.45 : 0.2; t1.rotation.y = Math.sin(t * 8) * f; t2.rotation.y = Math.sin(t * 8 + 0.9) * f; t1.rotation.x = -0.15; };
    return r;
  }

  /* ---- Pebble: scarf-and-beanie penguin ---- */
  function frost() {
    var r = LD.buildRig({ skin: 0x2a2f4a, suit: 0x2a2f4a, limb: 0x2a2f4a, pants: 0x2a2f4a, boot: 0xff9f1c, hands: 0x2a2f4a, bulk: 1.05 });
    var white = T0(0xffffff), orange = T0(0xff9f1c), red = T0(0xe8454f), blue = T0(0x2a8fff);
    r.head.add(at(ell(0.34, 0.3, 0.1, white), 0, 0.3, -0.31));
    LD.rg.face(r, { dz: -0.04, eyeY: 0.37, eyeX: 0.14, blush: 0xffa6a6, noMouth: true });
    r.head.add(at(rot(cone(0.09, 0.2, orange, 6), -HALF, 0, 0), 0, 0.24, -0.5));
    r.head.add(at(ell(0.44, 0.27, 0.44, red), 0, 0.7, 0), at(sph(0.1, white, 10, 8), 0, 0.98, 0));
    var band = at(torus(0.41, 0.07, T0(0xc83a44)), 0, 0.5, 0); band.rotation.x = HALF; r.head.add(band);
    var scarf = at(torus(0.27, 0.075, blue), 0, 0.02, 0); scarf.rotation.x = HALF; r.head.add(scarf);
    var tailS = pv(0.14, 0.46, -0.2); tailS.add(at(box(0.13, 0.4, 0.04, blue), 0, -0.2, 0)); r.chest.add(tailS);
    r.chest.add(at(ell(0.22, 0.26, 0.07, white), 0, 0.2, -0.2));
    r.tick = function (t, m) { tailS.rotation.x = Math.sin(t * 9) * (m === 'run' ? 0.35 : 0.08); r.head.rotation.z = Math.sin(t * 4) * (m === 'run' ? 0.04 : 0.015); };
    return r;
  }

  function spark() {
    var r = LD.buildRig({ skin: 0xfff6a0, suit: 0xffe14a, limb: 0xffd23f, pants: 0xf0a020, boot: 0xff6a00, hands: 0xfff6a0 });
    LD.rg.face(r, { blush: 0xffb070 });
    r.head.add(at(cone(0.12, 0.28, glow(0xffe14a, 2), 5), 0, 0.85, 0));
    r.tick = function (t, m) { r.head.rotation.z = Math.sin(t * 8) * (m === 'run' ? 0.06 : 0.02); };
    return r;
  }
  function echo() {
    var r = LD.buildRig({ skin: 0xc8b8ff, suit: 0x6a5acd, limb: 0x7b6fd0, pants: 0x4a3f9a, boot: 0x2a2060, hands: 0xc8b8ff });
    LD.rg.face(r, { blush: 0xd0a0ff });
    r.head.add(at(ell(0.5, 0.12, 0.5, glow(0xb44dff, 1.5)), 0, 0.55, 0));
    return r;
  }
  function blaze() {
    var r = LD.buildRig({ skin: 0xff6a3a, suit: 0xff3a1a, limb: 0xff5a2a, pants: 0xc02810, boot: 0x801808, hands: 0xffb080, bulk: 1.08 });
    LD.rg.face(r, { blush: false, mouth: 0x4a1008 });
    r.back.add(at(cone(0.14, 0.4, glow(0xff5a1f, 2.2), 5), 0, 0.1, 0.25));
    return r;
  }
  function pixel() {
    var r = LD.buildRig({ skin: 0x90ee90, suit: 0x32cd32, limb: 0x228b22, pants: 0x196619, boot: 0x0f3d0f, hands: 0x90ee90 });
    LD.rg.face(r, { eye: 0x103010 });
    r.head.add(at(box(0.7, 0.12, 0.7, T0(0x228b22)), 0, 0.72, 0));
    return r;
  }
  function mono() {
    var r = LD.buildRig({ skin: 0xe8e8f0, suit: 0x2a2a35, limb: 0x3a3a48, pants: 0x1a1a22, boot: 0x111118, hands: 0xe8e8f0 });
    LD.rg.face(r, { blush: false, eye: 0x111118 });
    r.chest.add(at(sph(0.08, glow(0x25f4ee, 2), 8, 6), 0, 0.28, -0.22));
    return r;
  }
  function ruby() {
    var r = LD.buildRig({ skin: 0xffb0c8, suit: 0xff4d6d, limb: 0xff6a88, pants: 0xc02848, boot: 0x801028, hands: 0xffb0c8 });
    LD.rg.face(r, { blush: 0xff8aa8 });
    r.head.add(at(ell(0.18, 0.1, 0.08, T0(0xff4d6d)), -0.2, 0.75, 0));
    r.head.add(at(ell(0.18, 0.1, 0.08, T0(0xff4d6d)), 0.2, 0.75, 0));
    return r;
  }

  LD.SKINS = [
    { id: 'volt', name: 'Bolt', desc: 'Tiny TV-head robot', make: volt, c1: 0x3f7bff, c2: 0x25f4ee, cost: 0, unlockLevel: 1, perk: { txt: 'Every power-up lasts 25% longer.', dur: { all: 1.25 } } },
    { id: 'astro', name: 'Luna', desc: 'Space bunny in a bubble helmet', make: astro, c1: 0xff8a3d, c2: 0xffffff, cost: 0, unlockLevel: 1, perk: { txt: 'Jumps 12% higher.', jump: 1.12 } },
    { id: 'shade', name: 'Shade', desc: 'Ninja cat with a red scarf', make: shade, c1: 0x3d3d5c, c2: 0xe63946, cost: 120, unlockLevel: 2, perk: { txt: 'Starts every run with a 5 second Shield.', start: { shield: 5 } } },
    { id: 'ember', name: 'Ember', desc: 'Goggled fox, blazing tail', make: ember, c1: 0xff8a2b, c2: 0xfff1de, cost: 180, unlockLevel: 3, perk: { txt: 'Coins are worth 25% more.', coin: 1.25 } },
    { id: 'nova', name: 'Nova', desc: 'Pop idol with twin tails', make: nova, c1: 0xff4fae, c2: 0x25f4ee, cost: 220, unlockLevel: 3, perk: { txt: 'Starts every run with a 6 second Magnet.', start: { magnet: 6 } } },
    { id: 'titan', name: 'Titan', desc: 'Round little knight, big shield', make: titan, c1: 0xaab6cf, c2: 0xd62f3a, cost: 280, unlockLevel: 4, perk: { txt: 'Shields last twice as long.', dur: { shield: 2 } } },
    { id: 'rex', name: 'Rex', desc: 'Grinning baby dino', make: rex, c1: 0x4ccf6a, c2: 0xff9f1c, cost: 320, unlockLevel: 5, perk: { txt: 'Boost lasts 60% longer.', dur: { boost: 1.6 } } },
    { id: 'frost', name: 'Pebble', desc: 'Beanie and scarf penguin', make: frost, c1: 0x2a8fff, c2: 0xe8454f, cost: 360, unlockLevel: 5, perk: { txt: 'Slow-mo lasts 80% longer.', dur: { slow: 1.8 } } },
    { id: 'spark', name: 'Spark', desc: 'Charged yellow spark sprite', make: spark, c1: 0xffe14a, c2: 0xff6a00, cost: 400, unlockLevel: 6, perk: { txt: 'Boost is 15% stronger.' } },
    { id: 'echo', name: 'Echo', desc: 'Violet sound-wave spirit', make: echo, c1: 0x6a5acd, c2: 0xc8b8ff, cost: 450, unlockLevel: 7, perk: { txt: 'Magnet lasts 40% longer.', dur: { magnet: 1.4 } } },
    { id: 'blaze', name: 'Blaze', desc: 'Hot-headed flame runner', make: blaze, c1: 0xff3a1a, c2: 0xffb080, cost: 500, unlockLevel: 8, perk: { txt: 'Fireball power-ups hit harder.' } },
    { id: 'pixel', name: 'Pixel', desc: 'Retro green block buddy', make: pixel, c1: 0x32cd32, c2: 0x90ee90, cost: 550, unlockLevel: 8, perk: { txt: 'x2 Score lasts longer.', dur: { double: 1.35 } } },
    { id: 'mono', name: 'Mono', desc: 'Monochrome stealth unit', make: mono, c1: 0x2a2a35, c2: 0x25f4ee, cost: 600, unlockLevel: 9, perk: { txt: 'Starts with 3s Boost.', start: { boost: 3 } } },
    { id: 'ruby', name: 'Ruby', desc: 'Heart-eared speedster', make: ruby, c1: 0xff4d6d, c2: 0xffb0c8, cost: 700, unlockLevel: 10, perk: { txt: 'Coins worth 40% more.', coin: 1.4 } }
  ];
})();
