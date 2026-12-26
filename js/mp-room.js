/* «وين هذي؟» — الغرفة: جهاز المضيف (شاشة أو جوال) يشغّل js/mp-game.js والبقية يرسلون له. نفس نظام غرف «شفرة المجلس»:
 * النقل WshNet، والتشفير MAFIA_NET، وجوال اللاعب والاستلام بعد انقطاع المضيف من SHAFRA_ROOM (client/takeover/superseded). هنا جهة المضيف بس. */
(function () {
  "use strict";
  var G = window.MP_GAME, N = window.MAFIA_NET, SR = window.SHAFRA_ROOM, C = window.MP_CFG, KEY = "mp_host_v1", SET = "mp_set_v1", ABC = "ACDEFHJKMNPQRTUVWXY3479"; // بدون حروف تتشابه
  var T = { off: 10000, away: 15000, push: 350, beat: 4000 };
  function get() { try { var r = JSON.parse(localStorage.getItem(KEY) || "null"); return r && r.S && Array.isArray(r.S.players) && r.keys && r.seats && r.code ? r : null; } catch (e) { return null; } }
  function put(r) { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {} }
  function drop() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function newCode() { var a = new Uint32Array(4), s = ""; window.crypto.getRandomValues(a); for (var i = 0; i < 4; i++) s += ABC[a[i] % ABC.length]; return s; }
  /* بيانات الأسئلة تتحمّل على جهاز المضيف بس */
  var EN = null; function engine() { return EN || (EN = new Promise(function (ok, no) { if (window.MP_DATA) { ok(window.JW_MP.engine(window.MP_DATA)); return; } var s = document.createElement("script"); s.src = "js/jw-mp-data.js"; s.onload = function () { ok(window.JW_MP.engine(window.MP_DATA)); }; s.onerror = function () { EN = null; s.remove(); no(Error("data")); }; document.head.appendChild(s); })); }
  function keepSet(S) { try { localStorage.setItem(SET, JSON.stringify(S.set)); } catch (e) {} }
  function fresh() { var S = G.create(Date.now()); try { var s = JSON.parse(localStorage.getItem(SET) || "null"); if (s) { ["level", "n", "len", "hints", "rot"].forEach(function (k) { G.act(S, "@tv", { a: "set", k: k, v: s[k] }, 0); }); (Array.isArray(s.cats) ? s.cats : []).forEach(function (c) { G.act(S, "@tv", { a: "set", k: "cat", v: c }, 0); }); } } catch (e) {} return S; }
  function create(mode) { return N.newKeys().then(function (k) { return { v: 1, code: newCode(), gen: 1, mode: mode, keys: k, seats: {}, out: {}, local: null, S: fresh(), at: Date.now() }; }); }

  /* cb: onChange · onLocal(msg) · onStatus(s) · onErr(m) · onWake(gap) (الجهاز نام أو نته انقطع: لازم نتأكد ما أحد استلم الغرفة) */
  function make(R, eng, cb) {
    var S = R.S, net = null, closed = false, dead = false, hold = false, holdAt = 0, sess = {}, seen = {}, seq = 0, lastTick = Date.now(), lastSend = 0, status = "connecting", downAt = 0, finger = "", late = null, bak = { k: "", to: "", at: 0 }, lastQ = {}, lonely = 0, newer = 0;
    R.screens = {}; R.out = R.out || {};
    (function () { var gap = Date.now() - (R.at || Date.now()); if (S.packed) G.revive(S, eng, Date.now()); else if (gap > 1500) G.shift(S, gap); })(); // رجع بعد تحديث الصفحة: الوقت يكمل من مكانه
    function pidOf(id) { for (var p in R.seats) if (R.seats[p].id === id) return p; return null; }
    function save() { R.at = Date.now(); put(R); }
    function keyFor(pid, pub) { return sess[pid] && sess[pid].pub === pub ? sess[pid].key : (sess[pid] = { pub: pub, key: N.shared(R.keys, pub) }).key; }
    function sendTo(pid, o) {
      if (pid === R.local) { setTimeout(function () { if (!dead && cb.onLocal) cb.onLocal(JSON.parse(JSON.stringify(o))); }, 0); return; }
      if (!sess[pid] && R.seats[pid]) keyFor(pid, R.seats[pid].pub);
      if (sess[pid]) sess[pid].key.then(function (k) { return N.seal(k, o, "h"); }).then(function (e) { if (!dead && net) net.send(pid, { e: e }); }).catch(function () {});
    }
    function dress(v) { v.t = "state"; v.seq = ++seq; v.gen = R.gen; v.up = R.up; v.code = R.code; v.mode = R.mode; v.k = finger; return v; }
    function push(pid) { var v = R.seats[pid] ? G.view(S, R.seats[pid].id, Date.now()) : R.screens[pid] ? G.view(S, null, Date.now()) : null; if (v) sendTo(pid, dress(v)); }
    function broadcast() { clearTimeout(late); late = null; lastSend = Date.now(); Object.keys(R.seats).forEach(push); Object.keys(R.screens).forEach(push); }
    function soon() { if (!late) late = setTimeout(broadcast, T.push); } // «جاوب ٥ من ٧»: مو كل ضغطة تنرسل للكل
    function changed() { save(); broadcast(); if (cb.onChange) cb.onChange(); }

    function onMsg(pid, m) {
      if (closed || hold || !m || pid === R.local) return;
      if (m.t === "hi" && typeof m.pub === "string" && m.pub.length < 200) {
        if (R.seats[pid] && R.seats[pid].pub !== m.pub) return; // أحد ينتحل مكان لاعب
        if (!sess[pid] && Object.keys(sess).length > 80) return; keyFor(pid, m.pub); net.send(pid, { t: "key", pub: R.keys.pub, gen: R.gen }); return;
      }
      if (!m.e) return; if (!sess[pid]) { if (R.seats[pid]) keyFor(pid, R.seats[pid].pub); else { net.send(pid, { t: "rekey" }); return; } }
      sess[pid].key.then(function (k) { return N.open(k, m.e, "p"); }).then(function (o) { if (!closed && !hold) handle(pid, o, sess[pid].pub); }).catch(function () {});
    }
    function handle(pid, o, pub) {
      var now = Date.now(), seat = R.seats[pid]; if (!o || typeof o !== "object") return;
      if (+o.g > R.gen) { if (now - newer > 20000) { newer = now; if (cb.onWake) cb.onWake(1e9); } return; } // الجوالات عندهم مضيف أحدث مني: نتأكد ونرجع له
      if (seat) { seen[pid] = now; if (G.setOnline(S, seat.id, true, now)) changed(); } else if (R.screens[pid]) R.screens[pid].at = now;
      if (o.q) { sendTo(pid, { t: "got", q: o.q }); if (lastQ[pid] === o.q) { push(pid); return; } lastQ[pid] = o.q; }
      switch (o.t) {
        case "watch": if (!seat && (R.screens[pid] || Object.keys(R.screens).length < 4)) { var nw = !R.screens[pid]; R.screens[pid] = { at: now }; if (nw || o.first) push(pid); } return;
        case "join": if (seat) { push(pid); return; } if (R.out[pid]) { sendTo(pid, { t: "kicked" }); return; }
          var r = G.join(S, o.name, o.av, now); if (r.err) { sendTo(pid, { t: "err", m: r.err }); return; }
          R.seats[pid] = { id: r.id, pub: pub }; seen[pid] = now; if (pid === R.local) S.host = r.id; changed(); return;
        case "hello": case "ping": if (seat) { if (o.t === "hello") push(pid); } else if (R.out[pid]) sendTo(pid, { t: "kicked" }); else sendTo(pid, { t: "nojoin", playing: G.live(S) }); return;
        case "ld": if (seat) G.loaded(S, seat.id, o.m, !!o.ok); return;
        case "act": if (seat) act(seat.id, o.m, pid); return;
      }
    }
    function act(who, m, pid) {
      var ans = m && m.a === "ans", victim = m && m.a === "kick" ? pidOf(m.id) : null, e = G.act(S, who, m, Date.now(), eng);
      if (e) { if (pid) { if (!ans) sendTo(pid, { t: "err", m: e }); push(pid); } else if (cb.onErr) cb.onErr(e); return false; }
      if (ans) { save(); push(pid); soon(); if (cb.onChange) cb.onChange(); return true; }
      if (victim && !G.by(S, m.id)) { sendTo(victim, { t: "kicked" }); delete R.seats[victim]; delete seen[victim]; R.out[victim] = 1; }
      if (m.a === "set") keepSet(S); changed(); return true;
    }
    /* نسخة عند أقدم لاعب متصل: تنرسل لما تتغير بس، وما فيها السؤال الحالي ولا الجايات */
    function backup(now) {
      var h = S.players.filter(function (p) { return p.on && pidOf(p.id) !== R.local; }).sort(function (a, b) { return a.at - b.at; })[0]; if (!h) return;
      var s = G.snap(S), k = JSON.stringify([s.phase, s.i, s.gn, s.paused, s.set, s.host, s.players, R.seats]), to = pidOf(h.id); if (k === bak.k && to === bak.to && now - bak.at < 20000) return;
      bak = { k: k, to: to, at: now }; sendTo(to, { t: "bak", snap: { code: R.code, gen: R.gen, keys: R.keys, seats: R.seats, S: s } });
    }
    function loop() {
      if (closed || hold) return; var now = Date.now(), gap = now - lastTick, ch = false; lastTick = now;
      if (gap > 5000) { G.shift(S, gap); for (var g in seen) seen[g] += gap; if (cb.onWake) cb.onWake(gap); if (hold) return; }
      Object.keys(R.seats).forEach(function (pid) { var id = R.seats[pid].id; if (pid === R.local) { if (G.setOnline(S, id, true, now)) ch = true; } else if (now - (seen[pid] || R.up) > T.off && G.setOnline(S, id, false, now)) ch = true; });
      Object.keys(R.screens).forEach(function (pid) { if (now - R.screens[pid].at > 20000) delete R.screens[pid]; });
      if (G.prep(S, eng)) ch = true; if (G.tick(S, now, eng)) ch = true;
      /* ما أحد من الجوالات يوصلني من ١٥ ثانية: يمكن نتي أنا المقطوع وأحد استلم الغرفة، فنتأكد كل شوي */
      var far = Object.keys(R.seats).filter(function (p) { return p !== R.local; }); if (!far.length || far.some(function (p) { return now - (seen[p] || R.up) < T.away; })) lonely = now; else if (now - lonely > T.away) { lonely = now; if (cb.onWake) cb.onWake(T.away + 1); }
      if (ch) changed(); else if (now - lastSend > T.beat) broadcast(); backup(now);
    }
    function connect() {
      if (net) net.close();
      net = window.WshNet.ns(C.ns).host(R.code, { onMsg: onMsg, onStatus: function (s) { var n = Date.now(); if (s !== "online" && status === "online") downAt = n; if (s === "online" && downAt) { if (n - downAt > T.away && cb.onWake) cb.onWake(n - downAt); downAt = 0; } status = s; if (cb.onStatus) cb.onStatus(s); },
        onConflict: function () { if (S.players.length) { if (cb.onWake) cb.onWake(1e9); return; } R.code = newCode(); save(); connect(); if (cb.onChange) cb.onChange(); } });
    }
    S.pin = R.mode === "phone"; R.up = Date.now(); if (R.local && R.seats[R.local]) S.host = R.seats[R.local].id;
    N.finger(R.keys.pub).then(function (f) { finger = f; if (closed) return; connect(); broadcast(); if (cb.onChange) cb.onChange(); });
    save(); var iv = setInterval(loop, 200);
    return {
      code: function () { return R.code; }, mode: R.mode, state: function () { return S; }, print: function () { return finger; }, status: function () { return status; }, gen: function () { return R.gen; },
      pub: function () { return dress(G.view(S, null, Date.now())); }, act: function (m) { return act("@tv", m); },
      local: function (o) { if (!hold) handle(R.local, JSON.parse(JSON.stringify(o)), o.pub || (R.seats[R.local] || {}).pub); },
      setHold: function (v) { if (v === hold) return; hold = v; var n = Date.now(); if (v) holdAt = n; else { G.shift(S, n - holdAt); lastTick = n; for (var p in seen) seen[p] = n; } },
      close: function (forget) { closed = true; clearInterval(iv); clearTimeout(late); if (forget) { Object.keys(R.seats).concat(Object.keys(R.screens)).forEach(function (p) { if (p !== R.local) sendTo(p, { t: "closed" }); }); drop(); } setTimeout(function () { dead = true; if (net) net.close(); }, forget ? 700 : 0); }
    };
  }
  window.MP_ROOM = { T: T, load: get, save: put, drop: drop, create: create, fresh: fresh, keepSet: keepSet, make: make, engine: engine,
    client: function (code, seat, k, h) { h.ns = C.ns; return SR.client(code, seat, k, h); },
    takeover: function (code, me, snap, done) { var my = snap.seats[me.pid], other = snap.S.players.some(function (p) { return p.on && (!my || p.id !== my.id) && p.id !== snap.S.host; }); return SR.takeover(code, me, snap, done, { ns: C.ns, put: put, alone: !other }); },
    superseded: function (code, me, gen) { return SR.superseded(code, me, gen, C.ns); }, take: SR.T };
})();
