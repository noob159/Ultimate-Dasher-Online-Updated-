(function () {
  var LD = window.LD;
  if (LD.failed) return;

  // Boss milestones (meters). After the last listed, keep adding +5000.
  LD.BOSS_MILESTONES = [1000, 2000, 5000, 10000, 15000, 20000, 25000, 30000];

  LD.MODES = [
    { id: 'endless', name: 'Endless', tag: 'Classic', desc: 'Run until you crash. Bosses at 1k / 2k / 5k / 10k m — defeat them with powers.', metric: 'score', rules: { bossMilestones: true, pick: 0.2 } },
    { id: 'sprint', name: 'Sprint 1000', tag: 'Time attack', desc: 'Reach 1,000 m in the fastest time. No bosses, steady rows.', metric: 'time', rules: { target: 1000, bossEvery: 0, gap: 0.9 } },
    { id: 'coinrush', name: 'Coin Rush', tag: '60 seconds', desc: 'One minute on the clock. Grab as many coins as you can.', metric: 'coins', rules: { time: 60, bossEvery: 0, coin: 1, pick: 0.22, easy: true, gap: 0.85 } },
    { id: 'bossrush', name: 'Boss Rush', tag: 'Gauntlet', desc: 'Bosses at short milestones. Defeat them with freeze, fireball, energy & more.', metric: 'bosses', rules: { bossMilestones: true, milestones: [400, 800, 1400, 2200, 3200, 4500, 6000, 8000], gap: 1.4, pick: 0.35, coin: 0.5 } },
    { id: 'daily', name: 'Daily Run', tag: 'Same for everyone', desc: 'Same course for everyone. Bosses at the big milestones.', metric: 'score', rules: { bossMilestones: true, seeded: true, pick: 0.2 } }
  ];

  // Online modes. They are chosen by vote inside a room, so they are not in the solo Game mode list.
  LD.ONLINE_MODES = {
    race: { id: 'race', name: 'Live Race', tag: 'Online', go: 'RACE!', metric: 'time', desc: 'First to 1,500 m wins. Same course for everyone.', rules: { target: 1500, bossEvery: 0, gap: 1, pick: 0.22, coin: 1 } },
    score: { id: 'score', name: 'Score Challenge', tag: 'Online', go: 'RACE!', metric: 'score', desc: 'Same course, bosses included. Highest score wins.', rules: { bossMilestones: true, pick: 0.2 } },
    coop: { id: 'coop', name: 'Co-op Boss Fight', tag: 'Online', go: 'FIGHT!', metric: 'bosses', desc: 'Team up. Every boss a friend downs hurts yours too.', rules: { bossMilestones: true, milestones: [400, 800, 1400, 2200, 3200, 4500, 6000, 8000], gap: 1.4, pick: 0.35, coin: 0.5 } }
  };
  LD.ONLINE_ORDER = ['race', 'score', 'coop'];

  LD.dailySeed = function () { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  LD.bestKey = function (m) { return m.id === 'daily' ? 'best-daily-' + LD.dailySeed() : 'best-' + m.id; };
  LD.setMode = function (i) {
    i = (i + LD.MODES.length) % LD.MODES.length;
    LD.modeIndex = i; LD.mode = LD.MODES[i]; LD.store.set('mode', i);
  };
  function fmtT(t) { var s = (t % 60).toFixed(1); return Math.floor(t / 60) + ':' + (s.length < 4 ? '0' : '') + s; }
  LD.fmtTime = fmtT;
  LD.modeBestText = function (m) {
    var b = LD.store.get(LD.bestKey(m), null);
    if (b == null) return 'No best yet';
    return 'Best ' + (m.metric === 'time' ? fmtT(b) : b) + (m.metric === 'coins' ? ' coins' : m.metric === 'bosses' ? ' bosses' : '');
  };

  // run: { reason: crash | goal | time, score, coins, dist, time, bosses }
  LD.makeResult = function (run) {
    var m = LD.mode, key = LD.bestKey(m), prev = LD.store.get(key, null), res = { title: '', lead: '', stats: [], isBest: false, win: run.reason !== 'crash' };
    var dist = Math.floor(run.dist);
    if (m.metric === 'time') {
      if (run.reason === 'goal') {
        res.isBest = prev == null || run.time < prev; if (res.isBest) LD.store.set(key, run.time);
        res.title = res.isBest ? 'New record' : 'Finished'; res.lead = 'You covered all 1,000 m.';
        res.stats = [['Time', fmtT(run.time)], ['Coins', run.coins], ['Best', fmtT(res.isBest ? run.time : prev)]];
      } else {
        res.title = 'Crashed'; res.lead = 'You made it ' + dist + ' m. The goal is 1,000 m.';
        res.stats = [['Distance', dist + ' m'], ['Coins', run.coins], ['Best', prev == null ? 'None' : fmtT(prev)]];
      }
      return res;
    }
    var val = m.metric === 'coins' ? run.coins : (m.metric === 'bosses' ? run.bosses : run.score);
    res.isBest = val > 0 && (prev == null || val > prev);
    if (res.isBest) LD.store.set(key, val);
    var best = res.isBest ? val : (prev == null ? 0 : prev);
    if (run.reason === 'time') { res.title = res.isBest ? 'New best' : 'Time is up'; res.lead = 'You collected ' + run.coins + ' coins in 60 seconds.'; }
    else { res.title = res.isBest ? 'New best' : 'Run over'; res.lead = res.isBest ? 'Your highest result yet. Run it back.' : 'You clipped a hazard after ' + dist + ' m.'; }
    if (m.metric === 'coins') res.stats = [['Coins', run.coins], ['Score', run.score], ['Best', best]];
    else if (m.metric === 'bosses') res.stats = [['Bosses', run.bosses], ['Score', run.score], ['Best', best]];
    else res.stats = [['Score', run.score], ['Coins', run.coins], ['Best', best]];
    return res;
  };

  LD.setMode(Math.max(0, Math.min(LD.MODES.length - 1, LD.store.get('mode', 0))));
})();
