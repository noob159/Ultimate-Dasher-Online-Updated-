(function () {
  var LD = window.LD;
  var R;
  try {
    if (typeof THREE === 'undefined') throw new Error('three missing');
    R = LD.renderer = new THREE.WebGLRenderer({ canvas: LD.$('c'), antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    LD.failed = true;
    document.body.classList.add('nogl');
    LD.$('fail').hidden = false;
    return;
  }
  var T = THREE;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;

  var scene = LD.scene = new T.Scene();
  scene.fog = new T.Fog(0x000000, 30, 110);
  var camera = LD.camera = new T.PerspectiveCamera(48, 1, 0.1, 280);
  LD.hemi = new T.HemisphereLight(0xffffff, 0x333355, 0.55);
  LD.sun = new T.DirectionalLight(0xffffff, 1.5);
  LD.sun.position.set(-6, 16, 8);
  var sc = LD.sun.shadow.camera;
  sc.left = -14; sc.right = 14; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 60;
  LD.sun.shadow.mapSize.set(1024, 1024);
  LD.sun.shadow.bias = -0.0006; LD.sun.shadow.normalBias = 0.03;
  LD.rim = new T.DirectionalLight(0x88aaff, 0.7);
  LD.rim.position.set(3, 6, -12);
  scene.add(LD.hemi, LD.sun, LD.sun.target, LD.rim);

  /* ---------- material and geometry helpers ---------- */
  LD.col = function (h) { return new T.Color(h).convertSRGBToLinear(); };
  LD.std = function (hex, metal, rough, em, emI) {
    var m = new T.MeshStandardMaterial({ color: LD.col(hex), metalness: metal == null ? 0.1 : metal, roughness: rough == null ? 0.6 : rough });
    if (em != null) { m.emissive = LD.col(em); m.emissiveIntensity = emI == null ? 1 : emI; }
    return m;
  };
  LD.glow = function (hex, k) { return LD.std(hex, 0, 1, hex, k || 1.8); };
  // Box whose UVs tile with size, so window and stripe textures keep a constant scale.
  LD.tileBox = function (w, h, d, su, sv) {
    var g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, k = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (var f = 0; f < 6; f++) for (var v = 0; v < 4; v++) {
      var i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * Math.max(1, k[f][0] * su), uv.getY(i) * Math.max(1, k[f][1] * sv));
    }
    uv.needsUpdate = true;
    return g;
  };
  /* ---------- toon (cel-shaded) look: stepped lighting ramp and ink outlines ---------- */
  var ramp = new T.DataTexture(new Uint8Array([92, 150, 214, 255]), 4, 1, T.LuminanceFormat);
  ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true;
  LD.toon = function (hex, em, emI) {
    var m = new T.MeshToonMaterial({ color: LD.col(hex), gradientMap: ramp });
    if (em != null) { m.emissive = LD.col(em); m.emissiveIntensity = emI == null ? 1 : emI; }
    return m;
  };
  // Flat, unlit colour for faces and highlights. Never outlined.
  LD.flat = function (hex) {
    var m = new T.MeshBasicMaterial({ color: LD.col(hex) });
    m.userData.noOutline = true;
    return m;
  };
  var inkMat = new T.MeshBasicMaterial({ color: LD.col(0x1a0f2e), side: T.BackSide });
  // Adds a dark inverted-hull outline to every solid mesh under root. t is the line width in local units.
  LD.outline = function (root, t) {
    t = t || 0.05;
    var list = [];
    root.traverse(function (o) {
      if (!o.isMesh || o.userData.ol || !o.geometry) return;
      var m = o.material;
      if (m && (m.transparent || (m.userData && m.userData.noOutline))) return;
      list.push(o);
    });
    list.forEach(function (o) {
      var g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      var b = g.boundingBox;
      var hx = Math.max(0.01, (b.max.x - b.min.x) / 2), hy = Math.max(0.01, (b.max.y - b.min.y) / 2), hz = Math.max(0.01, (b.max.z - b.min.z) / 2);
      var k = Math.min(t, Math.min(hx, hy, hz) * 0.7);
      var h = new T.Mesh(g, inkMat);
      h.userData.ol = true;
      h.scale.set(1 + k / hx, 1 + k / hy, 1 + k / hz);
      o.add(h);
    });
  };

  LD.refreshMaterials = function () {
    scene.traverse(function (o) {
      if (!o.material) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { m.needsUpdate = true; });
    });
  };

  /* ---------- post processing ---------- */
  var hasPost = !!(T.EffectComposer && T.RenderPass && T.UnrealBloomPass && T.ShaderPass);
  var composer = null, bloom = null, finalPass = null;
  var FinalShader = {
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uBoost: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform sampler2D tDiffuse; uniform float uTime; uniform float uBoost; varying vec2 vUv;',
      'vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }',
      'void main(){',
      '  vec2 c = vUv - 0.5; float r = dot(c,c);',
      '  vec2 off = c * r * (0.012 + uBoost * 0.05);',
      '  vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);',
      '  col = aces(col * 1.08);',
      '  col *= 1.0 - r * (0.85 + uBoost * 0.5);',
      '  col = pow(col, vec3(1.0/2.2));',
      '  float g = fract(sin(dot(vUv * 913.0 + uTime, vec2(12.9898,78.233))) * 43758.5453);',
      '  col += (g - 0.5) * 0.022;',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  };
  function buildPost() {
    if (composer) return;
    var w = LD.$('app').clientWidth || 360, h = LD.$('app').clientHeight || 640;
    var pr = Math.min(window.devicePixelRatio || 1, LD.pixelCap || 1.5), rt = null;
    LD.hdr = false;
    try {
      var ex = R.extensions;
      if (R.capabilities.isWebGL2 && ex && (ex.has('EXT_color_buffer_float') || ex.has('EXT_color_buffer_half_float'))) {
        rt = new T.WebGLRenderTarget(Math.floor(w * pr), Math.floor(h * pr), { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type: T.HalfFloatType });
        LD.hdr = true;
      }
    } catch (e) { rt = null; LD.hdr = false; }
    composer = rt ? new T.EffectComposer(R, rt) : new T.EffectComposer(R);
    composer.addPass(new T.RenderPass(scene, camera));
    bloom = new T.UnrealBloomPass(new T.Vector2(w, h), 0.6, 0.4, 1.0);
    composer.addPass(bloom);
    finalPass = new T.ShaderPass(FinalShader);
    finalPass.renderToScreen = true;
    composer.addPass(finalPass);
  }

  /* ---------- quality: 0 low, 1 medium, 2 high ---------- */
  var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  LD.level = 1; LD.usePost = false; LD.pixelCap = 1.5; LD.lightK = 1; LD.hdr = false;
  LD.setLevel = function (l) {
    if (l > 0 && hasPost) { try { buildPost(); } catch (e) { hasPost = false; composer = null; } }
    if (!hasPost) l = 0;
    LD.level = l; LD.usePost = l >= 1;
    R.outputEncoding = LD.usePost ? T.LinearEncoding : T.sRGBEncoding;
    R.toneMapping = LD.usePost ? T.NoToneMapping : T.ACESFilmicToneMapping;
    LD.sun.castShadow = l >= 2;
    LD.pixelCap = l === 0 ? 1.25 : (l === 1 ? 1.5 : 2);
    LD.lightK = (LD.usePost && !LD.hdr) ? 0.65 : 1;
    if (LD.relight) LD.relight();
    LD.applyBloom();
    LD.resize();
    LD.refreshMaterials();
  };
  LD.applyBloom = function () {
    if (!bloom) return;
    bloom.threshold = LD.hdr ? 1.0 : 0.92;
    bloom.strength = ((LD.track && LD.track.bloom) || 0.4) * (LD.level === 1 ? 0.6 : 0.85);
  };
  LD.initialLevel = function () {
    var q = LD.settings.quality;
    return q === 'low' ? 0 : q === 'med' ? 1 : q === 'high' ? 2 : (coarse ? 1 : 2);
  };
  var acc = 0, n = 0, cool = 3;
  LD.perf = function (dt) {
    if (LD.settings.quality !== 'auto') return;
    cool -= dt; acc += dt; n++;
    if (n < 90) return;
    var avg = acc / n; acc = 0; n = 0;
    if (cool <= 0 && avg > 0.036 && LD.level > 0) { LD.setLevel(LD.level - 1); cool = 4; }
  };

  LD.runFov = 60;
  LD.resize = function () {
    var app = LD.$('app'), w = app.clientWidth, h = app.clientHeight;
    if (!w || !h) return;
    var pr = Math.min(window.devicePixelRatio || 1, LD.pixelCap || 1.5);
    R.setPixelRatio(pr); R.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(pr); composer.setSize(w, h); }
    camera.aspect = w / h;
    var tanV = (3.9 / 11) / camera.aspect;
    LD.runFov = Math.max(50, Math.min(86, 2 * Math.atan(tanV) * 180 / Math.PI));
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', LD.resize);
  if (window.ResizeObserver) new ResizeObserver(LD.resize).observe(LD.$('app'));

  LD.render = function (dt, time, boost) {
    if (LD.usePost && composer) {
      finalPass.uniforms.uTime.value = time % 100;
      finalPass.uniforms.uBoost.value = boost;
      composer.render(dt);
    } else R.render(scene, camera);
  };
  LD.setLevel(LD.initialLevel());
})();
