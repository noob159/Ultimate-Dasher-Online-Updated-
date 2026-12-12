(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var G = LD.game;

  LD.applyTrack(Math.max(0, Math.min(LD.TRACKS.length - 1, LD.store.get('track', 0))));
  var want = Math.max(0, Math.min(LD.SKINS.length - 1, LD.store.get('skin', 0)));
  // Only equip owned heroes
  if (LD.isSkinUnlocked && !LD.isSkinUnlocked(LD.SKINS[want].id)) {
    for (var si = 0; si < LD.SKINS.length; si++) {
      if (LD.isSkinUnlocked(LD.SKINS[si].id)) { want = si; break; }
    }
  }
  LD.setSkin(want);
  LD.sun.target.position.set(0, 0, -10);
  LD.ui.init();
  LD.resize();

  var last = performance.now(), boostK = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    LD.updateGame(dt);
    LD.updateCamera(dt);
    LD.perf(dt);
    LD.hud();
    if (LD.ambient) LD.ambient.update(dt);
    if (LD.voice) LD.voice.tick();
    if (G.state === 'intro' && G.introT >= LD.INTRO_LEN) G.endIntro();
    boostK += ((LD.fx.boost > 0 ? 1 : 0) - boostK) * Math.min(1, dt * 6);
    LD.render(dt, G.time, boostK);
    LD.started = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
