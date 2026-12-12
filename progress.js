(function () {
  var LD = window.LD;
  if (LD.failed) return;

  // Persistent player progression: wallet, level, unlocks, friends
  var KEY = 'progress';
  function load() {
    return LD.store.get(KEY, {
      coins: 0,
      xp: 0,
      level: 1,
      unlocked: ['volt', 'astro'], // starter heroes free
      owned: ['volt', 'astro'],
      friends: [],
      name: 'Runner' + Math.floor(1000 + Math.random() * 9000),
      friendCode: null
    });
  }
  function save(p) { LD.store.set(KEY, p); LD.progress = p; if (LD.onProgress) LD.onProgress(p); }

  LD.progress = load();
  if (!LD.progress.friendCode) {
    LD.progress.friendCode = genCode(6);
    save(LD.progress);
  }

  function genCode(n) {
    var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    for (var i = 0; i < n; i++) out += s[(Math.random() * s.length) | 0];
    return out;
  }

  LD.xpToNext = function (lv) { return 80 + (lv - 1) * 45; };

  LD.addRunRewards = function (run) {
    var p = LD.progress;
    var gained = Math.max(0, (run.coins | 0) + Math.floor((run.dist || 0) / 40) + (run.bosses || 0) * 25);
    p.coins = (p.coins || 0) + gained;
    var xpGain = Math.floor((run.dist || 0) / 15) + (run.bosses || 0) * 40 + (run.score ? Math.floor(run.score / 50) : 0);
    p.xp = (p.xp || 0) + xpGain;
    while (p.xp >= LD.xpToNext(p.level)) {
      p.xp -= LD.xpToNext(p.level);
      p.level = (p.level || 1) + 1;
      if (LD.ui && LD.ui.toast) LD.ui.toast('LEVEL UP! Lv ' + p.level, true);
    }
    save(p);
    return { coins: gained, xp: xpGain, wallet: p.coins, level: p.level };
  };

  // Mission / bonus rewards
  LD.grantRewards = function (coins, xp) {
    var p = LD.progress;
    p.coins = (p.coins || 0) + (coins | 0);
    p.xp = (p.xp || 0) + (xp | 0);
    while (p.xp >= LD.xpToNext(p.level)) {
      p.xp -= LD.xpToNext(p.level);
      p.level = (p.level || 1) + 1;
      if (LD.ui && LD.ui.toast) LD.ui.toast('LEVEL UP! Lv ' + p.level, true);
    }
    save(p);
  };

  LD.isSkinUnlocked = function (id) {
    var p = LD.progress;
    return (p.owned || []).indexOf(id) >= 0 || (p.unlocked || []).indexOf(id) >= 0;
  };

  LD.canUnlockSkin = function (skin) {
    var p = LD.progress;
    if (LD.isSkinUnlocked(skin.id)) return { ok: true, owned: true };
    if (skin.unlockLevel && p.level < skin.unlockLevel) {
      return { ok: false, reason: 'Reach level ' + skin.unlockLevel };
    }
    if (skin.cost && p.coins < skin.cost) {
      return { ok: false, reason: 'Need ' + skin.cost + ' coins' };
    }
    return { ok: true, owned: false };
  };

  LD.buySkin = function (id) {
    var skin = null;
    for (var i = 0; i < LD.SKINS.length; i++) if (LD.SKINS[i].id === id) skin = LD.SKINS[i];
    if (!skin) return { ok: false, reason: 'Unknown hero' };
    if (LD.isSkinUnlocked(id)) return { ok: true, owned: true };
    var check = LD.canUnlockSkin(skin);
    if (!check.ok) return check;
    var p = LD.progress;
    if (skin.cost) p.coins -= skin.cost;
    if (p.owned.indexOf(id) < 0) p.owned.push(id);
    if (p.unlocked.indexOf(id) < 0) p.unlocked.push(id);
    save(p);
    return { ok: true };
  };

  LD.addFriend = function (code, name) {
    var p = LD.progress;
    code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code || code.length < 4) return { ok: false, reason: 'Invalid code' };
    if (code === p.friendCode) return { ok: false, reason: "That's you" };
    p.friends = p.friends || [];
    for (var i = 0; i < p.friends.length; i++) {
      if (p.friends[i].code === code) return { ok: false, reason: 'Already added' };
    }
    p.friends.push({ code: code, name: name || ('Friend ' + code.slice(0, 4)), added: Date.now() });
    save(p);
    return { ok: true };
  };

  LD.removeFriend = function (code) {
    var p = LD.progress;
    p.friends = (p.friends || []).filter(function (f) { return f.code !== code; });
    save(p);
  };

  LD.setPlayerName = function (n) {
    n = (n || '').trim().slice(0, 16);
    if (!n) return;
    LD.progress.name = n;
    save(LD.progress);
  };
})();
