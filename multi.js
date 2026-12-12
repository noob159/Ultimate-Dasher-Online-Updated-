(function () {
  var LD = window.LD;
  if (LD.failed) return;

  /* ------------------------------------------------------------------
     Online multiplayer (WebRTC through PeerJS).
       - The room creator is the HOST. Friends type the 5 letter code.
       - Star layout: guests talk to the host, the host relays to everyone.
       - Up to 6 players per room.
       - The lobby holds votes (game mode + track), ready flags and ping.
       - Every connection step has a timeout and a readable error, so the
         screen can never sit on "joining" forever.
     Solo play never touches any of this.
  ------------------------------------------------------------------ */

  var PREFIX = 'ldash26-';
  var MAX = 6, PROTO = 3;
  var MODE_IDS = ['race', 'score', 'coop'];

  // STUN finds a direct path. TURN relays when phones are behind strict mobile-carrier NAT,
  // which is the usual reason a join hangs. Replace or extend this list with your own TURN if you have one.
  var ICE = window.LD_ICE || [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
    { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }
  ];

  var listeners = [];
  var M = LD.multi = {
    role: null,          // 'host' | 'guest' | null
    room: null,
    phase: 'idle',       // idle | lobby | match | results
    status: 'idle',      // idle | connecting | finding | joining | lobby | error
    statusMsg: '',
    error: null,         // { code, msg }
    me: { id: null },
    roster: [],          // [{ id, name, skin, slot, ready, vote:{mode,track}, host, ping }]
    live: {},            // id -> { d, x, y, s, hp, b, st, t, v }
    cfg: null,           // match config
    board: null,         // final results
    rtt: 0,
    diag: {}
  };
  LD.MP_COLORS = ['#ff8a5c', '#25f4ee', '#ffd166', '#b44dff', '#5dffb0', '#ff4d6d'];
  LD.MP_MAX = MAX;

  var peer = null, hostConn = null, conns = {}, seen = {}, timers = {}, doneMap = {}, endTimer = null;
  var relayHost = null, relayLink = null, hostGen = 0, joinGen = 0;

  // ?net=relay or ?net=p2p forces one transport (for testing). Normally both run at once and the first that works wins.
  function netMode() { var m = /[?&]net=(relay|p2p)/.exec(location.search || ''); return m ? m[1] : 'both'; }
  function useRelay() { return netMode() !== 'p2p' && !!(LD.relay && LD.relay.available()); }
  function useP2P() { return netMode() !== 'relay' && typeof Peer !== 'undefined'; }

  LD.multiOn = function (fn) { listeners.push(fn); };
  function emit(type, data) { listeners.slice().forEach(function (fn) { try { fn(type, data); } catch (e) { if (window.console) console.error(e); } }); }
  function setStatus(s, msg) { M.status = s; M.statusMsg = msg || ''; emit('status', { status: s, msg: M.statusMsg }); }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function cleanName(n) { n = String(n || '').replace(/[<>&"']/g, '').trim().slice(0, 16); return n || 'Runner'; }
  function clearTimers() { for (var k in timers) { clearTimeout(timers[k]); clearInterval(timers[k]); } timers = {}; if (endTimer) { clearTimeout(endTimer); endTimer = null; } }
  function myName() { return (LD.progress && LD.progress.name) || 'Runner'; }
  function mySkin() { return LD.skinIndex | 0; }

  LD.netOnline = function () { return typeof navigator === 'undefined' || navigator.onLine !== false; };

  var FRIENDLY = {
    'room-not-found': 'Room not found. Check the code, and make sure your friend is still on the lobby screen.',
    'timeout': "Can't reach the online server. Check your internet connection and try again.",
    'network': "Can't reach the online server. Check your internet connection and try again.",
    'server-error': "The online server isn't answering right now. Try again in a minute.",
    'socket-error': "Can't reach the online server. Check your internet connection and try again.",
    'socket-closed': 'Lost the connection to the online server.',
    'p2p-timeout': "Found the room but couldn't connect to your friend. Check that both of you are online, then try again.",
    'no-welcome': 'Connected to the server, but the host did not answer. Ask them to stay on the lobby screen, then retry.',
    'full': 'This room is full (6 players max).',
    'started': 'That match has already started. Ask the host to open a new lobby.',
    'proto': 'Your friend has a different version of the game. Everybody should reload the page to update.',
    'kicked': 'You were removed from the room.',
    'host-left': 'The host left, so the room closed.',
    'lost': 'Lost connection to the host.',
    'offline': 'No internet. Online play needs Wi-Fi or mobile data. Solo play still works offline.',
    'lib': 'The multiplayer library did not load. Reload the page while online.',
    'unavailable-id': 'Could not open a room. Try again.',
    'webrtc': 'Your browser could not set up the peer link. Try again, or use Chrome / Safari.',
    'browser-incompatible': 'This browser cannot do online play. Use an up to date Chrome, Edge, Firefox or Safari.'
  };
  function friendly(code) { return FRIENDLY[code] || ('Connection problem (' + code + '). Try again.'); }

  M.diagText = function () {
    var d = M.diag, out = [];
    if (d.server) out.push('server ' + d.server);
    if (d.relay) out.push('relay ' + d.relay);
    if (d.via) out.push('via ' + d.via);
    if (d.room) out.push('room ' + d.room);
    if (d.p2p) out.push('link ' + d.p2p);
    if (d.ice) out.push('ice ' + d.ice);
    if (d.err) out.push('err ' + d.err);
    return out.join(' · ');
  };

  /* ---------- low level ---------- */
  function peerOpts() {
    var o = { debug: 0, config: { iceServers: ICE, iceCandidatePoolSize: 2 } };
    // Optional own signalling server for testing: ?peer=host:port
    try {
      var m = /[?&]peer=([^&]+)/.exec(location.search || '');
      if (m) {
        var hp = decodeURIComponent(m[1]).split(':');
        o.host = hp[0]; o.port = +hp[1] || 9000; o.path = '/'; o.secure = false;
      }
    } catch (e) {}
    return o;
  }

  function sendTo(conn, msg) { try { if (conn && conn.open) conn.send(msg); } catch (e) {} }
  // Direct links get one send each. Relay guests share ONE publish when the message is for everybody.
  function bcast(msg, exceptId) {
    var rel = false;
    for (var id in conns) {
      if (id === exceptId) continue;
      if (conns[id].relay) { rel = true; if (exceptId) sendTo(conns[id], msg); }
      else sendTo(conns[id], msg);
    }
    if (rel && !exceptId && relayHost) relayHost.broadcast(msg);
  }

  function teardown(keepListeners) {
    clearTimers();
    try { for (var id in conns) { try { conns[id].close(); } catch (e) {} } } catch (e) {}
    try { if (hostConn) hostConn.close(); } catch (e) {}
    try { if (peer) { peer.__dead = true; peer.destroy(); } } catch (e) {}
    try { if (relayHost) relayHost.close(); } catch (e) {}
    try { if (relayLink) relayLink.close(); } catch (e) {}
    peer = null; hostConn = null; relayHost = null; relayLink = null; conns = {}; seen = {}; doneMap = {};
    M.role = null; M.room = null; M.phase = 'idle'; M.roster = []; M.live = {}; M.cfg = null; M.board = null; M.me = { id: null }; M.rtt = 0;
  }

  function fail(code, silentDiag) {
    var keepDiag = M.diag;
    teardown();
    M.diag = keepDiag;
    if (!silentDiag) M.diag.err = code;
    M.error = { code: code, msg: friendly(code) };
    setStatus('error', M.error.msg);
  }

  function openPeer(id, cb) {
    if (typeof Peer === 'undefined') { cb('lib'); return; }
    var finished = false, p, to = setTimeout(function () { finish('timeout'); }, 13000);
    function finish(err) {
      if (finished) return; finished = true; clearTimeout(to);
      if (err) { try { if (p) { p.__dead = true; p.destroy(); } } catch (e) {} M.diag.server = 'failed'; cb(err); }
      else { M.diag.server = 'ok'; cb(null, p); }
    }
    try { p = id ? new Peer(id, peerOpts()) : new Peer(peerOpts()); } catch (e) { finish('network'); return; }
    p.on('open', function () { finish(null); });
    p.on('error', function (e) {
      var ty = (e && e.type) || 'error';
      if (!finished) { finish(ty); return; }
      if (p.__dead) return;
      if (M.onPeerError) M.onPeerError(ty, e);
    });
    p.on('disconnected', function () {
      // Lost the signalling server. Existing links keep working; reconnect so new friends can still find us.
      if (p.__dead || p.destroyed) return;
      var tries = 0;
      (function again() {
        if (p.__dead || p.destroyed || !p.disconnected) return;
        if (++tries > 12) return;
        try { p.reconnect(); } catch (e) {}
        setTimeout(again, 2500);
      })();
    });
  }

  /* ---------- tally ---------- */
  function tally() {
    var modes = { race: 0, score: 0, coop: 0 }, tracks = {};
    M.roster.forEach(function (p) {
      if (p.vote && p.vote.mode && modes[p.vote.mode] != null) modes[p.vote.mode]++;
      if (p.vote && p.vote.track != null) tracks[p.vote.track] = (tracks[p.vote.track] || 0) + 1;
    });
    return { modes: modes, tracks: tracks, total: M.roster.length };
  }
  LD.multiTally = tally;
  function pickWinner(counts, keys, fallback) {
    var best = 0, tied = [];
    keys.forEach(function (k) { var c = counts[k] || 0; if (c > best) { best = c; tied = [k]; } else if (c === best && c > 0) tied.push(k); });
    if (best <= 0) return { key: fallback, votes: 0 };
    return { key: tied[(Math.random() * tied.length) | 0], votes: best };
  }

  /* ---------- HOST ---------- */
  function newEntry(id, name, skin, isHost) {
    var used = {}, slot = 0;
    M.roster.forEach(function (p) { used[p.slot] = 1; });
    while (used[slot]) slot++;
    return { id: id, name: cleanName(name), skin: skin | 0, slot: slot, ready: false, vote: { mode: null, track: null }, host: !!isHost, ping: 0 };
  }
  function entry(id) { for (var i = 0; i < M.roster.length; i++) if (M.roster[i].id === id) return M.roster[i]; return null; }
  function pushLobby() {
    bcast({ t: 'lobby', roster: M.roster, phase: M.phase, room: M.room });
    emit('lobby', M.roster);
  }

  LD.multiCreate = function () {
    if (!LD.netOnline()) { teardown(); M.error = { code: 'offline', msg: friendly('offline') }; setStatus('error', M.error.msg); return; }
    teardown(); M.diag = {}; M.error = null;
    M.role = 'host';
    setStatus('connecting', 'Opening a room…');
    var tries = 0;
    (function attempt() {
      var code = makeCode(), gen = ++hostGen, ok = false, errs = {}, failed = 0, myPeer = null;
      var paths = (useP2P() ? 1 : 0) + (useRelay() ? 1 : 0);
      function stale() { return M.role !== 'host' || gen !== hostGen; }
      function discard() {
        if (myPeer) { try { myPeer.__dead = true; myPeer.destroy(); } catch (e) {} if (peer === myPeer) peer = null; myPeer = null; }
        if (relayHost) { try { relayHost.close(); } catch (e) {} relayHost = null; }
      }
      function retry() { discard(); if (++tries < 8) attempt(); else fail('unavailable-id'); }
      // Whichever link works first opens the lobby. The other one can still join later.
      function openRoom() {
        if (ok) return; ok = true;
        M.room = code; M.me = { id: PREFIX + code }; M.phase = 'lobby';
        M.roster = [newEntry(M.me.id, myName(), mySkin(), true)];
        M.onPeerError = function (ty) { M.diag.err = ty; };
        timers.sweep = setInterval(hostSweep, 2000);
        setStatus('lobby', 'Room ready. Share the code.');
        emit('lobby', M.roster);
      }
      function pathFailed(why) {
        failed++;
        if (!ok && failed >= paths) fail(errs.p2p && errs.p2p !== 'lib' ? errs.p2p : (why === 'lib' ? 'lib' : 'timeout'));
      }
      if (!paths) { fail('lib'); return; }
      if (useRelay()) {
        relayHost = LD.relay.host(code, {
          onConn: hostAccept,
          onReady: function () { if (stale()) return; M.diag.relay = 'ok'; openRoom(); },
          onTaken: function () { if (stale()) return; if (!ok) retry(); else { try { relayHost.close(); } catch (e) {} relayHost = null; } },
          onDown: function () { if (stale()) return; M.diag.relay = 'down'; errs.relay = 'down'; pathFailed('relay'); }
        });
      }
      if (useP2P()) {
        openPeer(PREFIX + code, function (err, p) {
          if (stale()) { if (p) try { p.destroy(); } catch (e) {} return; }
          if (err === 'unavailable-id') { if (!ok) retry(); else failed++; return; }
          if (err) { errs.p2p = err; pathFailed(err); return; }
          myPeer = peer = p;
          p.on('connection', hostAccept);
          openRoom();
        });
      } else if (!useRelay()) pathFailed('lib');
    })();
  };

  function hostAccept(conn) {
    var id = conn.peer, joined = false;
    var guard = setTimeout(function () { if (!joined) try { conn.close(); } catch (e) {} }, 12000);
    conn.on('data', function (m) {
      if (!m || !m.t) return;
      seen[id] = now();
      if (m.t === 'join') {
        if (joined) { sendTo(conn, { t: 'welcome', you: id, room: M.room, roster: M.roster, phase: M.phase }); return; }
        if (m.proto !== PROTO) { sendTo(conn, { t: 'deny', why: 'proto' }); setTimeout(function () { try { conn.close(); } catch (e) {} }, 400); return; }
        if (M.phase !== 'lobby') { sendTo(conn, { t: 'deny', why: 'started' }); setTimeout(function () { try { conn.close(); } catch (e) {} }, 400); return; }
        if (M.roster.length >= MAX) { sendTo(conn, { t: 'deny', why: 'full' }); setTimeout(function () { try { conn.close(); } catch (e) {} }, 400); return; }
        joined = true; clearTimeout(guard);
        conns[id] = conn; seen[id] = now();
        M.roster.push(newEntry(id, m.name, m.skin, false));
        sendTo(conn, { t: 'welcome', you: id, room: M.room, roster: M.roster, phase: M.phase });
        pushLobby();
        return;
      }
      if (!joined) return;
      hostOnMsg(id, m);
    });
    conn.on('close', function () { clearTimeout(guard); if (joined) hostDrop(id); });
    conn.on('error', function () { if (joined) hostDrop(id); });
  }

  function hostDrop(id) {
    if (!conns[id] && !entry(id)) return;
    delete conns[id]; delete seen[id];
    var e = entry(id), name = e ? e.name : 'Player';
    M.roster = M.roster.filter(function (p) { return p.id !== id; });
    if (M.phase === 'lobby') { pushLobby(); emit('toast', name + ' left'); }
    else if (M.phase === 'match') {
      var L = M.live[id] || {};
      hostOnDone(id, { score: L.s | 0, dist: L.d || 0, bosses: L.b | 0, time: 0, reason: 'left' });
      emit('toast', name + ' left the match');
    }
    else pushLobby();
  }
  function hostSweep() {
    var t = now();
    for (var id in conns) if (t - (seen[id] || 0) > 14000) { try { conns[id].close(); } catch (e) {} hostDrop(id); }
  }

  function hostOnMsg(id, m) {
    var e = entry(id);
    if (!e) return;
    switch (m.t) {
      case 'ping': e.ping = Math.max(0, Math.min(999, m.rtt | 0)); sendTo(conns[id], { t: 'pong', ts: m.ts }); break;
      case 'vote': if (M.phase === 'lobby') { applyVote(e, m); pushLobby(); } break;
      case 'ready': if (M.phase === 'lobby') { e.ready = !!m.r; pushLobby(); } break;
      case 'st':
        if (M.phase !== 'match') break;
        m.i = id; setLive(id, m); emit('live', M.live); break;
      case 'done': if (M.phase === 'match') hostOnDone(id, m); break;
      case 'bossdown': if (M.phase === 'match') { bcast({ t: 'assist', i: id, n: e.name }, id); emit('assist', { i: id, n: e.name }); } break;
      case 'bye': hostDrop(id); try { conns[id] && conns[id].close(); } catch (er) {} break;
    }
  }
  function applyVote(e, m) {
    if (m.mode !== undefined) e.vote.mode = (m.mode && MODE_IDS.indexOf(m.mode) >= 0) ? m.mode : null;
    if (m.track !== undefined) { var t = m.track | 0; e.vote.track = (m.track == null || t < 0 || t >= LD.TRACKS.length) ? null : t; }
  }

  function setLive(id, m) {
    var L = M.live[id] || (M.live[id] = {}), t = now();
    // Speed comes from the sender. The fallback estimate is clamped: on a jittery mobile link several
    // packets can arrive in the same millisecond, and an unclamped estimate sent the ghost flying off screen.
    var v = (typeof m.v === 'number') ? m.v : null;
    if (v == null && L.t != null && m.d > L.d && t - L.t > 40) v = (m.d - L.d) / ((t - L.t) / 1000);
    if (v != null) { v = Math.max(0, Math.min(70, v)); L.v = L.v == null ? v : L.v * 0.5 + v * 0.5; }
    L.d = m.d; L.x = m.x; L.y = m.y; L.s = m.s; L.hp = m.hp; L.b = m.b; L.st = m.st; L.t = t; L.dirty = true;
  }

  // The host sends everybody's latest state as ONE packet, 10 times a second (far less traffic than relaying each packet).
  function flushLive() {
    if (M.phase !== 'match') return;
    var a = [];
    for (var id in M.live) {
      var L = M.live[id];
      if (L.dirty) { L.dirty = false; a.push([id, L.d, L.x, L.y, L.s, L.hp, L.b, L.st, Math.round((L.v || 0) * 10) / 10]); }
    }
    if (a.length) bcast({ t: 'sts', a: a });
  }

  LD.multiStart = function () {
    if (M.role !== 'host' || M.phase !== 'lobby') return { ok: false, reason: 'Only the host can start.' };
    if (M.roster.length < 2) return { ok: false, reason: 'Wait for at least one friend to join.' };
    var tl = tally();
    var wm = pickWinner(tl.modes, MODE_IDS, 'race');
    var tk = []; for (var i = 0; i < LD.TRACKS.length; i++) tk.push(i);
    var wt = pickWinner(tl.tracks, tk, LD.trackIndex | 0);
    var cfg = {
      mode: wm.key, track: wt.key, seed: (Math.random() * 1e9) | 0,
      modeVotes: wm.votes, trackVotes: wt.votes, total: M.roster.length,
      players: M.roster.map(function (p) { return { id: p.id, name: p.name, skin: p.skin, slot: p.slot, host: p.host }; })
    };
    M.cfg = cfg; M.phase = 'match'; M.live = {}; M.board = null; doneMap = {};
    bcast({ t: 'start', cfg: cfg });
    if (timers.batch) clearInterval(timers.batch);
    timers.batch = setInterval(flushLive, 100);
    emit('start', cfg);
    return { ok: true };
  };

  function hostOnDone(id, m) {
    if (doneMap[id]) return;
    var rec = { id: id, score: m.score | 0, dist: Math.floor(m.dist || 0), bosses: m.bosses | 0, time: +m.time || 0, reason: m.reason || 'crash' };
    doneMap[id] = rec;
    var msg = { t: 'done', i: id, score: rec.score, dist: rec.dist, bosses: rec.bosses, time: rec.time, reason: rec.reason };
    bcast(msg, id); emit('done', msg);
    hostCheckAllDone();
  }
  function hostCheckAllDone() {
    if (M.phase !== 'match' || !M.cfg) return;
    for (var i = 0; i < M.cfg.players.length; i++) if (!doneMap[M.cfg.players[i].id]) return;
    hostFinalize();
  }
  function hostFinalize() {
    if (M.phase !== 'match') return;
    if (endTimer) { clearTimeout(endTimer); endTimer = null; }
    var cfg = M.cfg, mode = cfg.mode, rows = cfg.players.map(function (p) {
      var r = doneMap[p.id] || { score: 0, dist: 0, bosses: 0, time: 0, reason: 'left' };
      return { id: p.id, name: p.name, skin: p.skin, slot: p.slot, score: r.score, dist: r.dist, bosses: r.bosses, time: r.time, reason: r.reason };
    });
    rows.sort(function (a, b) {
      if (mode === 'race') {
        var fa = a.reason === 'goal', fb = b.reason === 'goal';
        if (fa !== fb) return fa ? -1 : 1;
        if (fa && fb) return a.time - b.time;
        return b.dist - a.dist || b.score - a.score;
      }
      return b.score - a.score || b.dist - a.dist;
    });
    rows.forEach(function (r, i) { r.rank = i + 1; });
    var team = { score: 0, bosses: 0, dist: 0 };
    rows.forEach(function (r) { team.score += r.score; team.bosses += r.bosses; team.dist += r.dist; });
    var board = { t: 'results', mode: mode, rows: rows, team: team, track: cfg.track };
    M.board = board; M.phase = 'results';
    flushLive(); if (timers.batch) { clearInterval(timers.batch); timers.batch = null; }
    bcast(board);
    emit('results', board);
  }

  LD.multiForceEnd = function () {
    if (M.role !== 'host' || M.phase !== 'match') return;
    bcast({ t: 'end' }); emit('end');
    if (endTimer) clearTimeout(endTimer);
    endTimer = setTimeout(function () {
      if (M.phase !== 'match') return;
      M.cfg.players.forEach(function (p) {
        if (!doneMap[p.id]) { var L = M.live[p.id] || {}; doneMap[p.id] = { id: p.id, score: L.s | 0, dist: Math.floor(L.d || 0), bosses: L.b | 0, time: 0, reason: 'end' }; }
      });
      hostFinalize();
    }, 3500);
  };

  LD.multiToLobby = function () {
    if (M.role !== 'host') return;
    M.phase = 'lobby'; M.cfg = null; M.board = null; M.live = {}; doneMap = {};
    if (timers.batch) { clearInterval(timers.batch); timers.batch = null; }
    M.roster.forEach(function (p) { p.ready = false; p.vote = { mode: null, track: null }; });
    bcast({ t: 'tolobby' }); pushLobby(); emit('tolobby');
  };

  /* ---------- GUEST ---------- */
  LD.multiJoin = function (code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) { teardown(); M.diag = {}; M.error = { code: 'badcode', msg: 'Enter the room code your friend shared (5 letters/numbers).' }; setStatus('error', M.error.msg); return; }
    if (!LD.netOnline()) { teardown(); M.error = { code: 'offline', msg: friendly('offline') }; setStatus('error', M.error.msg); return; }
    teardown(); M.diag = {}; M.error = null;
    M.role = 'guest'; M.room = code;
    setStatus('connecting', 'Connecting to the online server…');
    // Two routes are tried at the same time: the relay server (works between any two networks) and a direct link
    // (lowest delay on the same network). The first one the host answers on is used; the other is closed.
    var gen = ++joinGen, gid = 'g' + Math.random().toString(36).slice(2, 10), paths = {}, nPaths = (useRelay() ? 1 : 0) + (useP2P() ? 1 : 0), welcomed = false;
    if (!nPaths) { fail('lib'); return; }
    function live() { return M.role === 'guest' && gen === joinGen && !welcomed; }
    function joining() { if (M.status === 'connecting' || M.status === 'finding') setStatus('joining', 'Joining the lobby…'); }
    function pathFailed(name, why) {
      if (!live()) return;
      paths[name] = why;
      var names = Object.keys(paths); if (names.length < nPaths) return;
      var vals = names.map(function (k) { return paths[k]; });
      if (vals.indexOf('notfound') >= 0) { M.diag.room = 'not found'; fail('room-not-found'); }
      else if (vals.indexOf('noreply') >= 0) fail('no-welcome');
      else if (paths.p2p === 'timeout' && !paths.relay) fail('p2p-timeout');
      else fail('timeout');
    }
    function onData(name, conn, m) {
      if (M.role !== 'guest' || gen !== joinGen || !m || !m.t) return;
      seen.host = now();
      if (!welcomed) {
        if (m.t !== 'welcome' && m.t !== 'deny') return;
        welcomed = true; hostConn = conn; M.diag.via = name; M.diag.room = 'found';
        clearTimeout(timers.welcome); clearTimeout(timers.pw);
        if (name !== 'relay' && relayLink) { try { relayLink.close(); } catch (e) {} relayLink = null; }
        if (name !== 'p2p' && peer) { try { peer.__dead = true; peer.destroy(); } catch (e) {} peer = null; }
        timers.ping = setInterval(function () {
          sendTo(conn, { t: 'ping', ts: Date.now(), rtt: M.rtt });
          if (now() - seen.host > 14000 && M.role === 'guest') fail('lost');
        }, 2000);
      } else if (conn !== hostConn) return;
      guestOnMsg(m);
    }
    var joinMsg = { t: 'join', name: myName(), skin: mySkin(), proto: PROTO };

    if (useRelay()) {
      relayLink = LD.relay.guest(code, gid);
      relayLink.on('open', function () { if (!live()) return; M.diag.relay = 'up'; joining(); relayLink.send(joinMsg); });
      relayLink.on('data', function (m) { onData('relay', relayLink, m); });
      relayLink.on('fail', function (why) { if (live()) M.diag.relay = why; pathFailed('relay', why); });
    }
    if (useP2P()) {
      openPeer(null, function (err, p) {
        if (!live()) { if (p) try { p.destroy(); } catch (e) {} return; }
        if (err) { M.diag.p2p = err; pathFailed('p2p', err === 'timeout' || err === 'network' ? 'down' : err); return; }
        peer = p;
        M.onPeerError = function (ty) { if (ty === 'peer-unavailable') pathFailed('p2p', 'notfound'); else M.diag.err = ty; };
        reach(1);
      });
    }
    function reach(attempt) {
      var opened = false, conn;
      try { conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json', label: 'ld' }); } catch (e) { pathFailed('p2p', 'down'); return; }
      timers['link' + attempt] = setTimeout(function () {
        if (opened || !live()) return;
        try { M.diag.ice = conn.peerConnection ? conn.peerConnection.iceConnectionState : 'none'; } catch (e) {}
        try { conn.close(); } catch (e) {}
        if (attempt < 2) reach(attempt + 1);
        else { M.diag.p2p = 'timeout'; pathFailed('p2p', 'timeout'); }
      }, attempt === 1 ? 9000 : 12000);
      conn.on('open', function () {
        opened = true; clearTimeout(timers['link' + attempt]);
        if (!live()) { try { conn.close(); } catch (e) {} return; }
        M.diag.p2p = 'open'; joining();
        sendTo(conn, joinMsg);
        timers.pw = setTimeout(function () { pathFailed('p2p', 'noreply'); }, 9000);
      });
      conn.on('data', function (m) { onData('p2p', conn, m); });
      conn.on('close', function () {
        if (!opened || M.role !== 'guest' || hostConn !== conn) return;
        fail('host-left');
      });
      conn.on('error', function () { M.diag.p2p = 'error'; });
    }
  };

  function guestOnMsg(m) {
    if (!m || !m.t) return;
    switch (m.t) {
      case 'welcome':
        clearTimeout(timers.welcome);
        M.me = { id: m.you }; M.room = m.room || M.room; M.roster = m.roster || []; M.phase = m.phase || 'lobby';
        setStatus('lobby', 'In room ' + M.room);
        emit('lobby', M.roster);
        break;
      case 'deny': fail(m.why || 'full'); break;
      case 'lobby': M.roster = m.roster || []; if (m.phase) M.phase = m.phase; emit('lobby', M.roster); break;
      case 'start': if (M.phase === 'match') break; M.cfg = m.cfg; M.phase = 'match'; M.live = {}; M.board = null; emit('start', m.cfg); break;
      case 'st': setLive(m.i, m); emit('live', M.live); break;
      case 'sts':
        (m.a || []).forEach(function (r) { if (r[0] !== M.me.id) setLive(r[0], { d: r[1], x: r[2], y: r[3], s: r[4], hp: r[5], b: r[6], st: r[7], v: r[8] }); });
        emit('live', M.live); break;
      case 'bye': if (M.status !== 'idle') fail('host-left'); break;
      case 'done': emit('done', m); break;
      case 'results': M.board = m; M.phase = 'results'; emit('results', m); break;
      case 'tolobby': M.phase = 'lobby'; M.cfg = null; M.board = null; M.live = {}; emit('tolobby'); break;
      case 'end': emit('end'); break;
      case 'assist': emit('assist', m); break;
      case 'pong': M.rtt = Math.max(0, Math.min(999, Date.now() - m.ts)); break;
    }
  }

  /* ---------- shared actions ---------- */
  LD.multiVote = function (v) {
    if (M.phase !== 'lobby') return;
    var me = entry(M.me.id);
    if (!me) return;
    applyVote(me, v);
    if (M.role === 'host') pushLobby();
    else { sendTo(hostConn, { t: 'vote', mode: v.mode, track: v.track }); emit('lobby', M.roster); }
  };
  LD.multiReady = function (r) {
    if (M.phase !== 'lobby') return;
    var me = entry(M.me.id);
    if (!me) return;
    me.ready = !!r;
    if (M.role === 'host') pushLobby();
    else { sendTo(hostConn, { t: 'ready', r: !!r }); emit('lobby', M.roster); }
  };

  // Called about 10 times a second while running.
  LD.multiSync = function (p) {
    if (M.phase !== 'match') return;
    var msg = { t: 'st', d: Math.round(p.d * 10) / 10, x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, s: p.s | 0, hp: p.hp, b: p.b | 0, st: p.st, v: Math.round((p.v || 0) * 10) / 10 };
    if (M.role === 'host') { msg.i = M.me.id; setLive(M.me.id, msg); }
    else sendTo(hostConn, msg);
  };
  LD.multiFinish = function (run) {
    if (M.phase !== 'match') return;
    var m = { t: 'done', score: run.score | 0, dist: Math.floor(run.dist || 0), bosses: run.bosses | 0, time: run.time || 0, reason: run.reason };
    if (M.role === 'host') hostOnDone(M.me.id, m);
    else sendTo(hostConn, m);
  };
  LD.multiBossDown = function () {
    if (M.phase !== 'match') return;
    if (M.role === 'host') bcast({ t: 'assist', i: M.me.id, n: myName() });
    else sendTo(hostConn, { t: 'bossdown' });
  };

  LD.multiLeave = function () {
    try { if (M.role === 'guest') sendTo(hostConn, { t: 'bye' }); } catch (e) {}
    var wasIn = M.role != null;
    teardown();
    M.error = null; M.diag = {};
    setStatus('idle', '');
    if (wasIn) emit('lobby', []);
  };
  LD.multiInMatch = function () { return M.phase === 'match'; };
  LD.multiMe = function () { return entry(M.me.id); };

  window.addEventListener('offline', function () { if (M.role && M.status !== 'idle' && M.status !== 'error') { fail('offline'); } });
  window.addEventListener('pagehide', function () { try { if (M.role === 'guest') sendTo(hostConn, { t: 'bye' }); } catch (e) {} });

  function makeCode() {
    var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    for (var i = 0; i < 5; i++) out += s[(Math.random() * s.length) | 0];
    return out;
  }
})();
