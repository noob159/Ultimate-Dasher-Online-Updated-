/* Ambient background life: floating particles that suit each world
   (fireflies, sprinkles, snow, embers, desert dust, stars). Drifts with the road. */
(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, scene = LD.scene;
  var N = 240, FAR = -110, NEAR = 5.5;

  var LOOKS = {
    dusk:   { colors: [0xffe27a, 0xffc15a, 0xffb3c8], size: 0.3, vy: [0.1, 0.45], sway: 0.9, ymax: 7, xr: 24, add: true, op: 0.95 },
    neon:   { colors: [0xff5fa8, 0x7a5cff, 0x2fd1c0, 0xffd23f, 0xffffff], size: 0.32, vy: [-1.8, -0.9], sway: 0.5, ymax: 15, xr: 22, add: false, op: 1 },
    ice:    { colors: [0xffffff, 0xdff3ff, 0xbfe0ff], size: 0.3, vy: [-1.7, -0.8], sway: 1.3, ymax: 15, xr: 22, add: false, op: 0.95 },
    magma:  { colors: [0xff7a2a, 0xffb347, 0xffe07a], size: 0.28, vy: [1.0, 2.8], sway: 0.7, ymax: 14, xr: 22, add: true, op: 0.95 },
    canyon: { colors: [0xffe0a0, 0xfff6d0, 0xffc880], size: 0.22, vy: [-0.15, 0.2], sway: 0.6, ymax: 8, xr: 26, add: true, op: 0.65, wind: 1.6 },
    orbit:  { colors: [0xffffff, 0x9ad0ff, 0xff7ad0, 0x5dffb0], size: 0.36, vy: [-0.1, 0.1], sway: 0.25, ymax: 26, xr: 40, add: true, op: 1 }
  };

  // Soft round dot so particles are not hard squares.
  var c = LD.cv(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  var dot = new T.CanvasTexture(c);

  var pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  var geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  var mat = new T.PointsMaterial({ size: 0.3, map: dot, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true, opacity: 1 });
  var pts = new T.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 2;
  scene.add(pts);

  var look = LOOKS.dusk, vy = new Float32Array(N), ph = new Float32Array(N), pendingScroll = 0, tm = 0, tmpC = new T.Color();

  function place(i, anywhere) {
    var x = (Math.random() * 2 - 1) * look.xr;
    if (Math.abs(x) < 1.2) x += x < 0 ? -1.8 : 1.8;          // keep the very middle of the road clear
    pos[i * 3] = x;
    pos[i * 3 + 1] = Math.random() * look.ymax + 0.2;
    pos[i * 3 + 2] = anywhere ? FAR + Math.random() * (NEAR - FAR) : FAR - Math.random() * 12;
    vy[i] = look.vy[0] + Math.random() * (look.vy[1] - look.vy[0]);
    ph[i] = Math.random() * 6.28;
    tmpC.setHex(look.colors[(Math.random() * look.colors.length) | 0]);
    col[i * 3] = tmpC.r; col[i * 3 + 1] = tmpC.g; col[i * 3 + 2] = tmpC.b;
  }
  function applyLook(id) {
    look = LOOKS[id] || LOOKS.dusk;
    mat.size = look.size; mat.opacity = look.op;
    mat.blending = look.add ? T.AdditiveBlending : T.NormalBlending; mat.needsUpdate = true;
    for (var i = 0; i < N; i++) place(i, true);
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }

  // follow the road's scroll and the active world
  var baseScroll = LD.scrollWorld, baseApply = LD.applyTrack;
  LD.scrollWorld = function (d) { baseScroll(d); pendingScroll += d; };
  LD.applyTrack = function (i) { baseApply(i); applyLook(LD.track && LD.track.id); };
  applyLook(LD.track && LD.track.id);

  LD.ambient = {
    update: function (dt) {
      tm += dt;
      var i, p, ys = look.ymax, sc = pendingScroll; pendingScroll = 0;
      for (i = 0; i < N; i++) {
        p = i * 3;
        pos[p] += (Math.sin(tm * 0.9 + ph[i]) * look.sway + (look.wind || 0)) * dt;
        pos[p + 1] += vy[i] * dt;
        pos[p + 2] += sc;
        if (pos[p + 2] > NEAR || pos[p + 1] < 0.05 || pos[p + 1] > ys + 1 || pos[p] > look.xr + 8) {
          place(i, false);
          if (vy[i] < 0) pos[p + 1] = ys * (0.7 + Math.random() * 0.3);      // falling things start high
          else if (vy[i] > 0.5) pos[p + 1] = Math.random() * 1.0 + 0.1;       // rising things start low
        }
      }
      geo.attributes.position.needsUpdate = true;
      if (look.add && look.op < 1) mat.opacity = look.op; 
    }
  };
})();
