(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var T = THREE, cam = LD.camera, G = LD.game;
  var cp = new T.Vector3(4.5, 0.9, -30), cl = new T.Vector3(0, 1.4, -6), cf = 34;
  var tp = new T.Vector3(), tl = new T.Vector3();
  function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function mix(a, b, u) { return a + (b - a) * u; }

  // Opening fly-in: low over the road, swing past the runner, land on the menu pose.
  var K = [
    { t: 0, p: [4.5, 0.9, -30], l: [0, 1.4, -6], f: 34 },
    { t: 2.6, p: [-2.4, 1.25, -6.2], l: [0, 1.1, 0], f: 40 },
    { t: 4.4, p: [2.0, 1.55, 4.8], l: [0, 0.2, 0], f: 48 }
  ];
  LD.INTRO_LEN = K[2].t;

  LD.updateCamera = function (dt) {
    var st = G.state, px = G.px || 0, boost = LD.fx.boost > 0, rate;
    if (st === 'intro') {
      var t = Math.min(G.introT, K[2].t), a = t < K[1].t ? K[0] : K[1], b = t < K[1].t ? K[1] : K[2];
      var u = sm((t - a.t) / (b.t - a.t));
      cp.set(mix(a.p[0], b.p[0], u), mix(a.p[1], b.p[1], u), mix(a.p[2], b.p[2], u));
      cl.set(mix(a.l[0], b.l[0], u), mix(a.l[1], b.l[1], u), mix(a.l[2], b.l[2], u));
      cf = mix(a.f, b.f, u);
    } else {
      if (st === 'menu') {
        if (G.view === 'heroes') { tp.set(1.0, 1.2, 3.3); tl.set(0, 0.1, 0); tf = 46; }
        else if (G.view === 'sheet') { tp.set(2.0, 1.55, 4.8); tl.set(0, -0.55, 0); tf = 48; }
        else { tp.set(2.0, 1.55, 4.8); tl.set(0, 0.2, 0); tf = 48; }
        rate = 4;
      } else if (st === 'cutscene') {
        tp.set(0, 1.4, 9); tl.set(0, 1.3, -40); tf = 86; rate = 2.5;
      } else if (st === 'over') {
        var pz = G.pz || 0; tp.set(px + 1.8, 2.1, 5.4 + pz * 0.6); tl.set(px, 0.1, pz * 0.8); tf = 46; rate = 3;
      } else {
        tp.set(px * 0.55, 5.2, 9.5); tl.set(px * 0.25, 1.2, -9); tf = LD.runFov + (boost ? 8 : 0); rate = st === 'countdown' ? 3.5 : 7;
        if (st === 'paused') rate = 20;
      }
      var k = 1 - Math.exp(-rate * dt);
      cp.lerp(tp, k); cl.lerp(tl, k); cf += (tf - cf) * Math.min(1, dt * 8);
    }
    var sh = (LD.settings.shake && !LD.reduceMotion) ? G.shake : 0;
    G.shake *= Math.exp(-6 * dt);
    cam.position.set(cp.x + (Math.random() - 0.5) * sh, cp.y + (Math.random() - 0.5) * sh, cp.z);
    cam.lookAt(cl);
    if (Math.abs(cam.fov - cf) > 0.05) { cam.fov = cf; cam.updateProjectionMatrix(); }
    LD.updateSky(G.time, cam.position);
  };
  var tf = 48;
  // Jump the camera somewhere instantly (used by the teleport reveal); it then eases back to the run view.
  LD.camSnap = function (p, l, f) { cp.set(p[0], p[1], p[2]); cl.set(l[0], l[1], l[2]); cf = f; };
})();
