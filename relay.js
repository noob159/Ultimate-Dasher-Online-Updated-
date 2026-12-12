(function () {
  var LD = window.LD;
  if (LD.failed) return;

  /* ------------------------------------------------------------------
     Relay transport (MQTT over secure WebSocket).

     Why: a direct phone-to-phone link (WebRTC) often cannot be opened between two different
     networks (mobile carrier NAT, strict Wi-Fi, free TURN servers that are down). A relay always
     works, because every player only makes an OUTGOING connection to a public server and the
     server passes the messages along.

     Topics (CODE is the 5 letter room code):
       ldash26/CODE/h        host inbox, guests publish here          { f: guestId, m: message }
       ldash26/CODE/g/ID     one guest's inbox, host publishes here   { m: message }
       ldash26/CODE/all      every guest, host publishes here         { m: message }
       ldash26/CODE/p        retained "room is open" marker, cleared by the broker when the host drops

     The host and each guest connect to ALL listed brokers at once. The first broker that carries a
     reply wins and the rest are closed, so one broker being down or blocked does not matter.
     The list can be changed in config.js (window.LD_BROKERS), for example to your own server.
  ------------------------------------------------------------------ */

  var PREFIX = 'ldash26/';
  var DEFAULT_BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081/mqtt'
  ];

  function brokers() {
    // ?broker=ws://host:port  (testing) replaces the list.
    try {
      var m = /[?&]broker=([^&]+)/.exec(location.search || '');
      if (m) return [decodeURIComponent(m[1])];
    } catch (e) {}
    var list = (window.LD_BROKERS && window.LD_BROKERS.length) ? window.LD_BROKERS : DEFAULT_BROKERS;
    return list.slice();
  }
  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  var dec = (typeof TextDecoder !== 'undefined') ? new TextDecoder() : null;
  function parse(payload) {
    try { return JSON.parse(dec ? dec.decode(payload) : String(payload)); } catch (e) { return null; }
  }
  function qosFor(m) { return (m && (m.t === 'st' || m.t === 'sts' || m.t === 'ping' || m.t === 'pong')) ? 0 : 1; }

  function emitter(o) {
    var h = {};
    o.on = function (ev, fn) { (h[ev] || (h[ev] = [])).push(fn); return o; };
    o._emit = function (ev, a) { (h[ev] || []).slice().forEach(function (fn) { try { fn(a); } catch (e) { if (window.console) console.error(e); } }); };
    return o;
  }
  function connectAll(opts, perClient) {
    var list = brokers();
    return list.map(function (url, i) {
      var rec = { i: i, url: url, c: null, up: false, ever: false };
      try {
        rec.c = mqtt.connect(url, {
          clientId: opts.prefix + rid(), clean: true, keepalive: 20, connectTimeout: 7000, reconnectPeriod: 1500,
          protocolVersion: 4, will: opts.will || undefined
        });
      } catch (e) { return rec; }
      rec.c.on('error', function () {});
      rec.c.on('close', function () { rec.up = false; });
      perClient(rec);
      return rec;
    });
  }
  function endRec(rec, delay) {
    setTimeout(function () { try { if (rec.c) rec.c.end(true); } catch (e) {} }, delay || 0);
  }
  function pub(rec, topic, obj, qos, retain) {
    try { if (rec && rec.c && rec.up) rec.c.publish(topic, JSON.stringify(obj), { qos: qos | 0, retain: !!retain }); } catch (e) {}
  }

  LD.relay = {
    available: function () { return typeof mqtt !== 'undefined' && !!mqtt.connect; },
    brokers: brokers
  };

  /* ---------------- HOST ---------------- */
  // hooks: onConn(vconn)  a new guest sent "join" ·  onReady()  room is open on the first broker
  //        onTaken()      the code is already used by someone else ·  onDown()  no broker could be reached
  LD.relay.host = function (code, hooks) {
    var base = PREFIX + code, tH = base + '/h', tP = base + '/p', tAll = base + '/all';
    var hid = 'h' + rid(), vc = {}, ready = false, closed = false, claimTimer = null, taken = false;
    var api = { diag: function () { return recs.map(function (r) { return r.up ? 'up' : (r.ever ? 'down' : '-'); }).join(','); } };

    function claim(rec) { pub(rec, tP, { h: hid }, 1, true); }
    var recs = connectAll({ prefix: 'ldh-', will: { topic: tP, payload: '', retain: true, qos: 1 } }, function (rec) {
      rec.c.on('connect', function () {
        rec.c.subscribe([tH, tP], { qos: 1 }, function (err) {
          if (err || closed) return;
          rec.up = true; rec.ever = true;
          if (ready) { claim(rec); return; }
          // First broker: wait briefly for a leftover "room open" marker. If someone else's marker is there, the code is taken.
          if (!claimTimer) claimTimer = setTimeout(function () {
            claimTimer = null;
            if (closed || taken) return;
            ready = true; recs.forEach(function (r) { if (r.up) claim(r); });
            hooks.onReady();
          }, 700);
        });
      });
      rec.c.on('message', function (topic, payload) {
        if (closed) return;
        var o = parse(payload);
        if (topic === tP) {
          if (!ready && o && o.h && o.h !== hid) {
            taken = true; if (claimTimer) { clearTimeout(claimTimer); claimTimer = null; }
            hooks.onTaken();
          }
          return;
        }
        if (topic !== tH || !o || !o.f || !o.m) return;
        var v = vc[o.f];
        if (!v) {
          if (o.m.t !== 'join') return;
          v = vc[o.f] = makeVConn(o.f);
          v.via = rec;
          hooks.onConn(v);
        }
        v.via = rec;           // answer along whichever broker last carried a packet from this guest
        v._emit('data', o.m);
      });
    });
    setTimeout(function () {
      if (!closed && !ready && !taken && !recs.some(function (r) { return r.ever; })) hooks.onDown();
    }, 9000);

    function makeVConn(id) {
      var v = emitter({ peer: id, open: true, via: null, relay: true });
      v.send = function (m) { if (v.open && v.via) pub(v.via, base + '/g/' + id, { m: m }, qosFor(m)); };
      v.close = function () {
        if (!v.open) return;
        v.open = false;
        try { if (v.via) pub(v.via, base + '/g/' + id, { m: { t: 'bye' } }, 1); } catch (e) {}
        delete vc[id];
        v._emit('close');
      };
      return v;
    }
    // One publish reaches every guest (on every broker the host is on).
    api.broadcast = function (m) { var q = qosFor(m); recs.forEach(function (r) { pub(r, tAll, { m: m }, q); }); };
    api.hasGuests = function () { for (var k in vc) return true; return false; };
    api.close = function () {
      if (closed) return; closed = true;
      if (claimTimer) clearTimeout(claimTimer);
      for (var id in vc) { try { vc[id].close(); } catch (e) {} }
      recs.forEach(function (r) { pub(r, tP, '', 1, true); endRec(r, 450); });
    };
    return api;
  };

  /* ---------------- GUEST ---------------- */
  // Returns a link with the same shape as a PeerJS DataConnection: on('open'|'data'|'close'), send(), close(), open.
  // Extra events: 'fail' with 'notfound' (brokers reachable, no such room) or 'down' (no broker reachable).
  LD.relay.guest = function (code, gid) {
    var base = PREFIX + code, tH = base + '/h', tP = base + '/p', tG = base + '/g/' + gid, tAll = base + '/all';
    var link = emitter({ open: false, relay: true }), via = null, join = null, joinTimer = null, presence = false, replied = false, closed = false, firstUp = 0, upTimer = null, noRoomTimer = null, noReplyTimer = null;
    link.presence = function () { return presence; };
    link.diag = function () { return recs.map(function (r) { return r.up ? 'up' : (r.ever ? 'down' : '-'); }).join(','); };

    var recs = connectAll({ prefix: 'ldg-' }, function (rec) {
      rec.c.on('connect', function () {
        rec.c.subscribe([tG, tAll, tP], { qos: 1 }, function (err) {
          if (err || closed) return;
          rec.up = true; rec.ever = true;
          if (!link.open) {
            link.open = true; firstUp = Date.now();
            if (upTimer) { clearTimeout(upTimer); upTimer = null; }
            link._emit('open');
            // Brokers are fine. If no "room open" marker shows up soon, the code is wrong or the host left.
            noRoomTimer = setTimeout(function () { if (!closed && !presence && !replied) link._emit('fail', 'notfound'); }, 6500);
            noReplyTimer = setTimeout(function () { if (!closed && !replied) link._emit('fail', 'noreply'); }, 14000);
          }
          if (join && !replied) pub(rec, tH, { f: gid, m: join }, 1);
        });
      });
      rec.c.on('message', function (topic, payload) {
        if (closed) return;
        var o = parse(payload);
        if (topic === tP) { if (o && o.h) presence = true; return; }
        if (!o || !o.m) return;
        var m = o.m;
        if (!via) {
          // Before the welcome, only a direct reply to this guest counts.
          if (topic !== tG || (m.t !== 'welcome' && m.t !== 'deny')) return;
          via = rec; replied = true;
          if (joinTimer) { clearInterval(joinTimer); joinTimer = null; }
          // Keep only the broker that works; closing the others saves data.
          recs.forEach(function (r) { if (r !== rec) endRec(r, 400); });
        } else if (rec !== via) return;
        link._emit('data', m);
      });
    });
    upTimer = setTimeout(function () { if (!closed && !link.open) link._emit('fail', 'down'); }, 10000);

    link.send = function (m) {
      if (closed) return;
      if (m && m.t === 'join') {
        join = m;
        recs.forEach(function (r) { if (r.up) pub(r, tH, { f: gid, m: m }, 1); });
        if (!joinTimer) joinTimer = setInterval(function () {
          if (replied || closed) { clearInterval(joinTimer); joinTimer = null; return; }
          recs.forEach(function (r) { if (r.up) pub(r, tH, { f: gid, m: join }, 1); });
        }, 1800);
        return;
      }
      if (via) pub(via, tH, { f: gid, m: m }, qosFor(m));
    };
    link.close = function () {
      if (closed) return; closed = true; link.open = false;
      [joinTimer, upTimer, noRoomTimer, noReplyTimer].forEach(function (t) { if (t) { clearTimeout(t); clearInterval(t); } });
      recs.forEach(function (r) { endRec(r, via === r ? 400 : 0); });
    };
    return link;
  };
})();
