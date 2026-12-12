(function () {
  var LD = window.LD;
  if (LD.failed) return;

  function hex(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  LD.hex = hex;

  LD.PU_KEYS = ['shield', 'magnet', 'boost', 'slow', 'jet', 'blast', 'double', 'pogo', 'freeze', 'strength', 'fireball', 'energy'];
  LD.PU = {
    shield: { name: 'Shield', col: 0x38e0f0, dur: 12, desc: 'Absorbs the next crash.' },
    magnet: { name: 'Magnet', col: 0xff4fd8, dur: 9, desc: 'Pulls nearby coins to you.' },
    boost: { name: 'Boost', col: 0xffa01f, dur: 4, desc: 'Surge ahead and smash everything.' },
    slow: { name: 'Slow-mo', col: 0xa78bff, dur: 6, desc: 'The whole world slows down.' },
    jet: { name: 'Jetpack', col: 0x5dffb0, dur: 5, desc: 'Fly over hazards and vacuum coins.' },
    blast: { name: 'Shockwave', col: 0xff5f5f, dur: 0, desc: 'Wipes hazards ahead. Damages bosses.' },
    double: { name: 'x2 Score', col: 0xffd23f, dur: 10, desc: 'Double points for distance and coins.' },
    pogo: { name: 'Mega jump', col: 0x7aa7ff, dur: 9, desc: 'Spring-loaded leaps that clear anything.' },
    freeze: { name: 'Freeze', col: 0x7ec8ff, dur: 0, desc: 'Freezes the boss in place for a few seconds.' },
    strength: { name: 'Strength', col: 0xff6b4a, dur: 8, desc: 'Smash through obstacles and hurt bosses on contact.' },
    fireball: { name: 'Fireball', col: 0xff5a1f, dur: 0, desc: 'Hurl a fireball that damages the boss.' },
    energy: { name: 'Energy Ball', col: 0xb44dff, dur: 0, desc: 'Launch an energy orb that seeks the boss.' }
  };
  LD.PU_KEYS.forEach(function (k) { LD.PU[k].hex = hex(LD.PU[k].col); });

  // Crisp white glyphs on a transparent 128px canvas (retina-friendly). Soft glow + bold shapes.
  var cache = {};
  function draw(key) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
    // Soft outer glow so the icon pops against the crystal
    g.shadowColor = 'rgba(255,255,255,0.55)'; g.shadowBlur = 10;
    g.beginPath();
    if (key === 'shield') {
      g.moveTo(64, 14); g.lineTo(104, 28); g.lineTo(102, 68); g.quadraticCurveTo(100, 96, 64, 114);
      g.quadraticCurveTo(28, 96, 26, 68); g.lineTo(24, 28); g.closePath();
      g.globalAlpha = 0.28; g.fill(); g.globalAlpha = 1; g.stroke();
      g.beginPath(); g.moveTo(64, 38); g.lineTo(64, 78); g.moveTo(48, 58); g.lineTo(80, 58); g.lineWidth = 7; g.stroke();
    } else if (key === 'magnet') {
      g.lineWidth = 16; g.moveTo(36, 102); g.lineTo(36, 60); g.arc(64, 60, 28, Math.PI, 0); g.lineTo(92, 102); g.stroke();
      g.beginPath(); g.lineWidth = 10; g.moveTo(36, 102); g.lineTo(36, 88); g.moveTo(92, 102); g.lineTo(92, 88); g.stroke();
    } else if (key === 'boost') {
      g.moveTo(74, 12); g.lineTo(32, 68); g.lineTo(56, 68); g.lineTo(48, 116); g.lineTo(96, 54); g.lineTo(72, 54); g.closePath(); g.fill();
    } else if (key === 'slow') {
      g.moveTo(36, 16); g.lineTo(92, 16); g.lineTo(70, 64); g.lineTo(92, 112); g.lineTo(36, 112); g.lineTo(58, 64); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(48, 100); g.lineTo(80, 100); g.lineTo(64, 80); g.closePath(); g.fill();
    } else if (key === 'jet') {
      g.moveTo(64, 70); g.quadraticCurveTo(40, 40, 10, 42); g.quadraticCurveTo(22, 76, 56, 88); g.closePath();
      g.moveTo(64, 70); g.quadraticCurveTo(88, 40, 118, 42); g.quadraticCurveTo(106, 76, 72, 88); g.closePath(); g.fill();
      g.beginPath(); g.lineWidth = 8; g.moveTo(64, 26); g.lineTo(64, 108); g.stroke();
    } else if (key === 'blast') {
      for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, r = i % 2 ? 28 : 52; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
      g.closePath(); g.fill();
    } else if (key === 'double') {
      g.shadowBlur = 6; g.font = '900 72px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('×2', 64, 70);
    } else if (key === 'freeze') {
      g.lineWidth = 7;
      for (var fi = 0; fi < 6; fi++) {
        var fa = fi * Math.PI / 3;
        g.moveTo(64, 64); g.lineTo(64 + Math.cos(fa) * 42, 64 + Math.sin(fa) * 42);
        g.moveTo(64 + Math.cos(fa) * 24, 64 + Math.sin(fa) * 24);
        g.lineTo(64 + Math.cos(fa) * 24 + Math.cos(fa + 0.9) * 12, 64 + Math.sin(fa) * 24 + Math.sin(fa + 0.9) * 12);
        g.moveTo(64 + Math.cos(fa) * 24, 64 + Math.sin(fa) * 24);
        g.lineTo(64 + Math.cos(fa) * 24 + Math.cos(fa - 0.9) * 12, 64 + Math.sin(fa) * 24 + Math.sin(fa - 0.9) * 12);
      }
      g.stroke();
    } else if (key === 'strength') {
      // Bold fist
      g.moveTo(36, 92); g.lineTo(36, 52); g.lineTo(50, 36); g.lineTo(78, 36); g.lineTo(92, 52); g.lineTo(92, 92);
      g.lineTo(78, 104); g.lineTo(50, 104); g.closePath(); g.fill();
      g.beginPath(); g.arc(64, 28, 14, 0, Math.PI * 2); g.fill();
    } else if (key === 'fireball') {
      g.moveTo(64, 14); g.quadraticCurveTo(98, 52, 64, 116); g.quadraticCurveTo(30, 52, 64, 14); g.fill();
      g.beginPath(); g.moveTo(64, 34); g.quadraticCurveTo(80, 62, 64, 94); g.quadraticCurveTo(48, 62, 64, 34);
      g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1;
    } else if (key === 'energy') {
      g.lineWidth = 8; g.arc(64, 64, 34, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(64, 64, 16, 0, Math.PI * 2); g.fill();
      g.lineWidth = 6;
      for (var ei = 0; ei < 8; ei++) {
        var ea = ei * Math.PI / 4;
        g.beginPath(); g.moveTo(64 + Math.cos(ea) * 22, 64 + Math.sin(ea) * 22);
        g.lineTo(64 + Math.cos(ea) * 48, 64 + Math.sin(ea) * 48); g.stroke();
      }
    } else if (key === 'pogo') {
      // Spring / mega jump
      g.lineWidth = 10;
      g.moveTo(40, 108); g.lineTo(40, 70); g.lineTo(88, 70); g.lineTo(88, 108); g.stroke();
      g.beginPath(); g.moveTo(36, 70); g.quadraticCurveTo(64, 20, 92, 70); g.stroke();
      g.beginPath(); g.moveTo(52, 48); g.lineTo(64, 28); g.lineTo(76, 48); g.stroke();
    } else {
      // Generic arrow up
      g.moveTo(40, 108); g.lineTo(88, 96); g.lineTo(40, 84); g.lineTo(88, 72); g.lineTo(40, 60); g.stroke();
      g.beginPath(); g.moveTo(64, 48); g.lineTo(64, 14); g.moveTo(46, 30); g.lineTo(64, 14); g.lineTo(82, 30); g.stroke();
    }
    return c;
  }
  LD.puCanvas = function (k) { return cache[k] || (cache[k] = draw(k)); };
  LD.puURL = function (k) { var c = LD.puCanvas(k); return c._url || (c._url = c.toDataURL('image/png')); };

  var S = function (d) { return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  LD.SVG = {
    hero: S('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>'),
    track: S('<path d="M9 3 4 21M15 3l5 18M12 5v3M12 11v3M12 17v3"/>'),
    mode: S('<path d="M5 21V4M5 4h13l-2.5 4.5L18 13H5"/>'),
    power: S('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
    gear: S('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
    pause: S('<path d="M8 5v14M16 5v14"/>'),
    close: S('<path d="M6 6l12 12M18 6 6 18"/>'),
    left: S('<path d="M15 5 8 12l7 7"/>'),
    right: S('<path d="M9 5l7 7-7 7"/>'),
    play: S('<path d="M7 4l13 8-13 8z"/>')
  };
})();
