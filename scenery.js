(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE;
  var GAP = 8, N = 16, HALF = Math.PI / 2;
  LD.SCN_SPAN = GAP * N;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function mesh(geo, mat) { return new T.Mesh(geo, mat); }
  function put(o, x, y, z) { o.position.set(x, y, z); return o; }
  // Ellipsoid with baked size, so it stays a single cheap mesh.
  function ell(rx, ry, rz, m, seg) { var g = new T.SphereGeometry(1, seg || 14, Math.max(6, (seg || 14) - 4)); g.scale(rx, ry, rz); return mesh(g, m); }

  /* ---------- small canvas textures (flat cartoon colours, no grain) ---------- */
  // Warm lit windows on black, used as an emissive map so a whole house stays one mesh.
  function winTex(p) {
    var c = LD.cv(64, 64), g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64);
    for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++) {
      if (Math.random() < p) { g.fillStyle = pick(['#ffe08a', '#ffc15a', '#fff2b8']); g.fillRect(k * 16 + 3, r * 16 + 4, 10, 8); }
    }
    return LD.tex(c, true);
  }
  function swirlTex(a, b) {
    var c = LD.cv(128, 128), g = c.getContext('2d'), n = 12, i;
    g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b;
    for (i = 0; i < n; i += 2) { g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 100, i / n * 6.2832, (i + 1) / n * 6.2832); g.closePath(); g.fill(); }
    return LD.tex(c, true);
  }
  function stripeTex(a, b) {
    var c = LD.cv(32, 64), g = c.getContext('2d');
    g.fillStyle = a; g.fillRect(0, 0, 32, 64); g.fillStyle = b;
    for (var y = -64; y < 64; y += 16) { g.beginPath(); g.moveTo(0, y + 32); g.lineTo(32, y); g.lineTo(32, y + 8); g.lineTo(0, y + 40); g.closePath(); g.fill(); }
    return LD.tex(c, true);
  }
  function bandTex() {
    var c = LD.cv(32, 128), g = c.getContext('2d'), cols = ['#e8734a', '#f4a259', '#f7c873', '#d95d39', '#f9d9a0'], y = 0, k = 0;
    while (y < 128) { var h = 14 + (k % 3) * 8; g.fillStyle = cols[k % cols.length]; g.fillRect(0, y, 32, h); y += h; k++; }
    return LD.tex(c, true);
  }

  var B = {
    // Cosy town: pastel houses with chimneys and glowing windows, plus lollipop trees.
    town: function (t, side, st) {
      st.c = st.c || {};
      function m(h) { return st.c[h] || (st.c[h] = LD.toon(h)); }
      st.wins = st.wins || [winTex(0.35), winTex(0.5), winTex(0.65)];
      var g = new T.Group(), roofs = [0xd9534f, 0x3a7bd5, 0x8e5bd9, 0xe58a2f];
      if (Math.random() < 0.28) {
        var th = rnd(2.2, 3.4);
        g.add(put(mesh(new T.CylinderGeometry(0.28, 0.36, th, 8), m(0x8a5a3a)), 0, th / 2, 0));
        g.add(put(ell(1.5, 1.2, 1.5, m(0x4fc66a)), 0, th + 0.6, 0), put(ell(1.0, 0.9, 1.0, m(0x6fe08a)), 0.3, th + 1.5, 0.1));
        return g;
      }
      var w = rnd(2.6, 3.8), d = rnd(2.6, 3.8), h = rnd(2.4, 6.2), col = pick(t.bld), vi = (Math.random() * 3) | 0, key = 'w' + col + vi;
      var wall = st.c[key] || (st.c[key] = (function () { var x = LD.toon(col, 0xffffff, 1.0); x.emissiveMap = st.wins[vi]; return x; })());
      g.add(put(mesh(LD.tileBox(w, h, d, 0.3, 0.26), wall), 0, h / 2, 0));
      var rf = mesh(new T.ConeGeometry(Math.max(w, d) * 0.78, rnd(1.4, 2.2), 4), m(pick(roofs))); rf.rotation.y = Math.PI / 4; g.add(put(rf, 0, h + rf.geometry.parameters.height / 2, 0));
      g.add(put(mesh(new T.BoxGeometry(0.45, 1.1, 0.45), m(0xc9b7a6)), w * 0.2, h + 1.1, d * 0.15));
      return g;
    },
    // Candy land: lollipops, cupcakes, ice-cream cones and candy canes.
    candy: function (t, side, st) {
      st.c = st.c || {};
      function m(h) { return st.c[h] || (st.c[h] = LD.toon(h)); }
      st.sw = st.sw || [swirlTex('#ff5fa8', '#ffffff'), swirlTex('#7a5cff', '#ffe066'), swirlTex('#2fd1c0', '#ffffff')];
      st.cane = st.cane || LD.toon(0xffffff); if (!st.cane.map) st.cane.map = stripeTex('#ffffff', '#ff4d6d');
      var g = new T.Group(), k = Math.random(), s = rnd(1.3, 2.1);
      if (k < 0.3) {
        var h = rnd(3, 5.5) * s * 0.7, sm = LD.toon(0xffffff); sm.map = pick(st.sw);
        g.add(put(mesh(new T.CylinderGeometry(0.14 * s, 0.14 * s, h, 8), m(0xffffff)), 0, h / 2, 0));
        var disc = mesh(new T.CylinderGeometry(1.3 * s, 1.3 * s, 0.28 * s, 24), sm); disc.rotation.x = HALF; disc.rotation.z = rnd(-0.3, 0.3); g.add(put(disc, 0, h + 0.8 * s, 0));
      } else if (k < 0.55) {
        g.add(put(mesh(new T.CylinderGeometry(1.2 * s, 0.85 * s, 1.3 * s, 14), m(pick([0xffd6a5, 0xff9ec4, 0x9ad8ff]))), 0, 0.65 * s, 0));
        g.add(put(ell(1.35 * s, 0.7 * s, 1.35 * s, m(pick([0xff5fa8, 0xfff0f5, 0x8fe3d0]))), 0, 1.6 * s, 0), put(ell(0.9 * s, 0.55 * s, 0.9 * s, m(0xfff0f5)), 0, 2.2 * s, 0));
        g.add(put(mesh(new T.SphereGeometry(0.3 * s, 10, 8), m(0xe63946)), 0, 2.8 * s, 0));
      } else if (k < 0.78) {
        var cone = mesh(new T.ConeGeometry(0.85 * s, 2.6 * s, 10), m(0xe8b86a)); cone.rotation.x = Math.PI; g.add(put(cone, 0, 1.3 * s, 0));
        g.add(put(mesh(new T.SphereGeometry(0.95 * s, 14, 10), m(pick([0xff9ec4, 0xfff0c8, 0x9ad8ff]))), 0, 3.0 * s, 0), put(mesh(new T.SphereGeometry(0.7 * s, 12, 8), m(pick([0xb59cff, 0x8fe3d0]))), 0, 4.2 * s, 0));
      } else {
        var ch = rnd(3, 4.6) * s * 0.8;
        g.add(put(mesh(new T.CylinderGeometry(0.22 * s, 0.22 * s, ch, 10), st.cane), 0, ch / 2, 0));
        var hook = mesh(new T.TorusGeometry(0.5 * s, 0.22 * s, 8, 14, Math.PI), st.cane); g.add(put(hook, 0.5 * s, ch, 0));
      }
      return g;
    },
    // Snowy peaks: fluffy pines, snowmen, igloos and ice crystals.
    ice: function (t, side, st) {
      st.c = st.c || {};
      function m(h) { return st.c[h] || (st.c[h] = LD.toon(h)); }
      st.crys = st.crys || LD.toon(0x9fe0ff, 0x3a9ae8, 0.45);
      var g = new T.Group(), k = Math.random(), i;
      if (k < 0.4) {
        var h = rnd(5, 9);
        g.add(put(mesh(new T.CylinderGeometry(0.25, 0.32, h * 0.2, 7), m(0x6a4a3a)), 0, h * 0.1, 0));
        for (i = 0; i < 4; i++) {
          var r = (1.25 - i * 0.26) * h * 0.2;
          g.add(put(mesh(new T.ConeGeometry(r, h * 0.3, 9), m(i === 3 ? 0xffffff : 0x2f9a7a)), 0, h * 0.28 + i * h * 0.17, 0));
        }
      } else if (k < 0.65) {
        var s = rnd(1, 1.5);
        g.add(put(mesh(new T.SphereGeometry(1.0 * s, 14, 10), m(0xffffff)), 0, 1.0 * s, 0), put(mesh(new T.SphereGeometry(0.72 * s, 14, 10), m(0xffffff)), 0, 2.4 * s, 0), put(mesh(new T.SphereGeometry(0.5 * s, 12, 8), m(0xffffff)), 0, 3.4 * s, 0));
        var nose = mesh(new T.ConeGeometry(0.1 * s, 0.5 * s, 6), m(0xff8a2b)); nose.rotation.x = -HALF; g.add(put(nose, 0, 3.4 * s, 0.6 * s));
        var sc = mesh(new T.TorusGeometry(0.42 * s, 0.1 * s, 6, 14), m(0xe8454f)); sc.rotation.x = HALF; g.add(put(sc, 0, 2.9 * s, 0));
        g.add(put(mesh(new T.CylinderGeometry(0.34 * s, 0.34 * s, 0.5 * s, 10), m(0x2a2f4a)), 0, 4.0 * s, 0), put(mesh(new T.CylinderGeometry(0.5 * s, 0.5 * s, 0.07 * s, 12), m(0x2a2f4a)), 0, 3.78 * s, 0));
      } else if (k < 0.8) {
        var dome = mesh(new T.SphereGeometry(2.0, 16, 8, 0, Math.PI * 2, 0, HALF), m(0xeaf6ff)); g.add(dome);
        g.add(put(mesh(new T.BoxGeometry(1.2, 1.1, 1.4), m(0xeaf6ff)), 0, 0.55, 1.7), put(mesh(new T.BoxGeometry(0.7, 0.8, 0.2), m(0x2a4a7a)), 0, 0.4, 2.42));
      } else {
        for (i = 0; i < 3; i++) { var cr = mesh(new T.ConeGeometry(rnd(0.5, 1.0), rnd(3, 7), 5), st.crys); cr.position.set(rnd(-1.2, 1.2), 0, rnd(-1.2, 1.2)); cr.position.y = cr.geometry.parameters.height / 2; cr.rotation.z = rnd(-0.2, 0.2); g.add(cr); }
      }
      return g;
    },
    // Volcano island: smoking volcanoes, lava pools and round rocks.
    magma: function (t, side, st) {
      st.c = st.c || {};
      function m(h) { return st.c[h] || (st.c[h] = LD.toon(h)); }
      st.lava = st.lava || LD.glow(0xff7a2a, 2.0);
      var g = new T.Group(), k = Math.random(), i;
      if (k < 0.4) {
        var h = rnd(5, 9), r = rnd(3, 4.6);
        g.add(put(mesh(new T.CylinderGeometry(r * 0.32, r, h, 12), m(0x7a4a50)), 0, h / 2, 0));
        g.add(put(mesh(new T.CylinderGeometry(r * 0.3, r * 0.3, 0.2, 12), st.lava), 0, h + 0.02, 0));
        for (i = 0; i < 2; i++) g.add(put(mesh(new T.SphereGeometry(0.5 + i * 0.25, 8, 6), m(0xd8d0d8)), i * 0.3, h + 1 + i * 1.1, 0));
      } else if (k < 0.65) {
        var pr = rnd(1.4, 2.6);
        g.add(put(mesh(new T.CylinderGeometry(pr, pr, 0.18, 16), st.lava), 0, 0.09, 0));
        for (i = 0; i < 4; i++) { var a = i * 1.57 + 0.4; g.add(put(ell(0.5, 0.4, 0.5, m(0x5a3a40), 8), Math.cos(a) * pr * 1.05, 0.25, Math.sin(a) * pr * 1.05)); }
      } else {
        var rh = rnd(2.5, 5.5);
        g.add(put(ell(1.7, rh * 0.5, 1.5, m(pick([0x6a4a58, 0x7a5a60, 0x5a4050])), 10), 0, rh * 0.45, 0), put(ell(1.1, rh * 0.32, 1.0, m(0x8a6a70), 10), 0.9, rh * 0.15, 0.6));
        if (Math.random() < 0.5) g.add(put(mesh(new T.CylinderGeometry(0.18, 0.18, rh * 0.8, 6), st.lava), 1.25, rh * 0.4, 0));
      }
      return g;
    },
    // Desert mesa: striped mesas, mushroom rocks and flowering cacti.
    canyon: function (t, side, st) {
      st.c = st.c || {};
      function m(h) { return st.c[h] || (st.c[h] = LD.toon(h)); }
      st.band = st.band || LD.toon(0xffffff); if (!st.band.map) st.band.map = bandTex();
      var g = new T.Group(), k = Math.random();
      if (k < 0.45) {
        var h = rnd(5, 15), r = rnd(2.4, 4.4);
        g.add(put(mesh(new T.CylinderGeometry(r * 0.8, r, h, 10), st.band), 0, h / 2, 0), put(mesh(new T.CylinderGeometry(r * 0.86, r * 0.82, 0.5, 10), m(0xf4a259)), 0, h + 0.25, 0));
      } else if (k < 0.65) {
        var sh = rnd(2.5, 4.5);
        g.add(put(mesh(new T.CylinderGeometry(0.7, 1.0, sh, 8), m(0xe8734a)), 0, sh / 2, 0), put(ell(1.8, 0.7, 1.8, m(0xf4a259), 10), 0, sh + 0.3, 0));
      } else {
        var ch = rnd(2.6, 4.4);
        g.add(put(mesh(new T.CylinderGeometry(0.34, 0.38, ch, 10), m(0x4fc66a)), 0, ch / 2, 0), put(mesh(new T.SphereGeometry(0.34, 10, 8), m(0x4fc66a)), 0, ch, 0));
        g.add(put(mesh(new T.CylinderGeometry(0.2, 0.2, 1.2, 8), m(0x4fc66a)), 0.7, ch * 0.55, 0), put(mesh(new T.SphereGeometry(0.2, 8, 6), m(0x4fc66a)), 0.7, ch * 0.55 + 0.6, 0));
        var arm = mesh(new T.CylinderGeometry(0.2, 0.2, 0.7, 8), m(0x4fc66a)); arm.rotation.z = HALF; g.add(put(arm, 0.35, ch * 0.45, 0));
        g.add(put(mesh(new T.SphereGeometry(0.16, 8, 6), m(0xff5fa8)), 0, ch + 0.3, 0));
      }
      return g;
    },
    // Cosmic rail: ringed planets, UFOs, little stars and tumbling rocks.
    orbit: function (t, side, st) {
      st.c = st.c || {};
      function m(h) { return st.c[h] || (st.c[h] = LD.toon(h)); }
      st.star = st.star || LD.glow(0xffe066, 2.2);
      var g = new T.Group(), y = rnd(2, 17), k = Math.random();
      if (k < 0.4) {
        var r = rnd(1.2, 3.2), col = pick([0xff8fa3, 0x7fd1ff, 0xb59cff, 0xffc15a, 0x6fe08a]);
        g.add(put(mesh(new T.SphereGeometry(r, 18, 14), m(col)), 0, y, 0));
        if (Math.random() < 0.6) { var ring = mesh(new T.TorusGeometry(r * 1.6, r * 0.08, 6, 36), m(0xfff0c8)); ring.scale.z = 0.4; ring.rotation.x = HALF - 0.35; ring.rotation.y = rnd(-0.5, 0.5); g.add(put(ring, 0, y, 0)); }
        g.add(put(ell(r * 0.34, r * 0.07, r * 0.34, m(0xffffff), 8), r * 0.35, y + r * 0.55, -r * 0.55));
      } else if (k < 0.6) {
        g.add(put(ell(1.7, 0.45, 1.7, m(0xb8c4e8), 14), 0, y, 0), put(mesh(new T.SphereGeometry(0.75, 12, 8, 0, Math.PI * 2, 0, HALF), m(0x8fe3ff)), 0, y + 0.2, 0));
        for (var i = 0; i < 5; i++) { var a = i * 1.2566; g.add(put(mesh(new T.SphereGeometry(0.1, 6, 4), st.star), Math.cos(a) * 1.45, y - 0.05, Math.sin(a) * 1.45)); }
      } else if (k < 0.82) {
        g.add(put(mesh(new T.OctahedronGeometry(rnd(0.7, 1.3), 0), st.star), 0, y, 0));
      } else {
        var ra = rnd(0.8, 1.9), geo = new T.IcosahedronGeometry(ra, 0), a2 = mesh(geo, m(pick([0x8a8fb0, 0x9a8aa8])));
        a2.rotation.set(rnd(0, 3), rnd(0, 3), 0); g.add(put(a2, 0, y, 0));
      }
      return g;
    }
  };
  B.city = B.town;

  /* ---------- extra background layer: small roadside details close to the road plus big shapes on the horizon ---------- */
  var XB = {
    town: function (t, side, st, far) {
      var m = mc(st), g = new T.Group(), k = Math.random();
      if (far) {
        if (k < 0.55) { // hot-air balloon
          var col = pick([0xff5a7a, 0xffc15a, 0x6fd1ff, 0xb59cff]), y = rnd(9, 20);
          g.add(put(ell(1.5, 1.85, 1.5, m(col), 14), 0, y, 0), put(ell(1.52, 0.5, 1.52, m(0xffffff), 12), 0, y + 0.15, 0));
          g.add(put(mesh(new T.BoxGeometry(0.7, 0.5, 0.7), m(0x8a5a3a)), 0, y - 2.5, 0));
          g.add(put(mesh(new T.CylinderGeometry(0.03, 0.03, 0.9, 4), m(0x4a3a2a)), 0.25, y - 1.95, 0.25), put(mesh(new T.CylinderGeometry(0.03, 0.03, 0.9, 4), m(0x4a3a2a)), -0.25, y - 1.95, -0.25));
        } else { // rolling green hill
          g.add(put(ell(rnd(10, 18), rnd(4, 8), rnd(8, 14), m(pick([0x62c96a, 0x74d67a, 0x58b862])), 12), 0, -0.5, 0));
        }
      } else if (k < 0.6) { // flower bush
        g.add(put(ell(0.9, 0.65, 0.9, m(0x4fc66a), 10), 0, 0.4, 0));
        for (var i = 0; i < 4; i++) g.add(put(mesh(new T.SphereGeometry(0.13, 6, 5), m(pick([0xff7aa8, 0xffe066, 0xffffff]))), rnd(-0.6, 0.6), rnd(0.6, 1.0), rnd(-0.6, 0.6)));
      } else if (k < 0.85) { // little picket fence
        for (var j = 0; j < 4; j++) g.add(put(mesh(new T.BoxGeometry(0.14, 0.7, 0.1), m(0xfff4e0)), 0, 0.35, j * 0.45 - 0.7));
        g.add(put(mesh(new T.BoxGeometry(0.08, 0.1, 1.9), m(0xfff4e0)), 0, 0.5, 0));
      } else { // lamp-post sign / mailbox
        g.add(put(mesh(new T.CylinderGeometry(0.06, 0.06, 0.9, 6), m(0x6a5a8a)), 0, 0.45, 0), put(mesh(new T.BoxGeometry(0.4, 0.3, 0.55), m(0xe8454f)), 0, 1.0, 0));
      }
      return g;
    },
    candy: function (t, side, st, far) {
      var m = mc(st), g = new T.Group(), k = Math.random();
      if (far) {
        if (k < 0.45) { // rainbow arch
          var cols = [0xff5a7a, 0xffa53c, 0xffe066, 0x6fe08a, 0x6fd1ff, 0xb59cff], R = rnd(16, 24);
          for (var i = 0; i < cols.length; i++) g.add(mesh(new T.TorusGeometry(R - i * 1.3, 0.75, 6, 28, Math.PI), m(cols[i])));
          g.rotation.y = side > 0 ? 0.5 : -0.5;
        } else { // cotton-candy cloud
          var y = rnd(12, 22), c = pick([0xffc4e8, 0xffffff, 0xc8f0ff]);
          g.add(put(ell(3.2, 1.3, 2.2, m(c), 12), 0, y, 0), put(ell(2.2, 1.1, 1.8, m(c), 12), 2.6, y - 0.2, 0.3), put(ell(2.0, 1.0, 1.6, m(c), 12), -2.5, y - 0.3, -0.3));
        }
      } else if (k < 0.6) { // gumdrop
        g.add(put(ell(0.7, 0.85, 0.7, m(pick([0xff5fa8, 0x7a5cff, 0x2fd1c0, 0xffd23f])), 12), 0, 0.5, 0));
      } else if (k < 0.85) { // cookie
        g.add(put(mesh(new T.CylinderGeometry(0.8, 0.8, 0.22, 14), m(0xe8b86a)), 0, 0.4, 0));
        for (var q = 0; q < 4; q++) g.add(put(mesh(new T.SphereGeometry(0.12, 6, 5), m(0x5a3a2a)), rnd(-0.45, 0.45), 0.55, rnd(-0.45, 0.45)));
        g.rotation.z = rnd(-0.5, 0.5);
      } else { // jelly bean pair
        g.add(put(ell(0.5, 0.3, 0.3, m(0xff5fa8), 8), 0, 0.3, 0), put(ell(0.45, 0.28, 0.28, m(0x6fe08a), 8), 0.5, 0.28, 0.3));
      }
      return g;
    },
    ice: function (t, side, st, far) {
      var m = mc(st), g = new T.Group(), k = Math.random();
      if (far) {
        var h = rnd(16, 30), r = rnd(8, 14);
        g.add(put(mesh(new T.ConeGeometry(r, h, 6), m(0xcfe8ff)), 0, h / 2 - 1, 0), put(mesh(new T.ConeGeometry(r * 0.42, h * 0.38, 6), m(0xffffff)), 0, h * 0.82, 0));
        if (k < 0.5) g.add(put(mesh(new T.ConeGeometry(r * 0.7, h * 0.65, 6), m(0xb8dcff)), r * 0.9, h * 0.3, r * 0.4));
      } else if (k < 0.5) { // snow mound
        g.add(put(ell(1.5, 0.65, 1.2, m(0xffffff), 10), 0, 0.2, 0));
      } else if (k < 0.8) { // mini pine
        g.add(put(mesh(new T.CylinderGeometry(0.1, 0.12, 0.4, 5), m(0x6a4a3a)), 0, 0.2, 0));
        for (var i = 0; i < 3; i++) g.add(put(mesh(new T.ConeGeometry(0.7 - i * 0.18, 0.8, 7), m(i === 2 ? 0xffffff : 0x2f9a7a)), 0, 0.7 + i * 0.5, 0));
      } else { // ice shard
        g.add(put(mesh(new T.ConeGeometry(0.32, 1.5, 5), m(0x9fe0ff)), 0, 0.75, 0));
      }
      return g;
    },
    magma: function (t, side, st, far) {
      var m = mc(st), g = new T.Group(), k = Math.random();
      st.lava2 = st.lava2 || LD.glow(0xff7a2a, 2.0);
      if (far) {
        var h = rnd(14, 26), r = rnd(8, 13);
        g.add(put(mesh(new T.CylinderGeometry(r * 0.28, r, h, 10), m(0x6a3a44)), 0, h / 2 - 1, 0));
        g.add(put(mesh(new T.CylinderGeometry(r * 0.3, r * 0.3, 0.4, 10), st.lava2), 0, h - 0.8, 0));
        g.add(put(ell(r * 0.34, h * 0.35, r * 0.34, st.lava2, 8), 0, h + 1.5, 0));
        g.add(put(ell(r * 0.7, 2.2, r * 0.7, m(0x4a3a48), 10), r * 0.3, h + 5, 0));
      } else if (k < 0.55) { // glowing lava rock
        g.add(put(ell(0.8, 0.55, 0.7, m(0x4a3040), 8), 0, 0.3, 0), put(mesh(new T.SphereGeometry(0.22, 8, 6), st.lava2), 0.3, 0.5, 0.3));
      } else if (k < 0.85) { // lava vent
        g.add(put(mesh(new T.CylinderGeometry(0.3, 0.55, 0.45, 8), m(0x5a3a40)), 0, 0.22, 0), put(mesh(new T.ConeGeometry(0.18, 1.3, 6), st.lava2), 0, 1.0, 0));
      } else { // charred stump
        g.add(put(mesh(new T.CylinderGeometry(0.2, 0.32, 1.2, 6), m(0x2a2028)), 0, 0.6, 0));
      }
      return g;
    },
    canyon: function (t, side, st, far) {
      var m = mc(st), g = new T.Group(), k = Math.random();
      st.band2 = st.band2 || LD.toon(0xffffff); if (!st.band2.map) st.band2.map = bandTex();
      if (far) {
        if (k < 0.7) { // huge striped mesa
          var h = rnd(12, 24), r = rnd(6, 11);
          g.add(put(mesh(new T.CylinderGeometry(r * 0.85, r, h, 9), st.band2), 0, h / 2 - 0.5, 0), put(mesh(new T.CylinderGeometry(r * 0.9, r * 0.86, 0.6, 9), m(0xf4a259)), 0, h - 0.2, 0));
        } else { // natural stone arch
          g.add(put(mesh(new T.CylinderGeometry(1.6, 2.0, 9, 8), st.band2), -4, 4.5, 0), put(mesh(new T.CylinderGeometry(1.6, 2.0, 9, 8), st.band2), 4, 4.5, 0), put(mesh(new T.BoxGeometry(10.5, 2.4, 3.2), st.band2), 0, 9.6, 0));
        }
      } else if (k < 0.5) { // dry bush
        g.add(put(mesh(new T.IcosahedronGeometry(0.55, 0), m(0x8a6a3a)), 0, 0.45, 0));
      } else if (k < 0.8) { // pebbles
        for (var i = 0; i < 3; i++) g.add(put(ell(rnd(0.25, 0.5), rnd(0.2, 0.3), rnd(0.25, 0.5), m(pick([0xc08a58, 0xa8794c, 0xd9a272])), 6), rnd(-0.7, 0.7), 0.15, rnd(-0.7, 0.7)));
      } else { // small barrel cactus
        g.add(put(ell(0.4, 0.5, 0.4, m(0x4fc66a), 8), 0, 0.45, 0), put(mesh(new T.SphereGeometry(0.1, 6, 5), m(0xff5fa8)), 0, 0.98, 0));
      }
      return g;
    },
    orbit: function (t, side, st, far) {
      var m = mc(st), g = new T.Group(), k = Math.random();
      st.star2 = st.star2 || LD.glow(0xffe066, 2.2); st.cry = st.cry || LD.glow(0x7ad8ff, 2.0);
      if (far) {
        if (k < 0.6) { // giant ringed planet
          var r = rnd(7, 14), y = rnd(12, 32), col = pick([0xff8fa3, 0x7fd1ff, 0xb59cff, 0xffc15a]);
          g.add(put(mesh(new T.SphereGeometry(r, 22, 16), m(col)), 0, y, 0));
          var ring = mesh(new T.TorusGeometry(r * 1.7, r * 0.09, 6, 48), m(0xfff0c8)); ring.scale.z = 0.35; ring.rotation.x = HALF - 0.45; g.add(put(ring, 0, y, 0));
        } else { // space station
          var y2 = rnd(10, 24);
          g.add(put(mesh(new T.CylinderGeometry(1.2, 1.2, 5, 10), m(0xb8c4e8)), 0, y2, 0));
          var arm = mesh(new T.BoxGeometry(11, 0.15, 2.4), m(0x4a6aff)); g.add(put(arm, 0, y2, 0));
          g.add(put(mesh(new T.SphereGeometry(0.3, 8, 6), st.star2), 0, y2 + 2.7, 0));
        }
      } else if (k < 0.6) { // glowing crystal
        g.add(put(mesh(new T.OctahedronGeometry(0.45, 0), st.cry), 0, rnd(0.8, 2.5), 0));
      } else if (k < 0.85) { // tiny asteroid
        g.add(put(mesh(new T.IcosahedronGeometry(rnd(0.3, 0.6), 0), m(0x8a8fb0)), 0, rnd(0.4, 2.0), 0));
      } else { // beacon
        g.add(put(mesh(new T.CylinderGeometry(0.06, 0.06, 1.6, 5), m(0x9ab0ff)), 0, 0.8, 0), put(mesh(new T.SphereGeometry(0.16, 8, 6), st.star2), 0, 1.7, 0));
      }
      return g;
    }
  };
  XB.city = XB.town;
  function mc(st) { st.c = st.c || {}; return function (h) { return st.c[h] || (st.c[h] = LD.toon(h)); }; }

  LD.buildScenery = function (t, holder) {
    var out = [], st = {}, b = B[t.scn] || B.town, aligned = t.scn === 'town' || t.scn === 'city';
    [-1, 1].forEach(function (side) {
      for (var i = 0; i < N; i++) {
        var o = b(t, side, st);
        o.position.x = side * (7 + Math.random() * (t.scn === 'orbit' ? 18 : 9));
        o.position.z = 4 - i * GAP - Math.random() * 3;
        if (!aligned) o.rotation.y = Math.random() * 6.28;
        holder.add(o); out.push(o);
      }
    });
    // Extra layer: details beside the road (even slots) and big shapes on the horizon (odd slots).
    var xb = XB[t.scn] || XB.town, X = 12;
    [-1, 1].forEach(function (side) {
      for (var j = 0; j < X; j++) {
        var far = j % 2 === 1, o2 = xb(t, side, st, far);
        o2.position.x = side * (far ? 24 + Math.random() * 34 : 4.9 + Math.random() * 1.8);
        o2.position.z = 4 - j * (LD.SCN_SPAN / X) - Math.random() * 4;
        o2.rotation.y = far ? (o2.rotation.y || 0) : Math.random() * 6.28;
        holder.add(o2); out.push(o2);
      }
    });
    return out;
  };
})();
