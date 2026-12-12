(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, scene = LD.scene;

  // Other online players, drawn as see-through runners on the same course.
  // A runner ahead of you appears further down the track, one behind you appears behind you.
  var ghosts = {}, group = new T.Group();
  scene.add(group);

  function tagTexture(name, color) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64;
    var g = c.getContext('2d');
    g.font = '700 30px system-ui, -apple-system, "Segoe UI", sans-serif';
    var w = Math.min(244, Math.ceil(g.measureText(name).width) + 34), x = (256 - w) / 2;
    g.fillStyle = 'rgba(10,8,30,0.82)';
    g.beginPath();
    if (g.roundRect) g.roundRect(x, 8, w, 48, 24); else g.rect(x, 8, w, 48);
    g.fill();
    g.lineWidth = 3; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(name, 128, 33, 220);
    var tex = new T.CanvasTexture(c);
    tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    return tex;
  }

  function build(p) {
    var sk = LD.SKINS[p.skin] || LD.SKINS[0];
    var ch = sk.make();
    var col = LD.MP_COLORS[p.slot % LD.MP_COLORS.length];
    ch.root.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { m.transparent = true; m.opacity = Math.min(m.opacity == null ? 1 : m.opacity, 0.62); m.depthWrite = false; });
    });
    var holder = new T.Group(); holder.scale.setScalar(0.6); holder.add(ch.root);
    var root = new T.Group(); root.add(holder);
    var ring = new T.Mesh(new T.RingGeometry(0.42, 0.62, 28), new T.MeshBasicMaterial({ color: LD.col(parseInt(col.slice(1), 16)), transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; root.add(ring);
    var spr = new T.Sprite(new T.SpriteMaterial({ map: tagTexture(p.name, col), transparent: true, depthTest: false, fog: false }));
    spr.scale.set(1.9, 0.475, 1); spr.position.y = 2.15; spr.renderOrder = 20; root.add(spr);
    group.add(root);
    return { id: p.id, slot: p.slot, root: root, ch: ch, d: null, x: 0, y: 0, hideAt: null, ring: ring, spr: spr };
  }

  LD.ghosts = {
    clear: function () {
      for (var id in ghosts) {
        group.remove(ghosts[id].root);
        ghosts[id].root.traverse(function (o) { if (o.geometry && !o.userData.shared) { try { o.geometry.dispose(); } catch (e) {} } if (o.material && o.material.map) o.material.map.dispose(); });
      }
      ghosts = {};
    },
    setup: function (cfg, myId) {
      LD.ghosts.clear();
      cfg.players.forEach(function (p) { if (p.id !== myId) ghosts[p.id] = build(p); });
    },
    // id -> { shown, gap } so the HUD can mark friends that are out of view
    state: function () { var o = {}; for (var id in ghosts) o[id] = { shown: !!ghosts[id].shown, gap: ghosts[id].gap }; return o; },
    update: function (dt, myDist, time) {
      var live = LD.multi.live, tnow = performance.now();
      for (var id in ghosts) {
        var g = ghosts[id], L = live[id];
        if (!L || L.d == null) {
          g.shown = false;
          // Before the first update arrives, line up on the start grid.
          if (LD.game.state === 'countdown') { L = { d: 0, x: LD.LANES[g.slot % 3], y: 0, st: 'p', t: tnow }; g.x = L.x; }
          else { g.root.visible = false; g.shown = false; continue; }
        }
        var est = L.d + (L.v || 0) * Math.max(0, Math.min(0.35, (tnow - L.t) / 1000));
        if (L.st === 'o') est = L.d;
        g.d = g.d == null ? est : g.d + (est - g.d) * Math.min(1, dt * 9);
        g.x += ((L.x || 0) - g.x) * Math.min(1, dt * 12);
        g.y = L.y || 0;
        var z = -(g.d - myDist);
        var over = L.st === 'o';
        if (over && g.hideAt == null) g.hideAt = tnow + 5000;
        // Draw anyone within camera range: up to 6.5 m behind the runner and 170 m ahead.
        // Players outside that window are shown by the edge markers (LD.mpEdge) instead of silently vanishing.
        var hidden = (g.hideAt != null && tnow > g.hideAt) || z > 6.5 || z < -170;
        g.root.visible = !hidden; g.shown = !hidden; g.gap = g.d - myDist;
        if (hidden) continue;
        g.root.position.set(g.x, g.y, z);
        g.root.rotation.z = over ? 0 : -((L.x || 0) - g.x) * 0.12;
        LD.animChar(time, over ? 'dead' : (g.y > 0.05 ? 'air' : 'run'), 0.7, g.ch);
        var sc = Math.max(0.9, Math.min(4.2, 1 + (-z) / 30));
        g.spr.scale.set(1.9 * sc, 0.475 * sc, 1);
      }
    }
  };
})();
