/* «وين هذي؟» — منطق الجلسة: LOBBY → QUESTION → REVEAL → SCORES → … → GAME_OVER. مستقل عن الشبكة والواجهة ويشتغل بـNode.
 * جهاز المضيف هو المرجع: الوقت بساعته، والنقاط تنحسب من الصفر كل مرة من الإجابات (js/jw-mp.js). eng = محرّك الأسئلة عند المضيف بس.
 * view() هو المكان الوحيد اللي تطلع منه البيانات للأجهزة: قبل الكشف ما فيها الصح ولا مين جاوب صح، ولا اختيار أي لاعب ثاني.
 * snap() نسخة الوارث: بدون السؤال الحالي وبدون الجايات، فاللي يستلم الغرفة ما يعرف جواب سؤال ما انكشف. */
(function (root) {
  "use strict";
  var M = root.JW_MP || (typeof require === "function" && require("./jw-mp.js"));
  var T = { ready: 4000, load: 10000, swaps: 2, reveal: 5000, scores: 3000, gap: 500, take: 30000 }, MIN = 2, MAX = 16;
  var LEVELS = ["mix", "hard"], AV = ["🦅", "🐪", "🌴", "🐎", "🌙", "🔥", "🦁", "🐬", "🌵", "⭐", "🍉", "🎯", "🦊", "🐢", "☕", "🐝"];
  var DEF = { mode: "all", cats: [], level: "mix", n: 15, len: 16, hints: true, rot: false };

  function rid() { return Math.random().toString(36).slice(2, 10); }
  function create(now) { return { v: 1, phase: "LOBBY", set: JSON.parse(JSON.stringify(DEF)), players: [], host: null, gn: 0, i: 0, n: 0, qs: [], lv: [], log: [], ord: [], tok: "", hard: 0, sw: 0, at: now || 0, ends: 0, wait: false, half: false, all: 0, paused: 0, ld: {}, seen: {}, sn: 0, away: 0, over: null }; }
  function by(S, id) { return S.players.filter(function (p) { return p.id === id; })[0] || null; }
  function live(S) { return S.phase !== "LOBBY" && S.phase !== "GAME_OVER"; }
  function clean(s) { return String(s == null ? "" : s).replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14); }
  function len(S) { return S.set.len * 1000; }
  function q(S) { return S.qs[S.i]; }

  /* ---------- اللاعبين ---------- */
  function join(S, name, av, now) {
    name = clean(name); if (!name) return { err: "اكتب اسمك" };
    if (S.players.length >= MAX) return { err: "الغرفة مليانة (" + MAX + " لاعب)" };
    if (S.players.some(function (p) { return p.name === name; })) return { err: "الاسم مأخوذ، اكتب غيره" };
    var p = { id: rid(), name: name, av: face(S, av), on: true, seen: now, at: now, from: live(S) ? S.i + 1 : 0 }; // المتأخر يدخل من السؤال الجاي وبصفر
    S.players.push(p); if (!S.host) S.host = p.id; return { id: p.id };
  }
  function face(S, av) { var u = S.players.map(function (p) { return p.av; }), f = AV.filter(function (a) { return u.indexOf(a) < 0; }); return f.indexOf(av) >= 0 ? av : f[0] || AV[0]; } // وجه لكل لاعب بدون تكرار: «مين اختار إيش» بالوجوه
  function setOnline(S, id, on, now) { var p = by(S, id); if (!p) return false; if (on) p.seen = now; if (p.on === on) return false; p.on = on; return true; }
  function oldest(S) { return S.players.filter(function (p) { return p.on; }).sort(function (a, b) { return a.at - b.at; })[0] || null; }
  function plays(S, p) { return p.from <= S.i; }
  function rest(S) { var a = S.log[S.i] || {}; return S.players.filter(function (p) { return p.on && plays(S, p) && !a[p.id]; }); }

  /* ---------- الأسئلة ---------- */
  function usedIds(S) { var u = {}; S.qs.forEach(function (x) { if (x) u[x.x.id] = 1; }); return u; }
  function mapOf(x) { return x ? x.kd === "cap" ? x.x.cap.m : x.x.b || x.x.id : ""; }
  function fresh(S, eng, i) { // سؤال جديد لمكان i بنفس الصعوبة، ما تكرر باللعبة. اللي قبل من نفس الغرفة يجي آخر شي
    var s = S.set, u = usedIds(S), one = function (c) { return eng.build({ n: 1, lvls: [S.lv[i]], cats: c, used: u, seen: S.seen, rot: s.rot })[0]; }; return one(s.cats) || one([]) || null;
  }
  function start(S, eng, now) {
    var why = cant(S); if (why) return why; if (live(S)) return "اللعبة شغالة"; var s = S.set;
    var L = eng.build({ n: s.n, cats: s.cats, level: s.level, seen: S.seen, rot: s.rot }); if (!L.length) return "ما فيه أسئلة بهالإعدادات";
    S.gn++; S.qs = L; S.lv = L.map(function (x) { return x.lvl; }); S.n = L.length; S.i = 0; S.log = []; S.ord = []; S.over = null; S.ld = {}; S.paused = 0; S.sw = 0;
    S.players.forEach(function (p) { p.from = 0; }); ask(S, now); return "";
  }
  function cant(S) { var n = S.players.filter(function (p) { return p.on; }).length; return n < MIN ? "يلزم لاعبين على الأقل" : ""; }
  /* السؤال يبدأ بعد ما تتحمّل الخريطة عند المتصلين (أو أغلبهم بعد ٤ ثواني)، فما أحد يخسر من وقته بسبب نت بطيء. بعد ١٠ ثواني والأغلبية بدونها: سؤال بديل (مرتين بالكثير) */
  function ask(S, now) { S.phase = "QUESTION"; S.wait = true; S.half = false; S.all = 0; S.tok = S.gn + "." + S.i + "." + rid(); S.log[S.i] = {}; S.ord[S.i] = {}; S.at = now; S.ends = now + T.ready; S.hard = now + T.load; }
  function lacks(S) { var m = mapOf(q(S)), on = S.players.filter(function (p) { return p.on; }), L = S.ld[m] || {}; return { all: on.every(function (p) { return L[p.id]; }), bad: on.filter(function (p) { return L[p.id] !== 1; }).length, on: on.length }; }
  function go(S, now) { S.wait = false; S.at = now; S.ends = now + len(S); }
  function swap(S, eng, now) { var o = q(S), x = fresh(S, eng, S.i); if (!x) return false; see(S, o); S.qs[S.i] = x; S.sw++; ask(S, now); return true; }
  function see(S, x) { if (x) S.seen[x.x.id] = ++S.sn; }
  function loaded(S, id, m, ok) { if (typeof m !== "string" || m.length > 20 || !by(S, id)) return false; var cur = mapOf(q(S)), nx = mapOf(S.qs[S.i + 1]); if (m !== cur && m !== nx) return false; (S.ld[m] = S.ld[m] || {})[id] = ok ? 1 : -1; return true; }

  /* ---------- الإجابة: أول ضغطة نهائية ---------- */
  function answer(S, id, tok, k, now) {
    var p = by(S, id), a = S.log[S.i]; if (!p || S.phase !== "QUESTION" || S.wait || S.paused || tok !== S.tok || !plays(S, p)) return "راح وقت السؤال";
    if (a[id]) return ""; if (k !== 0 && k !== 1 && k !== 2 && k !== 3) return "اختيار غير معروف";
    var t = now - S.at; if (t > len(S) + M.LATE) return "راح وقت السؤال";
    a[id] = { k: k, t: Math.max(0, t) }; return "";
  }
  function orderFor(S, id) { var o = S.ord[S.i] = S.ord[S.i] || {}; return o[id] = o[id] || M.order(); }

  /* ---------- النقاط ---------- */
  function done(S) { return S.phase === "QUESTION" ? S.i : S.phase === "LOBBY" ? 0 : S.i + 1; } // كم سؤال انكشف
  function board(S, upto) {
    var qs = S.qs.slice(0, upto), o = { len: len(S), n: S.n };
    return M.rank(S.players.map(function (p) { return M.tally(qs, S.log, p.id, { len: o.len, n: o.n, from: p.from }); }));
  }
  function slim(S) {
    var n = done(S), A = board(S, n), B = n ? board(S, n - 1) : [], was = {}; B.forEach(function (x) { was[x.id] = x.rk; });
    return A.map(function (x) { var l = x.st[n - 1]; return { id: x.id, pts: x.pts, rk: x.rk, up: n > 1 && was[x.id] ? was[x.id] - x.rk : 0, add: l ? l.pts : 0, run: x.run, ok: x.ok, n: x.n }; });
  }

  /* ---------- الوقت ---------- */
  function tick(S, now, eng) {
    var ch = false, h = by(S, S.host);
    if (!h || !h.on) { if (!S.away) S.away = now; if (!S.pin && now - S.away >= T.take) { var o = oldest(S); if (o) { S.host = o.id; S.away = 0; ch = true; } } } else S.away = 0;
    if (!live(S) || S.paused) return ch;
    if (S.phase === "QUESTION" && S.wait) {
      var l = lacks(S); if (!l.on) { S.hard = now + T.load; return ch; } // ما فيه أحد متصل: السؤال ينتظر
      var most = l.bad * 2 > l.on; if (l.all && !most || now >= S.ends && !most) { go(S, now); return true; }
      if (l.all || now >= S.hard) { if (S.sw >= T.swaps || !swap(S, eng, now)) go(S, now); return true; }
      return ch;
    }
    if (S.phase === "QUESTION") {
      if (!S.half && now - S.at >= len(S) / 2) { S.half = true; ch = true; }
      var A = S.log[S.i], some = Object.keys(A).length; if (some && !rest(S).length) { if (!S.all) S.all = now; } else S.all = 0;
      if (now >= S.ends + M.LATE || S.all && now - S.all >= T.gap) { S.phase = "REVEAL"; S.at = now; S.ends = now + T.reveal; see(S, q(S)); return true; }
      return ch;
    }
    if (now < S.ends) return ch;
    if (S.phase === "REVEAL") { S.phase = "SCORES"; S.at = now; S.ends = now + T.scores; }
    else if (S.i + 1 < S.n) { S.i++; S.sw = 0; if (!q(S)) S.qs[S.i] = fresh(S, eng, S.i); if (q(S)) ask(S, now); else { S.i--; S.n = S.i + 1; end(S, now); } }
    else end(S, now);
    return true;
  }
  function end(S, now) { S.phase = "GAME_OVER"; S.at = now; S.ends = 0; var n = S.i + 1, L = board(S, n); S.over = { t: M.titles(L, S.qs.slice(0, n)) }; }
  function shift(S, d) { ["at", "ends", "hard", "away", "all", "paused"].forEach(function (k) { if (S[k]) S[k] += d; }); S.players.forEach(function (p) { p.seen += d; }); }

  /* ---------- أوامر المضيف ---------- who = رقم لاعب أو "@tv" (شاشة المضيف) */
  function act(S, who, m, now, eng) {
    if (!m || typeof m !== "object") return "أمر غير معروف"; if (m.a === "ans") return answer(S, who, m.q, m.k, now);
    if (who !== "@tv" && who !== S.host) return "هذا للمضيف بس"; var s = S.set;
    switch (m.a) {
      case "set": if (live(S)) return "الإعدادات بعد ما تخلص اللعبة";
        if (m.k === "cat") { if (m.v === "") s.cats = []; else if (M.TYPES.indexOf(m.v) < 0) return "فئة غير معروفة"; else { var i = s.cats.indexOf(m.v); if (i < 0) s.cats.push(m.v); else s.cats.splice(i, 1); if (s.cats.length === M.TYPES.length) s.cats = []; } }
        else if (m.k === "level" && LEVELS.indexOf(m.v) >= 0) s.level = m.v; else if (m.k === "n" && M.COUNTS.indexOf(+m.v) >= 0) s.n = +m.v; else if (m.k === "len" && M.TIMES.indexOf(+m.v) >= 0) s.len = +m.v;
        else if ((m.k === "hints" || m.k === "rot") && typeof m.v === "boolean") s[m.k] = m.v; else return "إعداد غير معروف"; return "";
      case "start": case "again": return start(S, eng, now);
      case "pause": if (!live(S) || S.paused) return ""; S.paused = now; return "";
      case "resume": if (S.paused) { var d = now - S.paused; S.at += d; S.ends += d; S.hard += d; if (S.all) S.all += d; S.paused = 0; } return "";
      case "abort": if (!live(S)) return ""; S.phase = "LOBBY"; S.paused = 0; S.qs = []; S.i = 0; S.n = 0; return "";
      case "lobby": if (S.phase === "GAME_OVER") { S.phase = "LOBBY"; S.qs = []; S.i = 0; S.n = 0; } return "";
      case "kick": if (m.id === S.host) return "ما تقدر تطلع المضيف"; S.players = S.players.filter(function (p) { return p.id !== m.id; }); return "";
    }
    return "أمر غير معروف";
  }

  /* ---------- اللي يطلع للأجهزة ---------- id = لاعب، أو null لشاشة العرض */
  function view(S, id, now) {
    var p = id && by(S, id), ph = S.phase, n = S.paused || now, x = q(S);
    var v = { phase: ph, gn: S.gn, i: S.i, n: S.n, set: S.set, host: S.host, paused: S.paused ? 1 : 0, rest: S.ends ? Math.max(0, S.ends - n) : 0, total: ph === "QUESTION" ? S.wait ? 0 : len(S) : ph === "REVEAL" ? T.reveal : ph === "SCORES" ? T.scores : 0,
      players: S.players.map(function (y) { return { id: y.id, name: y.name, av: y.av, on: y.on, late: live(S) && !plays(S, y) ? 1 : 0 }; }), why: cant(S), me: p ? { id: p.id, name: p.name, av: p.av, host: p.id === S.host, late: live(S) && !plays(S, p) ? 1 : 0 } : null };
    if (live(S) && x) {
      v.tok = S.tok; v.dbl = S.i === S.n - 1 ? 1 : 0; v.lvl = x.lvl; v.map = mapOf(x); v.mc = x.kd === "cap" ? 1 : 0; // mc = صورة شوارع بس (بدون ملف شكل)
      var o = orderFor(S, id || "@tv"), hint = S.set.hints && (S.half || ph !== "QUESTION");
      if (ph === "QUESTION" && S.wait) v.wait = 1; // الخريطة تتحمّل: ما ينعرض السؤال ولا الخيارات
      else {
        v.q = M.ask(x, o, hint); var A = S.log[S.i] || {}, on = S.players.filter(function (y) { return plays(S, y) && (y.on || A[y.id]); }); v.cnt = [on.filter(function (y) { return A[y.id]; }).length, on.length]; if (p && A[p.id]) v.mine = A[p.id].k;
        v.half = S.half ? 1 : 0;
      }
      if (ph !== "QUESTION") {
        var L = M.valid, who = [[], [], [], []], LL = S.log[S.i] || {}; Object.keys(LL).forEach(function (y) { if (L(LL[y], len(S)) && by(S, y)) who[LL[y].k].push(y); });
        v.r = { c: x.c, n: x.x.n, id: x.x.id, t: x.x.t, f: x.x.f, s: x.x.s, m: x.x.b || x.x.id, bn: x.x.bn || x.x.n, who: who }; if (p) { var st = board(S, S.i + 1).filter(function (y) { return y.id === p.id; })[0].st[S.i]; if (st) v.r.me = { ok: st.ok, pts: st.pts, base: st.base, bn: st.bn, run: st.run, near: st.k >= 0 && !st.ok && M.near(x, st.k) ? 1 : 0 }; }
        v.board = slim(S); var nx = S.qs[S.i + 1]; if (nx) { v.pre = mapOf(nx); v.pc = nx.kd === "cap" ? 1 : 0; } if (S.i === S.n - 2) v.soon = 1; // الجاي هو الأخير ونقاطه دبل
      }
    }
    if (ph === "GAME_OVER") { v.board = slim(S); var t = S.over && S.over.t || {}, f = function (k) { return t[k] ? { ids: t[k].ids } : null; }, hq = t.hard && S.qs[t.hard.i]; v.titles = { traveler: f("traveler"), local: f("local"), hard: hq ? { n: hq.x.n, ok: t.hard.ok, of: t.hard.n } : null }; }
    return v;
  }

  /* ---------- نسخة الوارث ---------- */
  function pack(x) { return { x: x.x.id, c: x.c, kd: x.kd, lvl: x.lvl, rot: x.rot, h: x.h, ch: x.kd === "seat" ? x.ch : x.ch.map(function (c) { return c.id; }) }; } // بالأرقام بس: البيانات موجودة بالموقع
  function unpack(o, eng) { var g = function (c) { return typeof c === "string" ? eng.by[c] || { id: c, n: "؟", t: "country", a: {} } : c; }; return { x: g(o.x), kd: o.kd, ch: o.ch.map(g), c: o.c, lvl: o.lvl, h: o.h, rot: o.rot }; }
  function snap(S) {
    var n = S.phase === "GAME_OVER" ? S.n : done(S), o = {}; for (var k in S) if (["qs", "log", "ord", "ld", "tok"].indexOf(k) < 0) o[k] = S[k]; o = JSON.parse(JSON.stringify(o));
    o.qs = S.qs.slice(0, n).map(pack); o.log = JSON.parse(JSON.stringify(S.log.slice(0, n))); o.ord = []; o.ld = {}; o.tok = ""; o.half = false; o.all = 0; o.wait = false; o.packed = 1; o.players.forEach(function (p) { p.seen = 0; }); return o;
  }
  function revive(S, eng, now) { // الوارث يكمّل: السؤال اللي ما انكشف ينلغى ويجي بداله واحد جديد
    if (S.packed) { S.qs = S.qs.map(function (x) { return unpack(x, eng); }); delete S.packed; S.players.forEach(function (p) { p.seen = now; }); }
    if (S.phase !== "QUESTION") return S; if (!q(S)) S.qs[S.i] = fresh(S, eng, S.i); if (q(S)) ask(S, S.paused || now); else { S.i = Math.max(0, S.i - 1); S.n = S.i + 1; end(S, now); } return S;
  }
  /* بعد انتقال الغرفة ما فيه أسئلة جاية: نجهّز الجاي بدري (بالكشف) عشان يتحمّل قبل وقته */
  function prep(S, eng) { if (live(S) && S.phase !== "QUESTION" && S.i + 1 < S.n && !S.qs[S.i + 1]) { var x = fresh(S, eng, S.i + 1); if (x) { S.qs[S.i + 1] = x; return true; } } return false; }

  var G = { T: T, MIN: MIN, MAX: MAX, AV: AV, DEF: DEF, LEVELS: LEVELS, create: create, by: by, live: live, join: join, setOnline: setOnline, oldest: oldest, loaded: loaded, act: act, tick: tick, shift: shift, view: view, snap: snap, revive: revive, prep: prep, board: board, mapOf: mapOf, cant: cant };
  root.MP_GAME = G; if (typeof module === "object" && module.exports) module.exports = G;
})(typeof window !== "undefined" ? window : globalThis);
