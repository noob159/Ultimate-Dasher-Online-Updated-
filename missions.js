(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var $ = LD.$;

  /* ---------- Daily challenges (3 new ones every day, same for everybody) + career missions ---------- */
  var STATS = {
    coin:        { mode: 'sum', t: [60, 100, 160, 240],     txt: 'Collect {n} coins' },
    dist:        { mode: 'max', t: [800, 1200, 1800, 2600], txt: 'Reach {n} m in a single run' },
    distTotal:   { mode: 'sum', t: [2500, 4000, 6000, 9000], txt: 'Run {n} m in total' },
    score:       { mode: 'max', t: [2000, 3500, 5500, 8000], txt: 'Score {n} in a single run' },
    boss:        { mode: 'sum', t: [1, 1, 2, 3],            txt: 'Defeat {n} boss{es}' },
    bossPerfect: { mode: 'sum', t: [1, 1, 1, 2],            txt: 'Defeat {n} boss{es} without getting hit' },
    dodge:       { mode: 'sum', t: [8, 14, 20, 30],         txt: 'Dodge {n} boss attacks' },
    power:       { mode: 'sum', t: [4, 7, 10, 14],          txt: 'Collect {n} power-ups' },
    jump:        { mode: 'sum', t: [30, 50, 80, 120],       txt: 'Jump {n} times' },
    slide:       { mode: 'sum', t: [20, 35, 50, 80],        txt: 'Slide {n} times' },
    run:         { mode: 'sum', t: [3, 4, 5, 7],            txt: 'Play {n} runs' }
  };
  var DAILY_COINS = [40, 70, 110, 160], DAILY_XP = [20, 35, 55, 80], DAILY_BONUS = 120;
  var CAREER = [
    { id: 'coin',        name: 'Coin Hoarder',     stat: 'coin',        t: [300, 1500, 5000], txt: 'Collect {n} coins in total' },
    { id: 'dist',        name: 'Marathon',         stat: 'dist',        t: [1500, 4000, 9000], txt: 'Reach {n} m in one run' },
    { id: 'boss',        name: 'Boss Hunter',      stat: 'boss',        t: [3, 10, 30],       txt: 'Defeat {n} bosses' },
    { id: 'bossPerfect', name: 'Untouchable',      stat: 'bossPerfect', t: [1, 5, 15],        txt: 'Defeat {n} bosses without a hit' },
    { id: 'dodge',       name: 'Acrobat',          stat: 'dodge',       t: [40, 200, 800],    txt: 'Dodge {n} boss attacks' },
    { id: 'power',       name: 'Power Collector',  stat: 'power',       t: [25, 100, 400],    txt: 'Collect {n} power-ups' }
  ];
  var CAREER_COINS = [100, 250, 600], CAREER_XP = [50, 120, 300];

  function fmt(txt, n) { return txt.replace('{n}', n.toLocaleString()).replace('{es}', n === 1 ? '' : 'es'); }
  function dayKey() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function rng(seedStr) {
    var h = 1779033703 ^ seedStr.length, i;
    for (i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    var a = (h ^ (h >>> 16)) >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function makeDaily(day) {
    var r = rng('lanedash-' + day), keys = Object.keys(STATS), out = [];
    while (out.length < 3) {
      var k = keys[(r() * keys.length) | 0];
      if (out.some(function (d) { return d.stat === k; })) continue;
      var tier = (r() * STATS[k].t.length) | 0;
      out.push({ stat: k, tier: tier, target: STATS[k].t[tier], progress: 0, claimed: false });
    }
    return out;
  }

  var S = LD.store.get('missions', null), dirty = false, flushT = 0;
  function fresh() { return { day: dayKey(), daily: makeDaily(dayKey()), bonusClaimed: false, life: {}, lifeTier: {} }; }
  if (!S || !S.daily) S = fresh();
  function roll() { if (S.day !== dayKey()) { var l = S.life, lt = S.lifeTier; S = fresh(); S.life = l || {}; S.lifeTier = lt || {}; save(true); } }
  function save(now) {
    dirty = true;
    if (now) { flush(); return; }
    if (!flushT) flushT = setTimeout(flush, 1500);
  }
  function flush() { flushT = 0; if (!dirty) return; dirty = false; LD.store.set('missions', S); }
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  roll();

  function careerTier(c) { return S.lifeTier[c.id] || 0; }
  function careerVal(c) { return S.life[c.stat] || 0; }
  function readyCount() {
    var n = 0, done = 0;
    S.daily.forEach(function (d) { if (d.progress >= d.target) { if (!d.claimed) n++; } });
    S.daily.forEach(function (d) { if (d.claimed) done++; });
    if (done === 3 && !S.bonusClaimed) n++;
    CAREER.forEach(function (c) { var t = careerTier(c); if (t < c.t.length && careerVal(c) >= c.t[t]) n++; });
    return n;
  }
  function doneToday() { return S.daily.filter(function (d) { return d.progress >= d.target; }).length; }

  function announce(d) {
    if (LD.ui && LD.ui.toast) LD.ui.toast('MISSION COMPLETE  -  ' + fmt(STATS[d.stat].txt, d.target), false);
    if (LD.sfx && LD.sfx.win) LD.sfx.win();
  }
  function bump(stat, n, isMax) {
    roll();
    var st = STATS[stat] ? STATS[stat].mode : (isMax ? 'max' : 'sum');
    if (st === 'sum') S.life[stat] = (S.life[stat] || 0) + n; else S.life[stat] = Math.max(S.life[stat] || 0, n);
    S.daily.forEach(function (d) {
      if (d.stat !== stat || d.progress >= d.target) return;
      d.progress = st === 'sum' ? d.progress + n : Math.max(d.progress, n);
      if (d.progress >= d.target) { d.progress = d.target; announce(d); save(true); }
    });
    save();
  }
  LD.missions = {
    event: function (stat, n) { bump(stat, n == null ? 1 : n); },
    endRun: function (run) {
      bump('distTotal', Math.floor(run.dist || 0)); bump('run', 1);
      bump('dist', Math.floor(run.dist || 0)); bump('score', run.score || 0);
      flush();
    },
    ready: readyCount
  };

  /* ---------- UI ---------- */
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function row(title, sub, prog, target, reward, claimed, onClaim) {
    var done = prog >= target, r = h('div', 'ms-row' + (done ? ' done' : '') + (claimed ? ' claimed' : ''));
    var tx = h('div', 'ms-tx'); tx.appendChild(h('b', null, title)); if (sub) tx.appendChild(h('small', null, sub));
    var bar = h('div', 'ms-bar'), fill = h('i'); fill.style.width = Math.min(100, prog / target * 100).toFixed(1) + '%'; bar.appendChild(fill);
    tx.appendChild(bar);
    var rt = h('div', 'ms-r'), num = h('small', null, Math.min(prog, target).toLocaleString() + ' / ' + target.toLocaleString());
    var btn = h('button', 'ms-claim', claimed ? 'Claimed' : '+' + reward);
    btn.type = 'button'; btn.disabled = !done || claimed;
    if (done && !claimed) btn.addEventListener('click', function () { onClaim(); render(); });
    rt.appendChild(num); rt.appendChild(btn);
    r.appendChild(tx); r.appendChild(rt);
    return r;
  }
  function timeLeft() {
    var n = new Date(), e = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), ms = e - n;
    return Math.floor(ms / 3600000) + 'h ' + Math.floor(ms % 3600000 / 60000) + 'm';
  }
  function reward(c, x) { LD.grantRewards(c, x); if (LD.sfx && LD.sfx.pick) LD.sfx.pick(); if (LD.ui && LD.ui.toast) LD.ui.toast('+' + c + ' COINS  +' + x + ' XP', false); save(true); }
  function render() {
    roll();
    var box = $('msList'); if (!box) return; box.innerHTML = '';
    $('msSub').textContent = 'New daily challenges in ' + timeLeft();
    box.appendChild(h('h3', null, 'Daily challenges'));
    var rank = function (d) { return d.claimed ? 2 : (d.progress >= d.target ? 0 : 1); };
    S.daily.slice().sort(function (x, y) { return rank(x) - rank(y); }).forEach(function (d) {
      box.appendChild(row(fmt(STATS[d.stat].txt, d.target), null, d.progress, d.target, DAILY_COINS[d.tier] + ' coins', d.claimed, function () { d.claimed = true; reward(DAILY_COINS[d.tier], DAILY_XP[d.tier]); }));
    });
    var all = S.daily.every(function (d) { return d.claimed; });
    box.appendChild(row('Clear all 3 daily challenges', 'Bonus reward', all ? 1 : S.daily.filter(function (d) { return d.claimed; }).length / 3, 1, DAILY_BONUS + ' coins', S.bonusClaimed, function () { S.bonusClaimed = true; reward(DAILY_BONUS, 100); }));
    box.appendChild(h('h3', null, 'Career'));
    CAREER.forEach(function (c) {
      var t = careerTier(c);
      if (t >= c.t.length) { var fin = row(c.name, 'All tiers complete', 1, 1, '', true, function () {}); fin.querySelector('.ms-claim').textContent = 'Done'; box.appendChild(fin); return; }
      box.appendChild(row(c.name + '  ·  Tier ' + (t + 1) + '/' + c.t.length, fmt(c.txt, c.t[t]), careerVal(c), c.t[t], CAREER_COINS[t] + ' coins', false, function () { S.lifeTier[c.id] = t + 1; reward(CAREER_COINS[t], CAREER_XP[t]); }));
    });
  }
  function paintPill() {
    var b = $('msBadge'), p = $('missionsPill'); if (!b) return;
    var n = readyCount();
    b.textContent = n > 0 ? n + ' reward' + (n > 1 ? 's' : '') + ' ready!' : doneToday() + ' / 3 done today';
    if (p) p.classList.toggle('ready', n > 0);
  }
  var origShow = LD.ui.show;
  LD.ui.show = function (name) {
    origShow.apply(this, arguments);
    if (name === 'menu') paintPill();
    if (name === 'missions') render();
    if (name === 'result') { var n = readyCount(), l = $('rLead'); if (n > 0 && l) l.textContent += '  ·  ' + n + ' mission reward' + (n > 1 ? 's' : '') + ' ready!'; }
  };
  paintPill();
  var oldP = LD.onProgress; LD.onProgress = function () { if (oldP) oldP.apply(this, arguments); paintPill(); };
  LD.missionsDebug = { state: function () { return S; }, render: render };
})();
