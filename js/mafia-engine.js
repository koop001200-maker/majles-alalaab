/* «المافيا» — منطق اللعبة لوحده: بدون واجهة ولا اتصال ولا مؤقتات (الوقت ينعطى من برا)، فينختبر بـnode.
 * الحالة كائن عادي ينحفظ كـJSON. الجهاز المضيف (التلفزيون أو جوال المضيف) هو الوحيد اللي يشيلها كاملة،
 * وكل جوال ياخذ view(S, id) بس: نسخة مفلترة ما فيها دور أحد غيره (إلا شركاء المافيا، واللي انكشف للجميع). */
(function (root) {
  "use strict";
  var MIN = 5, MAX = 16;
  var ROLES = {
    mafia: { name: "المافيا", team: "mafia", icon: "🎩", desc: "كل ليلة تختار ضحية. لا تخلّيهم يشكّون فيك." },
    forger: { name: "المزوّر", team: "mafia", icon: "🎭", desc: "من المافيا، ويطلع للشايب إنك مو مافيا." },
    doctor: { name: "الدكتور", team: "town", icon: "🩺", desc: "كل ليلة تحمي واحد. تقدر تحمي نفسك، بس مو نفس الشخص ليلتين ورا بعض." },
    sheikh: { name: "الشايب", team: "town", icon: "👴", desc: "كل ليلة تسأل عن واحد وتعرف: مافيا أو لا." },
    citizen: { name: "المواطن", team: "town", icon: "🏠", desc: "سلاحك الكلام والتصويت. اكشفوا المافيا." },
    sniper: { name: "القنّاص", team: "town", icon: "🎯", desc: "طلقة وحدة طول اللعبة. لو أصابت مواطن تطلع معه." },
    mayor: { name: "العمدة", team: "town", icon: "📜", desc: "تقدر تكشف نفسك وقت النقاش، وبعدها صوتك بصوتين." },
    jester: { name: "المهبول", team: "jester", icon: "🤪", desc: "تفوز لحالك إذا طلّعوك بالتصويت." }
  };
  var EXTRAS = { sniper: 8, forger: 9, mayor: 8, jester: 8 };
  var DEF = { killers: 0, night: 30, talk: 180, vote: 30, quiet: true, reveal: true, extras: [] };
  var T = { reveal: 20, nightMin: 15, dawn: 9, runoff: 20, word: 15, role: 8, none: 9 };
  var CHOICES = { night: [20, 30, 45, 60], talk: [60, 120, 180, 300], vote: [20, 30, 45, 60] };

  /* عشوائي آمن بدون انحياز؛ الاختبارات تقدر تستبدله بـE.rand */
  var api = { MIN: MIN, MAX: MAX, ROLES: ROLES, EXTRAS: EXTRAS, DEF: DEF, T: T, CHOICES: CHOICES };
  api.rand = function (n) {
    var c = root.crypto || (typeof require === "function" ? require("crypto").webcrypto : null), a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n;
    do { c.getRandomValues(a); } while (a[0] >= lim);
    return a[0] % n;
  };
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = api.rand(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function create(now) {
    return { v: 1, phase: "LOBBY", stage: "", pn: 0, night: 0, at: now || 0, ends: 0, total: 0, nid: 1, host: null, set: JSON.parse(JSON.stringify(DEF)),
      players: [], wait: [], picks: {}, votes: {}, cands: null, notes: {}, dawn: null, lastVote: null, lastProtect: null, win: null, nights: [], ballots: [], game: 0 };
  }
  function by(S, id) { for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i]; return null; }
  function anyBy(S, id) { var p = by(S, id); if (p) return p; for (var i = 0; i < S.wait.length; i++) if (S.wait[i].id === id) return S.wait[i]; return null; }
  function alive(S) { return S.players.filter(function (p) { return p.alive; }); }
  function team(p) { return ROLES[p.role] ? ROLES[p.role].team : ""; }
  function isMaf(p) { return team(p) === "mafia"; }
  function normName(s) { return String(s || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim().toLowerCase(); }

  /* ---------------- الإعدادات والتوزيع ---------------- */
  function autoKillers(n) { return n >= 15 ? 3 : n >= 9 ? 2 : 1; }
  function maxKillers(n) { return Math.max(1, Math.floor(n / 3)); }
  function killers(S, n) { return Math.max(1, Math.min(maxKillers(n), S.set.killers || autoKillers(n))); }
  function extraWhy(S, id, n) { // "" = يمشي
    if (n < EXTRAS[id]) return "من " + EXTRAS[id] + " لاعبين";
    if (id === "forger" && killers(S, n) < 2) return "يحتاج قاتلين";
    return "";
  }
  function extras(S, n) { return S.set.extras.filter(function (id) { return !extraWhy(S, id, n); }); }
  function deck(S, n) {
    var k = killers(S, n), ex = extras(S, n), d = [], i;
    for (i = 0; i < k; i++) d.push("mafia");
    if (ex.indexOf("forger") >= 0) d[0] = "forger";
    d.push("doctor", "sheikh");
    ex.forEach(function (x) { if (x !== "forger") d.push(x); });
    while (d.length < n) d.push("citizen");
    return d;
  }
  function setOption(S, key, v) {
    if (S.phase !== "LOBBY") return false;
    var st = S.set;
    if (key === "killers") { v = Math.floor(+v); if (!(v >= 0 && v <= maxKillers(Math.max(MIN, S.players.length)))) return false; st.killers = v; return true; }
    if (CHOICES[key]) { if (CHOICES[key].indexOf(+v) < 0) return false; st[key] = +v; return true; }
    if (key === "quiet" || key === "reveal") { st[key] = !!v; return true; }
    if (key === "extra" && EXTRAS.hasOwnProperty(v)) {
      var i = st.extras.indexOf(v);
      if (i >= 0) { st.extras.splice(i, 1); return true; }
      st.extras = extras(S, S.players.length); // اللي ما عاد يناسب العدد ما ياخذ مكان
      if (st.extras.length >= 2 || extraWhy(S, v, S.players.length)) return false;
      st.extras.push(v); return true;
    }
    return false;
  }

  /* إعدادات محفوظة من قبل: ناخذ منها اللي يصلح بس */
  function useSet(S, o) {
    if (!o || typeof o !== "object") return;
    ["killers", "night", "talk", "vote", "quiet", "reveal"].forEach(function (k) { if (o[k] != null) setOption(S, k, o[k]); });
    if (Array.isArray(o.extras)) S.set.extras = o.extras.filter(function (x, i, a) { return EXTRAS.hasOwnProperty(x) && a.indexOf(x) === i; }).slice(0, 2);
  }

  /* ---------------- الدخول والاتصال ---------------- */
  function join(S, name, av, now) {
    name = String(name || "").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim().slice(0, 14);
    if (!name) return { err: "اكتب اسمك" };
    var nn = normName(name), all = S.players.concat(S.wait);
    if (all.some(function (p) { return normName(p.name) === nn; })) return { err: "الاسم مستخدم، جرّب غيره" };
    if (all.length >= MAX) return { err: "الغرفة مليانة (" + MAX + " لاعب)" };
    var p = { id: "p" + S.nid++, name: name, av: String(av || "🙂").slice(0, 8), on: true, offAt: 0, seen: true, miss: 0, alive: false, role: "", shown: false };
    if (S.phase === "LOBBY") S.players.push(p); else S.wait.push(p);
    if (!S.host) S.host = p.id;
    return { id: p.id, wait: S.phase !== "LOBBY" };
  }
  function setOnline(S, id, on, now) {
    var p = anyBy(S, id); if (!p || p.on === on) return false;
    p.on = on; if (on) { p.seen = true; p.miss = 0; p.offAt = 0; } else p.offAt = now;
    return true;
  }
  function newHost(S) {
    var c = S.players.concat(S.wait).filter(function (p) { return p.on; })[0] || S.players[0];
    if (c) S.host = c.id; else S.host = null;
  }
  function remove(S, id) { // من غرفة الانتظار بس (وقائمة المنتظرين للجولة الجاية)
    var i, n = S.players.length + S.wait.length;
    if (S.phase === "LOBBY") S.players = S.players.filter(function (p) { return p.id !== id; });
    S.wait = S.wait.filter(function (p) { return p.id !== id; });
    if (S.players.length + S.wait.length === n) return false;
    if (S.host === id) newHost(S);
    return true;
  }

  /* ---------------- المراحل ---------------- */
  function go(S, phase, sec, now, stage) {
    if (S.phase !== "LOBBY" && S.phase !== "GAME_OVER") S.players.forEach(function (p) { if (!p.on && !p.seen) p.miss++; p.seen = p.on; });
    S.phase = phase; S.stage = stage || ""; S.pn++; S.paused = 0; S.at = now; S.total = sec * 1000; S.ends = sec ? now + sec * 1000 : 0; S.notes = {};
  }
  function start(S, now) {
    if (S.phase !== "LOBBY") return "";
    if (S.players.length < MIN) return "تحتاجون " + MIN + " لاعبين على الأقل";
    deal(S, now); return "ok";
  }
  function deal(S, now) {
    var d = shuffle(deck(S, S.players.length));
    S.set.extras = extras(S, S.players.length);
    S.players.forEach(function (p, i) { p.role = d[i]; p.alive = true; p.shown = false; p.knew = false; p.res = []; p.sus = 0; p.susN = 0; p.gp = 0; p.gpN = 0; p.against = 0; p.shots = d[i] === "sniper" ? 1 : 0; p.openMayor = false; p.cause = ""; p.miss = 0; p.seen = p.on; });
    S.night = 0; S.lastProtect = null; S.win = null; S.nights = []; S.ballots = []; S.dawn = null; S.lastVote = null; S.picks = {}; S.votes = {}; S.cands = null; S.game++;
    go(S, "ROLE_REVEAL", T.reveal, now);
  }
  function quiet(S) { return S.set.quiet && S.night === 1; }
  function startNight(S, now) { S.night++; S.picks = {}; S.dawn = null; S.lastVote = null; S.cands = null; go(S, "NIGHT", S.set.night, now); }

  /* سؤال كل واحد بالليل — الشاشة نفسها للجميع، وهذا السطر بس يختلف */
  function task(S, p) {
    if (!p.alive) return "ghost";
    if (p.role === "sheikh") return "ask";
    if (quiet(S)) return "suspect";
    if (isMaf(p)) return "kill";
    if (p.role === "doctor") return "protect";
    if (p.role === "sniper" && p.shots > 0) return "shoot";
    return "suspect";
  }
  function pickErr(S, p, target) {
    if (target === "none") return "";
    var t = by(S, target), k = task(S, p);
    if (!t || !t.alive) return "اختر واحد من القائمة";
    if (k === "kill" && isMaf(t)) return t.id === p.id ? "ما تقدر تختار نفسك" : "هذا معك، اختر غيره";
    if (k === "protect") return t.id === S.lastProtect ? "اخترته البارحة، اختر غيره" : "";
    if (k !== "ghost" && t.id === p.id) return "ما تقدر تختار نفسك";
    return "";
  }

  function winner(S) {
    var a = alive(S), m = a.filter(isMaf).length;
    if (!m) return { team: "town" };
    if (m >= a.length - m) return { team: "mafia" };
    return null;
  }
  function out(p, cause, reveal) { p.alive = false; p.cause = cause; if (reveal) p.shown = true; }

  function endNight(S, now) {
    var q = quiet(S), rec = { n: S.night, quiet: q, protect: null, kill: null, killSaved: false, ask: null, shot: null, out: [] }, dead = {}, P = S.picks;
    var live = alive(S), one = function (r) { return live.filter(function (p) { return p.role === r; })[0]; };
    var got = function (p) { return p && P[p.id] && P[p.id] !== "none" && !pickErr(S, p, P[p.id]) ? P[p.id] : null; };
    var doc = one("doctor"), she = one("sheikh"), sn = one("sniper");
    // الاختيارات تنقرا كلها قبل ما يتغيّر شي (lastProtect جزء من التحقق)
    var protect = q ? null : got(doc), ask = got(she), shot = !q && sn && sn.shots > 0 ? got(sn) : null, votes = {}, top = 0, cand = [];
    if (!q) live.filter(isMaf).forEach(function (m) { var t = got(m); if (t) { votes[t] = (votes[t] || 0) + 1; top = Math.max(top, votes[t]); } });
    live.forEach(function (p) { if (task(S, p) === "suspect" && !isMaf(p)) { var t = got(p); if (t) { p.susN++; if (isMaf(by(S, t))) p.sus++; } } });
    S.players.forEach(function (p) { if (!p.alive) { var t = got(p); if (t) { p.gpN++; if (isMaf(by(S, t))) p.gp++; } } });
    if (!q) S.lastProtect = protect;
    rec.protect = protect;
    if (top) { for (var k in votes) if (votes[k] === top) cand.push(k); rec.kill = cand[api.rand(cand.length)]; if (rec.kill === protect) rec.killSaved = true; else dead[rec.kill] = 1; }
    if (shot) {
      sn.shots--; rec.shot = { id: shot, saved: shot === protect, both: false };
      if (shot !== protect) { dead[shot] = 1; if (team(by(S, shot)) === "town") { dead[sn.id] = 1; rec.shot.both = true; } }
    }
    if (ask) { var maf = by(S, ask).role === "mafia"; rec.ask = { id: ask, maf: maf }; she.res.push({ n: S.night, id: ask, maf: maf }); }
    // بترتيب الجلوس، عشان ما ينعرف مين طاح بسبب مين
    S.players.forEach(function (p) { if (dead[p.id]) { out(p, "night", S.set.reveal); rec.out.push(p.id); } });
    S.nights.push(rec); S.dawn = { out: rec.out.slice() }; S.win = winner(S); S.picks = {};
    go(S, "DAWN", T.dawn, now);
  }

  function weight(p) { return p.role === "mayor" && p.openMayor ? 2 : 1; }
  function endVote(S, now) {
    var tally = {}, none = 0, votes = {}, top = 0, lead = [], runoff = S.phase === "RUNOFF";
    alive(S).forEach(function (p) { var v = S.votes[p.id]; if (!v) return; votes[p.id] = v; if (v === "none") none += weight(p); else { tally[v] = (tally[v] || 0) + weight(p); by(S, v).against += weight(p); } });
    Object.keys(tally).forEach(function (k) { if (tally[k] > top) { top = tally[k]; lead = [k]; } else if (tally[k] === top) lead.push(k); });
    var rec = { n: S.night, runoff: runoff, votes: votes, tally: tally, none: none, out: null, tie: false };
    S.votes = {}; S.ballots.push(rec); S.lastVote = rec;
    if (top && top > none && lead.length === 1) {
      var p = by(S, lead[0]); rec.out = p.id; out(p, "vote", false);
      S.win = p.role === "jester" ? { team: "jester", id: p.id } : winner(S);
      S.cands = null; go(S, "VOTE_RESULT", T.word, now, "word"); return;
    }
    rec.tie = !!(top && top > none && lead.length > 1);
    if (rec.tie && !runoff) { S.cands = S.players.filter(function (x) { return lead.indexOf(x.id) >= 0; }).map(function (x) { return x.id; }); go(S, "RUNOFF", T.runoff, now); return; }
    S.cands = null; go(S, "VOTE_RESULT", T.none, now, "none");
  }
  function over(S, now) { go(S, "GAME_OVER", 0, now); }
  function next(S, now) {
    switch (S.phase) {
      case "ROLE_REVEAL": startNight(S, now); break;
      case "NIGHT": endNight(S, now); break;
      case "DAWN": if (S.win) over(S, now); else go(S, "DISCUSSION", S.set.talk, now); break;
      case "DISCUSSION": S.votes = {}; go(S, "VOTING", S.set.vote, now); break;
      case "VOTING": case "RUNOFF": endVote(S, now); break;
      case "VOTE_RESULT":
        if (S.stage === "word" && S.set.reveal) { by(S, S.lastVote.out).shown = true; S.stage = "role"; S.at = now; S.total = T.role * 1000; S.ends = now + S.total; }
        else if (S.win) over(S, now); else startNight(S, now);
        break;
    }
  }
  /* ينادى كل ربع ثانية تقريباً. يرجّع true لو تغيّر شي */
  function tick(S, now) {
    var ch = false, h = S.host && anyBy(S, S.host);
    if (h && !h.on && now - h.offAt > 30000 && S.players.concat(S.wait).some(function (p) { return p.on; })) { newHost(S); ch = true; }
    if (!S.ends || S.paused) return ch;
    var conn = alive(S).filter(function (p) { return p.on; });
    if (now >= S.ends) { next(S, now); return true; }
    if (!conn.length) return ch;
    if (S.phase === "ROLE_REVEAL" && conn.every(function (p) { return p.knew; })) { next(S, now); return true; }
    if (S.phase === "NIGHT" && now >= S.at + T.nightMin * 1000 && conn.every(function (p) { return S.picks[p.id]; })) { next(S, now); return true; }
    if ((S.phase === "VOTING" || S.phase === "RUNOFF") && now >= S.at + 3000 && conn.every(function (p) { return S.votes[p.id]; })) { next(S, now); return true; }
    return ch;
  }
  /* جوال المضيف نام والساعة وقفت: نأخّر كل شي بنفس المدة بدل ما تطير المراحل */
  function shift(S, ms) { S.at += ms; if (S.ends) S.ends += ms; S.players.concat(S.wait).forEach(function (p) { if (p.offAt) p.offAt += ms; }); if (S.extAt) S.extAt += ms; if (S.paused) S.paused += ms; }

  /* ---------------- الأفعال: كل فعل ينفحص هنا مو بالواجهة ----------------
     who = معرّف اللاعب، أو "@tv" لأزرار شاشة العرض. يرجّع true لو تغيّر شي */
  function act(S, who, m, now) {
    var p = who === "@tv" ? null : by(S, who), host = who === "@tv" || (who && who === S.host), r;
    if (!m || typeof m !== "object") return false;
    if (m.pn != null && m.pn !== S.pn) return false; // وصل متأخر: المرحلة تغيّرت
    if (S.paused && m.a !== "resume" && m.a !== "abort") return false; // موقّفة: ولا اختيار ينحسب
    switch (m.a) {
      case "knew": if (!p || S.phase !== "ROLE_REVEAL" || p.knew) return false; p.knew = true; return true;
      case "pick":
        if (!p || S.phase !== "NIGHT" || m.pn !== S.pn || typeof m.to !== "string" || S.picks[p.id] === m.to) return false;
        r = pickErr(S, p, m.to); if (r) { S.notes[p.id] = r; return true; }
        delete S.notes[p.id]; S.picks[p.id] = m.to; return true;
      case "vote":
        if (!p || !p.alive || (S.phase !== "VOTING" && S.phase !== "RUNOFF") || m.pn !== S.pn || typeof m.to !== "string" || S.votes[p.id] === m.to) return false;
        if (m.to !== "none") { var t = by(S, m.to); if (!t || !t.alive || t.id === p.id || (S.cands && S.cands.indexOf(t.id) < 0)) return false; }
        S.votes[p.id] = m.to; return true;
      case "mayor":
        if (!p || !p.alive || S.phase !== "DISCUSSION") return false;
        if (p.role !== "mayor") { S.notes[p.id] = "أنت مو العمدة"; return true; }
        if (p.openMayor) return false; p.openMayor = true; return true;
    }
    if (!host) return false;
    switch (m.a) {
      case "start": r = start(S, now); return r === "ok";
      case "set": return setOption(S, m.k, m.v);
      case "kick": return m.id !== S.host || who === "@tv" ? remove(S, m.id) : false;
      case "pause": if (S.paused || !S.ends) return false; S.paused = now; return true;
      case "resume": if (!S.paused) return false; r = now - S.paused; S.paused = 0; S.at += r; S.ends += r; if (S.extAt) S.extAt += r; return true;
      case "extend": if (S.phase !== "DISCUSSION" || now - (S.extAt || 0) < 1200) return false; S.extAt = now; S.ends += 60000; S.total = Math.max(S.total, S.ends - now); return true;
      case "endtalk": if (S.phase !== "DISCUSSION" || m.pn !== S.pn) return false; next(S, now); return true;
      case "evict":
        var e = by(S, m.id); if (!canEvict(S, e)) return false;
        out(e, "evict", S.set.reveal);
        delete S.votes[e.id]; Object.keys(S.votes).forEach(function (k) { if (S.votes[k] === e.id) delete S.votes[k]; });
        S.win = S.win || winner(S);
        if (S.win) { over(S, now); return true; }
        if (S.phase === "RUNOFF") { S.cands = S.cands.filter(function (x) { return x !== e.id; }); if (S.cands.length < 2) { S.cands = null; S.lastVote = { n: S.night, runoff: true, votes: {}, tally: {}, none: 0, out: null, tie: false }; go(S, "VOTE_RESULT", T.none, now, "none"); } }
        return true;
      case "again": case "lobby": case "abort":
        if (m.a === "abort" ? S.phase === "LOBBY" : S.phase !== "GAME_OVER") return false;
        S.picks = {}; S.votes = {}; S.cands = null;
        S.players = S.players.concat(S.wait).slice(0, MAX); S.wait = [];
        if (m.a === "again" && S.players.length >= MIN) { deal(S, now); return true; }
        S.players.forEach(function (x) { x.role = ""; x.alive = false; x.shown = false; }); S.night = 0; S.win = null; S.nights = []; S.ballots = []; S.dawn = null; S.lastVote = null;
        go(S, "LOBBY", 0, now); return true;
    }
    return false;
  }
  // الإخراج مقفل بالليل: وجود الزر نفسه يعلن إن فلان منقطع
  function canEvict(S, p) { return !!(p && p.alive && !p.on && p.miss >= 2 && ["DISCUSSION", "VOTING", "RUNOFF"].indexOf(S.phase) >= 0); }

  /* ---------------- النهاية ---------------- */
  function titles(S) {
    var best = function (list, f) { var m = 0, r = null; list.forEach(function (p) { if (f(p) > m) { m = f(p); r = p; } }); return r ? { id: r.id, n: m } : null; };
    var o = [], a = best(S.players.filter(function (p) { return !isMaf(p); }), function (p) { return p.sus; });
    if (a) o.push({ icon: "🔮", t: "أقوى حدس", id: a.id, d: "شك بالمافيا " + (a.n === 1 ? "مرة" : a.n === 2 ? "مرتين" : a.n + " مرات") });
    a = best(S.players.filter(function (p) { return team(p) === "town"; }), function (p) { return p.against; });
    if (a) o.push({ icon: "😢", t: "المظلوم", id: a.id, d: "أصوات ضده: " + a.n });
    a = best(S.players, function (p) { return p.gp; });
    if (a) o.push({ icon: "👻", t: "شبح فاهم", id: a.id, d: "توقّع صح: " + a.n });
    return o;
  }

  /* ---------------- نسخة كل جهاز ---------------- */
  /* العام: يروح للكل ولشاشة العرض — ما فيه ولا شي سري */
  function pub(S, now) {
    var n = S.players.length, done = S.phase === "GAME_OVER", night = S.phase === "NIGHT";
    var v = {
      phase: S.phase, stage: S.stage, pn: S.pn, night: S.night, quiet: quiet(S), paused: S.paused ? 1 : 0, left: S.ends ? Math.max(0, S.ends - (S.paused || now)) : 0, total: S.total, host: S.host,
      set: { killers: S.set.killers, k: killers(S, Math.max(MIN, n)), maxK: maxKillers(Math.max(MIN, n)), night: S.set.night, talk: S.set.talk, vote: S.set.vote, quiet: S.set.quiet, reveal: S.set.reveal, extras: S.phase === "LOBBY" ? S.set.extras.slice() : extras(S, n), why: {} },
      players: S.players.map(function (p) {
        var o = { id: p.id, name: p.name, av: p.av, alive: S.phase === "LOBBY" ? true : p.alive };
        if (!night && !p.on) { o.off = 1; if (canEvict(S, p)) o.ev = 1; } // بالليل ما نعلن مين انقطع
        if (p.shown || done) o.role = p.role;
        if (p.openMayor) o.mayor = 1;
        return o;
      }),
      wait: S.wait.map(function (p) { return { id: p.id, name: p.name, av: p.av }; })
    };
    Object.keys(EXTRAS).forEach(function (x) { v.set.why[x] = extraWhy(S, x, n); });
    if (S.phase === "DAWN") v.out = S.dawn.out;
    if (S.phase === "VOTING" || S.phase === "RUNOFF") { v.voted = alive(S).filter(function (p) { return S.votes[p.id]; }).length; v.voters = alive(S).length; }
    if (S.phase === "RUNOFF") v.cands = S.cands;
    if (S.phase === "RUNOFF" || S.phase === "VOTE_RESULT") v.ballot = S.lastVote;
    if (done) { v.win = S.win; v.nights = S.nights; v.ballots = S.ballots; v.titles = titles(S); v.ghosts = S.players.filter(function (p) { return p.gpN; }).map(function (p) { return { id: p.id, n: p.gp, of: p.gpN }; }); }
    return v;
  }
  function view(S, id, now) {
    var v = pub(S, now), p = by(S, id), w = anyBy(S, id);
    if (!p) { if (!w) return null; v.me = { id: id, name: w.name, av: w.av, wait: 1, host: S.host === id }; return v; }
    v.me = { id: id, name: p.name, av: p.av, alive: S.phase === "LOBBY" ? true : p.alive, host: S.host === id, note: S.notes[id] || "" };
    if (S.phase === "LOBBY") return v;
    v.me.role = p.role; v.me.knew = !!p.knew; v.me.res = p.res.slice();
    v.me.partners = isMaf(p) ? S.players.filter(function (x) { return isMaf(x) && x.id !== id; }).map(function (x) {
      return { id: x.id, pick: S.phase === "NIGHT" && p.alive && !quiet(S) && x.alive ? S.picks[x.id] || "" : "" }; }) : [];
    if (S.phase === "NIGHT") { v.me.task = task(S, p); v.me.pick = S.picks[id] || ""; }
    if (S.phase === "VOTING" || S.phase === "RUNOFF") v.me.vote = S.votes[id] || "";
    return v;
  }

  api.create = create; api.useSet = useSet; api.join = join; api.setOnline = setOnline; api.start = start; api.act = act; api.tick = tick; api.shift = shift; api.view = view; api.pub = pub;
  api.by = by; api.anyBy = anyBy; api.deck = deck; api.killers = killers; api.maxKillers = maxKillers; api.winner = winner; api.team = team; api.task = task; api.normName = normName;
  if (typeof module === "object" && module.exports) module.exports = api; else root.MAFIA = api;
})(typeof window === "object" ? window : globalThis);
