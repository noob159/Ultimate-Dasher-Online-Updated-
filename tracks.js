(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, scene = LD.scene, col = LD.col, css = LD.hex;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, rx, ry) {
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = Math.min(8, LD.renderer.capabilities.getMaxAnisotropy());
    if (srgb) t.encoding = T.sRGBEncoding;
    if (rx) t.repeat.set(rx, ry);
    return t;
  }
  LD.cv = cv; LD.tex = tex;

  var TN = LD.toon;
  var M = LD.mats = {
    block: TN(0xffffff), bar: TN(0xffffff), cap: TN(0xffffff, 0xffffff, 0.7),
    gate: TN(0xff4d6d, 0xff4d6d, 1.3), spin: TN(0xff4d6d, 0xff4d6d, 0.5),
    coin: TN(0xffd23d, 0x9a6200, 0.7), rim: TN(0xfff0b0, 0x6a4a00, 0.3),
    bossBody: TN(0x4a1f3a), bossHead: TN(0x8a2f45, 0xff2a4a, 0.5), bossEye: LD.glow(0xfff36b, 2.4),
    bossStalkerBody: TN(0x153f5e), bossStalkerHead: TN(0x1f7a95, 0x25f4ee, 0.55), bossStalkerEye: LD.glow(0x7ef9ff, 2.6),
    bossWeaverBody: TN(0x4e2812), bossWeaverHead: TN(0xb4551a, 0xff9f1c, 0.55), bossWeaverEye: LD.glow(0xffe66d, 2.6)
  };

  /* ---------- track data ---------- */
  LD.TRACKS = [
    { id: 'dusk', name: 'Sunset Town', tag: 'Cosy little town at golden hour', sky: [0x5a3fd0, 0xff7aa0, 0xffd27a], sun: 0xfff0a0, sunY: 0.09, stars: 0, cloud: 1.0, cCl: 0xffb3c8, glow: 1, fog: [42, 125],
      road: 0x5a4c8c, rough: 0.9, detail: 'tiles', edge: 0xffd23f, dash: 0xffffff, hs: 0xffe6f2, hg: 0x7a5aa8, hi: 0.8, sunL: 0xffd9a8, sunI: 1.5, rimC: 0xff88c8, rimI: 0.5, rail: 0xffe6f2,
      scn: 'town', bld: [0xff8fa3, 0xffc15a, 0x7fd1ff, 0xb59cff, 0xfff0c8], lamps: true, bloom: 0.3, ground: 0x62c96a,
      block: 0xff5a7a, bar: 0xffa53c, gate: 0xff4d8d, spin: 0xff5a7a, accent: 0xffb03c },
    { id: 'neon', name: 'Candy Land', tag: 'Lollipops, cupcakes and sprinkles', sky: [0xff8fd0, 0xffc4e8, 0xfff3d0], sun: 0xfff6c0, sunY: 0.13, stars: 0, cloud: 1.0, cCl: 0xffffff, glow: 1, fog: [40, 120],
      road: 0xff9ec4, rough: 0.9, detail: 'tiles', edge: 0xffffff, dash: 0xfff6c0, hs: 0xffffff, hg: 0xffb3d9, hi: 0.9, sunL: 0xfff0e0, sunI: 1.4, rimC: 0xa0e0ff, rimI: 0.5, rail: 0xffffff,
      scn: 'candy', lamps: false, bloom: 0.25, ground: 0xb8f0d0,
      block: 0x7a5cff, bar: 0x2fd1c0, gate: 0xffd23f, spin: 0x7a5cff, accent: 0xff5fa8 },
    { id: 'ice', name: 'Snowy Peaks', tag: 'Fluffy pines, igloos and snowmen', sky: [0x4aa0ff, 0x9ad4ff, 0xeaf8ff], sun: 0xffffff, sunY: 0.14, stars: 0, cloud: 0.9, cCl: 0xffffff, glow: 0.8, fog: [38, 120],
      road: 0xbfe0ff, rough: 0.5, detail: 'tiles', edge: 0x2a8fff, dash: 0xffffff, hs: 0xeaf6ff, hg: 0x8ab4e0, hi: 0.9, sunL: 0xffffff, sunI: 1.5, rimC: 0x9ac4ff, rimI: 0.5, rail: 0x7ac8ff,
      scn: 'ice', bloom: 0.25, ground: 0xf6fcff, block: 0x2b6cff, bar: 0x8a5cff, gate: 0x2b6cff, spin: 0x8a5cff, accent: 0x3aa8ff },
    { id: 'magma', name: 'Volcano Island', tag: 'Smoking volcanoes and lava pools', sky: [0x4a1260, 0xff5a5a, 0xffb347], sun: 0xffe07a, sunY: 0.08, stars: 0, cloud: 0.9, cCl: 0xffa070, glow: 1.2, fog: [34, 105],
      road: 0x6a4448, rough: 0.9, detail: 'lava', gridCol: 0xff7a2a, edge: 0xff7a2a, dash: 0xffd23f, hs: 0xffc8a0, hg: 0x5a2a3a, hi: 0.7, sunL: 0xffb27a, sunI: 1.5, rimC: 0xff5a3b, rimI: 0.7, rail: 0xffb27a,
      scn: 'magma', bloom: 0.5, ground: 0x4a3238, block: 0xffa01f, bar: 0xffd23f, gate: 0xff5a1f, spin: 0xffa01f, accent: 0xff7a3a },
    { id: 'canyon', name: 'Desert Mesa', tag: 'Striped mesas and flowering cacti', sky: [0x3a9be8, 0x9ad8ff, 0xfff0c0], sun: 0xfff6d0, sunY: 0.2, stars: 0, cloud: 0.8, cCl: 0xffffff, glow: 1, fog: [42, 135],
      road: 0xd0a074, rough: 0.9, detail: 'tiles', edge: 0xffffff, dash: 0xfff0c8, hs: 0xfff6e0, hg: 0xb8784a, hi: 0.85, sunL: 0xfff0d0, sunI: 1.7, rimC: 0x88aaff, rimI: 0.35, rail: 0xfff0c8,
      scn: 'canyon', bloom: 0.2, ground: 0xf4b878, block: 0x2f7fbf, bar: 0xe84a3a, gate: 0x2f7fbf, spin: 0xe84a3a, accent: 0xffa347 },
    { id: 'orbit', name: 'Cosmic Rail', tag: 'Ringed planets, UFOs and stars', sky: [0x0a0630, 0x3a1a8a, 0x8a4ae0], sun: 0xbfe0ff, sunY: 0.15, stars: 1.4, cloud: 0.7, cCl: 0xb07aff, glow: 1, fog: [40, 130],
      road: 0x2a2a5a, rough: 0.6, detail: 'grid', gridCol: 0x7a9bff, edge: 0x5dffb0, dash: 0xbfe0ff, hs: 0xb8c8ff, hg: 0x30286a, hi: 0.75, sunL: 0xdbe8ff, sunI: 1.3, rimC: 0xff7ad0, rimI: 0.8, rail: 0x9ab0ff,
      scn: 'orbit', bloom: 0.7, void: true, ground: 0x0a0a22, block: 0xff7a3a, bar: 0x5dffb0, gate: 0xff7ad0, spin: 0xff7a3a, accent: 0x9ad0ff }
  ];

  /* ---------- sky dome and reflections ---------- */
  var skyU = {
    cTop: { value: new T.Color() }, cMid: { value: new T.Color() }, cHor: { value: new T.Color() }, cSun: { value: new T.Color() }, cCl: { value: new T.Color() },
    sunY: { value: 0.1 }, stars: { value: 0 }, cloud: { value: 0.5 }, glow: { value: 1 }, time: { value: 0 }
  };
  var skyV = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  var skyF = [
    'varying vec3 vDir; uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cHor; uniform vec3 cSun; uniform vec3 cCl;',
    'uniform float sunY; uniform float stars; uniform float cloud; uniform float glow; uniform float time;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
    'float noise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }',
    'float fbm(vec2 p){ float v=0.0; float a=0.5; for(int i=0;i<3;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }',
    'void main(){',
    '  vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0); float hb = floor(h * 8.0) / 8.0;',
    '  vec3 c = mix(cHor, cMid, smoothstep(0.0, 0.25, hb)); c = mix(c, cTop, smoothstep(0.2, 0.9, hb));',
    '  vec3 sd = normalize(vec3(0.0, sunY, -1.0)); float s = max(dot(d, sd), 0.0);',
    '  float halo = (step(0.985, s) * 0.2 + step(0.93, s) * 0.12) * glow;',
    '  c += cSun * halo; c = mix(c, cSun * 1.5, step(0.9972, s));',
    '  if (d.y > 0.0) {',
    '    vec2 uv = d.xz / (d.y + 0.2) * 1.8 + vec2(time * 0.014, 0.0);',
    '    float n = fbm(uv); float cl = step(0.56, n) * cloud * smoothstep(0.0, 0.14, h);',
    '    c = mix(c, cCl * (0.8 + 0.25 * step(0.66, n)), cl * 0.92);',
    '    vec2 sp = d.xz / (d.y + 0.35) * 48.0;',
    '    float tw = 0.6 + 0.4 * sin(time * 3.0 + hash(floor(sp)) * 30.0);',
    '    c += vec3(step(0.985, hash(floor(sp))) * stars * tw * smoothstep(0.08, 0.4, h));',
    '  }',
    '  gl_FragColor = vec4(c, 1.0);',
    '  #include <encodings_fragment>',
    '}'
  ].join('\n');
  function skyMat() { return new T.ShaderMaterial({ uniforms: skyU, vertexShader: skyV, fragmentShader: skyF, side: T.BackSide, depthWrite: false, fog: false }); }
  var sky = new T.Mesh(new T.SphereGeometry(240, 32, 16), skyMat());
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);
  var envRT = null;
  function buildEnv() {
    try {
      var pm = new T.PMREMGenerator(LD.renderer), es = new T.Scene();
      es.add(new T.Mesh(new T.SphereGeometry(50, 24, 12), skyMat()));
      var rt = pm.fromScene(es, 0.02);
      if (envRT) envRT.dispose();
      envRT = rt; scene.environment = rt.texture; pm.dispose();
    } catch (e) { scene.environment = null; }
  }
  LD.updateSky = function (time, pos) { skyU.time.value = time % 1000; sky.position.copy(pos); };

  /* ---------- the lane: raised road slab, kerbs, verge, retaining wall ---------- */
  // Cross-section (x, metres from the centre line):
  //   0 .. 3.2    road surface (3 lanes, 2 m each, plus a 0.2 m shoulder)
  //   3.2 .. 3.7  striped kerb, 0.3 m tall, with a glowing inner edge
  //   3.7 .. 4.9  verge (tiles) with posts, a low rail and lamps
  //   4.9         retaining wall dropping to the ground, so the road reads as a raised causeway
  var ROAD_W = 6.4, LEN = 280, ZC = -120, GROUND_Y = -0.45, VERGE_Y = 0.06;
  var LANE = {
    dusk:   { curbA: 0xffd23f, curbB: 0xffffff, verge: 0xcbbbe8, verge2: 0xb9a7dc, wall: 0x4a3a78, wallTop: 0xffd23f },
    neon:   { curbA: 0xff5fa8, curbB: 0xffffff, verge: 0xcdf2e0, verge2: 0xb7e6d0, wall: 0xff8fc0, wallTop: 0xffffff },
    ice:    { curbA: 0x2a8fff, curbB: 0xffffff, verge: 0xd9ecff, verge2: 0xc2def8, wall: 0x7ab8f0, wallTop: 0xffffff },
    magma:  { curbA: 0xff7a2a, curbB: 0x2e1c20, verge: 0x5c3c42, verge2: 0x4e3036, wall: 0x2e1c20, wallTop: 0xff7a2a },
    canyon: { curbA: 0xe84a3a, curbB: 0xfff0c8, verge: 0xeccb96, verge2: 0xdcb27c, wall: 0xb8784a, wallTop: 0xfff0c8 },
    orbit:  { curbA: 0x5dffb0, curbB: 0x23235a, verge: 0x262656, verge2: 0x1e1e48, wall: 0x14143a, wallTop: 0x5dffb0 }
  };

  // Road surface. One texture tile is 6.4 m wide x 12.8 m long (40 px per metre).
  // Lane boundaries sit at x = +-1 m, which is u = 88 px and 168 px, exactly under the dashed lane lines.
  function roadTextures(t) {
    var W = 256, H = 512, c = cv(W, H), g = c.getContext('2d'), i, j, x, y, L, laneX = [8, 88, 168];
    g.fillStyle = css(t.road); g.fillRect(0, 0, W, H);
    // lane panels: centre lane a touch brighter so the middle reads as "home"
    for (L = 0; L < 3; L++) {
      var lg = g.createLinearGradient(laneX[L], 0, laneX[L] + 80, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0.00)'); lg.addColorStop(0.5, 'rgba(255,255,255,' + (L === 1 ? 0.10 : 0.05) + ')'); lg.addColorStop(1, 'rgba(255,255,255,0.00)');
      g.fillStyle = lg; g.fillRect(laneX[L], 0, 80, H);
      // paver seams, staggered lane to lane like bricks
      for (i = 0; i < 8; i++) {
        y = i * 64 + (L % 2 ? 32 : 0);
        g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(laneX[L] + 2, y, 76, 2);
        g.fillStyle = 'rgba(255,255,255,0.11)'; g.fillRect(laneX[L] + 2, y + 2, 76, 2);
      }
    }
    // shoulders and grooves between lanes
    g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(0, 0, 8, H); g.fillRect(248, 0, 8, H);
    [88, 168].forEach(function (gx) {
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(gx - 3, 0, 6, H);
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(gx + 3, 0, 2, H);
    });
    // faint forward chevrons in every lane (point up the canvas = away from the camera)
    g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
    for (L = 0; L < 3; L++) {
      var cx = laneX[L] + 40;
      for (j = 0; j < 2; j++) { y = 120 + j * 256; for (i = 0; i < 2; i++) { g.beginPath(); g.moveTo(cx - 17, y + 18 + i * 22); g.lineTo(cx, y + i * 22); g.lineTo(cx + 17, y + 18 + i * 22); g.stroke(); } }
    }
    // per-world surface detail, flat and cartoon (no grain)
    if (t.id === 'neon') {
      var sp = ['#ff5fa8', '#ffffff', '#5de0c8', '#ffd23f', '#7a5cff'];
      for (i = 0; i < 46; i++) { g.save(); g.translate(8 + Math.random() * 240, Math.random() * H); g.rotate(Math.random() * 6.28); g.fillStyle = sp[i % sp.length]; g.globalAlpha = 0.7; g.fillRect(-5, -2, 10, 4); g.restore(); }
    } else if (t.id === 'canyon') {
      g.fillStyle = 'rgba(120,70,30,0.20)';
      for (i = 0; i < 30; i++) { g.beginPath(); g.ellipse(8 + Math.random() * 240, Math.random() * H, rnd(3, 7), rnd(2, 4), 0, 0, 6.2832); g.fill(); }
    } else if (t.id === 'dusk') {
      g.fillStyle = 'rgba(255,214,120,0.55)';
      for (L = 0; L < 3; L++) for (i = 0; i < 4; i++) g.fillRect(laneX[L] + 38, i * 128 + 60, 4, 10);   // little cat-eye reflectors
    } else if (t.detail === 'ice') {
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3;
      for (i = 0; i < 6; i++) { x = 10 + Math.random() * 230; y = Math.random() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(10, 26), y + rnd(8, 20)); g.stroke(); }
    }
    if (t.id === 'ice') {
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (i = 0; i < 28; i++) { x = 10 + Math.random() * 236; y = Math.random() * H; g.fillRect(x, y - 3, 2, 6); g.fillRect(x - 3, y - 1, 8, 2); }
    }
    var ec = null;
    if (t.detail === 'grid' || t.detail === 'lava') {
      ec = cv(256, 512); var e = ec.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, 256, 512);
      e.strokeStyle = css(t.gridCol); e.lineCap = 'round'; e.lineJoin = 'round';
      if (t.detail === 'grid') {
        e.lineWidth = 3; for (i = 0; i <= 512; i += 64) { e.beginPath(); e.moveTo(8, i); e.lineTo(248, i); e.stroke(); }
        e.lineWidth = 5; [8, 88, 168, 248].forEach(function (gx) { e.beginPath(); e.moveTo(gx, 0); e.lineTo(gx, 512); e.stroke(); });
      } else {
        e.lineWidth = 6;
        for (i = 0; i < 9; i++) { e.beginPath(); x = 12 + Math.random() * 230; y = Math.random() * 512; e.moveTo(x, y); for (j = 0; j < 4; j++) { x = Math.max(10, Math.min(246, x + rnd(-26, 26))); y += rnd(14, 50); e.lineTo(x, y); } e.stroke(); }
      }
    }
    return { map: tex(c, true, 1, LEN / 12.8), rough: null, emis: ec ? tex(ec, true, 1, LEN / 12.8) : null };
  }
  function groundTexture(t) {
    var c = cv(128, 128), g = c.getContext('2d');
    g.fillStyle = css(t.ground); g.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 7; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.07)'; g.beginPath(); g.ellipse(rnd(0, 128), rnd(0, 128), rnd(10, 26), rnd(6, 14), 0, 0, 6.2832); g.fill(); }
    return tex(c, true, 35, 70);
  }
  function hazardTex(hex) {
    var c = cv(64, 64), g = c.getContext('2d');
    g.fillStyle = css(hex); g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.save(); g.translate(32, 32); g.rotate(-Math.PI / 4);
    for (var k = -6; k < 7; k++) g.fillRect(k * 20 - 5, -70, 10, 140);
    g.restore();
    return tex(c, true);
  }
  // Kerb stripes, 1.2 m per colour. The top face runs its texture along v, the side faces along u, so there are two versions.
  function kerbTexture(a, b, alongU) {
    var c = alongU ? cv(64, 16) : cv(16, 64), g = c.getContext('2d');
    g.fillStyle = css(a); g.fillRect(0, 0, 64, 64); g.fillStyle = css(b);
    if (alongU) { g.fillRect(32, 0, 32, 16); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, 0, 2, 16); g.fillRect(32, 0, 2, 16); }
    else { g.fillRect(0, 32, 16, 32); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, 0, 16, 2); g.fillRect(0, 32, 16, 2); }
    var t = tex(c, true, alongU ? LEN / 2.4 : 1, alongU ? 1 : LEN / 2.4);
    return t;
  }
  // Verge: soft two-tone square tiles, 0.6 m a side.
  function vergeTexture(a, b) {
    var c = cv(64, 64), g = c.getContext('2d');
    g.fillStyle = css(a); g.fillRect(0, 0, 64, 64); g.fillStyle = css(b); g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
    g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, 31, 64, 2); g.fillRect(31, 0, 2, 64); g.fillRect(0, 0, 64, 1); g.fillRect(0, 0, 1, 64);
    return tex(c, true);
  }
  // Retaining wall: a bright cap line, then a darker wall with soft courses.
  function wallTexture(base, capHex) {
    var c = cv(16, 128), g = c.getContext('2d');
    g.fillStyle = css(base); g.fillRect(0, 0, 16, 128);
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (var i = 1; i < 4; i++) g.fillRect(0, i * 32, 16, 3);
    g.fillStyle = css(capHex); g.fillRect(0, 0, 16, 14);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 14, 16, 3);
    return tex(c, true);
  }

  var floor = new T.Mesh(new T.PlaneGeometry(ROAD_W, LEN), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, ZC); floor.receiveShadow = true;
  var outer = new T.Mesh(new T.PlaneGeometry(140, LEN), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 }));
  outer.rotation.x = -Math.PI / 2; outer.position.set(0, GROUND_Y, ZC); outer.receiveShadow = true;
  // dark base under the road so you never see through the causeway
  var base = new T.Mesh(new T.BoxGeometry(ROAD_W, 0.6, LEN), LD.toon(0x20183a)); base.position.set(0, -0.34, ZC);
  scene.add(floor, outer, base);

  var edgeMat = LD.glow(0xff8a5c, 1.6), dashMat = LD.glow(0xffffff, 1.2), railMat = LD.toon(0xffffff);
  var kerbTopMat = new T.MeshToonMaterial({ color: 0xffffff }), kerbFaceMat = new T.MeshToonMaterial({ color: 0xffffff }), kerbFaceMatL = new T.MeshToonMaterial({ color: 0xffffff });
  var vergeMat = new T.MeshToonMaterial({ color: 0xffffff }), wallMat = new T.MeshToonMaterial({ color: 0xffffff });
  var darkMat = LD.toon(0x1a1230);
  // Scrolling textures: moving a texture offset is far cheaper than moving hundreds of meshes.
  // Each entry names a texture in `cur`, the axis to move, and the offset change per metre travelled.
  var scrollTex = [{ key: 'road', axis: 'y', k: 1 / 12.8 }];
  // du/dz of a texture axis on one face of a box, measured from the geometry itself so the direction is always right.
  function slope(geo, face, axis) {
    var grp = null, i; for (i = 0; i < geo.groups.length; i++) if (geo.groups[i].materialIndex === face) grp = geo.groups[i];
    var ix = geo.index, pos = geo.attributes.position, uv = geo.attributes.uv, a = null, b = null;
    for (i = grp.start; i < grp.start + grp.count; i++) {
      var k = ix.getX(i), z = pos.getZ(k), u = axis === 'x' ? uv.getX(k) : uv.getY(k);
      if (!a) a = { z: z, u: u }; else if (Math.abs(z - a.z) > 1 && !b) b = { z: z, u: u };
    }
    return (b.u - a.u) / (b.z - a.z);
  }
  function addScroll(key, geo, face, axis, unit) { scrollTex.push({ key: key, axis: axis, k: -slope(geo, face, axis) * LEN / unit }); }
  var curbGeo = new T.BoxGeometry(0.5, 0.3, LEN);                       // faces: 0 +x, 1 -x, 2 top, 3 bottom
  var vergeGeo = new T.BoxGeometry(1.7, 0.6, LEN);
  addScroll('kerbTop', curbGeo, 2, 'y', 2.4); addScroll('kerbFace', curbGeo, 0, 'x', 2.4); addScroll('kerbFaceL', curbGeo, 1, 'x', 2.4); addScroll('verge', vergeGeo, 2, 'y', 1.2);
  var curbs = [], verges = [], sideSet = [-1, 1];
  sideSet.forEach(function (s) {
    var cm = [kerbFaceMat, kerbFaceMatL, kerbTopMat, darkMat, darkMat, darkMat];
    var k = new T.Mesh(curbGeo, cm); k.position.set(s * 3.45, 0.15, ZC); k.castShadow = false; scene.add(k); curbs.push(k);
    var vm = [wallMat, wallMat, vergeMat, darkMat, darkMat, darkMat];
    var v = new T.Mesh(vergeGeo, vm); v.position.set(s * 4.05, VERGE_Y - 0.3, ZC); scene.add(v); verges.push(v);
  });
  // glowing light strip along the inside face of the kerb
  var glowGeo = new T.BoxGeometry(0.05, 0.07, LEN);
  var glowStrips = sideSet.map(function (s) { var m = new T.Mesh(glowGeo, edgeMat); m.position.set(s * 3.19, 0.2, ZC); scene.add(m); return m; });
  // low rail on the verge
  var rails = sideSet.map(function (s) {
    var g = new T.Group();
    var top = new T.Mesh(new T.BoxGeometry(0.12, 0.12, LEN), railMat); top.position.set(0, 0.68, ZC);
    g.add(top); g.position.x = s * 4.55; return g;
  });
  rails.forEach(function (r) { scene.add(r); });

  var scrollers = [];
  function scroller(list, span, limit) { scrollers.push({ list: list, span: span, limit: limit }); return list; }
  // lane dividers: rounded glowing dashes, 1 m either side of the centre
  var dashGeo = new T.BoxGeometry(0.16, 0.03, 2.0), dashes = [], posts = [], lamps = [];
  [-1, 1].forEach(function (x) { for (var i = 0; i < 19; i++) { var m = new T.Mesh(dashGeo, dashMat); m.position.set(x, 0.025, 4 - i * 6); scene.add(m); dashes.push(m); } });
  scroller(dashes, 19 * 6, 6);
  var postGeo = new T.CylinderGeometry(0.09, 0.11, 0.7, 8);
  [-1, 1].forEach(function (s) { for (var i = 0; i < 28; i++) { var p = new T.Mesh(postGeo, railMat); p.position.set(s * 4.55, VERGE_Y + 0.35, 4 - i * 5); scene.add(p); posts.push(p); } });
  scroller(posts, 28 * 5, 6);
  var poleMat = LD.toon(0xe8e2f4), bulbMat = LD.glow(0xfff0c8, 3);
  [-1, 1].forEach(function (s) {
    for (var i = 0; i < 6; i++) {
      var g = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 5, 8), poleMat); pole.position.y = 2.5;
      var arm = new T.Mesh(new T.BoxGeometry(1.1, 0.07, 0.07), poleMat); arm.position.set(-s * 0.5, 5, 0);
      var bulb = new T.Mesh(new T.BoxGeometry(0.4, 0.07, 0.2), bulbMat); bulb.position.set(-s * 1.0, 4.95, 0);
      g.add(pole, arm, bulb); g.position.set(s * 4.75, VERGE_Y, 4 - i * 24); scene.add(g); lamps.push(g);
    }
  });
  scroller(lamps, 6 * 24, 10);
  var sceneryHolder = new T.Group(), scenery = [];
  sceneryHolder.position.y = GROUND_Y;      // scenery stands on the lowered ground
  scene.add(sceneryHolder);

  var cur = { road: null, ground: null, haz1: null, haz2: null, kerbTop: null, kerbFace: null, kerbFaceL: null, verge: null, wall: null };
  LD.scrollWorld = function (d) {
    var i, k, s, m;
    for (k = 0; k < scrollers.length; k++) { s = scrollers[k]; for (i = 0; i < s.list.length; i++) { m = s.list[i]; m.position.z += d; if (m.position.z > s.limit) m.position.z -= s.span; } }
    for (i = 0; i < scenery.length; i++) { m = scenery[i]; m.position.z += d; if (m.position.z > 12) m.position.z -= LD.SCN_SPAN + Math.random() * 2; }
    for (i = 0; i < scrollTex.length; i++) { s = scrollTex[i]; if (cur[s.key]) cur[s.key].offset[s.axis] += d * s.k; }
    if (outer.material.map) outer.material.map.offset.y += d / 4;
  };
  // Light strengths come from the track, scaled so the post-processing buffer never clips to white.
  LD.relight = function () {
    var t = LD.track; if (!t) return; var k = LD.lightK || 1;
    LD.hemi.intensity = t.hi * k; LD.sun.intensity = t.sunI * k; LD.rim.intensity = t.rimI * k;
  };
  LD.applyTrack = function (i) {
    var t = LD.TRACKS[i] || LD.TRACKS[0];
    LD.trackIndex = LD.TRACKS.indexOf(t); LD.track = t;
    scene.fog.color.copy(col(t.sky[2])); scene.fog.near = t.fog[0]; scene.fog.far = t.fog[1];
    skyU.cTop.value.copy(col(t.sky[0])); skyU.cMid.value.copy(col(t.sky[1])); skyU.cHor.value.copy(col(t.sky[2]));
    skyU.cSun.value.copy(col(t.sun)); skyU.cCl.value.copy(col(t.cCl));
    skyU.sunY.value = t.sunY; skyU.stars.value = t.stars; skyU.cloud.value = t.cloud; skyU.glow.value = t.glow;
    LD.hemi.color.copy(col(t.hs)); LD.hemi.groundColor.copy(col(t.hg)); LD.sun.color.copy(col(t.sunL)); LD.rim.color.copy(col(t.rimC));
    LD.relight();

    if (cur.roadSet) { cur.roadSet.map.dispose(); if (cur.roadSet.emis) cur.roadSet.emis.dispose(); }
    if (cur.ground) cur.ground.dispose();
    var rt = roadTextures(t), fm = floor.material, ls = LANE[t.id] || LANE.dusk;
    cur.road = rt.map; cur.roadSet = rt;
    fm.map = rt.map; fm.roughnessMap = null; fm.bumpMap = null; fm.roughness = 1;
    fm.emissiveMap = rt.emis; fm.emissive = rt.emis ? new T.Color(0xffffff) : new T.Color(0x000000); fm.emissiveIntensity = t.detail === 'lava' ? 1.4 : 1.0;
    fm.metalness = 0; fm.needsUpdate = true;
    cur.ground = groundTexture(t); outer.material.map = cur.ground; outer.material.roughness = 1;
    outer.material.needsUpdate = true; outer.visible = !t.void;

    ['kerbTop', 'kerbFace', 'kerbFaceL', 'verge', 'wall'].forEach(function (k) { if (cur[k]) cur[k].dispose(); });
    cur.kerbTop = kerbTexture(ls.curbA, ls.curbB, false);
    cur.kerbFace = kerbTexture(ls.curbA, ls.curbB, true); cur.kerbFaceL = kerbTexture(ls.curbA, ls.curbB, true);
    cur.verge = vergeTexture(ls.verge, ls.verge2); cur.verge.repeat.set(1.7 / 1.2, LEN / 1.2);
    cur.wall = wallTexture(ls.wall, ls.wallTop); cur.wall.repeat.set(1, 1);
    kerbTopMat.map = cur.kerbTop; kerbFaceMat.map = cur.kerbFace; kerbFaceMatL.map = cur.kerbFaceL; vergeMat.map = cur.verge; wallMat.map = cur.wall;
    [kerbTopMat, kerbFaceMat, kerbFaceMatL, vergeMat, wallMat].forEach(function (m) { m.needsUpdate = true; });

    edgeMat.color.copy(col(t.edge)); edgeMat.emissive.copy(col(t.edge)); railMat.color.copy(col(t.rail || t.accent));
    dashMat.color.copy(col(t.dash)); dashMat.emissive.copy(col(t.dash));
    lamps.forEach(function (l) { l.visible = !!t.lamps; });
    if (cur.haz1) cur.haz1.dispose(); if (cur.haz2) cur.haz2.dispose();
    cur.haz1 = hazardTex(t.block); cur.haz2 = hazardTex(t.bar);
    M.block.map = cur.haz1; M.bar.map = cur.haz2; M.block.needsUpdate = M.bar.needsUpdate = true;
    M.gate.color.copy(col(t.gate)); M.gate.emissive.copy(col(t.gate));
    M.spin.color.copy(col(t.spin)); M.spin.emissive.copy(col(t.spin));
    M.cap.emissive.copy(col(t.gate));

    scenery.forEach(function (o) { sceneryHolder.remove(o); });
    scenery = LD.buildScenery ? LD.buildScenery(t, sceneryHolder) : [];
    buildEnv();
    LD.applyBloom();
    if (LD.onTrack) LD.onTrack(t);
  };
})();
