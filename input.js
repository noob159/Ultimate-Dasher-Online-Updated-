(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var G = LD.game, app = LD.$('app');
  var pid = null, sx = 0, sy = 0, used = false, hDir = 0;

  // After skipping the intro, ignore UI clicks for a short window so the same
  // finger-up does not land on a menu tile (Power-ups) that just appeared.
  function ignoreUI() {
    return G.ignoreUntil && performance.now() < G.ignoreUntil;
  }

  app.addEventListener('pointerdown', function (e) {
    if (G.state === 'intro') {
      // Let the dedicated Skip button handle its own tap; do not end intro here
      // or the menu will appear under the finger and steal the click.
      if (e.target.closest && e.target.closest('#skip')) return;
      G.endIntro();
      return;
    }
    if (ignoreUI()) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.target.closest && e.target.closest('button, .screen, #hud')) return;
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; used = false; hDir = 0;
    if (app.setPointerCapture) { try { app.setPointerCapture(pid); } catch (_) {} }
  }, true);

  app.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid || G.state !== 'playing' || used) return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      hDir = dx < 0 ? -1 : 1;
      G.moveLane(hDir);
      sx = e.clientX; sy = e.clientY; used = true;
    }
    else if (dy < -34 && Math.abs(dy) > Math.abs(dx) * 1.15) { G.jump(); sx = e.clientX; sy = e.clientY; used = true; }
    else if (dy > 34 && Math.abs(dy) > Math.abs(dx) * 1.15) { G.slide(); sx = e.clientX; sy = e.clientY; used = true; }
  });

  app.addEventListener('pointerup', function (e) {
    if (e.pointerId !== pid) return;
    pid = null; hDir = 0;
    if (G.state !== 'playing' || used) return;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) { G.jump(); return; }
    if (Math.abs(dx) > Math.abs(dy)) G.moveLane(dx < 0 ? -1 : 1);
    else if (dy < -24) G.jump();
    else if (dy > 24) G.slide();
  });
  app.addEventListener('pointercancel', function () { pid = null; used = false; hDir = 0; });

  // Capture-phase click blocker right after intro skip (covers the ghost click)
  document.addEventListener('click', function (e) {
    if (!ignoreUI()) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (G.state === 'intro') { if (k === 'Enter' || k === ' ' || k === 'Escape') G.endIntro(); return; }
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { G.moveLane(-1); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { G.moveLane(1); e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { if (G.state === 'playing') { G.jump(); e.preventDefault(); } }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { G.slide(); e.preventDefault(); }
    else if (k === 'e' || k === 'E') G.usePower();
    else if (k === 'Escape') { if (G.state === 'playing') G.pause(); else if (G.state === 'paused') G.resume(); }
    else if (k === 'Enter' && G.state === 'menu' && document.activeElement === document.body) { var vs = document.querySelector('.screen:not([hidden])'); if (vs && vs.getAttribute('data-screen') === 'menu') G.start(); }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) G.pause(); });
})();
