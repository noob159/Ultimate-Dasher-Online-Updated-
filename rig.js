(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, S = LD.std;

  function cyl(rt, rb, h, m, seg) { return new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 10), m); }
  function sph(r, m, ws, hs) { return new T.Mesh(new T.SphereGeometry(r, ws || 14, hs || 10), m); }
  function box(w, h, d, m) { return new T.Mesh(new T.BoxGeometry(w, h, d), m); }
  function at(o, x, y, z) { o.position.set(x, y, z); return o; }
  function pv(x, y, z) { var g = new T.Group(); g.position.set(x, y, z); return g; }

  // Ellipsoid with the size baked into the geometry, so outlines keep an even width.
  function ell(rx, ry, rz, m, ws, hs) { var g = new T.SphereGeometry(1, ws || 16, hs || 12); g.scale(rx, ry, rz); return new T.Mesh(g, m); }
  function cone(r, h, m, seg) { return new T.Mesh(new T.ConeGeometry(r, h, seg || 6), m); }
  function rot(o, x, y, z) { o.rotation.set(x || 0, y || 0, z || 0); return o; }
  LD.rg = { std: S, toon: LD.toon, flat: LD.flat, glow: LD.glow, cyl: cyl, sph: sph, box: box, ell: ell, cone: cone, rot: rot, at: at, pv: pv };

  // Big-eyed face on the head sphere. o: eye, blush, mouth colours; o.none skips it; o.eyeY lifts the eyes.
  LD.rg.face = function (r, o) {
    o = o || {};
    if (o.none) return;
    var eye = LD.flat(o.eye == null ? 0x1b1030 : o.eye), white = LD.flat(0xffffff), blush = LD.flat(o.blush == null ? 0xff8fa8 : o.blush), mouth = LD.flat(o.mouth == null ? 0x4a1a2a : o.mouth);
    var y = o.eyeY == null ? 0.37 : o.eyeY, sx = o.eyeX == null ? 0.15 : o.eyeX, dz = o.dz || 0;
    [-1, 1].forEach(function (s) {
      r.head.add(at(ell(0.066, 0.09, 0.03, eye), s * sx, y, -0.355 + dz));
      r.head.add(at(sph(0.024, white, 8, 6), s * sx + 0.022, y + 0.035, -0.382 + dz));
      r.head.add(at(sph(0.012, white, 6, 4), s * sx - 0.02, y - 0.03, -0.382 + dz));
      if (o.blush !== false) r.head.add(at(ell(0.065, 0.035, 0.012, blush), s * 0.27, y - 0.13, -0.305 + dz));
    });
    if (!o.noMouth) r.head.add(at(ell(0.05, 0.022, 0.012, mouth), 0, y - 0.17, -0.385 + dz));
  };

  // Chibi hero facing -z, feet at y = 0, about 2 units tall before the holder scale.
  // spec: skin, head (optional), suit, limb, pants, boot, hands, bulk
  LD.buildRig = function (s) {
    var M = LD.toon;
    var skin = M(s.skin), headM = s.head == null ? skin : M(s.head), suit = M(s.suit);
    var limb = M(s.limb == null ? s.suit : s.limb), pants = M(s.pants == null ? (s.limb == null ? s.suit : s.limb) : s.pants);
    var boot = M(s.boot), handM = s.hands != null ? M(s.hands) : skin;
    var r = { root: new T.Group(), mat: { skin: skin, head: headM, suit: suit, limb: limb, pants: pants, boot: boot } };

    r.pelvis = at(ell(0.2, 0.15, 0.18, pants), 0, 0.64, 0);
    r.chest = pv(0, 0.7, 0);
    r.torso = at(ell(0.3 * (s.bulk || 1), 0.3, 0.24, suit), 0, 0.24, 0); r.chest.add(r.torso);
    r.head = pv(0, 0.5, 0);
    r.headMesh = at(ell(0.43, 0.4, 0.41, headM), 0, 0.36, 0); r.head.add(r.headMesh); r.chest.add(r.head);
    r.back = pv(0, 0.22, 0.2); r.chest.add(r.back);

    function leg(x) {
      var hip = pv(x, 0.62, 0), knee = pv(0, -0.3, 0);
      hip.add(at(cyl(0.095, 0.085, 0.3, pants, 10), 0, -0.15, 0), knee);
      knee.add(at(cyl(0.085, 0.075, 0.26, limb, 10), 0, -0.13, 0), at(ell(0.13, 0.085, 0.19, boot), 0, -0.245, -0.05));
      return { hip: hip, knee: knee };
    }
    function arm(x) {
      var sh = pv(x, 0.4, 0), el = pv(0, -0.2, 0);
      sh.add(at(cyl(0.065, 0.058, 0.2, limb, 10), 0, -0.1, 0), at(sph(0.075, limb, 10, 8), 0, 0, 0), el);
      el.add(at(cyl(0.058, 0.05, 0.18, limb, 10), 0, -0.09, 0), at(sph(0.092, handM, 12, 10), 0, -0.22, 0));
      return { sh: sh, el: el };
    }
    r.legL = leg(-0.13); r.legR = leg(0.13);
    r.armL = arm(-0.33 * (s.bulk || 1)); r.armR = arm(0.33 * (s.bulk || 1));
    r.chest.add(r.armL.sh, r.armR.sh);
    r.root.add(r.pelvis, r.chest, r.legL.hip, r.legR.hip);
    return r;
  };
  LD.shadowize = function (root) { root.traverse(function (o) { if (o.isMesh && !o.userData.ol && !(o.material && o.material.userData && o.material.userData.noOutline)) o.castShadow = true; }); };

  // mode: run | air | slide | idle | dead | cheer. spd 0..1 scales stride rate.
  LD.animChar = function (time, mode, spd, who) {
    var c = who || LD.char; if (!c) return;
    var ph = time * (10 + (spd || 0) * 6), s = Math.sin(ph), k = Math.cos(ph);
    c.root.rotation.set(0, 0, 0); c.root.position.set(0, 0, 0);
    c.chest.rotation.set(0, 0, 0); c.head.rotation.set(0, 0, 0);
    if (mode === 'run') {
      c.legL.hip.rotation.x = s * 0.95; c.legR.hip.rotation.x = -s * 0.95;
      c.legL.knee.rotation.x = -(0.15 + Math.max(0, k) * 1.25); c.legR.knee.rotation.x = -(0.15 + Math.max(0, -k) * 1.25);
      c.armL.sh.rotation.x = -s * 0.85; c.armR.sh.rotation.x = s * 0.85;
      c.armL.el.rotation.x = 0.9 + Math.max(0, s) * 0.5; c.armR.el.rotation.x = 0.9 + Math.max(0, -s) * 0.5;
      c.chest.rotation.set(-0.16, s * 0.14, 0); c.head.rotation.set(0.1, -s * 0.08, 0);
      c.root.position.y = Math.abs(k) * 0.07;
    } else if (mode === 'air') {
      c.legL.hip.rotation.x = -0.7; c.legL.knee.rotation.x = -1.2; c.legR.hip.rotation.x = 0.8; c.legR.knee.rotation.x = -0.35;
      c.armL.sh.rotation.x = -2.5; c.armR.sh.rotation.x = -2.1; c.armL.el.rotation.x = 0.3; c.armR.el.rotation.x = 0.5;
      c.chest.rotation.set(-0.1, 0, 0); c.head.rotation.set(0, 0, 0);
    } else if (mode === 'slide') {
      c.root.rotation.x = 1.2; c.root.position.set(0, 0.5, 0.45);
      c.legL.hip.rotation.x = 0; c.legR.hip.rotation.x = 0.1; c.legL.knee.rotation.x = -0.1; c.legR.knee.rotation.x = -0.1;
      c.armL.sh.rotation.x = -1.7; c.armR.sh.rotation.x = -1.7; c.armL.el.rotation.x = 0.2; c.armR.el.rotation.x = 0.2;
      c.chest.rotation.set(0, 0, 0); c.head.rotation.set(0.3, 0, 0);
    } else if (mode === 'dead') {
      c.legL.hip.rotation.x = 0.6; c.legR.hip.rotation.x = -0.5; c.legL.knee.rotation.x = -0.5; c.legR.knee.rotation.x = -0.9;
      c.armL.sh.rotation.x = 1.2; c.armR.sh.rotation.x = -1.2; c.armL.el.rotation.x = 0.4; c.armR.el.rotation.x = 0.4;
    } else if (mode === 'cheer') {
      var j = Math.abs(Math.sin(time * 6));
      c.root.position.y = j * 0.25; c.armL.sh.rotation.x = -3.0; c.armR.sh.rotation.x = -3.0; c.armL.el.rotation.x = 0.2; c.armR.el.rotation.x = 0.2;
      c.legL.hip.rotation.x = 0; c.legR.hip.rotation.x = 0; c.legL.knee.rotation.x = -j * 0.5; c.legR.knee.rotation.x = -j * 0.5;
    } else {
      var b = Math.sin(time * 2.2);
      c.legL.hip.rotation.x = 0.05; c.legR.hip.rotation.x = -0.05; c.legL.knee.rotation.x = -0.1; c.legR.knee.rotation.x = -0.1;
      c.armL.sh.rotation.x = b * 0.1; c.armR.sh.rotation.x = -b * 0.1; c.armL.el.rotation.x = 0.25; c.armR.el.rotation.x = 0.25;
      c.chest.rotation.set(0.02 + b * 0.012, 0, 0); c.head.rotation.set(0, Math.sin(time * 0.7) * 0.25, 0);
      c.root.position.y = b * 0.01;
    }
    if (c.tick) c.tick(time, mode);
  };

  LD.playerGroup = new T.Group();
  LD.scene.add(LD.playerGroup);
  var holder = new T.Group(); holder.scale.setScalar(0.6);
  LD.playerGroup.add(holder);
  LD.char = null;
  LD.setSkin = function (i) {
    if (LD.char) holder.remove(LD.char.root);
    LD.skinIndex = i;
    var sk = LD.SKINS[i];
    LD.char = sk.make();
    LD.outline(LD.char.root, 0.05);
    LD.shadowize(LD.char.root);
    holder.add(LD.char.root);
    LD.perk = sk.perk || {};
  };
})();
