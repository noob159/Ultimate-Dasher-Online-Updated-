(function () {
  var LD = window.LD;
  if (LD.failed) return;
  var $ = LD.$, M = LD.multi, G = LD.game;

  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function col(slot) { return LD.MP_COLORS[slot % LD.MP_COLORS.length]; }
  function sheet() { var s = document.querySelector('.screen:not([hidden])'); return s ? s.getAttribute('data-screen') : null; }
  function myId() { return M.me && M.me.id; }
  var lastAction = null;   // for "Try again"

  /* ---------- online / offline awareness ---------- */
  function paintNet() {
    var on = LD.netOnline(), b = $('onlineBtn');
    if (!b) return;
    b.classList.toggle('off', !on);
    $('onlineSub').textContent = on ? 'Race friends · needs internet' : 'No internet · solo still works';
  }
  window.addEventListener('online', paintNet);
  window.addEventListener('offline', paintNet);
  paintNet();

  /* ---------- connect sheet ---------- */
  function paintConnect() {
    var st = M.status, busy = st === 'connecting' || st === 'finding' || st === 'joining';
    $('mpConn').hidden = !busy;
    $('mpConnMsg').textContent = M.statusMsg || '';
    $('mpErr').hidden = st !== 'error';
    if (st === 'error' && M.error) {
      $('mpErrMsg').textContent = M.error.msg;
      var d = M.diagText ? M.diagText() : '';
      $('mpErrDiag').textContent = d ? ('Details: ' + d) : '';
    }
    $('mpCreate').disabled = busy; $('mpJoin').disabled = busy; $('roomCodeIn').disabled = busy;
  }
  function openOnline() {
    LD.ensureAudio();
    if (!LD.netOnline()) { LD.ui.toast('No internet. Solo play works offline.', true); return; }
    if (M.role && M.phase === 'lobby' && M.status === 'lobby') { LD.ui.show('lobby'); paintLobby(); return; }
    $('playerNameIn').value = (LD.progress && LD.progress.name) || '';
    paintConnect();
    LD.ui.show('online');
  }
  $('onlineBtn').addEventListener('click', openOnline);
  $('playerNameIn').addEventListener('change', function () { LD.setPlayerName($('playerNameIn').value); });
  $('playerNameIn').addEventListener('blur', function () { LD.setPlayerName($('playerNameIn').value); });
  function commitName() { LD.setPlayerName($('playerNameIn').value); }

  function doCreate() { commitName(); lastAction = { t: 'create' }; LD.sfx.pick(); LD.multiCreate(); }
  function doJoin() {
    commitName();
    var code = $('roomCodeIn').value;
    lastAction = { t: 'join', code: code }; LD.sfx.pick(); LD.multiJoin(code);
  }
  $('mpCreate').addEventListener('click', doCreate);
  $('mpJoin').addEventListener('click', doJoin);
  $('roomCodeIn').addEventListener('input', function (e) { var v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v !== e.target.value) e.target.value = v; });
  $('roomCodeIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') doJoin(); });
  $('mpCancel').addEventListener('click', function () { LD.multiLeave(); paintConnect(); });
  $('mpRetry').addEventListener('click', function () {
    if (lastAction && lastAction.t === 'join') { $('roomCodeIn').value = lastAction.code; doJoin(); }
    else doCreate();
  });

  /* ---------- lobby ---------- */
  function paintLobby() {
    if (!M.roster.length) return;
    $('lbCode').textContent = M.room || '-----';
    var box = $('lbPlayers'); box.innerHTML = '';
    M.roster.forEach(function (p) {
      var row = h('div', 'lb-p' + (p.id === myId() ? ' me' : ''));
      row.style.setProperty('--pc', col(p.slot));
      var sk = LD.SKINS[p.skin] || LD.SKINS[0];
      row.appendChild(h('i'));
      var tx = h('span', 'tx'); tx.appendChild(h('b', null, p.name + (p.id === myId() ? ' (you)' : ''))); tx.appendChild(h('small', null, sk.name + (p.ping ? ' · ' + p.ping + ' ms' : '')));
      row.appendChild(tx);
      row.appendChild(h('em', p.host ? 'host' : (p.ready ? 'ready' : 'wait'), p.host ? 'HOST' : (p.ready ? 'READY' : 'not ready')));
      box.appendChild(row);
    });
    var left = LD.MP_MAX - M.roster.length;
    if (left > 0) box.appendChild(h('div', 'lb-empty', 'Waiting for friends… ' + left + ' open slot' + (left > 1 ? 's' : '')));

    var tl = LD.multiTally(), me = LD.multiMe(), myMode = me && me.vote.mode, myTrack = me && me.vote.track;
    // game mode votes
    var mb = $('lbModes'); mb.innerHTML = '';
    var topM = 0; LD.ONLINE_ORDER.forEach(function (id) { topM = Math.max(topM, tl.modes[id] || 0); });
    LD.ONLINE_ORDER.forEach(function (id) {
      var m = LD.ONLINE_MODES[id], n = tl.modes[id] || 0;
      var b = h('button', 'vote' + (n && n === topM ? ' lead' : '')); b.type = 'button'; b.setAttribute('aria-pressed', String(myMode === id));
      var tx = h('span', 'tx'); tx.appendChild(h('b', null, m.name)); tx.appendChild(h('small', null, m.desc));
      b.appendChild(tx); b.appendChild(voteDots(function (p) { return p.vote.mode === id; }, n));
      b.addEventListener('click', function () { LD.sfx.lane(); LD.multiVote({ mode: myMode === id ? null : id }); });
      mb.appendChild(b);
    });
    // track votes
    var tb = $('lbTracks'); tb.innerHTML = '';
    var topT = 0; LD.TRACKS.forEach(function (t, i) { topT = Math.max(topT, tl.tracks[i] || 0); });
    LD.TRACKS.forEach(function (t, i) {
      var n = tl.tracks[i] || 0;
      var b = h('button', 'vtrack' + (n && n === topT ? ' lead' : '')); b.type = 'button'; b.setAttribute('aria-pressed', String(myTrack === i));
      var sw = h('span', 'sw'); sw.style.background = 'linear-gradient(170deg,' + LD.hex(t.sky[0]) + ' 0%,' + LD.hex(t.sky[1]) + ' 45%,' + LD.hex(t.sky[2]) + ' 100%)';
      b.appendChild(sw); b.appendChild(h('b', null, t.name)); b.appendChild(voteDots(function (p) { return p.vote.track === i; }, n));
      b.addEventListener('click', function () { LD.sfx.lane(); LD.multiVote({ track: myTrack === i ? null : i }); });
      tb.appendChild(b);
    });

    var main = $('lbMain'), hint = $('lbHint'), n = M.roster.length;
    if (M.role === 'host') {
      var others = M.roster.filter(function (p) { return !p.host; }), rdy = others.filter(function (p) { return p.ready; }).length;
      main.textContent = n < 2 ? 'Waiting for a friend…' : 'Start match (' + n + ' players)';
      main.disabled = n < 2;
      main.className = 'btn focus';
      hint.textContent = n < 2 ? 'Share the room code. You need at least one friend.' : (rdy + ' of ' + others.length + ' friends ready · most votes wins, ties are picked at random.');
    } else {
      main.disabled = false;
      main.textContent = me && me.ready ? 'Ready ✓ (tap to cancel)' : 'I’m ready';
      main.className = 'btn focus' + (me && me.ready ? ' on' : '');
      hint.textContent = 'Vote for a mode and a track. The host starts the match.';
    }
  }
  function voteDots(test, n) {
    var w = h('span', 'vd');
    M.roster.forEach(function (p) { if (test(p)) { var d = h('i'); d.style.background = col(p.slot); w.appendChild(d); } });
    if (!n) w.appendChild(h('small', null, '0'));
    return w;
  }
  $('lbMain').addEventListener('click', function () {
    if (M.role === 'host') {
      var r = LD.multiStart();
      if (!r.ok) LD.ui.toast(r.reason, true);
    } else {
      var me = LD.multiMe(); LD.sfx.pick(); LD.multiReady(!(me && me.ready));
    }
  });
  $('lbLeave').addEventListener('click', function () { LD.multiLeave(); LD.ui.show('menu'); });
  $('lbCopy').addEventListener('click', function () { copyCode(); });
  $('lbShare').addEventListener('click', function () {
    var text = 'Join my Lane Dash room: ' + M.room, url = location.href.split('?')[0].split('#')[0];
    if (navigator.share) navigator.share({ title: 'Lane Dash', text: text, url: url }).catch(function () {});
    else copyCode(text + ' ' + url);
  });
  function copyCode(text) {
    text = text || M.room || '';
    function done() { LD.ui.toast('Copied: ' + text, false); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    else fallbackCopy(text, done);
  }
  function fallbackCopy(text, ok) {
    try { var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t); ok(); }
    catch (e) { LD.ui.toast('Room code: ' + text, true); }
  }

  /* ---------- in-game board ---------- */
  var hudEl = $('mpBoard'), barEl = $('mpBar'), dotsEl = $('mpDots'), aheadEl = $('mpAhead'), behindEl = $('mpBehind'), lastHud = 0;
  function rows() {
    var cfg = G.match; if (!cfg) return [];
    var run = LD.getRun(), meId = myId(), out = [];
    cfg.players.forEach(function (p) {
      var me = p.id === meId, L = M.live[p.id] || {};
      var over = me ? G.state === 'over' : L.st === 'o';
      out.push({ id: p.id, name: p.name, slot: p.slot, me: me, d: me ? run.dist : (L.d || 0), s: me ? LD.score() : (L.s || 0), b: me ? run.bosses : (L.b || 0), over: over });
    });
    var race = cfg.mode === 'race';
    out.sort(function (a, b) { return race ? (b.d - a.d) : (b.s - a.s); });
    return out;
  }
  LD.mpHud = {
    show: function () { var race = !!(G.match && G.match.mode === 'race'); hudEl.hidden = false; barEl.hidden = !race; $('hud').classList.toggle('mp', race); lastHud = 0; },
    hide: function () { hudEl.hidden = true; barEl.hidden = true; $('hud').classList.remove('mp'); hudEl.innerHTML = ''; dotsEl.innerHTML = ''; aheadEl.innerHTML = ''; behindEl.innerHTML = ''; aheadEl.classList.remove('has'); behindEl.classList.remove('has'); },
    update: function () {
      if (!G.match || hudEl.hidden) return;
      var t = performance.now(); if (t - lastHud < 140) return; lastHud = t;
      var r = rows(), race = G.match.mode === 'race', coop = G.match.mode === 'coop', html = '';
      if (coop) {
        var ts = 0, tb = 0; r.forEach(function (x) { ts += x.s; tb += x.b; });
        html += '<div class="mpr team"><b>TEAM</b><span>' + ts + ' pts · ' + tb + ' 💀</span></div>';
      }
      r.forEach(function (x, i) {
        var val = race ? (Math.floor(x.d) + ' m') : (x.s + '');
        html += '<div class="mpr' + (x.me ? ' me' : '') + (x.over ? ' out' : '') + '" style="--pc:' + col(x.slot) + '"><i>' + (coop ? '' : (i + 1)) + '</i><b>' + esc(x.name) + '</b><span>' + (x.over ? 'OUT' : val) + '</span></div>';
      });
      hudEl.innerHTML = html;
      edgeMarkers(r);
      if (race) {
        var goal = LD.ONLINE_MODES.race.rules.target, d = '';
        r.forEach(function (x) { d += '<i class="' + (x.me ? 'me' : '') + '" style="left:' + Math.max(0, Math.min(100, x.d / goal * 100)).toFixed(1) + '%;--pc:' + col(x.slot) + '"></i>'; });
        dotsEl.innerHTML = d;
      }
    }
  };
  // Friends who are too far ahead or behind to be drawn on the road get a marker at the edge of the screen,
  // so you always know where they are and how far.
  function edgeMarkers(r) {
    var st = LD.ghosts && LD.ghosts.state ? LD.ghosts.state() : {}, a = '', b = '';
    r.forEach(function (x) {
      if (x.me || x.over) return;
      var g = st[x.id]; if (!g || g.shown || g.gap == null) return;
      var m = Math.round(Math.abs(g.gap)), chip = '<span class="mpe" style="--pc:' + col(x.slot) + '"><i></i><b>' + esc(x.name) + '</b> ' + (g.gap > 0 ? '+' : '\u2212') + m + ' m</span>';
      if (g.gap > 0) a += chip; else b += chip;
    });
    aheadEl.innerHTML = a; behindEl.innerHTML = b;
    aheadEl.classList.toggle('has', !!a); behindEl.classList.toggle('has', !!b);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- match lifecycle hooks (called from game.js) ---------- */
  LD.onMatchBegin = function () { LD.mpHud.show(); };
  LD.onMatchExit = function () { LD.mpHud.hide(); stopWaitPoll(); waitShown = false; };

  // My run ended: wait for the others while watching the live board.
  var waitTimer = null, doneInfo = {}, waitShown = false;
  function stopWaitPoll() { if (waitTimer) { clearInterval(waitTimer); waitTimer = null; } }
  LD.onMatchOver = function (run) {
    var cfg = G.match; if (!cfg) return;
    LD.mpHud.hide();
    doneInfo = { run: run }; waitShown = true;
    $('mrReward').textContent = run.reward ? ('+' + run.reward.coins + ' coins \u00b7 +' + run.reward.xp + ' XP') : '';
    if (M.phase === 'results' && M.board) { showFinal(M.board); return; }
    var won = run.reason === 'goal';
    $('mrTitle').textContent = won ? 'You finished!' : (run.reason === 'end' ? 'Match ended' : 'You’re out!');
    $('mrLead').textContent = 'Waiting for the others… you can watch the board.';
    $('mrReward').textContent = run.reward ? ('+' + run.reward.coins + ' coins · +' + run.reward.xp + ' XP') : '';
    $('mrEnd').hidden = M.role !== 'host'; $('mrLobby').hidden = true; $('mrWait').hidden = false;
    $('mpResCard').classList.remove('final');
    paintWait(); LD.ui.show('mpresult');
    stopWaitPoll(); waitTimer = setInterval(paintWait, 500);
  };
  function paintWait() {
    var cfg = G.match; if (!cfg) { stopWaitPoll(); return; }
    var box = $('mrRows'), rr = rows(), meId = myId();
    box.innerHTML = '';
    rr.forEach(function (x, i) {
      var row = h('div', 'mr' + (x.me ? ' me' : '') + (x.over ? ' out' : '')); row.style.setProperty('--pc', col(x.slot));
      row.appendChild(h('i')); row.appendChild(h('b', null, x.name));
      row.appendChild(h('span', null, (x.over ? 'done · ' : 'running · ') + (cfg.mode === 'race' ? Math.floor(x.d) + ' m' : x.s + ' pts')));
      box.appendChild(row);
    });
  }

  function medal(n) { return n === 1 ? '🥇' : n === 2 ? '🥈' : n === 3 ? '🥉' : '#' + n; }
  function fmtRow(r, mode) {
    if (mode === 'race') return r.reason === 'goal' ? LD.fmtTime(r.time) : (r.dist + ' m');
    if (mode === 'coop') return r.score + ' pts · ' + r.bosses + ' bosses';
    return r.score + ' pts · ' + r.dist + ' m';
  }
  function showFinal(b) {
    stopWaitPoll();
    var meId = myId(), top = b.rows[0], iWon = top && top.id === meId, mode = b.mode;
    if (mode === 'coop') {
      $('mrTitle').textContent = 'Team score ' + b.team.score;
      $('mrLead').textContent = b.team.bosses + ' boss' + (b.team.bosses === 1 ? '' : 'es') + ' defeated together · best runner: ' + (top ? top.name : '-');
    } else {
      $('mrTitle').textContent = iWon ? 'You win! 🏆' : ((top ? top.name : 'Someone') + ' wins');
      $('mrLead').textContent = mode === 'race' ? (top && top.reason === 'goal' ? 'Crossed the line in ' + LD.fmtTime(top.time) : 'Nobody reached the line. Furthest runner wins.') : 'Highest score takes it.';
    }
    var box = $('mrRows'); box.innerHTML = '';
    b.rows.forEach(function (r) {
      var row = h('div', 'mr' + (r.id === meId ? ' me' : '')); row.style.setProperty('--pc', col(r.slot));
      row.appendChild(h('em', null, medal(r.rank))); row.appendChild(h('b', null, r.name)); row.appendChild(h('span', null, fmtRow(r, mode)));
      box.appendChild(row);
    });
    $('mrEnd').hidden = true; $('mrWait').hidden = M.role === 'host';
    $('mrLobby').hidden = M.role !== 'host';
    $('mpResCard').classList.add('final');
    if (iWon) { LD.sfx.win(); LD.buzz(80); }
    if (!G.match || G.state === 'over') LD.ui.show('mpresult');
  }
  $('mrEnd').addEventListener('click', function () { $('mrEnd').hidden = true; LD.multiForceEnd(); });
  $('mrLobby').addEventListener('click', function () { LD.multiToLobby(); });
  $('mrLeave').addEventListener('click', function () { LD.multiLeave(); G.toMenu(); });

  /* ---------- network events ---------- */
  LD.multiOn(function (type, data) {
    var cur = sheet();
    if (type === 'status') {
      if (data.status === 'error') {
        var inGame = !!G.match;
        if (inGame || cur === 'lobby' || cur === 'mpresult') { G.toMenu(); }
        paintConnect(); LD.ui.show('online');
        return;
      }
      if (data.status === 'lobby' && (cur === 'online' || cur === null || cur === 'menu')) { LD.ui.show('lobby'); paintLobby(); LD.sfx.pick(); return; }
      if (data.status === 'idle') { paintConnect(); return; }
      paintConnect();
    } else if (type === 'lobby') {
      if (cur === 'lobby') paintLobby();
    } else if (type === 'start') {
      stopWaitPoll(); waitShown = false; G.startMatch(data);
    } else if (type === 'tolobby') {
      stopWaitPoll();
      if (G.match) G.toMenu();
      LD.ui.show('lobby'); paintLobby();
    } else if (type === 'results') {
      if (G.match && waitShown) showFinal(data);   // otherwise it shows as soon as my own run screen appears
    } else if (type === 'done') {
      var who = null; if (G.match) G.match.players.forEach(function (p) { if (p.id === data.i) who = p; });
      if (who && G.state !== 'over') LD.ui.toast(who.name + (data.reason === 'goal' ? ' finished!' : ' is out'), data.reason !== 'goal');
    } else if (type === 'end') {
      G.forceFinish();
    } else if (type === 'assist') {
      if (G.assistBoss()) LD.ui.toast(data.n + ' downed a boss — yours takes a hit!', false);
    } else if (type === 'toast') {
      LD.ui.toast(data, false);
    }
  });
})();
