/* «جولات» — شاشة التلفزيون: الغرفة والفرق والقادة، عشر ألعاب بجلسة وحدة، والنقاط، ولوحة المحتوى. نفس طبقة الاتصال حق «وش الصح؟» بقناة خاصة. */
(function () {
  "use strict";
  var qs0 = new URLSearchParams(location.search);
  if (qs0.has("room") || qs0.has("join")) return; // this page is a phone
  var U = window.JW_UI, esc = U.esc, AV = U.AV, GAMES = window.JW_GAMES, GM = {};
  GAMES.forEach(function (g) { GM[g.k] = g; });
  var ORDER = GAMES.map(function (g) { return g.k; });
  var $ = function (s) { return document.querySelector(s); };
  var Store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  var COLORS = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316", "#6366f1", "#84cc16", "#06b6d4", "#e11d48", "#a855f7", "#0ea5e9", "#22c55e", "#eab308"];
  var rnd = function (n) { return Math.floor(Math.random() * n); };
  var pickOne = function (a) { return a[rnd(a.length)]; };
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var LV = ["متدرّجة", "سهلة", "متوسطة", "صعبة"];

  /* ================= المحتوى: الأصل (jw-data.js) + تعديلات المقدّم (jw_custom_v1) ================= */
  /* (1.73) أرقام «فوق ولا تحت؟» تتحمّل بجهاز المضيف بس — صفحة الجوال ما تطلبها أبداً */
  (function () {
    var sc = document.createElement("script"); sc.src = "js/jw-hl-data.js"; sc.async = false;
    sc.onload = function () { if (window.JW_BANK && window.JW_HL && window.HL_DATA) { window.JW_BANK.hl = JW_HL.bankOf(HL_DATA); render(); } };
    document.head.appendChild(sc);
  })();
  /* (1.86) أسماء «وين هذي؟» كذلك بجهاز المضيف بس */
  (function () {
    var sc = document.createElement("script"); sc.src = "js/jw-mp-data.js"; sc.async = false;
    sc.onload = function () { if (window.JW_MP && window.MP_DATA && MP_DATA.ready) { mpEng = JW_MP.engine(MP_DATA); if (cur() === "mp" && S.phase === "play" && S.item) { mgLoad(); var q = S.item.st[S.stage]; if (S.flash) MAPS.wide(q.x.id, render); } render(); } };
    document.head.appendChild(sc);
  })();
  var CKEY = "jw_custom_v1", TYPES = ["quiz", "num", "price", "snap", "pin", "draw", "hl"];
  function custom() {
    var c = Store.get(CKEY, null); if (!c || typeof c !== "object" || Array.isArray(c)) c = {};
    if (!c.add || typeof c.add !== "object") c.add = {}; if (!c.edit || typeof c.edit !== "object") c.edit = {}; if (!c.hide || typeof c.hide !== "object") c.hide = {};
    TYPES.forEach(function (t) { if (!Array.isArray(c.add[t])) c.add[t] = []; c.add[t] = c.add[t].filter(function (x) { return x && typeof x === "object" && typeof x.id === "string"; }); });
    return c;
  }
  function saveCustom(c) { if (!Store.set(CKEY, c)) toast("⚠️ التخزين ممتلئ — صغّروا الصور أو احذفوا شي"); }
  var YEAR = 365 * 864e5;
  function stale(x) { var t = Date.parse(x && x.ck); return !t || Date.now() - t > YEAR; }
  /* كل عناصر النوع مع حالتها: _b أصلي، _ed معدّل، _st منشور/مسودة، _hid مخفي */
  /* (1.18) «رتّبها» تاخذ أسئلتها من بنك «رتّب وفوز» (RT_QUESTIONS) — ٤–٦ بطاقات */
  if (window.JW_BANK && window.RT_QUESTIONS && !window.JW_BANK.order) window.JW_BANK.order = window.RT_QUESTIONS.filter(function (q) { return q.items && q.items.length >= 4 && q.items.length <= 6; }).map(function (q) {
    return { id: "o" + q.id, l: q.lvl, c: q.cat, t: q.title, r: q.rule, top: q.top, bot: q.bottom, it: q.items, ex: q.ex };
  });
  function ordBest() { var o = S.aw && S.aw.ord, b = null; if (!o) return null; Object.keys(o).forEach(function (n) { if (!b || o[n] > b.v) b = { n: n, v: o[n] }; }); return b; }
  function inv(o) { var c = 0; for (var i = 0; i < o.length; i++) for (var j = i + 1; j < o.length; j++) if (o[i] > o[j]) c++; return c; }
  function orderUnk() { var n = roundsOf("order"); return n >= 2 && S.ri === n - 1; } // آخر جولة = «جولة المجهول»: البطاقات أول والترتيب ينكشف بعدين
  var UNK_SEC = 7;
  function bank(type) {
    var c = custom(), base = (window.JW_BANK && window.JW_BANK[type]) || [], out = [];
    base.forEach(function (x) { var e = c.edit[x.id], it = Object.assign({}, x, e || {}); it._b = 1; it._ed = !!e; it._st = "pub"; it._hid = !!c.hide[x.id]; out.push(it); });
    (c.add[type] || []).forEach(function (x) { var it = Object.assign({}, x); it._st = x.st === "pub" ? "pub" : "draft"; it._hid = !!c.hide[x.id]; out.push(it); });
    return out;
  }
  function playable(type) { return bank(type).filter(function (x) { return !x._hid && x._st === "pub" && (type !== "price" || !stale(x)); }); }
  function packs() { var t = {}; TYPES.forEach(function (ty) { bank(ty).forEach(function (x) { String(x.tags || "").split(/[،,|]/).forEach(function (s) { s = s.trim(); if (s) t[s] = 1; }); }); }); return Object.keys(t); }
  function pickItem(type, level) {
    var all = playable(type), used = S.used[type] || (S.used[type] = []), pk = S.settings.pack;
    var inPack = function (x) { return !pk || String(x.tags || "").indexOf(pk) >= 0; };
    var fresh = function (x) { return used.indexOf(x.id) < 0; };
    var tries = [function (x) { return inPack(x) && fresh(x) && (!level || x.l === level); }, function (x) { return inPack(x) && fresh(x); }, function (x) { return fresh(x) && (!level || x.l === level); }, fresh];
    var pool = [];
    for (var i = 0; i < tries.length && !pool.length; i++) pool = all.filter(tries[i]);
    if (!pool.length) { S.used[type] = used = []; pool = all.slice(); }
    if (!pool.length) return null;
    var it = pickOne(pool); used.push(it.id); return JSON.parse(JSON.stringify(it));
  }

  /* ================= الحالة ================= */
  var KEY = "jw_host_v1";
  var DEF = { games: ORDER.slice(), off: { draw: true }, lvl: 0, rounds: 3, pace: 1, penalty: false, bonus: true, teamsN: 2, solo: true, sound: true, joinBase: "", pack: "", yrN: 3, yrTimer: "img", yrSec: 60, yrMin: 8, yrGroup: false, yrFrom: 0, whMode: "world", whLvl: 0, whSec: 60, whLen: 0, whClip: 15, whRad: 20, whCont: "", whTheme: "", tnames: [], mine: false, duel: false, fdLvl: 2, fdSec: 45, fdLen: 0, hlCats: [], hlN: 1, mpN: 1, hlClose: true, hlSure: true };
  /* (1.17) نسخة الكلام بين التلفزيون والجوال — ارفعها هنا وفي jw-phone.js مع أي تغيير بشكل الرسائل (جوال بنسخة قديمة ← يحدّث نفسه) */
  var PROTO = 25;
  var DRAW_MAX = 3; // (1.21) أقصى عدد رسّامين بنفس الجولة (طلب المستخدم) — الباقين يخمّنون
  var BASE = { order: 40, quick: 9, price: 40, quiz: 18, snap: 14, num: 35, draw: 70, pin: 40, desc: 10 }; // desc = وقت كل سؤال بـ«عين الصقر» (والصورة لها وقتها)
  var SOLO_MAX = 12;
  var FDK = ["fd1", "fd2"], KH = !!(window.JW_KH_ON && window.JW_SCORE && window.JW_KH);
  var S = Store.get(KEY, null);
  if (!S || typeof S !== "object" || !Array.isArray(S.players)) S = null;
  function newRoomCode() { return String(10000 + rnd(90000)); }
  if (!S) S = { code: newRoomCode(), phase: "lobby", players: [], teams: [], used: {}, log: [], hist: [], kicked: [] };
  S.players = S.players.filter(function (p) { return p && typeof p === "object" && typeof p.id === "string" && typeof p.name === "string"; });
  if (typeof S.code !== "string" || !/^\d{5}$/.test(S.code)) S.code = newRoomCode();
  if (typeof S.phase !== "string") S.phase = "lobby";
  ["teams", "log", "hist", "kicked"].forEach(function (k) { if (!Array.isArray(S[k])) S[k] = []; });
  if (S.item && Array.isArray(S.item.st) && S.item.st[0]) { // (1.93) لعبة محفوظة من نسخة قبلها: القياس صار مع كل سؤال، و«وين هذي؟» القديمة بتلميحاتها ومدنها نتخطاها
    if (S.item.mt) S.item.st.forEach(function (s) { s.mt = s.mt || S.item.mt; s.cn = s.cn || S.item.cn; }); if (S.item.st[0].h && S.item.st[0].ch) S.item = null;
  }
  if (!S.used || typeof S.used !== "object" || Array.isArray(S.used)) S.used = {};
  S.settings = Object.assign({}, DEF, S.settings && typeof S.settings === "object" ? S.settings : {});
  var st0 = S.settings;
  if (!(st0.sv >= 21)) { if (st0.yrN === 5) st0.yrN = 3; st0.sv = 21; } // (1.21) الافتراضي صار ٣ صور

  if (!(st0.sv >= 23) && +st0.fdSec === 15) st0.fdSec = 20; // (1.22) أقل وقت ٢٠ ثانية
  st0.fdLvl = [1, 2, 3, 4].indexOf(+st0.fdLvl) >= 0 ? +st0.fdLvl : 2; st0.fdSec = [0, 20, 30, 45, 60].indexOf(+st0.fdSec) >= 0 ? +st0.fdSec : 30; st0.fdLen = [0, 1, 2].indexOf(+st0.fdLen) >= 0 ? +st0.fdLen : 0;
  st0.whMode = ["world", "country", "radius", "nomove", "limit", "tour"].indexOf(st0.whMode) >= 0 ? st0.whMode : "world"; st0.whLvl = [0, 1, 2, 3, 4].indexOf(+st0.whLvl) >= 0 ? +st0.whLvl : 0; st0.whSec = [0, 45, 60, 90].indexOf(+st0.whSec) >= 0 ? +st0.whSec : 60; st0.whLen = [0, 1, 2].indexOf(+st0.whLen) >= 0 ? +st0.whLen : 0;
  st0.whClip = [10, 15, 30, 45, 60].indexOf(+st0.whClip) >= 0 ? +st0.whClip : 15; st0.whRad = [1, 5, 20, 100].indexOf(+st0.whRad) >= 0 ? +st0.whRad : 20; st0.whCont = ["eu", "as", "af", "na", "sa", "oc", "me"].indexOf(st0.whCont) >= 0 ? st0.whCont : ""; st0.whTheme = String(st0.whTheme || "").slice(0, 12);
  if (!Array.isArray(st0.games)) st0.games = ORDER.slice();
  st0.games = st0.games.filter(function (k) { return GM[k]; }); ORDER.forEach(function (k) { if (st0.games.indexOf(k) < 0) st0.games.push(k); });
  if (!(st0.sv >= 23)) { // (1.22) «سفرة حول العالم» داخل الجلسة العادية: «أكلة هذا البلد» أول وحدة و«من وين هالطبق؟» آخر وحدة، و«تحدي الطبقين» انشالت
    if (Array.isArray(st0.games)) st0.games = ["fd2"].concat(st0.games.filter(function (k) { return k !== "fd1" && k !== "fd2" && k !== "fd3"; }), ["fd1"]);
    if (st0.off && typeof st0.off === "object") { delete st0.off.fd1; delete st0.off.fd2; delete st0.off.fd3; }
    delete st0.fdPick; st0.sv = 23;
  }
  if (!(st0.sv >= 24)) { // (1.22) بطاقات الردهة القديمة كانت تطفّي كل الألعاب غير السفرة — لو كلها مطفية نرجّعها
    var others = ORDER.filter(function (k) { return k !== "fd1" && k !== "fd2" && k !== "wh" && k !== "hl" && k !== "mp"; }); // الألعاب اللي كانت موجودة وقتها بس
    if (st0.off && others.length && others.every(function (k) { return st0.off[k]; })) others.forEach(function (k) { delete st0.off[k]; });
    st0.sv = 24;
  }
  if (!(st0.sv >= 25)) { // (1.23) «وين حنا؟» تنحط قبل «من وين هالطبق؟» اللي تبقى آخر لعبة
    var gl = st0.games.filter(function (k) { return k !== "fd1" && k !== "wh"; }); st0.games = gl.concat(["wh", "fd1"].filter(function (k) { return GM[k]; })); st0.sv = 25;
  }
  if (!(st0.sv >= 26)) { // (1.27) الافتراضي ٣ جولات بكل الألعاب (اللي غيّروه بإيدهم يبقى)
    if (+st0.rounds === 2) st0.rounds = 3; if (+st0.fdLen === 1) st0.fdLen = 0; if (+st0.whLen === 1) st0.whLen = 0; st0.sv = 26;
  }
  if (!(st0.sv >= 27)) { // (1.62) الافتراضيات: كل لاعب لحاله، بدون الرسم، بدون خصم، سفرة ٤٥ث، صور ٣ (اللي قبل يتحدّث مرة وحدة)
    st0.off = Object.assign({}, st0.off && typeof st0.off === "object" ? st0.off : {}, { draw: true }); st0.penalty = false; st0.solo = true; if (+st0.fdSec === 30) st0.fdSec = 45; if (+st0.yrN > 5) st0.yrN = 3; st0.yrFrom = 0; st0.sv = 27;
  }
  if (!(st0.sv >= 28)) { // (1.73) «فوق ولا تحت؟» بعد «سرعة البديهة» (بدل آخر القائمة)
    var g28 = st0.games.filter(function (k) { return k !== "hl"; }), i28 = g28.indexOf("quick"); if (GM.hl) g28.splice(i28 < 0 ? Math.min(2, g28.length) : i28 + 1, 0, "hl"); st0.games = g28; st0.sv = 28;
  }
  if (!(st0.sv >= 29)) { // (1.86) «وين هذي؟» بعد «أسئلة السرعة»
    var g29 = st0.games.filter(function (k) { return k !== "mp"; }), i29 = g29.indexOf("quiz"); if (GM.mp) g29.splice(i29 < 0 ? g29.length : i29 + 1, 0, "mp"); st0.games = g29; st0.sv = 29;
  }
  if (!st0.off || typeof st0.off !== "object") st0.off = {};
  st0.mpCats = (Array.isArray(st0.mpCats) ? st0.mpCats : []).filter(function (c) { return /^(country|cap|region)$/.test(c); }); delete st0.mpHints; st0.mpN = [1, 2, 3].indexOf(+st0.mpN) >= 0 ? +st0.mpN : 1; st0.mpRot = !!st0.mpRot;
  st0.hlCats = (Array.isArray(st0.hlCats) ? st0.hlCats : []).filter(function (c) { return /^(gen|deen|odd|world|ksa|ball|show|wild)$/.test(c); }); st0.hlN = [1, 2, 3].indexOf(+st0.hlN) >= 0 ? +st0.hlN : 1; st0.hlClose = st0.hlClose !== false; st0.hlSure = st0.hlSure !== false;
  if (!st0.khv2) { st0.khv2 = 1; if (st0.kh) st0.kh.every = 1; } // (2.02) الخطفة صارت ضمن الألعاب: الافتراضي بعد كل لعبة (مرة وحدة على المحفوظ)
  st0.teamsN = Math.max(2, Math.min(6, +st0.teamsN || 2)); st0.rounds = Math.max(1, Math.min(4, +st0.rounds || 3)); st0.lvl = Math.max(0, Math.min(3, +st0.lvl || 0)); st0.pace = [0.75, 1, 1.5].indexOf(+st0.pace) >= 0 ? +st0.pace : 1;
  st0.yrN = [3, 5, 10, 15].indexOf(+st0.yrN) >= 0 ? +st0.yrN : 3; st0.yrTimer = ["none", "img", "match"].indexOf(st0.yrTimer) >= 0 ? st0.yrTimer : "img"; st0.yrSec = [30, 60, 90].indexOf(+st0.yrSec) >= 0 ? +st0.yrSec : 60; st0.yrMin = [5, 8, 12].indexOf(+st0.yrMin) >= 0 ? +st0.yrMin : 8; st0.yrGroup = !!st0.yrGroup; st0.yrFrom = [0, 1900, 1950].indexOf(+st0.yrFrom) >= 0 ? +st0.yrFrom : 0;
  st0.kh = window.JW_SCORE ? JW_SCORE.cfg(st0.kh) : null;
  if (qs0.get("newroom") === "1") S.code = newRoomCode();
  function save() { Store.set(KEY, S); }

  /* بطولة المجلس / «مين بيلعب؟»: الفرق أو الأسماء تجي من المجلس (1.13: «🙋 كل واحد لحاله» = كل لاعب خانة لحاله) */
  function outside() {
    try { var W = window.MAJLIS_WHO && MAJLIS_WHO(); if (W && W.names && W.names.length >= 2) { var pl = W.kind === "players"; return { solo: pl, fam: !!W.fam, names: W.names.slice(0, pl ? SOLO_MAX : 6) }; } } catch (e) {}
    return null;
  }
  var OUT = outside(), NAMES_IN = OUT ? OUT.names : null;
  if (!Array.isArray(st0.tnames)) st0.tnames = [];
  st0.tnames = st0.tnames.slice(0, 6).map(function (x) { return String(x || "").replace(/\s+/g, " ").trim().slice(0, 16); });
  if (OUT && S.phase === "lobby" && (OUT.fam || !st0.mine)) { st0.solo = OUT.solo; if (!OUT.solo) st0.teamsN = Math.max(2, Math.min(6, NAMES_IN.length)); }
  st0.solo = !!st0.solo;
  function solo() { return !!S.settings.solo; }
  var newer = 0;
  /* (1.17) تبديل «فرق» ↔ «كل واحد لحاله» من الردهة — مقفل لو الأسماء من بطولة المجلس */
  function setSolo(on) {
    if (S.phase !== "lobby" || (OUT && OUT.fam)) return false;
    S.settings.solo = !!on; S.settings.mine = true; S.teams = [];
    if (!on) S.players.forEach(function (p, i) { p.team = i % S.settings.teamsN; });
    ensureTeams(); save(); return true;
  }
  function setTName(i, v) { if (OUT && OUT.fam) return false; S.settings.tnames[i] = String(v || "").replace(/\s+/g, " ").trim().slice(0, 16); save(); return true; }
  function nameIdx(p) { var i = NAMES_IN ? NAMES_IN.indexOf(p.name) : -1; return i < 0 ? 99 : i; }
  var AVE = { "@dabb": "🦎", "@jerboa": "🐭", "@dove": "🕊️", "@dukhal": "🐦", "@fennec": "🦊", "@camel": "🐪", "@falcon": "🦅", "@cat": "🐱", "@oryx": "🦌", "@gazelle": "🦌", "@horse": "🐎", "@wolf": "🐺", "@hedgehog": "🦔", "@turtle": "🐢", "@bee": "🐝", "@owl": "🦉", "@dolphin": "🐬", "@leopard": "🐆", "@hoopoe": "🐦", "@goat": "🐐", "@sheep": "🐑", "@rabbit": "🐇", "@hubara": "🐦", "@hamour": "🐟", "@ibex": "🐐" };
  function emo(av) { av = String(av || ""); return av.charAt(0) === "@" ? AVE[av] || "🙂" : av || "🙂"; }
  function ensureTeams() {
    if (solo()) { // كل لاعب خانة: بالردهة الترتيب = أسماء المجلس ثم الدخول، ووسط الجلسة المتأخر ياخذ خانة جديدة
      if (S.phase === "lobby") {
        var ord = S.players.slice().sort(function (a, b) { return nameIdx(a) - nameIdx(b) || (a.at || 0) - (b.at || 0); });
        S.teams = ord.map(function (p, i) { p.team = i; return { score: 0, lead: p.id }; });
      } else {
        S.teams.forEach(function (t, i) { if (!t || typeof t !== "object") S.teams[i] = { score: 0, lead: "" }; else if (typeof t.score !== "number") t.score = 0; });
        S.players.forEach(function (p) { var t = S.teams[p.team]; if (!(p.team >= 0) || !t || (t.lead && t.lead !== p.id)) { p.team = S.teams.length; S.teams.push({ score: 0, lead: p.id }); } else t.lead = p.id; });
      }
      return;
    }
    var n = S.settings.teamsN;
    while (S.teams.length < n) S.teams.push({ score: 0, lead: "" });
    if (S.teams.length > n) S.teams.length = n;
    S.teams.forEach(function (t, i) { if (!t || typeof t !== "object") S.teams[i] = t = { score: 0, lead: "" }; if (typeof t.score !== "number") t.score = 0; });
    S.players.forEach(function (p) { if (!(p.team >= 0 && p.team < n)) p.team = smallestTeam(); });
    S.teams.forEach(function (t, i) { var lp = player(t.lead), ph = members(i).filter(function (p) { return !p.tv; }); if (!lp || lp.team !== i || (lp.tv && ph.length)) t.lead = (ph[0] || members(i)[0] || {}).id || ""; });
  }
  function tInfo(i) {
    if (solo()) { var p = members(i)[0]; return { i: i, name: p ? p.name : "—", icon: emo(p && p.av), av: p && p.av, color: p ? p.color : "#64748b", score: S.teams[i] ? S.teams[i].score : 0, gw: gameWins()[i] || 0, solo: 1 }; }
    var b = U.TEAMS[i] || U.TEAMS[0], cu = !(OUT && OUT.fam) && S.settings.tnames[i], nm = cu || (NAMES_IN && NAMES_IN[i] ? NAMES_IN[i] : b.name); return { i: i, name: nm, icon: b.icon, color: b.color, score: S.teams[i] ? S.teams[i].score : 0, gw: gameWins()[i] || 0 };
  }
  function tLabel(i) { var t = tInfo(i); return t.icon + " " + t.name; }

  /* ================= الاتصال ================= */
  var NET = window.WshNet.ns("jw"), net = null, netStatus = "connecting";
  function startNet() {
    if (net) net.close();
    net = NET.host(S.code, { onMsg: onMsg, onLeave: onLeave, onStatus: function (st) { netStatus = st; renderStatus(); },
      onConflict: function () { if (S.players.length) return; S.code = newRoomCode(); save(); startNet(); render(); } });
  }
  function player(id) { for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i]; return null; }
  function members(i) { return S.players.filter(function (p) { return p.team === i; }); }
  function onlineIn(i) { return members(i).filter(function (p) { return p.online; }).sort(function (a, b) { return (a.tv ? 1 : 0) - (b.tv ? 1 : 0); }); } // (1.45) لاعبين التلفزيون يلعبون بجوال افتراضي — الجوالات أول
  function playOn(p) { return !!p && p.online; }
  function phoneOn(p) { return !!p && p.online && !p.tv; }
  function isLead(p) { return !!p && S.teams[p.team] && S.teams[p.team].lead === p.id; }
  function smallestTeam() {
    var n = S.settings.teamsN, c = [], i; for (i = 0; i < n; i++) c[i] = 0;
    S.players.forEach(function (p) { if (p.team >= 0 && p.team < n) c[p.team]++; });
    var best = 0; for (i = 1; i < n; i++) if (c[i] < c[best]) best = i; return best;
  }
  function nT() { return solo() ? S.teams.length : S.settings.teamsN; }
  function liveTeams() { var out = [], n = nT(); for (var i = 0; i < n; i++) if (members(i).length) out.push(i); return out; }

  var lastSeen = {};
  function onMsg(pid, m) {
    if (!m || typeof m !== "object") return;
    lastSeen[pid] = Date.now();
    var p = player(pid);
    if (m.t === "hello" && +m.ver > PROTO && !newer) { newer = +m.ver; render(); } // جوال أحدث من التلفزيون ← نطلب تحديث التلفزيون
    if (m.t === "hello") {
      var name = String(m.name || "").replace(/\s+/g, " ").trim().slice(0, 16), av = String(m.av || "🙂").slice(0, 12);
      if (!name) return;
      if (!p) {
        if (S.kicked.indexOf(pid) >= 0) { net.send(pid, { t: "kicked" }); return; }
        if (solo() && S.players.length >= SOLO_MAX) { net.send(pid, { t: "full", n: SOLO_MAX }); return; }
        var tvp = S.players.filter(function (x) { return x.tv && x.name === name; })[0];
        if (tvp && S.kicked.indexOf(pid) < 0) { S.teams.forEach(function (t) { if (t.lead === tvp.id) t.lead = pid; }); tvp.id = pid; delete tvp.tv; tvp.av = av; tvp.online = true; ensureTeams(); sfx.join(); save(); render(); broadcast(); sendTo(tvp); return; }
        if (S.players.some(function (x) { return x.name === name; })) { var k = 2; while (S.players.some(function (x) { return x.name === name + " " + k; })) k++; name = name + " " + k; }
        var team = solo() ? -1 : NAMES_IN ? NAMES_IN.indexOf(name) : -1; // فرق المجلس: اللي اسمه اسم فريق يدخله
        if (!solo() && !(team >= 0 && team < S.settings.teamsN)) team = smallestTeam();
        p = { id: pid, name: name, av: av, color: COLORS[S.players.length % COLORS.length], team: team, online: true, at: Date.now() }; khLate(p);
        S.players.push(p); ensureTeams();
        if (!S.teams[p.team].lead) S.teams[p.team].lead = pid;
        sfx.join(); save(); render(); broadcast();
      } else { var was = p.online; p.online = true; if (!p.tv) p.av = av || p.av; if (!was) { render(); broadcast(); } }
      sendTo(p); return;
    }
    if (!p) { net.send(pid, { t: "who" }); return; }
    if (!p.online) { p.online = true; render(); }
    if (m.t === "ping") { khLag(pid, m); sendTo(p); return; }
    if (m.t === "tr") { khAns(p, m); return; }
    if (S.paused) { sendTo(p); return; }
    if (m.t === "ans") answer(p, m);
    else if (m.t === "yr") { var yk = yrEntOf(p); if (cur() === "year" && yk != null) yrOk(m.v, yk); sendTo(p); }
    else if (m.t === "sug") suggest(p, m.v);
    else if (m.t === "strokes") strokes(p, m);
    else if (m.t === "guess") guess(p, m.v);
    else if (m.t === "rep") { if (cur() === "hl" && S.phase === "play" && S.flash && m.q === hlKey()) hlReport(S.item.st[S.stage].b.id, p.name); sendTo(p); }
    else if (m.t === "drawer") chooseDrawer(p, m.id);
  }
  function onLeave(pid) { var p = player(pid); if (p) { p.online = false; render(); hlDone(); mgDone(); } }
  setInterval(function () {
    var now = Date.now(), changed = false;
    S.players.forEach(function (p) { if (p.online && !p.tv && now - (lastSeen[p.id] || 0) > 15000) { p.online = false; changed = true; } });
    // القائد طلع؟ أول واحد متصل من فريقه يصير القائد (عشان ما يوقف الفريق)
    if (S.phase !== "lobby" && S.phase !== "final") S.teams.forEach(function (t, i) {
      var lp = player(t.lead); if (lp && lp.online) return; var on = onlineIn(i)[0]; if (!on) return;
      t.lead = on.id; changed = true; toast("👑 " + on.name + " صار قائد " + tInfo(i).name);
    });
    if (changed) { save(); render(); broadcast(); hlDone(); mgDone(); }
  }, 5000);

  /* ================= مجرى الجلسة ================= */
  function plan() { return S.settings.games.filter(function (k) { return !S.settings.off[k] && !(k === "draw" && solo()) && !(k === "hl" && !(window.JW_BANK || {}).hl) && !(k === "mp" && !mpEng); }); } // (1.27) بدون فرق (كل واحد لحاله) ما فيه لعبة رسم
  function roundsOf(k) {
    if (k === "year") return (S.yr && S.yr.n) || (KH ? Math.min(khRq(), khCap(k)) : S.settings.yrN);
    if (S.revRound) return 1;
    if (k === "wh") return whKinds().length;
    if (KH && KHG[k]) return Math.ceil(khRq() / 3); // (2.00) «الجولة» ٣ أسئلة بكل الألعاب: هذي الأربع كل جولة منها مجموعة
    if (KH) return Math.max(1, Math.min(khRq(), khCap(k)));
    if (FD_LEN[k]) return FD_LEN[k][S.settings.fdLen];
    if (k === "hl") return S.settings.hlN || 1; if (k === "mp") return S.settings.mpN || 1; // (1.93، طلب المستخدم) جولة وحدة بخمس أسئلة منوّعة
    var r = S.settings.rounds;
    // (1.27) الرسم مثل باقي الألعاب (٣ جولات)، والرسّامين يتبدلون تلقائي بين الفرق (الأقل رسماً أول)
    return r;
  }
  var KHG = { quick: 1, desc: 1, hl: 1, mp: 1 };
  function khPos(at) { // الجولة r من R · السؤال q من Q (at = رقم السؤال، الافتراضي الحالي)
    var k = cur(), n = roundsOf(k), i = at == null ? S.ri : at; if (KHG[k]) return { r: i + 1, R: n, grp: 1 };
    var r = Math.floor(i / 3); return { r: r + 1, R: Math.ceil(n / 3), q: i % 3 + 1, Q: Math.min(3, n - r * 3) };
  }
  function baseN() { return KH ? khRq() : S.settings.rounds || 1; } // عدد أسئلة باقي الألعاب (لموازنة الألعاب الألفية)
  function cur() { return S.plan && S.plan[S.gi]; }
  function pace() { return S.settings.pace || 1; }
  function dur(k) { return Math.round(BASE[k] * pace()); }
  function setTimer(sec) { S.timer = { endsAt: Date.now() + sec * 1000, total: sec * 1000, left: sec * 1000 }; }
  function timeLeft() { if (!S.timer) return 0; return S.paused ? S.timer.left : Math.max(0, S.timer.endsAt - Date.now()); }
  function level(stage) { var L = S.settings.lvl; if (L) return L; return Math.min(3, 1 + (S.ri || 0) + (stage || 0)); }

  /* (1.14) «وش سنة الصورة؟» تنلعب على التلفزيون بس: لو ما فيه جوالات تمشي لحالها، ولو أقل من خانتين = «الكل فريق واحد» */
  function addTvNames() { if (!NAMES_IN || (solo() && !(OUT && OUT.solo))) return; /* (1.47) لحاله وأسماء المجلس فرق: ما نضيفها لاعبين */ NAMES_IN.forEach(function (nm, i) { if (S.players.some(function (x) { return x.name === nm; })) return; addTv(nm, solo() ? -1 : i); }); }
  function addTv(name, team) {
    name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 16); if (!name) return null;
    if (S.players.some(function (x) { return x.name === name; })) return null;
    if (solo() && S.players.length >= SOLO_MAX) return null;
    var p = { id: "tv" + Date.now().toString(36) + rnd(1000), name: name, av: TV_AV[S.players.length % TV_AV.length], color: COLORS[S.players.length % COLORS.length], team: team >= 0 && team < S.settings.teamsN && !solo() ? team : solo() ? -1 : smallestTeam(), online: true, tv: 1, at: Date.now() };
    S.players.push(p); ensureTeams(); return p;
  }
  var TV_AV = ["🦅", "🐪", "🌴", "🐎", "🌙", "🔥", "🦁", "🐬", "🌵", "⭐", "🍉", "🎯"]; // صور مميزة عشان تنفرق على خط السنين
  function canStart() { var pl = plan(); return liveTeams().length >= 2 || pl.indexOf("year") >= 0; }
  function mixOn() { try { return localStorage.getItem("majlis_jw_mix") !== "0"; } catch (e) { return true; } } // "0" للاختبارات اللي تحتاج ترتيب ثابت
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function startSession() {
    ensureTeams();
    var pl = plan(); if (!pl.length) { toast("اختاروا لعبة وحدة على الأقل من الإعدادات"); return; }
    var hasYr = pl.indexOf("year") >= 0;
    if (hasYr && liveTeams().length < 2) { addTvNames(); ensureTeams(); }
    var grp = hasYr && (S.settings.yrGroup || liveTeams().length < 2);
    if (grp) pl = ["year"];
    if (!grp && liveTeams().length < 2) { toast(solo() ? "يلزم لاعبين على الأقل — امسحوا الرمز بالجوال" : "يلزم فريقين فيهم لاعبين على الأقل — امسحوا الرمز بالجوال"); return; }
    if (!pl.length) { toast("ما فيه جوالات متصلة — شغّلوا «وش سنة الصورة؟» أو امسحوا الرمز بالجوال"); return; }
    if (mixOn()) pl = mix(pl); // (2.06) الترتيب عشوائي كل جلسة؛ «تدخل ولا تطلع» بس من الإعدادات
    S.grp = grp ? { score: 0 } : null; S.yr = null; S.whSess = [];
    S.plan = pl; S.gi = 0; S.ri = 0; S.hist = []; S.log = []; S.tie = null; S.result = null; S.gameUid = Date.now(); S.aw = {}; S.lastDrawer = {}; S.recorded = 0; S.planN = 0; S.tbN = 0; S.rwin = {}; S.tbRound = false; S.revRound = false; S.rev = null; S.drawCnt = {}; S.fdRes = {}; S.fdCnt = { c: {}, k: {} }; S.hlRes = {}; S.hlU = null; S.mg = null; S.mgRes = {}; S.mgU = null; khStart();
    S.teams.forEach(function (t) { t.score = 0; });
    intro();
  }
  function intro() { S.ri = 0; khRound(); if (cur() === "draw") autoDrawers(); if (cur() === "year") yrInit(); go("ready"); } /* (1.65) بدون شاشة شرح قبل اللعبة: مباشرة «استعدوا» ثم الجولة */
  function go(ph) {
    S.phase = ph; S.paused = false; lastTickSec = -1;
    var k = cur();
    if (ph === "intro") setTimer(Math.round((S.gi > 0 ? 8 : 12) * pace())); // (1.48) ٨ ثواني بين كل لعبة ولعبة وتبدأ تلقائي
    else if (ph === "ready") { setupRound(); setTimer(k === "draw" ? 6 : 3); sfx.ready(); }
    else if (ph === "play") startPlay();
    else if (ph === "reveal") { if (k === "year") yrLeavePlay(); scoreRound(); setTimer(Math.round((k === "year" || FD_LEN[k] ? 22 : k === "wh" ? 30 : k === "hl" || k === "mp" ? 12 : 15) * pace())); }
    else if (ph === "board") { var bt = khSettle(); setTimer(bt ? KB_SEC : 8); sfx.board(); }
    else if (ph === "final") { S.timer = null; finish(); }
    else S.timer = null;
    save(); render(); broadcast();
    if (ph === "play" && k === "snap") snapSound();
  }
  function advance() {
    var ph = S.phase, k = cur();
    if (ph === "trap") { khSkip(); return; }
    if (ph === "intro") go("ready");
    else if (ph === "ready") go("play");
    else if (ph === "play") {
      if (k === "order" && S.hide) { S.hide = false; S.t0 = Date.now(); setTimer(dur("order")); sfx.stage(); save(); render(); broadcast(); } // انكشف وش الترتيب
      else if (k === "desc" && S.look) { S.look = false; S.t0 = Date.now(); setTimer(dur("desc")); sfx.stage(); save(); render(); broadcast(); } // الصورة تختفي ← السؤال الأول
      else if (k === "quick" || k === "desc") { if (!S.flash) endStage(); else if (S.stage < 2 && S.stage + 1 < S.item.st.length) { S.stage++; S.flash = null; S.t0 = Date.now(); setTimer(dur(k)); save(); render(); broadcast(); } else { S.flash = null; go("reveal"); } }
      else if (k === "hl" && S.item) { if (!S.flash) hlEnd(); else if (S.stage + 1 < S.item.st.length) { S.stage++; hlStart(); sfx.stage(); save(); render(); broadcast(); } else { S.flash = null; go("reveal"); } }
      else if (k === "mp" && S.item) mgNext();
      else if (k === "snap" && S.stage < 2 && !snapAllIn()) { S.stage++; setTimer(dur("snap")); sfx.stage(); save(); render(); broadcast(); snapSound(); }
      else go("reveal");
    }
    else if (ph === "reveal") go("board");
    else if (ph === "board") next();
  }
  function next() {
    if (S.tbRound) { S.tbRound = false; go("final"); return; }
    if (S.revRound) { S.revRound = false; go("final"); return; } // (1.21) جولة الثأر وحدة وبعدها النتيجة
    var yrOver = cur() === "year" && S.yr && S.yr.over;
    if (!yrOver && S.ri + 1 < roundsOf(cur())) { S.ri++; go("ready"); }
    else if (S.gi + 1 < S.plan.length) { if (khDue()) { if (khGo()) return; } S.gi++; intro(); }
    else go("final");
  }
  /* كلهم خلصوا: ننتقل بعد شوي. لو اللعبة موقّفة (إيقاف أو «رجوع») ننتظر لين تكمل */
  function soon(ok, ms) { setTimeout(function f() { if (S.phase !== "play" || !ok()) return; if (S.paused) { setTimeout(f, 400); return; } advance(); }, ms); }
  /* (1.72) الإيقاف والتكملة من مكان واحد: وقت الإيقاف ما ينحسب على سرعة الجواب ولا على وقت الصورة */
  function hold(on) {
    var n = Date.now(), d;
    if (S.phase === "trap" && khHold(on)) return;
    if (on && !S.paused) { if (S.timer) S.timer.left = Math.max(0, S.timer.endsAt - n); S.paused = true; S.pAt = n; }
    else if (!on && S.paused) { d = S.pAt ? n - S.pAt : 0; S.paused = false; S.pAt = 0; if (S.timer) S.timer.endsAt = n + S.timer.left; if (S.t0) S.t0 += d; if (S.yr && S.yr.phEnd) S.yr.phEnd += d; }
    save(); render(); broadcast();
  }
  var lastTickSec = -1;
  function tick() {
    if (S.paused || S.phase === "lobby" || S.phase === "final") return;
    if (S.phase === "trap") { khTick(); return; }
    if (S.phase === "board") khStep();
    // (1.27) «وين حنا؟»: بعد منتصف الوقت تطلع صورة ثانية من نفس الدولة (بدون مؤقت: بعد ٣٠ ث)
    if (S.phase === "play" && S.item && S.item.img2 && !S.item.h2 && cur() === "wh") {
      var tot0 = S.timer ? S.timer.total : 60000, el0 = S.timer ? tot0 - timeLeft() : Date.now() - (S.t0 || Date.now());
      if (el0 >= (S.timer ? tot0 / 2 : 30000)) { S.item.h2 = 1; sfx.pop(); save(); render(); }
    }
    if (!S.timer) return;
    var left = timeLeft(), sec = Math.ceil(left / 1000);
    if (S.phase === "play" && !S.flash) {
      if (sec <= 5 && sec > 0 && sec !== lastTickSec) { lastTickSec = sec; sfx.tick(); }
      var el = $("#ring"); if (el) { el.style.setProperty("--p", (left / S.timer.total).toFixed(4)); var n = $("#ring b"); if (n) n.textContent = sec; el.classList.toggle("hot", sec <= 5); }
    } else { var r2 = $("#ring"); if (r2) { r2.style.setProperty("--p", (left / S.timer.total).toFixed(4)); var b2 = $("#ring b"); if (b2) b2.textContent = sec; } }
    if (left <= 0 && S.phase === "play" && cur() === "year" && yrPerTurn()) { // انتهى وقت دور التلفزيون: ننتقل للدور اللي بعده بوقته الكامل
      var ck = yrTurnKey(); if (ck != null) { S.yr.skip[ck] = 1; if (yrTurnKey() != null) { setTimer(S.settings.yrSec); S.yr.val = yrMid(); save(); render(); broadcast(); return; } }
    }
    if (left <= 0 && (cur() === "hl" || cur() === "mp" && !S.mgW) && S.phase === "play" && !S.flash && Date.now() < S.timer.endsAt + HL_GRACE) return; // نص ثانية سماح للجواب اللي بالطريق
    if (left <= 0) advance();
  }

  /* ---------- تجهيز الجولة ---------- */
  function setupRound() {
    var k = cur();
    S.ans = {}; S.sug = {}; S.stage = 0; S.flash = null; S.res = null; S.look = false; S.draw = {}; S.got = {}; S.solved = {}; S.gl = {}; S.lastG = {}; S.open = {}; S.qa = [{}, {}, {}]; S.hide = false;
    S.snap = S.teams.map(function (t) { return t.score; }); S.snapG = S.grp ? S.grp.score : null;
    if (k === "quick") S.item = { st: [genQuick(level(0)), genQuick(level(1)), genQuick(level(2))] };
    else if (k === "quiz") { var q = pickItem("quiz", level()) || { id: "x", q: "؟", o: ["-", "-", "-", "-"], c: "gen", l: 1 }; var opts = q.o.slice(0, 4).map(function (t, i) { return { t: t, ok: i === 0 }; }); shuffle(opts); S.item = { id: q.id, q: q.q, c: q.c, l: q.l, opts: opts.map(function (o) { return o.t; }), ok: opts.map(function (o) { return o.ok; }).indexOf(true) }; }
    else if (k === "desc") { var sc = pickItem("desc", 0) || JSON.parse(JSON.stringify((window.JW_SCENES || [])[0])); S.item = { id: sc.id, n: sc.n, bg: sc.bg, it: sc.it, st: eyeQs(sc, level()) }; }
    else if (k === "draw") {
      if (S.ri > 0 || !S.drawers || !Object.keys(S.drawers).length) autoDrawers();
      var tw = window.JW_DRAW_TWISTS || [], boards = {};
      Object.keys(S.drawers).forEach(function (i) { boards[i] = pickItem("draw", level()) || { id: "x", w: "بيت", e: "🏠", alts: ["منزل"] }; }); // كل فريق كلمة غير
      S.item = { boards: boards, tw: level() >= 3 || (!S.settings.lvl && S.ri >= 2) ? pickOne(tw) : null };
    }
    else if (FD_LEN[k]) S.item = fdSetup(k);
    else if (k === "wh") S.item = whSetup();
    else if (k === "hl") { S.item = hlSetup(); S.hlFrom = {}; if (S.item) S.qa = S.item.st.map(function () { return {}; }); }
    else if (k === "mp") { S.item = mgSetup(); S.mgW = 0; if (S.item) { S.qa = S.item.st.map(function () { return {}; }); mgLoad(); } }
    else if (k === "year") yrSetup();
    else if (k === "order") {
      var oq = pickItem("order", level()) || { id: "x", t: "؟", r: "", top: "", bot: "", it: [["أ", ""], ["ب", ""], ["ج", ""], ["د", ""]], l: 1 };
      var n = oq.it.length, sh = []; for (var oi = 0; oi < n; oi++) sh.push(oi); var tr = 0; do { shuffle(sh); } while (inv(sh) < 2 && ++tr < 30);
      S.item = { id: oq.id, t: oq.t, r: oq.r, top: oq.top, bot: oq.bot, c: oq.c, l: oq.l, it: oq.it, ex: oq.ex, sh: sh, unk: orderUnk() ? 1 : 0 };
    }
    else S.item = pickItem(k, level()) || null;
    if (k === "snap" && S.item) { S.item.fx = 25 + rnd(50); S.item.fy = 25 + rnd(50); }
  }
  function startPlay() {
    var k = cur(); S.t0 = Date.now(); S.part = {};
    S.players.forEach(function (p) { if (playOn(p)) S.part[p.id] = 1; });
    if (k === "year") { yrStartPlay(); sfx.start(); return; }
    if (k === "wh") { if (S.settings.whSec) setTimer(S.settings.whSec); else S.timer = null; sfx.start(); return; }
    if (k === "hl") { if (S.item) hlStart(); else setTimer(0.5); sfx.start(); return; }
    if (k === "mp") { if (S.item) mgStart(); else setTimer(0.5); sfx.start(); return; }
    if (FD_LEN[k]) { if (S.settings.fdSec) setTimer(k === "fd1" ? Math.max(60, S.settings.fdSec) : S.settings.fdSec); else S.timer = null; sfx.start(); return; }
    if (k === "desc") { S.look = true; setTimer(lookDur()); }
    else if (k === "order" && S.item && S.item.unk) { S.hide = true; setTimer(Math.round(UNK_SEC * pace())); }
    else if (k === "draw") { S.open = {}; Object.keys((S.item && S.item.boards) || {}).forEach(function (i) { if (!solo() && !members(+i).some(function (p) { return p.online && p.id !== S.drawers[i]; })) S.open[i] = 1; }); setTimer(drawDur()); }
    else setTimer(dur(k));
    sfx.start();
  }
  function lookDur() { var L = level(); return Math.round((L >= 3 ? 8 : L === 2 ? 11 : 14) * pace()); }
  function drawDur() { var tw = S.item && S.item.tw; return Math.round((tw && tw.sec ? tw.sec : BASE.draw) * pace()); }

  /* ---------- عين الصقر: ٣ أسئلة تنبني من المشهد (كم؟ · وش كان؟ · وش ما كان؟ · وين؟) ---------- */
  var WHERE = ["↗️ فوق يمين", "↖️ فوق يسار", "↘️ تحت يمين", "↙️ تحت يسار"];
  function eyeQs(sc, L) {
    var E = window.JW_EMO || {}, cnt = {}, pos = {}, used = {}, qs = [];
    (sc.it || []).forEach(function (x) { cnt[x[0]] = (cnt[x[0]] || 0) + 1; pos[x[0]] = x; });
    var here = Object.keys(cnt).filter(function (e) { return E[e]; }), no = String(sc.no || "").split(" ").filter(function (e) { return e && E[e] && !cnt[e]; });
    var nm = function (e) { return E[e][0]; }, kan = function (e) { return E[e][1] ? "كانت" : "كان"; }, def = function (e) { return E[e][2] || "ال" + E[e][0]; };
    var free = function () { return shuffle(here.filter(function (e) { return !used[e]; })); };
    var mk = {
      count: function () {
        var c = free().filter(function (e) { return !E[e][3]; }).sort(function (a, b) { return (cnt[b] > 1) - (cnt[a] > 1); })[0]; if (!c) return null; used[c] = 1;
        var n = cnt[c], o = [n]; [n + 1, n - 1, n + 2, n - 2, n + 3, n + 4].forEach(function (v) { if (v >= 1 && o.length < 4 && o.indexOf(v) < 0) o.push(v); }); o.sort(function (a, b) { return a - b; });
        return { ty: "count", q: "كم " + nm(c) + " " + kan(c) + " بالصورة؟", o: o.map(String), e: [], ok: o.indexOf(n) };
      },
      seen: function () { var c = free()[0], d = shuffle(no.slice()).slice(0, 3); if (!c || d.length < 3) return null; used[c] = 1; var op = shuffle([c].concat(d)); return { ty: "seen", q: "أي واحد من هذول كان بالصورة؟", o: op.map(nm), e: op, ok: op.indexOf(c) }; },
      miss: function () { var c = shuffle(no.slice())[0], d = free().slice(0, 3); if (!c || d.length < 3) return null; d.forEach(function (e) { used[e] = 1; }); var op = shuffle([c].concat(d)); return { ty: "miss", q: "وش اللي ما كان بالصورة؟", o: op.map(nm), e: op, ok: op.indexOf(c) }; },
      where: function () {
        var c = free().filter(function (e) { var x = pos[e]; return cnt[e] === 1 && Math.abs(x[1] - 50) >= 18 && Math.abs(x[2] - 50) >= 12; })[0]; if (!c) return null; used[c] = 1;
        var x = pos[c]; return { ty: "where", q: "وين " + kan(c) + " " + def(c) + "؟", o: WHERE.slice(), e: [], ok: (x[2] < 50 ? 0 : 2) + (x[1] > 50 ? 0 : 1) };
      }
    };
    var order = shuffle(["count"].concat(shuffle(L >= 2 ? ["seen", "miss", "where"] : ["seen", "miss"]).slice(0, 2))).concat(["seen", "miss", "count", "where"]);
    for (var i = 0; i < order.length && qs.length < 3; i++) { var q = mk[order[i]](); if (q) qs.push(q); }
    return qs;
  }

  /* ---------- سرعة البديهة: شبكة أشكال بشرط وحيد الجواب ---------- */
  function genQuick(L) {
    var C = U.COLS.length, SH = U.SHAPES.length, n = L === 1 ? 9 : L === 2 ? 12 : 16, cols = L === 1 ? 3 : 4;
    var types = L === 1 ? ["color", "shape", "odd"] : L === 2 ? ["both", "both", "odd", "count"] : ["stroop", "count", "both"];
    for (var tries = 0; tries < 40; tries++) {
      var ty = pickOne(types), cells = [], i, s = rnd(SH), c = rnd(C), cn = 2 + rnd(3), tgt = rnd(n), cond = "", ok;
      var other = function (x, N) { var y = rnd(N - 1); return y >= x ? y + 1 : y; };
      for (i = 0; i < n; i++) {
        if (ty === "color") cells.push(i === tgt ? { s: rnd(SH), c: c } : { s: rnd(SH), c: other(c, C) });
        else if (ty === "shape") cells.push(i === tgt ? { s: s, c: rnd(C) } : { s: other(s, SH), c: rnd(C) });
        else if (ty === "odd") cells.push(i === tgt ? (Math.random() < 0.5 ? { s: s, c: other(c, C) } : { s: other(s, SH), c: c }) : { s: s, c: c });
        else if (ty === "both") { if (i === tgt) cells.push({ s: s, c: c }); else { var r = Math.random(); cells.push(r < 0.3 ? { s: s, c: other(c, C) } : r < 0.6 ? { s: other(s, SH), c: c } : { s: other(s, SH), c: other(c, C) }); } }
        else if (ty === "count") { if (i === tgt) cells.push({ s: s, c: rnd(C), n: cn }); else { var r2 = Math.random(); cells.push(r2 < 0.45 ? { s: s, c: rnd(C), n: other(cn - 1, 4) + 1 } : { s: other(s, SH), c: rnd(C), n: r2 < 0.7 ? cn : 1 + rnd(4) }); } }
        else if (ty === "stroop") { if (i === tgt) cells.push({ w: other(c, C), c: c }); else cells.push(Math.random() < 0.4 ? { w: c, c: other(c, C) } : { w: rnd(C), c: other(c, C) }); }
      }
      var match = function (x, j) {
        if (ty === "color") return x.c === c; if (ty === "shape") return x.s === s; if (ty === "odd") return j === tgt;
        if (ty === "both") return x.s === s && x.c === c; if (ty === "count") return x.s === s && x.n === cn; return x.c === c;
      };
      ok = cells.filter(match).length === 1;
      if (ty === "odd") ok = true;
      if (!ok) continue;
      var SHp = U.SHAPES[s], COp = U.COLS[c];
      if (ty === "color") cond = "وين اللون " + COp.m + "؟";
      else if (ty === "shape") cond = "وين " + SHp.n + "؟";
      else if (ty === "odd") cond = "وين الشكل المختلف؟";
      else if (ty === "both") cond = "وين " + SHp.n + " " + (SHp.f ? COp.f : COp.m) + "؟";
      else if (ty === "count") cond = "وين الخانة اللي فيها " + cn + " " + SHp.pl + "؟";
      else cond = "وين الكلمة المكتوبة باللون " + COp.m + "؟ (مو معناها!)";
      return { L: L, ty: ty, cond: cond, cells: cells, cols: cols, ok: tgt };
    }
    return { L: 1, ty: "color", cond: "وين اللون الأحمر؟", cells: [{ s: 0, c: 0 }, { s: 1, c: 1 }, { s: 2, c: 2 }, { s: 3, c: 3 }], cols: 2, ok: 0 };
  }
  function endStage() {
    var stg = S.item.st[S.stage], a = S.qa[S.stage] || {}, list = [];
    Object.keys(a).forEach(function (pid) { var x = a[pid], p = player(pid); if (x.ok && p) list.push({ name: p.name, color: tInfo(p.team).color, ms: x.ms }); });
    list.sort(function (x, y) { return x.ms - y.ms; });
    S.flash = { ok: stg.ok, list: list.slice(0, 6), n: list.length };
    setTimer(2.4); sfx[list.length ? "good" : "bad"](); save(); render(); broadcast();
  }

  /* ---------- 🎥 وين حنا؟ (1.23): نفس المقطع الحقيقي للكل، وكل واحد يثبّت دبوسه (أو يختار دولة) — الكلام كله بالإحداثيات الحقيقية للمقطع (js/wh-clips.js) ---------- */
  var WH_MODES = { world: "🌍 جولة العالم", country: "🏳️ تحدي الدول", radius: "🎯 تحدي الدقة", nomove: "🚫 بدون تحرك", limit: "⏱ وقت محدود", tour: "🏆 بطولة لَمّة الشاملة" };
  var WH_LEN = [3, 5, 8], WH_TOUR = [[2, 1, 1, 1], [3, 2, 2, 1], [5, 5, 3, 1]]; // (عالم · دول · دقة · ختامي) لكل طول
  /* منحنى النقاط من ٥٠٠٠: متصل بين نقاط الشرائح (٠ كم = ٥٠٠٠ … ٥٠٠٠+ كم = ١٠٠) */
  var WH_ANCH = [[0, 5000], [1, 4700], [5, 4400], [20, 4000], [50, 3600], [100, 3200], [250, 2700], [500, 2100], [1000, 1400], [2000, 700], [5000, 100]];
  function whPts(km) {
    if (!(km >= 0)) return 0; var A = WH_ANCH; if (km >= A[A.length - 1][0]) return A[A.length - 1][1];
    for (var i = 1; i < A.length; i++) if (km <= A[i][0]) return Math.round(A[i - 1][1] + (A[i][1] - A[i - 1][1]) * (km - A[i - 1][0]) / (A[i][0] - A[i - 1][0]));
    return 100;
  }
  function whAll() { return window.WH_CLIPS || []; }
  function whPool() {
    var st = S.settings;
    return whAll().filter(function (c) { return (!st.whCont || c.cont === st.whCont) && (!st.whTheme || c.type === st.whTheme || (c.themes || []).indexOf(st.whTheme) >= 0) && (!st.whLvl || c.lvl === st.whLvl); });
  }
  /* نوع كل جولة: world/nomove/limit/country/radius/final — والمقاطع ما تتكرر بالجلسة، فالجولات ما تزيد عن عدد المقاطع المتاحة */
  function whKinds() {
    var st = S.settings, m = st.whMode, n = Math.max(1, whPool().length), len = KH ? khRq() : WH_LEN[st.whLen], out = [], i;
    if (m === "tour") { var t = WH_TOUR[st.whLen]; ["world", "country", "radius", "final"].forEach(function (k, j) { for (i = 0; i < t[j]; i++) out.push(k); }); return out.slice(0, n); }
    for (i = 0; i < Math.min(len, n); i++) out.push(m === "nomove" || m === "limit" ? "world" : m); return out;
  }
  function whSetup() {
    var pool = whPool(), used = S.used.wh || (S.used.wh = []), kind = whKinds()[S.ri] || "world", st = S.settings;
    if (!pool.length) pool = whAll(); if (!pool.length) return { id: "x", kind: kind, empty: 1 };
    var ss = S.whSess || (S.whSess = []); // مقاطع هالجلسة: ما تتكرر أبداً (حتى لو انتهت ذاكرة الجلسات السابقة)
    var ex = kind === "radius" || kind === "final", okc = function (c) { return !ex || c.prec !== "country"; };
    if (ex && !pool.some(function (c) { return okc(c) && ss.indexOf(c.id) < 0; })) { kind = "world"; ex = false; } // مقاطع الدولة ما تصلح لنصف القطر ولا للجولة الختامية — نلعبها عالمي
    var fresh = pool.filter(function (c) { return okc(c) && used.indexOf(c.id) < 0 && ss.indexOf(c.id) < 0; });
    if (!fresh.length) { S.used.wh = used = []; fresh = pool.filter(function (c) { return okc(c) && ss.indexOf(c.id) < 0; }); if (!fresh.length) fresh = pool.filter(okc); if (!fresh.length) fresh = pool.slice(); }
    var cnt = S.whCnt || (S.whCnt = { c: {}, k: {} }), want = kind === "final" ? 4 : st.whLvl || (S.ri < 2 ? 2 : 3);
    var sc = function (a) { return (cnt.k[a.cont] || 0) * 2 + (cnt.c[a.country] || 0) * 4 + Math.abs(a.lvl - want) + Math.random() * 2.5; };
    var c = fresh.slice().sort(function (a, b) { return sc(a) - sc(b); })[0];
    used.push(c.id); ss.push(c.id); cnt.k[c.cont] = (cnt.k[c.cont] || 0) + 1; cnt.c[c.country] = (cnt.c[c.country] || 0) + 1;
    return { id: c.id, kind: kind, nomove: st.whMode === "nomove" ? 1 : 0, lim: st.whMode === "limit" && !c.photo ? st.whClip : 0, R: st.whRad, vid: c.photo ? "" : "vid/wh/" + c.id + ".mp4", img: "img/wh/" + c.id + ".jpg", photo: c.photo ? 1 : 0, dur: c.dur, lat: c.lat, lon: c.lon, country: c.country, name: c.name, city: c.city, region: c.region, type: c.type, themes: c.themes || [], lvl: c.lvl, prec: c.prec || "exact", src: c.src, lic: c.lic, by: c.by, page: c.page, note: c.note, img2: c.img2 || "", lic2: c.lic2, by2: c.by2, page2: c.page2, h2: 0 };
  }
  /* موازنة بالجلسة المختلطة: سقف الجولة (٥٠٠٠/١٠٠٠) يتحول لحوالي ١٠٠ × (جولات الألعاب العادية ÷ جولات المقاطع) مثل «وش سنة الصورة؟» */
  function whF(max) { if (!(S.plan || []).some(function (g) { return g !== "wh"; })) return 1; return (100 / max) * Math.min(1, (baseN()) / (roundsOf("wh") || 1)); }
  function whRunBefore(pid) { var n = 0; for (var r = S.ri - 1; r >= 0; r--) { var x = (S.whRes || {})[S.gi + "." + r]; if (x && x.p[pid] && x.p[pid].ok) n++; else break; } return n; }
  function whGuess(p, m) {
    var it = S.item; if (!it || it.empty || S.ans[p.id]) { if (it) sendTo(p); return; }
    var a;
    if (it.kind === "country") { var M = window.FD_COUNTRIES || {}, code = String(m.v || ""); if (!M[code]) return; a = { c: code, ms: msFor(m) }; }
    else { var q = cleanVal("pin", m.v); if (!q) return; a = { lat: q.lat, lon: q.lon, ms: msFor(m) }; }
    S.ans[p.id] = a; S.part[p.id] = 1; sfx.pop(); save(); render(); sendTo(p);
    if (allIn()) soon(allIn, 900);
  }
  /* بعد التخمين عن الدولة (للمقاطع prec=country): داخل الحدود = ٠، وإلا أقرب نقطة بحدود مبسّطة (Natural Earth)؛ بدون حدود نرجع لمركز الدولة */
  function whInRing(r, x, y) { var ins = false, i, j, n = r.length / 2; for (i = 0, j = n - 1; i < n; j = i++) { var xi = r[2 * i], yi = r[2 * i + 1], xj = r[2 * j], yj = r[2 * j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
  function whCD(lat, lon, code) {
    var B = (window.WH_BORDERS || {})[code], x = lon * 10, y = lat * 10, best = 1e12, bp = null;
    if (!B) { var c = (window.FD_COUNTRIES || {})[code]; return c ? U.km({ lat: lat, lon: lon }, { lat: c.lat, lon: c.lon }) : 20000; }
    var k = Math.max(0.15, Math.cos(lat * Math.PI / 180)), i, j, r, n;
    for (i = 0; i < B.length; i++) if (whInRing(B[i], x, y)) return 0;
    for (i = 0; i < B.length; i++) { r = B[i]; n = r.length / 2;
      for (j = 0; j < n; j++) { var ax = r[2 * j], ay = r[2 * j + 1], bx = r[2 * ((j + 1) % n)], by = r[2 * ((j + 1) % n) + 1], dx = (bx - ax) * k, dy = by - ay, px = (x - ax) * k, py = y - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, (px * dx + py * dy) / L)) : 0, qx = ax + (bx - ax) * t, qy = ay + dy * t, d2 = Math.pow((x - qx) * k, 2) + Math.pow(y - qy, 2);
        if (d2 < best) { best = d2; bp = { lat: qy / 10, lon: qx / 10 }; } } }
    return bp ? U.km({ lat: lat, lon: lon }, bp) : 20000;
  }
  function whScore(it, res, T, setT) {
    var rec = {}, kind = it.kind, streak = kind === "country" || kind === "radius", F = whF(streak ? 1000 : kind === "final" ? 6000 : 5000);
    S.players.forEach(function (p) {
      var x = S.ans[p.id]; if (!x) return; var r;
      if (kind === "country") { var ok = x.c === it.country, run = ok ? whRunBefore(p.id) + 1 : 0; r = { ok: ok, run: run, raw: ok ? 1000 + 100 * Math.min(5, run - 1) : 0, c: x.c }; }
      else {
        var cp = it.prec === "country", d = cp ? whCD(x.lat, x.lon, it.country) : U.km({ lat: x.lat, lon: x.lon }, it); r = { d: d, lat: x.lat, lon: x.lon, raw: cp ? Math.round(whPts(d) * 0.9) : whPts(d), cp: cp ? 1 : 0 };
        if (cp) r.ok = d === 0; else if (kind === "radius") { var hit = d <= it.R, run2 = hit ? whRunBefore(p.id) + 1 : 0; r.ok = hit; r.run = run2; r.raw = hit ? 1000 + 100 * Math.min(5, run2 - 1) : 0; }
        else { r.ok = d <= 50; if (kind === "final" && d <= 50) r.raw += 1000; }
      }
      r.sp = Math.round(spd("wh", x.ms) * 100); r.pts = Math.round(r.raw * F * (r.raw > 0 ? r.sp / 100 : 1)); res.p[p.id] = r.pts; rec[p.id] = r; if (r.ok && kind !== "world") bestFast(p, x.ms);
    });
    (S.whRes = S.whRes || {})[S.gi + "." + S.ri] = { k: kind, id: it.id, p: rec };
    T.forEach(function (i) { setT(i, teamAvg(i, function (p) { return res.p[p.id] != null ? res.p[p.id] : null; })); });
  }
  function whView(it, p) {
    var x = S.ans[p.id], st = S.settings, M = window.JW_VIEWS || {}, vb = M[st.whCont && M[st.whCont] ? st.whCont : "w"] || M.w || [-170, -58, 180, 80];
    return { kind: it.kind, R: it.R, lim: it.lim, nomove: it.nomove, vb: U.box(vb), done: x ? 1 : 0, sentC: x && x.c ? x.c : "", sent: x && x.lat != null ? { lat: x.lat, lon: x.lon } : null, tries: [], hint: it.nomove ? "" : ((window.WH_THEMES || {})[it.type] || "") };
  }
  function whLine(it, p) {
    var r = ((S.whRes || {})[S.gi + "." + S.ri] || { p: {} }).p[p.id], base = it.name + " — " + ((window.FD_COUNTRIES || {})[it.country] || {}).n;
    if (!r) return base + " · ما خمّنت";
    if (it.kind === "country") return base + " · " + (r.ok ? "عرفت الدولة ✅" + (r.run > 1 ? " 🔥 " + r.run + " ورا بعض" : "") : "غلط ❌");
    if (r.cp) return base + " · " + (r.ok ? "داخل الدولة ✅" : "بعدك " + U.fmtNum(Math.round(r.d)) + " كم عن الدولة");
    return base + " · بعدك " + U.fmtNum(Math.round(r.d)) + " كم" + (it.kind === "radius" ? (r.ok ? " ✅ داخل الدائرة" : " ❌ برا الدائرة") : "");
  }
  /* إحصاءات شاشة النهاية: أقرب تخمين، أحسن متوسط، المواقع الصح، أطول سلسلة */
  function whStats() {
    var by = {};
    Object.keys(S.whRes || {}).forEach(function (key) {
      var r = S.whRes[key]; Object.keys(r.p).forEach(function (pid) { var pl = player(pid), x = r.p[pid]; if (!pl) return; var s0 = by[pl.name] || (by[pl.name] = { n: 0, dsum: 0, dn: 0, ok: 0, pts: 0, close: null, run: 0 });
        s0.n++; s0.pts += x.pts; if (x.d != null) { s0.dsum += x.d; s0.dn++; if (s0.close == null || x.d < s0.close) s0.close = x.d; } if (x.ok) s0.ok++;
        if (x.run > s0.run && (r.k === "country" || r.k === "radius")) s0.run = x.run; });
    });
    var top = function (f, low) { var b = null; Object.keys(by).forEach(function (n) { var v = f(by[n]); if (v == null || (!low && v <= 0)) return; if (!b || (low ? v < b.v : v > b.v)) b = { n: n, v: v }; }); return b; };
    return { all: by, close: top(function (s0) { return s0.close; }, true), avg: top(function (s0) { return s0.dn ? s0.dsum / s0.dn : null; }, true), run: top(function (s0) { return s0.run >= 2 ? s0.run : 0; }), ok: top(function (s0) { return s0.ok; }), n: Object.keys(S.whRes || {}).length };
  }
  var WH_BEST_KEY = "jw_wh_best_v1";
  function whBest(add) { var L = Store.get(WH_BEST_KEY, []); if (!Array.isArray(L)) L = []; if (add) { L.push(add); L.sort(function (a, b) { return b.pts - a.pts; }); L = L.slice(0, 5); Store.set(WH_BEST_KEY, L); } return L; }

  /* ---------- 🌍 سفرة حول العالم (1.22): ثلاثة أنماط بصور أكل حقيقية — الأطباق من js/fd-dishes.js والدول من js/fd-countries.js ---------- */
  var FD_LEN = { fd1: [3, 5, 8], fd2: [3, 5, 8] }; // (1.27) الافتراضي ٣ جولات لكل لعبة
  var FD_LV = ["", "سهل", "متوسط", "صعب", "خبير"];
  var FD_BUCKETS = [[0, 1000], [500, 850], [1200, 700], [2500, 550], [5000, 350], [1e9, 100]]; // (كم، نقاط من ١٠٠٠) حسب الطلب — وبالجلسة المختلطة تتوازن مع باقي الألعاب (fdF)
  var FD_TRY = [1, 0.8, 0.6], FD_MAXTRY = 3;
  function fdAll() { return window.FD_DISHES || []; }
  /* اختيار طبق: جديد بالجلسة، قريب من مستوى الصعوبة، وموزّع بين القارات والدول */
  function fdPick(filter, avoid) {
    var all = fdAll().filter(filter || function () { return true; }), used = S.used.fd || (S.used.fd = []), L = S.settings.fdLvl, cnt = S.fdCnt || (S.fdCnt = { c: {}, k: {} });
    var fresh = all.filter(function (x) { return used.indexOf(x.id) < 0 && !(avoid && avoid.indexOf(x.id) >= 0); });
    var pool = [0, 1, 2, 3].reduce(function (acc, w) { return acc.length ? acc : fresh.filter(function (x) { return Math.abs(x.d - L) <= w; }); }, []);
    if (!pool.length) { S.used.fd = used = []; pool = all.filter(function (x) { return !(avoid && avoid.indexOf(x.id) >= 0) && Math.abs(x.d - L) <= 1; }); if (!pool.length) pool = all.length ? all : fdAll().filter(function (x) { return !(avoid && avoid.indexOf(x.id) >= 0); }); }
    var M = window.FD_COUNTRIES || {}, sc = function (x) { var ct = M[x.c] ? M[x.c].cont : ""; return (cnt.k[ct] || 0) * 2 + (cnt.c[x.c] || 0) * 5 + Math.abs(x.d - L) * 1.5 + Math.random() * 3; };
    var best = pool.slice().sort(function (a, b) { return sc(a) - sc(b); })[0];
    used.push(best.id); var ct0 = M[best.c] ? M[best.c].cont : ""; cnt.k[ct0] = (cnt.k[ct0] || 0) + 1; cnt.c[best.c] = (cnt.c[best.c] || 0) + 1;
    return best;
  }
  function fdCard(d) { return { id: d.id, ar: d.ar, orig: d.orig, img: d.img, r: d.r, c: d.c }; }
  function fdSetup(k) {
    if (!fdAll().length) return { id: "x", ar: "؟", c: "SA", also: [], ing: [], desc: "", hist: "", fact: "", img: "", opts: [], ok: 0 };
    if (k === "fd1") { var d = fdPick(); return { id: d.id, ar: d.ar, orig: d.orig, c: d.c, also: d.also, ing: d.ing, desc: d.desc, hist: d.hist, fact: d.fact, img: d.img, src: d.src, lic: d.lic, by: d.by, page: d.page, d: d.d, alts: d.alts }; }
    if (k === "fd2") {
      var t = fdPick(), M = window.FD_COUNTRIES || {}, bad = function (x) { return x.c === t.c || x.also.indexOf(t.c) >= 0 || t.also.indexOf(x.c) >= 0 || x.id === t.id; };
      var cand = fdAll().filter(function (x) { return !bad(x); }), opts = [t], cs = {}; cs[t.c] = 1; shuffle(cand);
      cand.sort(function (a, b) { return Math.abs(a.d - t.d) - Math.abs(b.d - t.d) + (Math.random() - 0.5) * 2.2; });
      cand.forEach(function (x) { if (opts.length < 5 && !cs[x.c]) { cs[x.c] = 1; opts.push(x); } });
      shuffle(opts); return { id: t.id, c: t.c, cn: M[t.c] ? M[t.c].n : "", d: t.d, opts: opts.map(fdCard), ok: opts.indexOf(t), t: { ar: t.ar, orig: t.orig, hist: t.hist, fact: t.fact, desc: t.desc, ing: t.ing, src: t.src, lic: t.lic, by: t.by, page: t.page } };
    }
    return { id: "x", ar: "؟", c: "SA", also: [], ing: [], desc: "", hist: "", fact: "", img: "", opts: [], ok: 0 };
  }
  function fdBucket(km) { for (var i = 0; i < FD_BUCKETS.length; i++) if (km <= FD_BUCKETS[i][0]) return FD_BUCKETS[i][1]; return 100; }
  /* موازنة: لو الجلسة فيها ألعاب غير السفرة تنضرب بـ٠٫١ × (جولات الألعاب العادية ÷ جولات السفرة) عشان مجموع اللعبة يوازي غيرها (مثل «وش سنة الصورة؟»)؛ لو سفرة بس تبقى من ١٠٠٠ */
  function fdF(k) { if (!(S.plan || []).some(function (g) { return !FD_LEN[g]; })) return 1; return 0.1 * Math.min(1, (baseN()) / (roundsOf(k) || 1)); }
  function fdCloseTxt(km) { return km < 500 ? "🔥 قريب جداً" : km < 1500 ? "♨️ قريب" : km < 3500 ? "🌤 متوسط" : km < 7000 ? "❄️ بعيد" : "🧊 بعيد جداً"; }
  /* تلميح لتخمينة غلط: اتجاه البوصلة + المسافة + درجة القرب + هل نفس المنطقة/القارة (بدون كشف الدولة) */
  function fdHint(code, target) {
    var M = window.FD_COUNTRIES, G = window.FD_GEO, a = M[code], b = M[target]; if (!a || !b) return null;
    var km = G.dist(a, b), dr = G.dir(G.bearing(a, b));
    return { c: code, n: a.n, km: km, b: Math.round(G.bearing(a, b)), dir: dr[0], ar: dr[1], near: fdCloseTxt(km), reg: a.reg === b.reg ? "🧭 نفس المنطقة" : a.cont === b.cont ? "🌍 نفس القارة" : "🌐 قارة ثانية" };
  }
  function fdOk(it, code) { return code === it.c || (it.also || []).indexOf(code) >= 0; }
  function fdGuess(p, m) {
    var M = window.FD_COUNTRIES || {}, code = String(m.v || ""), it = S.item; if (!M[code] || !it) return;
    var a = S.ans[p.id] || (S.ans[p.id] = { tries: [], done: false, ms: 0 }); if (a.done) { sendTo(p); return; }
    if (a.tries.some(function (x) { return x.c === code; })) { sendTo(p); return; }
    var ok = fdOk(it, code), h = ok ? { c: code, n: M[code].n, km: 0 } : fdHint(code, it.c); h.ok = ok; a.tries.push(h);
    if (ok || a.tries.length >= FD_MAXTRY) { a.done = true; a.ms = msFor(m); }
    S.part[p.id] = 1; (ok ? sfx.good : sfx.miss)(); save(); render(); sendTo(p);
    if (allIn()) soon(allIn, 900);
  }
  function fdView(k, it, p) {
    if (k === "fd1") {
      var a = S.ans[p.id] || { tries: [], done: false }, M = window.FD_COUNTRIES || {};
      return { img: it.img, ing: it.ing, desc: it.desc, tries: a.tries, done: a.done ? 1 : 0, left: FD_MAXTRY - a.tries.length, name: a.tries.length >= 2 || a.done ? it.ar : "", okc: a.done && a.tries.length && a.tries[a.tries.length - 1].ok ? it.c : "" };
    }
    var mine = S.ans[p.id] ? S.ans[p.id].i : null;
    return { c: it.c, cn: it.cn, opts: it.opts.map(function (o) { return { t: o.ar, img: o.img }; }), mine: mine };
  }
  function fdRunBefore(pid) { var n = 0; for (var r = S.ri - 1; r >= 0; r--) { var x = (S.fdRes || {})[S.gi + "." + r]; if (x && x.p[pid] && x.p[pid].ok) n++; else break; } return n; }
  function fdScore(k, it, res, T, setT) {
    var rec = {}, F = fdF(k), ok2 = function (p) { return S.ans[p.id] && S.ans[p.id].i === it.ok; };
    S.players.forEach(function (p) {
      var x = S.ans[p.id]; if (!x) return;
      if (k === "fd1") {
        if (!x.tries.length) return;
        var best = Math.min.apply(null, x.tries.map(function (t) { return t.km; })), last = x.tries[x.tries.length - 1], base = fdBucket(best), f = FD_TRY[Math.min(x.tries.length, FD_MAXTRY) - 1];
        var fsp = spd(k, x.ms); res.p[p.id] = Math.round(base * f * F * fsp); rec[p.id] = { ok: !!last.ok, pts: res.p[p.id], raw: Math.round(base * f), tries: x.tries.length, km: best, sp: Math.round(fsp * 100) }; if (last.ok) bestFast(p, x.ms);
      } else {
        var ok = ok2(p), run = ok ? fdRunBefore(p.id) + 1 : 0;
        var rawp = ok ? 900 + 50 * Math.min(2, run - 1) : 0, fsp2 = ok ? spd(k, x.ms) : 1; res.p[p.id] = Math.round(rawp * F * fsp2); rec[p.id] = { ok: ok, pts: res.p[p.id], raw: rawp, run: run, sp: Math.round(fsp2 * 100) }; if (ok) bestFast(p, x.ms);
      }
    });
    (S.fdRes = S.fdRes || {})[S.gi + "." + S.ri] = { k: k, p: rec };
    T.forEach(function (i) { setT(i, teamAvg(i, function (p) { return res.p[p.id] != null ? res.p[p.id] : null; })); });
  }
  function fdLine(k, it, p) {
    var rr = ((S.fdRes || {})[S.gi + "." + S.ri] || { p: {} }).p[p.id], x = S.ans[p.id];
    if (k === "fd1") { var base = it.ar + " — " + ((window.FD_COUNTRIES[it.c] || {}).n || ""); if (!x || !x.tries.length) return base + " · ما خمّنت"; return base + " · " + (rr && rr.ok ? "عرفتها بـ " + rr.tries + (rr.tries === 1 ? " محاولة 🎯" : " محاولات") : "أقرب تخمينة " + U.fmtNum(rr ? rr.km : 0) + " كم"); }
    return "الصح: " + (it.opts[it.ok] || {}).ar + (rr && rr.run > 1 ? " · 🔥 " + rr.run + " صح ورا بعض" : "");
  }
  /* إحصاءات الجلسة لشاشة النهاية: أفضل جغرافي / مطابخ / مقارنات + أطول سلسلة صح */
  function fdStats() {
    var st = {}, byName = function (pid) { var p = player(pid); return p ? p.name : null; };
    Object.keys(S.fdRes || {}).forEach(function (key) {
      var r = S.fdRes[key]; Object.keys(r.p).forEach(function (pid) { var n = byName(pid); if (!n) return; var s0 = st[n] || (st[n] = { geo: 0, geoN: 0, cu: 0, ok: 0, bad: 0, run: 0 }), x = r.p[pid];
        if (r.k === "fd1") { s0.geo += x.pts; s0.geoN++; } else { if (x.ok) s0.cu++; if (x.run > s0.run) s0.run = x.run; }
        if (x.ok) s0.ok++; else s0.bad++; });
    });
    var top = function (f) { var b = null; Object.keys(st).forEach(function (n) { var v = f(st[n]); if (v > 0 && (!b || v > b.v)) b = { n: n, v: v }; }); return b; };
    return { all: st, geo: top(function (s0) { return s0.geoN ? s0.geo / s0.geoN : 0; }), cu: top(function (s0) { return s0.cu; }), run: top(function (s0) { return s0.run >= 2 ? s0.run : 0; }), n: Object.keys(S.fdRes || {}).length };
  }
  var FD_BEST_KEY = "jw_fd_best_v1";
  function fdBest(add) {
    var L = Store.get(FD_BEST_KEY, []); if (!Array.isArray(L)) L = [];
    if (add) { L.push(add); L.sort(function (a, b) { return b.pts - a.pts; }); L = L.slice(0, 5); Store.set(FD_BEST_KEY, L); }
    return L;
  }
  /* ---------- ↕️ فوق ولا تحت؟ (1.73): الجولة = ٤ مقارنات + «قرّبها»، وكل سؤال من موضوع مختلف (1.93)؛ المحرّك js/jw-hl.js والأرقام js/jw-hl-data.js ----------
   * S.item = {uid, st: [{t: cmp/close, m, cn: الفئة, mt: القياس, lvl, a, b, dir, q}]} · S.qa[مرحلة][لاعب] = {v: 1/-1, sure} أو {x} · S.hlFrom[لاعب] = أول مرحلة دخلها
   * الرقم المخفي والاتجاه والصعوبة والسؤال الجاي ما يطلعون من هالجهاز إلا بعد ما ينقفل السؤال (hlEnd) */
  var HL = window.JW_HL, HL_SEEN = "jw_hl_seen_v1", HL_REP = "jw_hl_rep_v1", HL_T = { cmp: 12, close: 25, fcmp: 4, fclose: 6 }, HL_SURE = 3, HL_GRACE = 500;
  function hlKey() { return S.item ? S.item.uid + "." + S.stage : ""; }
  function hlIn(id) { return !!S.hlFrom && S.hlFrom[id] <= S.stage; } // اللي دخل وسط السؤال يبدأ من اللي بعده
  function hlSetup() {
    var D = window.HL_DATA; if (!HL || !D) return null;
    var st = S.settings, L = playable("hl"), u = S.hlU || (S.hlU = { id: {}, m: {}, c: {} }), seen = Store.get(HL_SEEN, null), r = null;
    if (!seen || typeof seen !== "object" || Array.isArray(seen)) seen = {};
    var lv = (KH ? [0, 1, 2].slice(0, st.hlClose ? 2 : 3) : [0, 0, 1, 2, 2].slice(0, st.hlClose ? 4 : 5)).map(function (z) { return st.lvl || Math.min(3, 1 + S.ri + z); }); // «تدريجي»: الجولة نفسها تصعب
    [[st.hlCats, u.id], [[], u.id], [[], {}]].some(function (t) { return (r = HL.build({ items: L, m: D.m, cats: t[0], used: t[1], seen: seen, lvls: lv, close: st.hlClose ? 1 : 0, pastM: u.m, pastC: u.c })); }); // فئات قليلة وخلصت؟ من كل الفئات
    if (!r) return null;
    return { uid: rnd(1e9).toString(36), st: r.st.map(function (s) {
      var mt = D.m[s.m], ct = D.cats.filter(function (c) { return c[0] === s.c; })[0] || ["", "", ""], slim = function (x) { u.id[x.id] = 1; return { id: x.id, n: x.n, e: x.e || ct[2], v: x.v, d: x.d, s: x.s, sn: x.sn }; };
      u.m[s.m] = (u.m[s.m] || 0) + 1; u.c[s.c] = (u.c[s.c] || 0) + 1;
      var b = slim(s.b), a = s.a ? slim(s.a) : null, q = (a ? mt.q : mt.p).split("{b}").join(b.n).split("{a}").join(a ? a.n : ""); return { t: s.t, m: s.m, cn: ct[2] + " " + ct[1], mt: { n: mt.n, h: mt.h, l: mt.l, u: mt.u, y: mt.y ? 1 : 0, fx: mt.y || mt.fx ? 1 : 0 }, lvl: s.lvl, a: a, b: b, dir: s.dir || 0, q: q }; }) };
  }
  function hlStart() {
    var s = S.item.st[S.stage], seen = Store.get(HL_SEEN, null), n = 0; S.flash = null; S.t0 = Date.now(); setTimer(Math.round(HL_T[s.t] * pace()));
    S.players.forEach(function (p) { if (S.hlFrom[p.id] == null) S.hlFrom[p.id] = S.stage; });
    if (!seen || typeof seen !== "object" || Array.isArray(seen)) seen = {}; Object.keys(seen).forEach(function (k) { n = Math.max(n, +seen[k] || 0); });
    if (s.a) seen[s.a.id] = n + 1; seen[s.b.id] = n + 1; Store.set(HL_SEEN, seen);
  }
  function hlPrev(id) { var o = { run: 0, tot: 0 }, r; for (var i = 0; i < S.ri; i++) { r = (S.hlRes || {})[S.gi + "." + i]; r = r && r.p[id]; o.run = r ? r.run : 0; if (r) o.tot = r.total; } return o; }
  function hlSureLeft(id) { var n = 0; for (var i = 0; i < S.ri; i++) { var r = (S.hlRes || {})[S.gi + "." + i]; if (r && r.p[id]) n += r.p[id].sure; } S.qa.forEach(function (q) { if (q[id] && q[id].sure) n++; }); return Math.max(0, HL_SURE - n); }
  function hlCount() { var on = S.players.filter(function (p) { return hlIn(p.id) && (p.online || S.qa[S.stage][p.id]); }); return [on.filter(function (p) { return S.qa[S.stage][p.id]; }).length, on.length]; }
  /* نتيجة كل لاعب لين المرحلة upto (تنحسب من الصفر كل مرة: ما فيه جمع مرتين) */
  function hlTally(upto) {
    var st = S.item.st, cr = {}, out = {};
    st.forEach(function (s, i) { if (s.t !== "close" || i > upto) return; var q = S.qa[i], v = {}; Object.keys(q).forEach(function (id) { v[id] = q[id].x; }); cr = HL.closeRank(v, s.b.v, S.players.filter(function (p) { return p.online || q[p.id]; }).length); });
    S.players.forEach(function (p) { var f = S.hlFrom[p.id]; if (!(f <= upto)) return; var pr = hlPrev(p.id), t = HL.tally(st.slice(f), S.qa.slice(f).map(function (q) { return q[p.id]; }), pr.run, cr[p.id], upto - f, pr.tot); t.from = f; out[p.id] = t; });
    return out;
  }
  function hlEnd() {
    var s = S.item.st[S.stage], T = hlTally(S.stage), P = {}, n = 0;
    Object.keys(T).forEach(function (id) { var r = T[id].st[S.stage - T[id].from]; r.tot = T[id].total; P[id] = r; if (r.pts > 0) n++; });
    S.flash = { hl: 1, at: Date.now(), p: P }; setTimer(HL_T["f" + s.t]); sfx[n ? "good" : "bad"](); save(); render(); broadcast();
  }
  function hlAns(p, m) {
    var s = S.item.st[S.stage], q = S.qa[S.stage], a = q[p.id];
    if (m.q !== hlKey() || !hlIn(p.id)) { sendTo(p); return; } // جواب لسؤال راح، أو دخل وسط السؤال
    if (s.t === "close") { if (typeof m.x !== "number" || !(m.x >= 0 && m.x <= 1e15)) { sendTo(p); return; } q[p.id] = { x: m.x }; }
    else { if (m.v !== 1 && m.v !== -1) { sendTo(p); return; } if (a) a.v = m.v; else q[p.id] = { v: m.v, sure: m.sure && S.settings.hlSure && hlSureLeft(p.id) > 0 ? 1 : 0 }; } // يغيّر اتجاهه لين ينتهي الوقت، و«واثق» تنحسم مع أول ضغطة
    S.part[p.id] = 1; if (!a) sfx.pop(); save(); render(); sendTo(p); hlPush(); hlDone();
  }
  var hlPT = null; // عدّاد «جاوب ٥ من ٧» يوصل الجوالات كل نص ثانية بالكثير
  function hlPush() { if (hlPT) return; hlPT = setTimeout(function () { hlPT = null; if (cur() === "hl" && S.phase === "play") broadcast(); }, 500); }
  function hlDone() { var ky = hlKey(), ok = function () { return S.phase === "play" && cur() === "hl" && !!S.item && !S.flash && hlKey() === ky && allIn(); }; if (ok()) soon(ok, 900); }
  function hlScore(res, T, setT) {
    var it = S.item, R = it && it.st ? hlTally(it.st.length - 1) : {};
    S.players.forEach(function (p) { if (R[p.id] && (p.online || S.qa.some(function (q) { return q[p.id]; }))) res.p[p.id] = R[p.id].add; });
    (S.hlRes = S.hlRes || {})[S.gi + "." + S.ri] = { p: R, st: ((it && it.st) || []).map(function (s, i) { var q = S.qa[i], ks = Object.keys(q); return { t: s.t, q: s.q, n: ks.length, ok: s.t === "cmp" ? ks.filter(function (id) { return q[id].v === s.dir; }).length : 0 }; }) };
    T.forEach(function (i) { setT(i, teamAvg(i, function (p) { return res.p[p.id] != null ? res.p[p.id] : null; })); });
  }
  function hlView(p) {
    var it = S.item, s = it.st[S.stage], mt = s.mt, fl = S.flash, a = S.qa[S.stage][p.id], r = fl && fl.p[p.id];
    var v = { k: hlKey(), i: S.stage, n: it.st.length, t: s.t, c: s.cn, mn: mt.n, q: s.q, u: mt.u, y: mt.y, fx: mt.fx, b: { n: s.b.n, e: s.b.e }, wait: hlIn(p.id) ? 0 : 1 };
    if (s.t === "cmp") { v.a = { n: s.a.n, e: s.a.e, x: HL.fmt(s.a.v, mt) }; v.h = mt.h; v.l = mt.l; v.mine = a ? a.v : 0; v.sure = a ? a.sure : 0; v.sl = S.settings.hlSure ? hlSureLeft(p.id) : -1; }
    else v.mine = a ? a.x : null;
    if (fl) v.f = { v: s.b.v, d: s.b.d, dir: s.dir, me: r ? { ok: r.ok, pts: r.pts, add: r.add, run: r.run, rk: r.rk, tot: r.tot } : null };
    return v;
  }
  function hlLine(p) {
    var r = ((S.hlRes || {})[S.gi + "." + S.ri] || { p: {} }).p[p.id]; if (!r) return "تدخل من السؤال الجاي 👋";
    var c = r.st.filter(function (x) { return x.rk; })[0]; return "جاوبت صح " + r.ok + " من " + r.n + (r.run >= 3 ? " · 🔥 سلسلة " + r.run : "") + (c && c.pts ? " · 🎯 قرّبها +" + c.pts : "");
  }
  function hlTitles() { return HL && S.hlRes ? HL.titles(Object.keys(S.hlRes).map(function (k) { return S.hlRes[k]; }), function (id) { var p = player(id); return p ? p.name : ""; }) : []; }
  /* «الرقم غلط؟»: البلاغ يوصل لوحة المحتوى بهالجهاز */
  function hlReps() { var L = Store.get(HL_REP, []); return Array.isArray(L) ? L.filter(function (x) { return x && typeof x.id === "string"; }) : []; }
  function hlReport(id, by) {
    var L = hlReps(), x = bank("hl").filter(function (y) { return y.id === id; })[0]; if (!x) return false; by = String(by || "التلفزيون").slice(0, 16);
    if (!L.some(function (y) { return y.id === id && y.by === by; })) { L.push({ id: id, by: by, v: x.v, at: Date.now() }); Store.set(HL_REP, L.slice(-60)); } toast("🚩 وصل البلاغ عن «" + x.n + "» — تلقونه بلوحة المحتوى"); return true;
  }
  function hlRepDone(id) { Store.set(HL_REP, hlReps().filter(function (x) { return x.id !== id; })); }
  /* ---------- 🗺️ وين هذي؟ (1.86): الجولة = ٥ أسئلة منوّعة (1.93)، بدون تلميحات؛ المحرّك js/jw-mp.js والأسماء js/jw-mp-data.js (بهالجهاز بس) ----------
   * S.item = {uid, len, n0, st: [سؤال من المحرّك + o: {لاعب: ترتيب خياراته}]} · S.qa[مرحلة][لاعب] = {k, t} · S.mg = {gi, r: [جولات اللعبة], from: {لاعب: أول سؤال له}} لأن السلسلة تكمل بين الجولات
   * mgView هي المكان الوحيد اللي يطلع منه شي للجوال: الجواب والاسم والخريطة الواسعة بعد الكشف بس */
  var MG = window.JW_MP, MAPS = window.MP_MAP, mpEng = null, MG_N = 5, MG_LEN = 16, MG_REV = 6, MG_LOAD = 10, MG_SEEN = "jw_mp_seen_v1";
  function mgKey() { return S.item ? S.item.uid + "." + S.stage : ""; }
  function mgAt() { return S.item ? S.item.n0 + S.stage : 0; }
  function mgIn(id) { return !!S.mg && S.mg.from[id] <= mgAt(); }
  function mgMap(q) { return q.kd === "cap" ? [q.x.cap.m, 1] : [q.x.id, 0]; }
  function mgN() { return KH ? 3 : MG_N; }
  function mgTotal() { return roundsOf("mp") * mgN(); }
  function mgSeen() { var s = Store.get(MG_SEEN, null); return s && typeof s === "object" && !Array.isArray(s) ? s : {}; }
  function mgSetup() {
    if (!mpEng) return null; var st = S.settings, g = S.mg && S.mg.gi === S.gi ? S.mg : (S.mg = { gi: S.gi, r: [], from: {} }), L = level(), lv = [], used = S.mgU || (S.mgU = {}), qs; g.r.length = Math.min(g.r.length, S.ri);
    var N = mgN(); for (var i = 0; i < N; i++) lv.push(L > 2 || i >= N - L ? 3 : 2); var n0 = g.r.length ? g.r[g.r.length - 1].n0 + g.r[g.r.length - 1].st.length : 0;
    Object.keys(g.from).forEach(function (p) { if (g.from[p] > n0) delete g.from[p]; });
    [used, {}].some(function (u) { qs = mpEng.build({ n: N, cats: st.mpCats, lvls: lv, seen: mgSeen(), used: u, rot: st.mpRot }); return qs.length === N; }); if (!qs.length) return null; // فئة صغيرة وخلصت؟ تنعاد
    var slim = function (c) { return { id: c.id, t: c.t, n: c.n }; };
    return { uid: rnd(1e9).toString(36), len: Math.round(MG_LEN * pace()) * 1000, n0: n0, st: qs.map(function (q) { used[q.x.id] = 1; var x = slim(q.x); x.f = q.x.f; x.nb = q.x.nb; if (q.kd === "cap") x.cap = { m: q.x.cap.m };
      return { x: x, kd: q.kd, ch: q.ch.map(slim), c: q.c, lvl: q.lvl, rot: q.rot, o: {} }; }) };
  }
  function mgLoad() { // خريطة السؤال والجاية. التلفزيون لازم يكون جاهز قبل ما يبدأ الوقت
    if (!S.item || !S.item.st) return; [S.item.st[S.stage], S.item.st[S.stage + 1]].forEach(function (q) { if (!q) return; var m = mgMap(q); if (!MAPS.ready(m[0])) MAPS.load(m[0], m[1], function (id, ok) { if (!ok || cur() !== "mp" || !S.item) return; var c = S.item.st[S.stage]; if (c && mgMap(c)[0] === id && S.phase === "play") { if (S.mgW && !S.paused) mgBegin(); else render(); } }); });
  }
  function mgStart() {
    var q = S.item.st[S.stage]; S.flash = null; S.players.forEach(function (p) { if (S.mg.from[p.id] == null) S.mg.from[p.id] = mgAt(); });
    S.mgW = 1; setTimer(MG_LOAD); mgLoad(); if (S.mgW && MAPS.ready(mgMap(q)[0])) mgBegin();
  }
  function mgBegin() { var q = S.item.st[S.stage], seen = mgSeen(), n = 0; S.mgW = 0; S.t0 = Date.now(); setTimer(S.item.len / 1000); Object.keys(seen).forEach(function (k) { n = Math.max(n, +seen[k] || 0); }); seen[q.x.id] = n + 1; Store.set(MG_SEEN, seen); save(); render(); broadcast(); }
  function mgCount() { if (!S.item) return [0, 0]; var a = S.qa[S.stage], on = S.players.filter(function (p) { return mgIn(p.id) && (p.online || a[p.id]); }); return [on.filter(function (p) { return a[p.id]; }).length, on.length]; }
  /* من الصفر كل مرة: كل أسئلة اللعبة لين المرحلة upto */
  function mgFlat(upto) { var qs = [], log = []; S.mg.r.forEach(function (r) { qs = qs.concat(r.st); log = log.concat(r.qa); }); return [qs.concat(S.item.st.slice(0, upto + 1)), log.concat(S.qa.slice(0, upto + 1))]; }
  function mgTally(upto) { var f = mgFlat(upto), out = {}; S.players.forEach(function (p) { if (S.mg.from[p.id] < f[0].length) out[p.id] = MG.tally(f[0], f[1], p.id, { len: S.item.len, from: S.mg.from[p.id], n: mgTotal() }); }); return out; }
  function mgEnd() {
    var q = S.item.st[S.stage], T = mgTally(S.stage), P = {}, n = 0, who = [[], [], [], []], a = S.qa[S.stage];
    Object.keys(T).forEach(function (id) { var r = T[id].st[mgAt()]; if (!r) return; P[id] = { ok: r.ok, pts: r.pts, bn: r.bn, run: r.run, near: a[id] && !r.ok && MG.near(q, a[id].k) ? 1 : 0 }; if (r.ok) n++; if (r.k >= 0) who[r.k].push(id); });
    S.flash = { mp: 1, at: Date.now(), p: P, who: who }; MAPS.wide(q.x.id, render); setTimer(MG_REV); sfx[n ? "good" : "bad"](); save(); render(); broadcast();
  }
  function mgNext() { // بعد الكشف، أو الخريطة ما تحمّلت أبد: السؤال ما ينحسب
    if (S.mgW && !S.flash) { S.item.st[S.stage].off = 1; toast("الخريطة ما تحمّلت، وهالسؤال ما ينحسب"); } else if (!S.flash) { mgEnd(); return; }
    S.flash = null; S.mgW = 0; if (S.stage + 1 < S.item.st.length) { S.stage++; mgStart(); sfx.stage(); save(); render(); broadcast(); } else go("reveal");
  }
  function mgAns(p, m) {
    var a = S.qa[S.stage], k = m.k; if (m.q !== mgKey() || S.mgW || !mgIn(p.id) || a[p.id] || !(k === 0 || k === 1 || k === 2 || k === 3)) { sendTo(p); return; }
    a[p.id] = { k: k, t: Math.max(0, Date.now() - S.t0) }; S.part[p.id] = 1; sfx.pop(); save(); render(); sendTo(p); mgPush(); mgDone();
  }
  var mgPT = null;
  function mgPush() { if (mgPT) return; mgPT = setTimeout(function () { mgPT = null; if (cur() === "mp" && S.phase === "play") broadcast(); }, 500); }
  function mgDone() { var ky = mgKey(), ok = function () { return S.phase === "play" && cur() === "mp" && !!S.item && !S.flash && !S.mgW && mgKey() === ky && allIn(); }; if (ok()) soon(ok, 900); }
  function mgScore(res, T, setT) {
    var it = S.item; if (it) { S.mg.r.length = Math.min(S.mg.r.length, S.ri); var last = it.st.length - 1, R = mgTally(last), P = {}, n0 = it.n0;
      Object.keys(R).forEach(function (id) { var x = R[id].st.slice(n0), add = x.reduce(function (a, r) { return a + (r ? r.pts : 0); }, 0); if (!x.some(Boolean)) return; P[id] = { add: add, ok: x.filter(function (r) { return r && r.ok; }).length, n: x.filter(Boolean).length, run: R[id].run, m: x.map(function (r) { return !r ? "·" : r.ok ? "✓" : "✗"; }) }; if ((player(id) || {}).online || S.qa.some(function (q) { return q[id]; })) res.p[id] = add; });
      (S.mgRes = S.mgRes || {})[S.gi + "." + S.ri] = { p: P, st: it.st.map(function (q, i) { var a = S.qa[i], ks = Object.keys(a); return { n: q.x.n, f: q.x.f, off: q.off ? 1 : 0, of: ks.length, ok: ks.filter(function (id) { return a[id].k === q.c; }).length }; }) };
      S.mg.r.push({ n0: n0, st: it.st.map(function (q) { return { x: { id: q.x.id, t: q.x.t, n: q.x.n }, c: q.c, off: q.off }; }), qa: S.qa }); }
    T.forEach(function (i) { setT(i, teamAvg(i, function (p) { return res.p[p.id] != null ? res.p[p.id] : null; })); });
  }
  function mgOrd(q, p) { if (!p) return [0, 1, 2, 3]; return q.o[p.id] || (q.o[p.id] = MG.order()); } // كل جوال بترتيب خاص فيه
  function mgView(p) { // p فاضي = التلفزيون
    if (!S.item || !S.item.st) return null; var q = S.item.st[S.stage], m = mgMap(q), fl = S.flash, a = p && S.qa[S.stage][p.id];
    var v = { k: mgKey(), i: mgAt(), n: mgTotal(), map: m[0], mc: m[1], dbl: mgAt() === mgTotal() - 1 ? 1 : 0, wait: S.mgW ? 1 : 0 }; if (p) v.late = mgIn(p.id) ? 0 : 1; if (S.mgW) return v;
    v.q = MG.ask(q, mgOrd(q, p)); if (p) v.mine = a ? a.k : null; else v.cnt = mgCount();
    if (fl && fl.mp) { v.r = { c: q.c, n: q.x.n, f: q.x.f, m: q.x.id, me: p ? fl.p[p.id] || null : null }; if (!p) v.r.who = fl.who; }
    return v;
  }
  function mgPre() { var q = S.item && S.item.st && S.item.st[S.phase === "ready" ? 0 : S.stage + 1]; return q ? mgMap(q) : null; }
  function mgLine(p) { var r = ((S.mgRes || {})[S.gi + "." + S.ri] || { p: {} }).p[p.id]; return r ? "جاوبت صح " + r.ok + " من " + r.n + (r.run >= 3 ? " · 🔥 سلسلة " + r.run : "") : "تدخل من السؤال الجاي 👋"; }
  function mgTitles() {
    if (!S.mg || !S.mg.r.length) return []; var qs = [], log = [], out = []; S.mg.r.forEach(function (r) { qs = qs.concat(r.st); log = log.concat(r.qa); });
    var L = S.players.filter(function (p) { return S.mg.from[p.id] < qs.length; }).map(function (p) { return MG.tally(qs, log, p.id, { len: MG_LEN * 2000, from: S.mg.from[p.id], n: qs.length }); }), t = MG.titles(L, qs), nm = function (x) { return x.ids.length > 2 ? "" : x.ids.map(function (id) { return (player(id) || {}).name; }).join(" و"); };
    if (t.traveler && nm(t.traveler)) out.push(["🧭", "الرحّالة", nm(t.traveler), "أدق واحد بالخرائط"]); if (t.local && nm(t.local)) out.push(["🏜️", "ولد الديرة", nm(t.local), "أدق واحد بخرائط السعودية"]); return out;
  }
  /* ---------- إجابات الجوالات ---------- */
  function msFor(m) { var host = Date.now() - (S.t0 || Date.now()), ph = +m.ms; if (!(ph >= 0)) ph = host; return Math.round(Math.min(host, Math.max(ph, host - 2500))); }
  function answer(p, m) {
    if (S.phase !== "play" || S.flash) return;
    var k = cur(), g = GM[k]; if (!g || !S.item) return;
    if (g.mode === "lead") {
      if (!isLead(p)) { suggest(p, m.v); return; }
      var key = "t" + p.team; if (S.ans[key]) { sendTo(p); return; }
      var v = cleanVal(k, m.v); if (v == null) { sendTo(p); return; }
      S.ans[key] = { v: v, by: p.id, ms: msFor(m), stage: S.stage };
      sfx.pop(); save(); render(); broadcastTeam(p.team);
    } else if (k === "quick" || k === "desc") {
      if (S.look) return; var a = S.qa[S.stage]; if (a[p.id]) return;
      var i = +m.v, stg = S.item.st[S.stage]; if (!stg || !(i >= 0 && i < (k === "quick" ? stg.cells.length : stg.o.length))) return;
      a[p.id] = { i: i, ms: msFor(m), ok: i === stg.ok }; S.part[p.id] = 1;
      (k === "desc" || i === stg.ok ? sfx.pop : sfx.miss)(); save(); render(); sendTo(p);
    } else if (k === "order") {
      if (S.hide || S.ans[p.id]) return; var sh0 = S.item.sh, vv = m.v;
      if (!Array.isArray(vv) || vv.length !== sh0.length) return;
      var seen0 = {}, o0 = []; for (var q0 = 0; q0 < vv.length; q0++) { var d0 = +vv[q0]; if (!(d0 >= 0 && d0 < sh0.length) || seen0[d0]) return; seen0[d0] = 1; o0.push(sh0[d0]); }
      S.ans[p.id] = { o: o0, d: vv.map(Number), ms: msFor(m) }; S.part[p.id] = 1; sfx.pop(); save(); render(); sendTo(p);
    } else if (k === "hl") { hlAns(p, m); return;
    } else if (k === "mp") { mgAns(p, m); return;
    } else if (k === "wh") { whGuess(p, m);
    } else if (k === "fd1") { fdGuess(p, m);
    } else if (k === "fd2") {
      if (S.ans[p.id]) return; var fj = +m.v; if (!(fj >= 0 && fj < S.item.opts.length)) return;
      S.ans[p.id] = { i: fj, ms: msFor(m) }; S.part[p.id] = 1; sfx.pop(); save(); render(); sendTo(p);
    } else if (k === "quiz") {
      if (S.ans[p.id]) return; var j = +m.v; if (!(j >= 0 && j < 4)) return;
      S.ans[p.id] = { i: j, ms: msFor(m) }; S.part[p.id] = 1; sfx.pop(); save(); render(); sendTo(p);
    } else return;
    if (allIn()) soon(allIn, 900);
  }
  function cleanVal(k, v) {
    if (k === "price" || k === "num") { var n = U.parseNum(v); if (!isFinite(n)) return null; if (k === "price" && n <= 0) return null; return Math.round(n * 100) / 100; }
    if (k === "snap") { var s = String(v || "").replace(/\s+/g, " ").trim().slice(0, 40); return s || null; }
    if (k === "pin") { if (!v || typeof v !== "object") return null; var la = +v.lat, lo = +v.lon; if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) return null; return { lat: Math.round(la * 1000) / 1000, lon: Math.round(lo * 1000) / 1000 }; }
    return null;
  }
  function suggest(p, v) {
    if (S.phase !== "play") return; var k = cur(); if (!GM[k] || GM[k].mode !== "lead" || isLead(p)) return;
    var c = cleanVal(k, v); if (c == null) return;
    var key = "t" + p.team; S.sug[key] = (S.sug[key] || []).filter(function (x) { return x.by !== p.id; }).concat([{ by: p.id, n: p.name, v: c }]).slice(-8);
    sfx.sug(); save(); render(); broadcastTeam(p.team);
  }
  function allIn() {
    var k = cur(), g = GM[k]; if (!g) return false;
    if (g.mode === "lead") return liveTeams().every(function (i) { return S.ans["t" + i] || !onlineIn(i).length; });
    if (k === "year") return yrAllIn();
    var on = S.players.filter(playOn); if (!on.length) return false;
    if (k === "fd1") return on.every(function (p) { return S.ans[p.id] && S.ans[p.id].done; });
    if (k === "order" && S.hide) return false;
    if (k === "hl") { on = on.filter(function (p) { return hlIn(p.id); }); return on.length > 0 && on.every(function (p) { return S.qa[S.stage][p.id]; }); }
    if (k === "mp") { on = on.filter(function (p) { return mgIn(p.id); }); return on.length > 0 && on.every(function (p) { return S.qa[S.stage][p.id]; }); }
    if (k === "quick" || k === "desc") { if (S.look) return false; var a = S.qa[S.stage]; return on.every(function (p) { return a[p.id]; }); }
    return on.every(function (p) { return S.ans[p.id]; });
  }
  function snapAllIn() { return cur() === "snap" && allIn(); }

  /* ---------- تحدّي الرسم (1.13): «ارسم وخلّهم يخمّنون» بدل التقييم بالنجوم ----------
   * فرق: كل فريق رسّامه وكلمة غير، وفريقه يخمّن (مصلحة وحدة — ما أحد يقيّم خصمه) · فريق بلاعب واحد: رسمته مفتوحة للفرق الثانية
   * كل واحد لحاله: رسّام واحد بالدور والباقي يخمّنون، والرسّام ياخذ على قد اللي عرفوها */
  function autoDrawers() {
    S.drawers = {}; S.lastDrawer = S.lastDrawer || {};
    if (solo()) {
      var all = S.players.filter(function (p) { return p.online; }); if (!all.length) all = S.players.slice();
      all.sort(function (a, b) { return a.team - b.team; });
      var pi = all.map(function (p) { return p.id; }).indexOf(S.lastDrawer.solo), q = all[(pi + 1) % all.length];
      if (q) { S.drawers[q.team] = q.id; S.lastDrawer.solo = q.id; }
      return;
    }
    S.drawCnt = S.drawCnt || {};
    var lt = liveTeams().slice().sort(function (a, b) { return (S.drawCnt[a] || 0) - (S.drawCnt[b] || 0) || a - b; }).slice(0, DRAW_MAX).sort(function (a, b) { return a - b; }); // (1.21) أقصى ٣ — اللي رسموا أقل أول
    lt.forEach(function (i) {
      S.drawCnt[i] = (S.drawCnt[i] || 0) + 1;
      var ms = members(i).filter(function (p) { return p.online; }); if (!ms.length) ms = members(i);
      var prev = S.lastDrawer[i], idx = ms.map(function (p) { return p.id; }).indexOf(prev);
      var p = ms[(idx + 1) % ms.length]; if (p) { S.drawers[i] = p.id; S.lastDrawer[i] = p.id; }
    });
  }
  function chooseDrawer(p, id) {
    return; // (1.27) الرسّام تلقائي — القائد ما يختار
    if (solo() || cur() !== "draw" || (S.phase !== "intro" && S.phase !== "ready") || !isLead(p)) return;
    var d = player(id); if (!d || d.team !== p.team || !(p.team in (S.drawers || {}))) return;
    S.drawers[p.team] = d.id; S.lastDrawer[p.team] = d.id; save(); render(); broadcastTeam(p.team);
  }
  function drawerOf(p) { var d = S.drawers || {}, b = (S.item && S.item.boards) || {}; for (var i in b) if (d[i] === p.id) return +i; return -1; }
  function canGuess(p, bi) { bi = +bi; if (!p || !S.drawers || p.id === S.drawers[bi]) return false; if (solo()) return true; if (!S.item.boards[p.team]) return true; return S.open && S.open[bi] ? p.team !== bi : p.team === bi; } // فريق يرتاح من الرسم: يخمّن رسمات الفرق الثانية (+15 لو سبقهم)
  function boardDone(p, bi) { return solo() ? S.got[p.id] != null : !!S.solved[bi]; }
  /* الرسمة اللي يشوفها اللاعب بجواله: لوحة فريقه أول، وإلا أول لوحة مفتوحة له */
  function boardFor(p) { var b = (S.item && S.item.boards) || {}, ks = Object.keys(b).filter(function (i) { return canGuess(p, i); }); ks.sort(function (x, y) { return (+y === p.team) - (+x === p.team); }); return ks.length ? +ks[0] : -1; }
  function strokes(p, m) {
    if (S.phase !== "play" || cur() !== "draw" || !S.drawers || S.drawers[p.team] !== p.id) return;
    var lim = S.item && S.item.tw && S.item.tw.strokes, st = Array.isArray(m.s) ? m.s : [], out = [], pts = 0;
    for (var i = 0; i < st.length && (!lim || out.length < lim); i++) {
      if (!Array.isArray(st[i])) continue;
      var s = st[i].slice(0, 1200).map(function (n) { return Math.max(0, Math.min(1000, Math.round(+n) || 0)); });
      if (s.length % 2) s.pop(); pts += s.length; if (pts > 6000) break; if (s.length >= 2) out.push(s);
    }
    S.draw[p.team] = { s: out };
    save(); render(); pushDraw();
  }
  var pushT = null; // الرسمة توصل لجوالات اللي يخمّنون كل ١٫٢ ث بالكثير (التلفزيون يرسم على طول)
  function pushDraw() { if (pushT) return; pushT = setTimeout(function () { pushT = null; if (S.phase === "play" && cur() === "draw") S.players.forEach(function (q) { if (q.online && drawerOf(q) < 0) sendTo(q); }); }, 1200); }
  function nearly(tx, b) { var a = U.normSp(tx).replace(/ /g, ""), w = U.normSp(b.w).replace(/ /g, ""); return w.length >= 4 && (U.lev(a, w) <= 2 || (a.length >= 3 && w.indexOf(a) >= 0)); }
  var gcool = {};
  function guess(p, v) {
    if (S.phase !== "play" || cur() !== "draw" || !S.item || !S.item.boards) return;
    var tx = String(v || "").replace(/\s+/g, " ").trim().slice(0, 30); if (!tx) return;
    var now = Date.now(); if (now - (gcool[p.id] || 0) < 900) { sendTo(p); return; } gcool[p.id] = now;
    var tg = Object.keys(S.item.boards).filter(function (i) { return canGuess(p, i) && !boardDone(p, i); }).sort(function (x, y) { return (+y === p.team) - (+x === p.team); });
    if (!tg.length) { sendTo(p); return; }
    var ms = Math.min(now - (S.t0 || now), drawDur() * 1000), hit = -1, hot = false;
    tg.some(function (i) { var b = S.item.boards[i]; if (U.same(tx, [b.w].concat(b.alts || []))) { hit = +i; return true; } if (nearly(tx, b)) hot = true; return false; });
    if (hit >= 0) {
      if (solo()) S.got[p.id] = ms; else S.solved[hit] = { by: p.id, ms: ms, help: p.team !== hit ? p.team : null };
      S.lastG[p.id] = { v: tx, ok: 1 }; sfx.good();
    } else {
      var g0 = tg[0]; S.gl[g0] = (S.gl[g0] || []).concat([{ n: p.name, v: tx, hot: hot ? 1 : 0 }]).slice(-6);
      S.lastG[p.id] = { v: tx, ok: 0, hot: hot ? 1 : 0 }; sfx.miss();
    }
    save(); render(); broadcast();
    if (drawAllDone()) soon(function () { return cur() === "draw" && drawAllDone(); }, 1400);
  }
  function drawAllDone() {
    var b = S.item && S.item.boards; if (!b || !Object.keys(b).length) return false;
    return Object.keys(b).every(function (bi) {
      if (solo()) { var gs = S.players.filter(function (q) { return q.online && canGuess(q, bi); }); return gs.length > 0 && gs.every(function (q) { return S.got[q.id] != null; }); }
      return !!S.solved[bi] || !S.players.some(function (q) { return q.online && canGuess(q, bi); });
    });
  }
  function thin(st) { // نسخة أخف من الرسمة للجوالات
    var n = 0; (st || []).forEach(function (s) { n += s.length; }); if (n <= 1600) return st || [];
    var k = Math.ceil(n / 1600); return st.map(function (s) { var o = []; for (var i = 0; i + 1 < s.length; i += 2) if ((i / 2) % k === 0 || i + 2 >= s.length) o.push(s[i], s[i + 1]); return o; });
  }

  /* ---------- «وش سنة الصورة؟» (1.14): التلفزيون بس — كل خانة بدورها تختار السنة بالريموت ----------
   * S.yr = {n, order:[ids لكل جولة], spare:[احتياط], bad:[صور ما فتحت], lo, hi, mLeft, over, turns:[مفاتيح], turn, val}
   * المفتاح: رقم الفريق/اللاعب، أو "g" بوضع «الكل فريق واحد»؛ الإجابة S.ans["y"+مفتاح] = {v, ms} */
  var YR_SEEN = "jw_year_seen_v1";
  var YR_CURVE = [[0, 1000], [1, 963], [2, 927], [3, 891], [5, 818], [10, 640], [15, 400], [20, 200], [25, 80], [30, 40], [45, 15], [70, 0]]; // (1.29) ذيل أنعم: غلط ٣٦ سنة ما يصير صفر
  function yrPts(d) {
    d = Math.abs(d); if (!(d >= 0)) return 0;
    for (var i = 1; i < YR_CURVE.length; i++) { var a = YR_CURVE[i - 1], b = YR_CURVE[i]; if (d <= b[0]) return Math.round(a[1] + (b[1] - a[1]) * (d - a[0]) / (b[0] - a[0])); }
    return 0;
  }
  function yrLib() { var from = +S.settings.yrFrom || 0; return (window.JW_YEARS || []).filter(function (x) { return x && x.id && x.img && x.y >= from; }); }
  function yrRec(id) { var L = window.JW_YEARS || []; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function yrSeen() { try { var a = JSON.parse(localStorage.getItem(YR_SEEN) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function yrMarkSeen(id) { try { var a = yrSeen().filter(function (x) { return x !== id; }); a.push(id); localStorage.setItem(YR_SEEN, JSON.stringify(a.slice(-300))); } catch (e) {} }
  /* ترتيب ثابت للمباراة (يبقى بعد التحديث لأنه بـS): اللي ما انشافت أول، ونفرّق الفئات والعصور */
  function yrInit() {
    var L = yrLib(), seen = yrSeen(), si = {}; seen.forEach(function (id, i) { si[id] = i + 1; });
    var fresh = shuffle(L.filter(function (x) { return !si[x.id]; })), old = L.filter(function (x) { return si[x.id]; }).sort(function (a, b) { return si[a.id] - si[b.id]; });
    var pool = fresh.concat(old), out = [];
    while (pool.length) {
      var last = out[out.length - 1], pick = 0;
      for (var i = 0; i < Math.min(pool.length, fresh.length > out.length ? 8 : 4); i++) { var c = pool[i]; if (!last || (c.cat !== last.cat && Math.abs(c.y - last.y) >= 8)) { pick = i; break; } }
      out.push(pool.splice(pick, 1)[0]);
    }
    var ys = L.map(function (x) { return x.y; }), n = Math.min(KH ? khRq() : S.settings.yrN, out.length);
    S.yr = { n: n, order: out.slice(0, n).map(function (x) { return x.id; }), spare: out.slice(n).map(function (x) { return x.id; }), bad: [],
      lo: yrLo(ys), hi: yrHi(ys), // (1.20) الحدود مو أقدم/أحدث صورة بالضبط — كانت تحرق الجواب لو الصورة على الطرف
      mLeft: S.settings.yrMin * 60000, over: false, turns: [], turn: 0, val: 0 };
    S.yr.val = yrMid();
  }
  /* جلسة فيها ألعاب ثانية: نقاط الصورة ÷١٠ (لين ١٠٠ مثل باقي الألعاب) عشان ما تطغى على الجلسة؛ لحالها = لين ١٠٠٠ */
  /* (1.21) بالجلسة المختلطة كل الصور مع بعض = وزن جولات لعبة وحدة (كانت كل صورة = جولة كاملة فتاخذ ربع النقاط) */
  function yrF() { if (!(S.plan || []).some(function (k) { return k !== "year"; })) return 1; var n = (S.yr && S.yr.n) || (KH ? khRq() : S.settings.yrN) || 1; return 0.1 * Math.min(1, (baseN()) / n); }
  function yrLo(ys) { var m = ys.length ? Math.min.apply(null, ys) : 1900; return Math.floor(m / 10) * 10 - 10; }
  function yrHi(ys) { var m = ys.length ? Math.max.apply(null, ys) : 2025; return Math.max(m, new Date().getFullYear()); }
  function yrMid() { return Math.round((S.yr.lo + S.yr.hi) / 2); }
  function yrEnts() { if (S.grp) return ["g"]; if (S.tbRound) return leaders().map(function (t) { return t.i; }); return liveTeams(); }
  function yrSetup() {
    if (!S.yr) yrInit();
    var id = S.tbRound ? (S.yr.tbId || (S.yr.tbId = S.yr.spare.shift() || S.yr.order[0])) : S.yr.order[S.ri];
    var r = yrRec(id); S.item = r ? { id: r.id, yr: 1 } : null; S.yr.turns = []; S.yr.turn = 0; S.yr.val = yrMid();
  }
  function yrImgSrc() { var r = yrItem(); return r && r.img ? r.img : ""; } // (1.48) الصورة تطلع بجوال اللاعب كمان
  function yrItem() { return S.item && S.item.yr ? yrRec(S.item.id) : null; }
  function yrStartPlay() {
    var e = yrEnts(), off = e.length ? S.ri % e.length : 0;
    S.yr.turns = e.slice(off).concat(e.slice(0, off)); S.yr.turn = 0; S.yr.val = yrMid();
    if (S.item) yrMarkSeen(S.item.id);
    var m = S.settings.yrTimer;
    if (S.tbRound || m === "img") setTimer(S.settings.yrSec);
    else if (m === "match") { if (S.yr.mLeft <= 0) S.yr.mLeft = 1000; setTimer(S.yr.mLeft / 1000); }
    else S.timer = null;
    S.yr.skip = {}; S.yr.phEnd = yrPerTurn() && S.timer ? S.timer.endsAt : 0; // (1.54) وقت خاص لكل دور تلفزيون؛ الجوالات تتشارك المؤقت الأول بس
  }
  function yrPerTurn() { return !!S.yr && !S.grp && (S.tbRound || S.settings.yrTimer === "img"); }
  function yrLocked(e) { return !!S.yr && !!S.yr.phEnd && Date.now() > S.yr.phEnd + 400 && !yrTvEnt(e); }
  function yrLeavePlay() {
    if (S.settings.yrTimer === "match" && !S.tbRound && S.timer) { S.yr.mLeft = Math.max(0, Math.round(timeLeft())); if (S.yr.mLeft < 1000) S.yr.over = true; }
  }
  /* (1.45) مع بعض: كل خانة فيها جوال متصل تجاوب من الجوال بنفس الوقت؛ الخانات اللي بدون جوال (لاعبين التلفزيون) بس هي اللي بالدور على التلفزيون */
  function yrTvEnt(e) { return e === "g" || !members(+e).some(phoneOn); }
  function yrTurnKey() { if (!S.yr) return undefined; for (var i = 0; i < S.yr.turns.length; i++) { var e = S.yr.turns[i]; if (!S.ans["y" + e] && !(S.yr.skip && S.yr.skip[e]) && yrTvEnt(e)) return e; } return undefined; }
  function yrEntOf(p) { if (!S.yr || !p) return undefined; var e = S.grp ? "g" : p.team; return S.yr.turns.indexOf(e) >= 0 ? e : undefined; }
  function yrAllIn() { return !!S.yr && S.yr.turns.length > 0 && S.yr.turns.every(function (e) { return S.ans["y" + e] || (S.yr.skip && S.yr.skip[e]); }); }
  /* التأكيد: الدور الحالي بس، ومرة وحدة (ما تنعدّل بعد التأكيد)، والسنة لازم تكون داخل مدى المكتبة */
  function yrOk(v, e) {
    if (S.phase !== "play" || cur() !== "year" || S.paused || !S.yr) return false;
    if (e === undefined) e = yrTurnKey(); if (e == null || S.ans["y" + e] || yrLocked(e)) return false;
    v = Math.round(+v); if (!(v >= S.yr.lo && v <= S.yr.hi)) { toast("⚠️ اختاروا سنة بين " + S.yr.lo + " و" + S.yr.hi); return false; }
    S.ans["y" + e] = { v: v, ms: Date.now() - (S.t0 || Date.now()) };
    S.yr.turn++; S.yr.val = yrMid(); sfx.pop();
    if (yrAllIn()) { go("reveal"); return true; }
    if (yrPerTurn() && yrTvEnt(e) && yrTurnKey() != null) setTimer(S.settings.yrSec); // الدور اللي بعده يبدأ بوقته الكامل
    save(); render(); broadcast(); return true;
  }
  /* صورة ما فتحت: تتبدّل باحتياط وما تنحسب الجولة (الإجابات تتصفّر) — ولو خلص الاحتياط نختصر المباراة */
  function yrFail(id) {
    if (!S.yr || cur() !== "year" || !S.item || S.item.id !== id || ["ready", "play"].indexOf(S.phase) < 0) return;
    if (S.yr.bad.indexOf(id) < 0) S.yr.bad.push(id);
    var nx = S.yr.spare.shift();
    while (nx && S.yr.bad.indexOf(nx) >= 0) nx = S.yr.spare.shift();
    if (S.tbRound) S.yr.tbId = nx || null;
    else if (nx) S.yr.order[S.ri] = nx;
    if (!nx) { toast("⚠️ الصورة ما فتحت وما بقى احتياط — نكمل بدونها"); S.yr.order.splice(S.ri, 1); S.yr.n = S.yr.order.length; S.ri--; next(); return; }
    toast("🖼️ الصورة ما فتحت — جبنا صورة ثانية وهالجولة ما تنحسب");
    S.ans = {}; S.res = null; go("ready");
  }
  function yrSwap() { if (!S.yr || cur() !== "year") return; var nx = S.yr.spare.shift(); if (!nx) return; if (S.tbRound) S.yr.tbId = nx; else S.yr.order[S.ri] = nx; }

  /* ================= الحساب ================= */
  function teamAvg(i, ptsOf) {
    var ms = members(i), sum = 0, n = 0;
    ms.forEach(function (p) { var v = ptsOf(p); if (v != null) { sum += v; n++; } else if (S.part && S.part[p.id] && p.online) n++; });
    return n ? Math.round(sum / n) : 0;
  }
  function closeness(g, a, t, r) {
    if (t === "abs") return Math.max(0, 1 - Math.abs(g - a) / (r || Math.max(1, Math.abs(a) * 0.2)));
    if (g <= 0 || a <= 0) return g === a ? 1 : 0;
    return Math.max(0, 1 - Math.abs(Math.log(g / a)) / Math.log(2.5));
  }
  function scoreRound() {
    var k = cur(), it = S.item || {}, T = liveTeams(), res = { k: k, t: {}, p: {}, note: "" }, B = S.settings.bonus, P = S.settings.penalty;
    var setT = function (i, pts, d) { res.t[i] = Object.assign({ pts: Math.round(pts) }, d || {}); };
    if (k === "quick") {
      var ms = dur("quick") * 1000;
      S.players.forEach(function (p) {
        var sum = null; S.qa.forEach(function (a) { var x = a[p.id]; if (!x) return; sum = (sum || 0) + (x.ok ? 10 + Math.round(23 * Math.max(0, 1 - x.ms / ms)) : P ? -10 : 0); if (x.ok) bestFast(p, x.ms); });
        if (sum != null) res.p[p.id] = sum;
      });
      T.forEach(function (i) { setT(i, teamAvg(i, function (p) { return res.p[p.id] != null ? res.p[p.id] : null; })); });
    } else if (k === "quiz") {
      var qms = dur("quiz") * 1000;
      S.players.forEach(function (p) { var x = S.ans[p.id]; if (!x) return; var ok = x.i === it.ok; res.p[p.id] = ok ? 40 + Math.round(60 * Math.max(0, 1 - x.ms / qms)) : P ? -15 : 0; if (ok) bestFast(p, x.ms); });
      T.forEach(function (i) { setT(i, teamAvg(i, function (p) { return res.p[p.id] != null ? res.p[p.id] : null; })); });
    } else if (k === "wh") { whScore(it, res, T, setT);
    } else if (k === "hl") { hlScore(res, T, setT);
    } else if (k === "mp") { mgScore(res, T, setT);
    } else if (FD_LEN[k]) { fdScore(k, it, res, T, setT);
    } else if (k === "order") {
      var oms = dur("order") * 1000, on2 = (it.it || []).length, mx = on2 * (on2 - 1) / 2; res.inv = {}; res.hit = (it.it || []).map(function () { return 0; }); res.n = 0;
      S.players.forEach(function (p) {
        var x = S.ans[p.id]; if (!x) return; var e = inv(x.o); res.inv[p.id] = e; res.n++;
        x.o.forEach(function (ci, pos) { if (ci === pos) res.hit[ci]++; });
        res.p[p.id] = e === 0 ? 50 + Math.round(50 * Math.max(0, 1 - x.ms / oms)) : e === 1 ? 35 : e === 2 ? 20 : e * 2 < mx ? 10 : P ? -10 : 0;
        if (e === 0) { bestFast(p, x.ms); S.aw.ord = S.aw.ord || {}; S.aw.ord[p.name] = (S.aw.ord[p.name] || 0) + 1; }
      });
      if (res.n >= 2) { var lo = Math.min.apply(null, res.hit); if (lo < res.n) res.hard = res.hit.indexOf(lo); }
      T.forEach(function (i) { setT(i, teamAvg(i, function (p) { return res.p[p.id] != null ? res.p[p.id] : null; })); });
    } else if (k === "desc") {
      var ems = dur("desc") * 1000; res.ok = {};
      S.players.forEach(function (p) {
        var sum = null, n = 0; S.qa.forEach(function (a) { var x = a[p.id]; if (!x) return; sum = (sum || 0) + (x.ok ? 10 + Math.round(23 * Math.max(0, 1 - x.ms / ems)) : P ? -10 : 0); if (x.ok) n++; });
        if (sum != null) { res.p[p.id] = sum; res.ok[p.id] = n; if (sum > 0 && (!S.aw.eye || sum > S.aw.eye.v)) S.aw.eye = { n: p.name, v: sum }; }
      });
      T.forEach(function (i) { setT(i, teamAvg(i, function (p) { return res.p[p.id] != null ? res.p[p.id] : null; })); });
    } else if (k === "price" || k === "num" || k === "pin") {
      var dist = {};
      T.forEach(function (i) { var a = S.ans["t" + i]; if (!a) return; dist[i] = k === "pin" ? U.km(a.v, it) : k === "price" ? Math.abs(Math.log(a.v / it.p)) : (it.t === "abs" ? Math.abs(a.v - it.a) : Math.abs(Math.log(Math.max(1e-9, a.v) / Math.max(1e-9, it.a)))); });
      var ds = Object.keys(dist).map(function (i) { return dist[i]; }), best = ds.length ? Math.min.apply(null, ds) : null;
      T.forEach(function (i) {
        var a = S.ans["t" + i]; if (!a) { setT(i, 0, { miss: 1 }); return; }
        var c, exact = false, closest = dist[i] === best;
        if (k === "pin") { c = Math.exp(-dist[i] / (it.sc || 300)); exact = dist[i] <= (it.sc || 300) * 0.15; }
        else if (k === "price") { c = closeness(a.v, it.p, "ratio"); exact = Math.abs(a.v - it.p) <= it.p * 0.02; }
        else { c = closeness(a.v, it.a, it.t, it.r); exact = it.t === "abs" ? a.v === it.a : Math.abs(a.v - it.a) <= Math.abs(it.a) * 0.005; }
        var sp = spd(k, a.ms), pts = (60 * c + (closest ? 25 : 0) + (B && exact ? 15 : 0)) * sp; // (1.21) أقصى ١٠٠ مثل باقي الألعاب · (1.48) × السرعة
        setT(i, pts, { v: a.v, d: dist[i], best: closest, exact: exact, sp: Math.round(sp * 100) });
        if (closest) S.aw.close = S.aw.close || {}, S.aw.close[i] = (S.aw.close[i] || 0) + 1;
      });
    } else if (k === "snap") {
      T.forEach(function (i) { var a = S.ans["t" + i]; if (!a) { setT(i, 0, { miss: 1 }); return; } var ok = U.same(a.v, [it.a].concat(it.alts || [])); var sps = ok ? spd("snap", a.ms) : 1; setT(i, ok ? [100, 70, 40][a.stage || 0] * sps : 0, { v: a.v, ok: ok, stage: a.stage || 0, sp: Math.round(sps * 100) }); });
    } else if (k === "draw") {
      var dT = drawDur() * 1000, sp = function (ms) { return Math.round(40 + 60 * Math.max(0, 1 - ms / dT)); }, bd = it.boards || {};
      S.aw.art = S.aw.art || {};
      if (solo()) {
        Object.keys(bd).forEach(function (bi) {
          var dr = S.drawers[bi], gs = S.players.filter(function (p) { return p.id !== dr && (S.part[p.id] || S.got[p.id] != null); }), sum = 0, got = 0;
          gs.forEach(function (p) { var ms = S.got[p.id]; if (ms != null) { res.p[p.id] = sp(ms); sum += res.p[p.id]; got++; } });
          var dp = gs.length ? Math.round(sum / gs.length) : 0; if (B && gs.length && got === gs.length) dp += 10; dp = Math.min(100, dp);
          res.p[dr] = dp; res.dr = { bi: +bi, got: got, of: gs.length, pts: dp };
          if (dp > 0) S.aw.art[bi] = (S.aw.art[bi] || 0) + dp;
        });
        T.forEach(function (i) { var p = members(i)[0], v = p && res.p[p.id] != null ? res.p[p.id] : 0; setT(i, v, { got: p ? S.got[p.id] : null, dr: bd[i] ? 1 : 0 }); });
      } else {
        T.forEach(function (i) { var sv = S.solved[i], by = sv ? player(sv.by) : null; setT(i, sv ? sp(sv.ms) : 0, { ms: sv ? sv.ms : null, by: by ? by.name : "", open: S.open && S.open[i] ? 1 : 0, nob: bd[i] ? 0 : 1 }); });
        T.forEach(function (i) { var sv = S.solved[i]; if (sv && sv.help != null && res.t[sv.help]) { res.t[sv.help].pts += 15; res.t[sv.help].help = (res.t[sv.help].help || 0) + 15; } }); // ساعدوا فريق بلاعب واحد
        var sol = T.filter(function (i) { return S.solved[i]; }), fast = sol.length ? Math.min.apply(null, sol.map(function (i) { return S.solved[i].ms; })) : null;
        if (B && fast != null && sol.filter(function (i) { return S.solved[i].ms === fast; }).length === 1) sol.forEach(function (i) { if (S.solved[i].ms === fast) { res.t[i].pts += 10; res.t[i].top = 1; } });
        sol.forEach(function (i) { S.aw.art[i] = (S.aw.art[i] || 0) + 1; });
        T.forEach(function (i) { if (res.t[i] && res.t[i].pts > 100) res.t[i].pts = 100; }); // (1.21) أقصى ١٠٠ للجولة
      }
    }
    else if (k === "year") {
      var yi = yrItem() || { y: 0 }, E = S.yr ? S.yr.turns : [], dd = {};
      E.forEach(function (e) { var a = S.ans["y" + e]; if (a) dd[e] = Math.abs(a.v - yi.y); });
      var dv = Object.keys(dd).map(function (e) { return dd[e]; }), bd0 = dv.length ? Math.min.apply(null, dv) : null;
      E.forEach(function (e) {
        var a = S.ans["y" + e]; if (!a) { setT(e, 0, { miss: 1 }); return; }
        var cl = dd[e] === bd0, raw = yrPts(dd[e]), ysp = spd("year", a.ms); setT(e, Math.round(raw * yrF() * ysp), { v: a.v, d: dd[e], best: cl, raw: raw, sp: Math.round(ysp * 100) });
        if (cl && e !== "g") { S.aw.close = S.aw.close || {}; S.aw.close[e] = (S.aw.close[e] || 0) + 1; }
        if (dd[e] === 0 && e !== "g") { S.aw.yx = S.aw.yx || {}; S.aw.yx[e] = (S.aw.yx[e] || 0) + 1; }
      });
      res.y = yi.y;
      S.yr.log = (S.yr.log || []).filter(function (x) { return !(x.ri === S.ri && x.tb === !!S.tbRound); });
      S.yr.log.push({ ri: S.ri, tb: !!S.tbRound, id: yi.id, y: yi.y, a: E.map(function (e) { var r = res.t[e]; return { e: e, v: r.v, d: r.d, pts: r.pts, best: r.best ? 1 : 0 }; }) });
    }
    applyRes(res); khSeen();
    var max = Math.max.apply(null, Object.keys(res.t).map(function (i) { return res.t[i] ? res.t[i].pts : 0; }));
    S.rwin = S.rwin || {}; if (max > 0) T.forEach(function (i) { if (res.t[i] && res.t[i].pts === max) S.rwin[i] = (S.rwin[i] || 0) + 1; });
    sfx[max > 0 ? "reveal" : "bad"]();
    if (max > 0) confetti(false);
  }
  /* (1.48) السرعة بكل الألعاب: أول ١٥٪ من وقت السؤال نقاط كاملة، وبعدها تنزل لين ٧٠٪ عند آخر ثانية (الألعاب اللي فيها سرعة أصلاً: سؤال وجواب/سرعة/عين الصقر/رتّبها/الرسم) */
  function spdRef(k) { var st = S.settings, sec = k === "fd1" ? (st.fdSec ? Math.max(60, st.fdSec) : 0) : k === "fd2" ? st.fdSec : k === "wh" ? st.whSec : k === "year" ? (st.yrTimer === "img" ? st.yrSec : 0) : BASE[k] ? dur(k) : 0; return (sec > 0 ? sec : 60) * 1000; }
  function spd(k, ms) { var ref = spdRef(k); ms = +ms; if (!(ms >= 0)) return 1; var f = ms <= ref * 0.15 ? 1 : 1 - (ms - ref * 0.15) / (ref * 0.85); return 0.7 + 0.3 * Math.max(0, Math.min(1, f)); }
  function bestFast(p, ms) { if (!S.aw.fast || ms < S.aw.fast.ms) S.aw.fast = { n: p.name, ms: ms }; }
  /* يطبّق نتيجة الجولة على مجموع الفرق — ولو انعادت (تصحيح المقدّم) يشيل القديمة أول */
  function applyRes(res) {
    var tg = function (i) { return i === "g" ? S.grp : S.teams[i]; };
    var rk = rankOn(), old = S.res; if (old && !rk) Object.keys(old.t).forEach(function (i) { if (tg(i)) tg(i).score -= old.t[i].pts; });
    if (!rk) Object.keys(res.t).forEach(function (i) { if (tg(i)) tg(i).score += res.t[i].pts; });
    S.res = res;
    var h = S.hist.filter(function (x) { return !(x.gi === S.gi && x.ri === S.ri); });
    h.push({ gi: S.gi, ri: S.ri, k: res.k, pts: Object.keys(res.t).reduce(function (o, i) { o[i] = res.t[i].pts; return o; }, {}) });
    S.hist = h;
  }
  /* ---------- إعادة الجولة / نهاية الجلسة ---------- */
  function redoRound() {
    if (!S.snap || ["ready", "play", "reveal", "board"].indexOf(S.phase) < 0) return;
    S.teams.forEach(function (t, i) { if (S.snap[i] != null) t.score = S.snap[i]; });
    if (S.grp && S.snapG != null) S.grp.score = S.snapG;
    if (cur() === "year") yrSwap();
    S.hist = S.hist.filter(function (x) { return !(x.gi === S.gi && x.ri === S.ri); }); if (S.prz) delete S.prz[S.gi]; // (المجموع رجع من S.snap)
    S.res = null; S.log.push({ at: Date.now(), t: -1, d: 0, why: "🔁 إعادة " + GM[cur()].name + " — الجولة " + (S.ri + 1) });
    go("ready"); toast("🔁 انعادت الجولة بمحتوى جديد");
  }
  function adjust(i, d) {
    if (!S.teams[i]) return; S.teams[i].score += d; S.log.push({ at: Date.now(), t: i, d: d, why: "تعديل المقدّم" });
    if (S.phase === "final") { S.result = standings(); S.recorded = 0; record(); }
    save(); render(); broadcast();
  }
  function duel() { return !!S.settings.duel && !S.grp && !rankOn(); }
  function ranked() { var d = duel(); return liveTeams().map(tInfo).sort(function (a, b) { return (d ? b.gw - a.gw : 0) || b.score - a.score; }); }
  function standings() { var d = duel(); return ranked().map(function (t) { return d ? { name: t.name, score: t.gw, pts: t.score } : { name: t.name, score: t.score }; }); }
  function leaders() { var r = ranked(), d = duel(); return r.filter(function (t) { return r[0] && (d ? t.gw === r[0].gw : t.score === r[0].score); }); }
  /* (1.21) «⚔️ مواجهة»: كل لعبة خلصت = نقطة للأعلى فيها (المتعادلين كلهم) — والنقاط تبقى للعرض */
  function gDone(gi) { return gi < S.gi || S.phase === "final" || (gi === S.gi && (S.phase === "board" || S.phase === "reveal") && S.ri + 1 >= roundsOf(cur())); }
  function gameWins() {
    var gw = {}, per = {}; (S.hist || []).forEach(function (h) { if (!gDone(h.gi)) return; var o = per[h.gi] = per[h.gi] || {}; Object.keys(h.pts).forEach(function (i) { if (i !== "g") o[i] = (o[i] || 0) + h.pts[i]; }); });
    Object.keys(per).forEach(function (gi) { var o = per[gi], ks = Object.keys(o); if (!ks.length) return; var mx = Math.max.apply(null, ks.map(function (i) { return o[i]; })); if (mx > 0) ks.forEach(function (i) { if (o[i] === mx) gw[i] = (gw[i] || 0) + 1; }); });
    return gw;
  }
  /* (1.21) «⚔️ جولة الثأر»: الأخير ياخذ جولة وحدة زيادة من اللعبة اللي خسر فيها أكثر (مرة وحدة بالجلسة، مو داخل البطولة) */
  function revPick() {
    if (S.phase !== "final" || S.rev || S.grp || (OUT && OUT.fam) || S.tie) return null;
    var r = ranked(); if (r.length < 2 || leaders().length > 1) return null;
    var last = r[r.length - 1], per = {};
    (S.hist || []).forEach(function (h) { if (!GM[h.k] || GM[h.k].mode === "tv") return; var o = per[h.k] = per[h.k] || {}; Object.keys(h.pts).forEach(function (i) { o[i] = (o[i] || 0) + h.pts[i]; }); });
    var best = null; Object.keys(per).forEach(function (k) { var o = per[k], mx = Math.max.apply(null, Object.keys(o).map(function (i) { return o[i]; })), gap = mx - (o[last.i] || 0); if (gap > 0 && (!best || gap > best.gap)) best = { k: k, gap: gap }; });
    return best ? { k: best.k, i: last.i, name: last.name, gap: best.gap } : null;
  }
  function revenge() {
    var rp = revPick(); if (!rp) return;
    S.rev = { k: rp.k, i: rp.i, gi: S.plan.length }; S.plan = S.plan.concat([rp.k]); S.gi = S.plan.length - 1; S.revRound = true; S.recorded = 0; S.result = null;
    intro(); toast("⚔️ جولة الثأر لـ" + rp.name + ": " + GM[rp.k].icon + " " + GM[rp.k].name);
  }
  function finish() {
    khSettle();
    if (S.grp) { S.result = [{ name: "المجلس كله", score: S.grp.score }]; sfx.win(); confetti(true); return; } // «الكل فريق واحد»: ما فيه فايز ولا سجل شيخ
    S.result = standings(); // البطولة تقرا {name, score} من هنا
    record(); whSave();
    var L = leaders(); if (!(L.length > 1 && !S.tie)) { sfx.win(); confetti(true); }
    if (S.plan && S.plan.length && S.plan.every(function (k) { return FD_LEN[k]; }) && L.length === 1 && S.fdBestGu !== S.gameUid) { S.fdBestGu = S.gameUid; fdBest({ n: L[0].name, pts: L[0].score, t: Date.now(), m: S.plan.length === 3 ? "all" : S.plan[0] }); } // أفضل نتائج «سفرة حول العالم» بالجهاز
  }
  function whSave() { if (S.plan && S.plan.length === 1 && S.plan[0] === "wh" && S.whBestGu !== S.gameUid) { var L = leaders(); if (L.length === 1) { S.whBestGu = S.gameUid; whBest({ n: L[0].name, pts: L[0].score, t: Date.now(), m: S.settings.whMode }); } } }
  function record() {
    if (!window.MAJLIS_HONOR || S.recorded === S.gameUid) return;
    var aw = [];
    if (S.aw && S.aw.fast) aw.push({ icon: "⚡", title: "أسرع يد", who: S.aw.fast.n, note: (S.aw.fast.ms / 1000).toFixed(1) + " ث" });
    var ob = ordBest(); if (ob) aw.push({ icon: "🧠", title: "العقل المرتّب", who: ob.n, note: ob.v + (ob.v === 1 ? " ترتيب كامل" : " ترتيبات كاملة") });
    if (S.aw && S.aw.eye && S.aw.eye.v > 0) aw.push({ icon: "👁️", title: "عين الصقر", who: S.aw.eye.n, note: U.pts(S.aw.eye.v) });
    var cl = topTeam(S.aw && S.aw.close); if (cl) aw.push({ icon: "🎯", title: "أدق تقدير", who: tInfo(cl.i).name, note: "الأقرب " + U.times(cl.v) });
    var ar = topTeam(S.aw && S.aw.art); if (ar) aw.push(artAward(ar));
    var yx = topTeam(S.aw && S.aw.yx); if (yx) aw.push({ icon: "🗓️", title: "عين الزمن", who: tInfo(yx.i).name, note: "السنة بالضبط " + U.times(yx.v) });
    mgTitles().forEach(function (x) { aw.push({ icon: x[0], title: x[1], who: x[2], note: x[3] }); });
    hlTitles().slice(0, 4).forEach(function (x) { if (x[1] !== "أصعب سؤال") aw.push({ icon: x[0], title: x[1], who: x[2], note: x[3] }); });
    MAJLIS_HONOR.record({ game: "jw", uid: "jw" + S.gameUid, team: !solo(), winner: S.tie && S.tie.winnerName, standings: S.result, awards: aw });
    S.recorded = S.gameUid;
  }
  function artAward(ar) { return solo() ? { icon: "🎨", title: "أمهر رسّام", who: tInfo(ar.i).name, note: U.pts(ar.v) + " من رسماته" } : { icon: "🎨", title: "أسرع رسمة انفهمت", who: tInfo(ar.i).name, note: "عرفوها " + U.times(ar.v) }; }
  function topTeam(o) { if (!o) return null; var best = null; Object.keys(o).forEach(function (i) { if (!best || o[i] > best.v) best = { i: +i, v: o[i] }; }); return best; }

  /* ================= «النقاط والجولات» و«الخطفة» (خلف js/jw-kh-flag.js) =================
     الجولة = لعبة وحدة من الخطة (S.gi) وأسئلتها S.ri. بـ«بالمراكز»: النقاط الخام تبقى بـS.hist، ومجموع الجلسة (S.teams[i].score) ما يتغير إلا بنهاية الجولة (S.prz[gi]) أو بالخطفة (S.traps) — كل وحدة مرة وحدة بس */
  function khCfg() { return S.settings.kh; }
  function rankOn() { return KH && S.sm === "rank" && !S.grp; }
  function khRq() { return (S.phase !== "lobby" && S.phase !== "final" && S.rc && S.rc.rq) || khCfg().rq; }
  function khCap(k) { // كم سؤال تقدر اللعبة تعطي بدون تكرار (٩٩ = ما لها حد)
    if (k === "quick" || k === "hl" || k === "mp") return 99; if (k === "year") return yrLib().length; if (k === "wh") return S.settings.whMode === "tour" ? 99 : whPool().length;
    if (k === "fd1" || k === "fd2") return fdAll().length || 99;
    return playable(k).length;
  }
  function khNeed(n) { var bad = plan().filter(function (k) { return khCap(k) < n; })[0]; return bad ? { k: bad, have: khCap(bad) } : null; }
  function khStart() { S.sm = KH ? khCfg().mode : "cum"; S.prz = {}; S.traps = []; S.trap = null; S.seen = {}; S.full = {}; S.rc = null; S.players.forEach(function (p) { delete p.from; }); }
  function khRound() { // لقطة إعدادات الجولة: أي تغيير يسري من الجولة الجاية
    if (!KH) return; var c = khCfg(); S.rc = { rq: c.rq, first: c.first, tbl: c.tbl, custom: JSON.parse(JSON.stringify(c.custom)) };
    if (rankOn() && c.tbl === "custom") { var n = liveTeams().length; if (JW_SCORE.tableFor(n, c).miss && S.missN !== n) { S.missN = n; toast("ما فيه جدول مخصص لعدد " + n + " — استخدمنا التلقائي"); } }
  }
  function khLate(p) { if (rankOn() && solo() && S.phase !== "lobby" && S.phase !== "final") p.from = S.gi + (S.ri > 0 || S.phase !== "ready" ? 1 : 0); }
  function khIsLate(i) { if (!rankOn() || !solo()) return false; var p = members(i)[0]; return !!p && p.from != null && p.from > S.gi; }
  function khSeen() { if (!KH) return; var o = (S.seen = S.seen || {})[S.gi] = S.seen[S.gi] || {}; S.players.forEach(function (p) { if (S.part && S.part[p.id] && !khIsLate(p.team)) o[p.team] = 1; }); }
  function roundEnd() { return !!(S.tbRound || S.revRound || (cur() === "year" && S.yr && S.yr.over) || S.ri + 1 >= roundsOf(cur())); }
  function khRaw(gi) { var o = {}; (S.hist || []).forEach(function (h) { if (h.gi === gi) Object.keys(h.pts).forEach(function (i) { o[i] = (o[i] || 0) + h.pts[i]; }); }); return o; }
  function khFull(k) { // أعلى مجموع ممكن بالجولة بدون مضاعفات (سلسلة/واثق/دبل)
    var n = roundsOf(k), one = 100;
    if (k === "quick" || k === "desc") one = 99; else if (k === "hl") one = 70; else if (k === "mp") one = 75;
    else if (k === "price" || k === "num" || k === "pin") one = S.settings.bonus ? 100 : 85;
    else if (k === "year") one = 1000 * yrF(); else if (FD_LEN[k]) one = 1000 * fdF(k);
    else if (k === "wh") return whKinds().reduce(function (a, d) { var m = d === "country" || d === "radius" ? 1000 : d === "final" ? 6000 : 5000; return a + m * whF(m); }, 0);
    return Math.round(one * n);
  }
  /* نهاية الجولة: يحوّل النقاط الخام لنقاط مراكز (مرة وحدة لكل جولة). يرجّع true لو هذي شاشة التحويل */
  function khSettle() {
    if (!KH) return false; S.full = S.full || {}; S.prz = S.prz || {}; if (S.plan && S.plan.length && !S.grp) S.full[S.gi] = khFull(cur()); S.bstep = 0;
    if (!rankOn() || (S.phase !== "final" && !roundEnd())) return false;
    if (S.prz[S.gi]) return true;
    var raw = khRaw(S.gi); if (!Object.keys(raw).length) return false;
    var seen = (S.seen || {})[S.gi] || {}, T = liveTeams().filter(function (i) { return seen[i] && (!S.tbRound || !S.tbW || S.tbW.indexOf(i) >= 0); }), c = S.rc || khCfg();
    var P = JW_SCORE.places(T.map(function (i) { return { i: i, raw: raw[i] || 0 }; }), c.first, JW_SCORE.tableFor(T.length, c).t);
    S.prz[S.gi] = P; P.forEach(function (x) { if (S.teams[x.i]) S.teams[x.i].score += x.pts; }); return true;
  }
  var KB_SEC = 11, KB_AT = [3.5, 7]; // شاشة نهاية الجولة: نقاط الجولة ← نقاط المركز ← ترتيب الجلسة
  function khStepNow() { if (S.phase !== "board" || !rankOn() || !S.prz || !S.prz[S.gi] || !roundEnd()) return 0; var el = (S.timer ? S.timer.total - timeLeft() : 99e3) / 1000; return el < KB_AT[0] ? 1 : el < KB_AT[1] ? 2 : 3; }
  function khStep() { var n = khStepNow(); if (n && n !== S.bstep) { S.bstep = n; if (n > 1) sfx[n === 2 ? "stage" : "board"](); save(); render(); broadcast(); } }
  /* لوحة «بالمراكز»: step 0 = بين الأسئلة (نقاط الجولة بس) · 1/2/3 نهاية الجولة */
  function khBoard() {
    if (!rankOn()) return null; var raw = khRaw(S.gi), st = khStepNow(), pz = (S.prz || {})[S.gi] || [], of = function (i) { return pz.filter(function (x) { return x.i === i; })[0]; };
    var rows = liveTeams().map(function (i) { var z = st ? of(i) : null; return { i: i, raw: raw[i] || 0, place: z ? z.place : 0, pts: z ? z.pts : 0, tot: S.teams[i].score, late: khIsLate(i) ? 1 : 0 }; });
    rows.sort(function (a, b) { return st === 3 ? b.tot - a.tot || b.pts - a.pts : a.late - b.late || b.raw - a.raw; }); return { step: st, rows: rows };
  }
  function khSrc(i) { var t = 0; (S.traps || []).forEach(function (x) { t += x.pts[i] || 0; }); var a = 0; (S.log || []).forEach(function (l) { if (l.t === i && l.why === "تعديل المقدّم") a += l.d; }); return { t: t, a: a, g: (S.teams[i] ? S.teams[i].score : 0) - t - a }; }
  function khTable() { // جدول النهاية: صف لكل جولة، وصف للخطفات
    var out = (S.plan || []).map(function (k, gi) { var o = {}; if (rankOn()) ((S.prz || {})[gi] || []).forEach(function (x) { o[x.i] = x.pts; }); else o = khRaw(gi); return { gi: gi, k: k, n: GM[k].icon + " " + GM[k].name, o: o }; }).filter(function (x) { return Object.keys(x.o).length; });
    if ((S.traps || []).length) { var t = {}; S.traps.forEach(function (x) { Object.keys(x.pts).forEach(function (i) { t[i] = (t[i] || 0) + x.pts[i]; }); }); out.push({ gi: -1, k: "trap", n: "⚡ الخطفات", o: t }); }
    return out;
  }
  /* ---------- الخطفة: intro ← play ← reveal ← الجولة الجاية. أي خطأ فيها = تخطّي ---------- */
  var KT = (window.JW_KH || {}).T || {}, lagOf = {}, rmOf = {}, khTimers = [];
  function khLag(pid, m) { if (!KH) return; rmOf[pid] = !!m.rm; if (!(+m.e > 0)) return; var x = Date.now() - m.e - (+m.d || 0); if (x >= 0 && x < 5000) lagOf[pid] = lagOf[pid] == null ? x : Math.round(lagOf[pid] * 0.6 + x * 0.4); }
  function khNames() { var c = khCfg(); return (window.JW_KH ? JW_KH.IDEAS : []).filter(function (x) { return !c.off[x.id]; }); }
  function khDue() { // بعد اللعبة الحالية؟ (مو بعد الأخيرة، ولا بالحسم/الثأر/«الكل فريق واحد»). (2.03) ما تنلغي بصمت بسبب المواجهة أو الجوالات
    if (!KH || S.grp || S.tbRound || S.revRound || S.gi + 1 >= (S.plan || []).length) return false;
    var e = khCfg().every; return e > 0 && (S.gi + 1) % e === 0 && !S.traps.some(function (x) { return x.after === S.gi; }) && khNames().length > 0 && S.players.length >= 1;
  }
  function khRos() { // المتصلين؛ ولو كلهم مقطوعين لحظتها (شاشة طفت) ننتظرهم؛ ولو ما فيه جوالات تنعرض على الشاشة
    var on = S.players.filter(phoneOn); if (on.length) return on; var ph = S.players.filter(function (p) { return !p.tv; }); return ph.length ? ph : S.players.slice();
  }
  function khArm(f, ms) { var u = S.trap.uid; khTimers.push(setTimeout(function () { if (S.phase === "trap" && S.trap && S.trap.uid === u && !S.paused) f(); }, Math.max(0, ms))); }
  function khOff(c, ros) { // «تقليل الحركة» بالتلفزيون أو أي جوال: بدون الزر الهارب والهادي
    var off = {}, still = ros.some(function (p) { return rmOf[p.id]; }) || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    Object.keys(c.off).forEach(function (k) { off[k] = 1; }); if (still) JW_KH.IDEAS.forEach(function (d) { if (d.moving) off[d.id] = 1; }); return off;
  }
  function khGo(again) {
    try {
      var c = khCfg(), ros = khRos(), pk = again ? { id: S.trap.q.id, v: S.trap.q.v } : JW_KH.pick(S.khU || (S.khU = {}), khOff(c, ros));
      if (!pk || !ros.length) return false;
      var q = JW_KH.make(pk.id, pk.v), f = [], g; for (g = Math.max(0, S.gi - (c.every || 1) + 1); g <= S.gi; g++) if ((S.full || {})[g]) f.push(S.full[g]);
      var rc = S.rc || c, full = duel() ? 0 : rankOn() ? rc.first : JW_SCORE.avg(f) || 100; // بالمواجهة: للتحدي بس، النقطة للألعاب
      S.trap = { duel: duel() ? 1 : 0, uid: "k" + Date.now().toString(36) + rnd(1000), after: S.gi, q: q, st: "intro", at: Date.now() + KT.intro, n: ros.length, ros: ros.map(function (p) { return p.id; }), a: {}, full: full, pct: c.pct, tbl: JW_SCORE.tableFor(ros.length, rc).t, res: null };
      S.phase = "trap"; S.paused = false; S.flash = null; setTimer(KT.intro / 1000); khTimers.forEach(clearTimeout); khTimers = [];
      khArm(function () { khPlay(); }, KT.intro); if (q.sig) khArm(function () { sfx.good(); render(); }, KT.intro + q.sig);
      sfx.whoosh(); save(); render(); broadcast(); return true;
    } catch (e) { return khFail(e); }
  }
  function khFail(e) { try { console.warn("khatfa", e); } catch (x) {} toast("⚠️ الخطفة تعطلت: " + String((e && e.message) || e).slice(0, 90)); khTimers.forEach(clearTimeout); khTimers = []; if (S.trap) { S.traps = S.traps || []; if (!S.traps.some(function (x) { return x.after === S.trap.after; })) S.traps.push({ after: S.trap.after, uid: S.trap.uid, bad: 1, pts: {} }); } if (S.phase === "trap") khNext(); return false; }
  function khPlay() { if (S.phase !== "trap" || S.trap.st !== "intro") return; S.trap.st = "play"; S.timer = { endsAt: S.trap.at + S.trap.q.play, total: S.trap.q.play, left: S.trap.q.play }; sfx.start(); save(); render(); broadcast(); }
  function khCount() { var t = S.trap; return t ? [t.ros.filter(function (id) { return t.a[id]; }).length, t.n] : [0, 0]; }
  function khAns(p, m) {
    var t = S.trap; if (S.phase !== "trap" || !t || S.paused || m.k !== t.uid || t.st === "reveal" || t.ros.indexOf(p.id) < 0 || t.a[p.id] || Date.now() < t.at - KT.tol) { sendTo(p); return; }
    try { var r = JW_KH.judge(t.q, m, t.at, Date.now(), lagOf[p.id]); if (r) { t.a[p.id] = r; sfx.pop(); save(); render(); khArm(khAll, 350); } sendTo(p); } catch (e) { khFail(e); }
  }
  function khAll() { var t = S.trap; if (t.st === "play" && t.ros.every(function (id) { var p = player(id); return t.a[id] || !p || !p.online; })) khReveal(); }
  function khTick() {
    var t = S.trap; if (!t) { khNext(); return; } var n = Date.now();
    if (t.st === "intro" && n >= t.at) khPlay(); else if (t.st === "play" && n >= t.at + t.q.play + KT.grace + (t.q.kind === "twice" ? KT.gap : 0)) khReveal(); else if (t.st === "reveal" && timeLeft() <= 0) khNext();
  }
  function khReveal() {
    var t = S.trap; if (!t || t.st === "reveal") return;
    try {
      var L = t.ros.map(function (id) { var a = t.a[id]; return { i: id, ok: !!(a && a.ok), ms: a ? a.ms : 0 }; }), R = JW_SCORE.snatch(L, t.n, t.full, t.pct, t.tbl), pts = {}, by = {};
      t.ros.forEach(function (id) { var p = player(id); if (p) (by[p.team] = by[p.team] || []).push(R[id].pts); });
      Object.keys(by).forEach(function (i) { pts[i] = JW_SCORE.round(JW_SCORE.avg(by[i])); }); // الفريق = متوسط لاعبيه (مثل باقي لمّة)
      t.res = R; t.pts = pts; t.st = "reveal";
      if (!S.traps.some(function (x) { return x.after === t.after; })) { S.traps.push({ after: t.after, uid: t.uid, id: t.q.id, n: t.n, full: t.full, pts: pts, a: t.a }); Object.keys(pts).forEach(function (i) { if (S.teams[i]) S.teams[i].score += pts[i]; }); }
      setTimer(KT.reveal / 1000); sfx[L.some(function (x) { return x.ok; }) ? "reveal" : "bad"](); save(); render(); broadcast();
    } catch (e) { khFail(e); }
  }
  function khNext() { khTimers.forEach(clearTimeout); khTimers = []; S.trap = null; S.timer = null; if (S.gi + 1 < S.plan.length) { S.gi++; intro(); } else go("final"); }
  function khSkip() { if (S.phase !== "trap") return; var t = S.trap; if (t && !S.traps.some(function (x) { return x.after === t.after; })) S.traps.push({ after: t.after, uid: t.uid, skip: 1, pts: {} }); khNext(); }
  /* الإيقاف وسط الخطفة: الوقت ما ينفع يكمل من نصه، فالتكملة تعيد نفس الفكرة بقيم جديدة (والكشف يكمل عادي) */
  function khHold(on) {
    if (S.trap && S.trap.st === "reveal") return false; if (on && !S.paused) { khTimers.forEach(clearTimeout); khTimers = []; S.paused = true; save(); render(); broadcast(); }
    else if (!on && S.paused) { S.paused = false; if (!khGo(true)) khSkip(); } return true;
  }
  function khView(v, p) {
    v.now = Date.now(); var rk = rankOn(), t = S.trap;
    if (rk) { v.me.rk = 1; v.me.raw = khRaw(S.gi)[p.team] || 0; if (khIsLate(p.team)) v.me.late = 1; if (S.phase === "board") { v.kb = khBoard(); v.key += "." + v.kb.step; v.kb.rows.forEach(function (r) { var x = tInfo(r.i); r.name = x.name; r.icon = x.icon; r.av = x.av; r.color = x.color; }); } }
    if (S.phase !== "trap" || !t) return; var a = t.a[p.id], q = t.q; v.key = "trap." + t.uid + (t.st === "reveal" ? ".R" : "");
    v.kh = { k: t.uid, st: t.st, at: t.at, q: { id: q.id, q: q.q, s: q.s, o: q.o, lay: q.lay, sig: q.sig || 0, play: q.play, ph: q.ph, kind: q.kind, times: q.times, up: q.up, path: q.path, lock: q.lock, warn: q.warn }, inn: t.ros.indexOf(p.id) >= 0 ? 1 : 0, mine: a ? { v: a.v, ms: a.ms, early: a.early } : null };
    if (t.st === "reveal" && t.res) { var r = t.res[p.id], first = t.ros.filter(function (id) { return t.res[id] && t.res[id].place === 1; }).map(function (id) { return (player(id) || {}).name || ""; });
      v.kh.r = { sol: q.sol, me: r ? { right: a && a.ok ? 1 : 0, place: r.place, pts: r.pts } : null, first: first, tp: t.pts[p.team] || 0, bad: t.ros.filter(function (id) { return !(t.a[id] && t.a[id].ok); }).length, n: t.n }; }
  }
  function khLoad() { // تحديث صفحة التلفزيون: الخطفة المبدوءة تنكمل بوقتها، والمفتاح المطفي يتخطاها
    if (!KH) { if (S.phase === "trap") { S.trap = null; S.phase = "board"; S.timer = null; setTimer(3); } return; }
    if (!Array.isArray(S.traps)) S.traps = []; if (S.phase !== "trap") return;
    if (!S.trap || !S.trap.q || !S.trap.ros) { S.trap = null; S.phase = "board"; setTimer(3); }
  }

  /* ================= ما يشوفه كل جوال ================= */
  function viewFor(p) {
    var k = cur(), g = GM[k], t = tInfo(p.team), lead = isLead(p);
    var so = solo();
    var v = { t: "state", ver: PROTO, phase: S.phase, code: S.code, paused: !!S.paused, left: timeLeft(), total: S.timer ? S.timer.total : 0, solo: so ? 1 : 0,
      me: { name: p.name, av: p.av, color: p.color, team: p.team, tname: t.name, ticon: t.icon, tcolor: t.color, tscore: t.score, lead: lead },
      mates: (so ? S.players : members(p.team)).map(function (m) { return { id: m.id, n: m.name, av: m.av, l: !so && isLead(m), on: !!m.online }; }) };
    if (S.phase === "lobby") return v;
    v.gi = S.gi; v.gN = (S.plan || []).length; v.ri = S.ri; v.rN = roundsOf(k); v.g = k; v.gname = g && g.name; v.gicon = g && g.icon; v.gmode = g && g.mode; v.how = g && (so && g.howSolo || g.how);
    v.key = S.gi + "." + S.ri + "." + S.phase + "." + (S.stage || 0) + "." + (S.flash ? 1 : 0) + (S.look ? ".L" : "") + (S.hide ? ".H" : "");
    if (KH) khView(v, p); if (S.phase === "trap") return v;
    var it = S.item || {}, key = "t" + p.team, ta = S.ans && S.ans[key];
    if ((S.phase === "intro" || S.phase === "ready") && k === "draw") {
      if (so) { var sd = player(S.drawers && S.drawers[Object.keys(S.drawers || {})[0]]); v.drawer = sd ? sd.id : ""; v.drawerName = sd ? sd.name : ""; }
      else if (S.drawers && !(p.team in S.drawers)) v.rest = 1; // (1.21) أكثر من ٣ فرق: فريقكم يرتاح هالجولة ويخمّن رسمات الباقين
      else { v.drawer = S.drawers && S.drawers[p.team]; var dp = player(v.drawer); v.drawerName = dp ? dp.name : ""; }
    }
    if (k === "year" && ["play", "reveal"].indexOf(S.phase) >= 0) { v.p = { tv: 1 };
      if (S.phase === "play" && S.yr) { var tk = yrEntOf(p); // (1.45) كل واحد يختار من جواله بنفس الوقت
        if (tk != null && !S.ans["y" + tk] && !yrLocked(tk)) v.p = { yr: 1, lo: S.yr.lo, hi: S.yr.hi, val: yrMid(), grp: tk === "g" ? 1 : 0, img: yrImgSrc() };
        else v.p = { tv: 1, wait: "", yw: 1, done: tk != null ? 1 : 0, lo: S.yr.lo, hi: S.yr.hi, img: yrImgSrc() }; } if (S.phase === "reveal" && S.res) { var yr0 = S.res.t[S.grp ? "g" : p.team]; v.p.pts = yr0 ? yr0.pts : 0; v.p.line = "السنة: " + S.res.y + (yr0 && yr0.v != null ? " — اخترتوا " + yr0.v : ""); } return v; }
    if (k === "mp" && (S.phase === "ready" || S.phase === "play")) v.pm = mgPre();
    if (S.phase === "play" && S.item) {
      if (k === "quick") { var stg = it.st[S.stage], mine = S.qa[S.stage][p.id]; v.p = { stage: S.stage, cond: stg.cond, cells: stg.cells, cols: stg.cols, mine: mine ? { i: mine.i, ok: mine.ok } : null, flash: S.flash ? stg.ok : null }; }
      else if (k === "order") { var ma = S.ans[p.id]; v.p = { t: it.t, r: S.hide ? "" : it.r, top: S.hide ? "" : it.top, bot: S.hide ? "" : it.bot, hide: S.hide ? 1 : 0, unk: it.unk ? 1 : 0, cards: it.sh.map(function (ci) { return it.it[ci][0]; }), mine: ma ? ma.d : null }; }
      else if (FD_LEN[k]) v.p = fdView(k, it, p);
      else if (k === "wh") v.p = whView(it, p);
      else if (k === "hl") { v.p = hlView(p); var hc = hlCount(); v.got = hc[0]; v.of = hc[1]; }
      else if (k === "mp") { v.p = mgView(p); var mc = mgCount(); v.got = mc[0]; v.of = mc[1]; }
      else if (k === "quiz") v.p = { q: it.q, opts: it.opts, cat: (window.JW_QCATS || {})[it.c] || "", mine: S.ans[p.id] ? S.ans[p.id].i : null };
      else if (k === "desc") {
        if (S.look) v.p = { look: 1, scene: it.n };
        else { var es = it.st[S.stage] || { o: [], e: [] }, em = S.qa[S.stage][p.id]; v.p = { stage: S.stage, n: it.st.length, q: es.q, o: es.o, e: es.e, ty: es.ty, mine: em ? { i: em.i, ok: S.flash ? em.ok : null } : null, flash: S.flash ? es.ok : null }; }
      }
      else if (k === "draw") {
        var di = drawerOf(p);
        if (di >= 0) {
          var bw = it.boards[di], gs = S.players.filter(function (q) { return q.online && canGuess(q, di); });
          v.p = { drawer: 1, w: bw.w, e: bw.e, tw: it.tw || null, open: S.open && S.open[di] ? 1 : 0, solved: !so && S.solved[di] ? { ms: S.solved[di].ms, by: (player(S.solved[di].by) || {}).name || "" } : null,
            got: so ? gs.filter(function (q) { return S.got[q.id] != null; }).length : 0, of: gs.length, gl: S.gl[di] || [] };
        } else {
          var bi = boardFor(p), dn = player(bi >= 0 && S.drawers[bi]), sv = !so && bi >= 0 && S.solved[bi];
          v.p = { drawer: 0, bi: bi, dn: dn ? dn.name : "", own: bi === p.team ? 1 : 0, dteam: bi >= 0 && !so ? tInfo(bi).name : "", s: bi >= 0 ? thin((S.draw[bi] || {}).s) : [], gl: bi >= 0 ? S.gl[bi] || [] : [], last: S.lastG[p.id] || null,
            done: bi >= 0 && boardDone(p, bi) ? 1 : 0, mine: so ? S.got[p.id] : sv && sv.by === p.id ? sv.ms : null, by: sv ? (player(sv.by) || {}).name || "" : "", ms: sv ? sv.ms : null };
        }
      } else {
        v.p = { sent: ta ? ta.v : null, sentBy: ta ? (player(ta.by) || {}).name : "", stage: S.stage };
        if (k === "price") { v.p.ic = it.ic; v.p.n = it.n; v.p.spec = it.spec; }
        if (k === "num") { v.p.q = it.q; v.p.u = it.u; }
        if (k === "snap") { v.p.kind = it.k; v.p.hint = snapHint(); }
        if (k === "pin") { v.p.q = it.q; v.p.vb = U.box((window.JW_VIEWS || {})[it.v] || [-170, -58, 180, 80]); }
        if (lead) v.p.sug = (S.sug[key] || []).map(function (x) { return { n: x.n, v: x.v }; });
        else { var my = (S.sug[key] || []).filter(function (x) { return x.by === p.id; })[0]; v.p.my = my ? my.v : null; }
      }
    }
    if (S.phase === "reveal" && S.res) { var r = S.res.t[p.team]; v.p = { pts: r ? r.pts : 0, mine: S.res.p && S.res.p[p.id] != null ? S.res.p[p.id] : null, line: revealLine(p) }; }
    if (S.phase === "board" || S.phase === "final") {
      v.board = ranked().map(function (x) { return { i: x.i, name: x.name, icon: x.icon, av: x.av, color: x.color, score: x.score, gw: x.gw }; }); if (duel()) v.duel = 1;
      if (S.phase === "final") { v.gt = KH ? khTable().map(function (x) { return { n: x.n, o: x.o }; }) : (S.plan || []).map(function (k, gi) { var o = {}, any = false; (S.hist || []).forEach(function (h) { if (h.gi === gi) Object.keys(h.pts).forEach(function (i) { o[i] = (o[i] || 0) + h.pts[i]; any = true; }); }); return any ? { n: GM[k].icon + " " + GM[k].name, o: o } : null; }).filter(Boolean); }
      if (S.phase === "final") { var L = leaders(); v.win = L.length > 1 && !(S.tie && S.tie.winKey != null) ? null : (S.tie && S.tie.winKey != null ? S.tie.winKey : L[0] && L[0].i); v.tied = L.length > 1 && !(S.tie && S.tie.winKey != null); }
    }
    return v;
  }
  function revealLine(p) {
    var k = cur(), it = S.item || {}, r = S.res && S.res.t[p.team];
    if (k === "price") return "السعر: " + U.fmtNum(it.p) + " ريال" + (r && r.v != null ? " — تقديركم " + U.fmtNum(r.v) : "");
    if (k === "num") return "الجواب: " + U.fmtNum(it.a) + " " + (it.u || "") + (r && r.v != null ? " — تقديركم " + U.fmtNum(r.v) : "");
    if (k === "pin") return r && r.d != null ? "بعدكم عن المكان: " + U.fmtNum(Math.round(r.d)) + " كم" : "ما ثبّتوا دبوس";
    if (k === "snap") return "الجواب: " + it.a + (r && r.v ? " — جوابكم «" + r.v + "» " + (r.ok ? "✅" : "❌") : "");
    if (k === "quiz") return "الصح: " + (it.opts ? it.opts[it.ok] : "");
    if (FD_LEN[k]) return fdLine(k, it, p);
    if (k === "wh") return whLine(it, p);
    if (k === "hl") return hlLine(p);
    if (k === "mp") return mgLine(p);
    if (k === "quick") return "مجموعك بالمراحل الثلاث";
    if (k === "draw") {
      var bd = it.boards || {}, sec = function (ms) { return (Math.round(ms / 100) / 10) + " ث"; };
      if (solo()) {
        var mb = Object.keys(bd)[0], w0 = mb != null ? bd[mb] : {}, dr = S.res.dr;
        if (S.drawers && S.drawers[mb] === p.id) return "رسمت «" + w0.w + "» " + (w0.e || "") + (dr ? " — عرفها " + dr.got + " من " + dr.of : "");
        return (S.got[p.id] != null ? "عرفتها بـ " + sec(S.got[p.id]) + " — " : "") + "الكلمة: " + (w0.w || "") + " " + (w0.e || "");
      }
      var own = bd[p.team]; if (!own) return "";
      return "كلمتكم: " + own.w + " " + (own.e || "") + " — " + (r && r.ms != null ? "عرفها " + r.by + " بـ " + sec(r.ms) : "محد عرفها 😅");
    }
    if (k === "order") { var e1 = S.res.inv && S.res.inv[p.id]; return e1 == null ? "ما رتّبت" : e1 === 0 ? "🎯 ترتيب كامل!" : e1 === 1 ? "غلطة وحدة — بطاقتين متبادلة" : U.cnt(e1, "غلطة وحدة", "غلطتين", "غلطات", "غلطة") + " بالترتيب"; }
    if (k === "desc") { var okn = S.res.ok && S.res.ok[p.id]; return okn != null ? "جاوبت صح " + okn + " من " + (it.st || []).length : "ما جاوبت"; }
    return "";
  }
  function snapHint() {
    var it = S.item || {}, a = String(it.a || "").replace(/\s+/g, ""), out = [];
    if (S.stage >= 1) out.push("✏️ " + a.length + " حروف" + (/\s/.test(it.a || "") ? " (كلمتين)" : ""));
    if (S.stage >= 2) out.push("🔤 أول حرف: «" + String(it.a || "").charAt(0) + "»");
    return out.join(" · ");
  }
  var tvSink = null; // (1.45) جوال افتراضي على التلفزيون (jw-tv.js) لكل لاعب تلفزيون
  function sendTo(p) { if (!p) return; if (p.tv) { if (tvSink) tvSink(p.id, viewFor(p)); return; } if (net) net.send(p.id, viewFor(p)); }
  window.addEventListener("message", function (e) {
    var d = e.data; if (!d || d.jwtv !== 1 || typeof d.pid !== "string") return;
    var fr = document.getElementById("jw-vpf"); if (!fr || e.source !== fr.contentWindow) return;
    var p = player(d.pid); if (p && p.tv) onMsg(d.pid, d.m);
  });
  function broadcast() { S.players.forEach(sendTo); }
  function broadcastTeam(i) { members(i).forEach(sendTo); }
  setInterval(function () { if (["play", "intro", "ready", "trap"].indexOf(S.phase) >= 0) broadcast(); }, 5000);

  window.JW_CORE = {
    S: function () { return S; }, save: save, hold: hold, go: go, advance: advance, next: next, startSession: startSession, redoRound: redoRound, adjust: adjust, applyRes: applyRes,
    bank: bank, playable: playable, custom: custom, saveCustom: saveCustom, stale: stale, packs: packs, TYPES: TYPES,
    player: player, members: members, onlineIn: onlineIn, isLead: isLead, liveTeams: liveTeams, tInfo: tInfo, tLabel: tLabel, ensureTeams: ensureTeams, smallestTeam: smallestTeam,
    cur: cur, plan: plan, dur: dur, timeLeft: timeLeft, setTimer: setTimer, ranked: ranked, leaders: leaders, duel: duel, gameWins: gameWins, revPick: revPick, revenge: revenge, standings: standings, finish: finish, record: record,
    snapHint: snapHint, inv: inv, ordBest: ordBest, UNK_SEC: UNK_SEC, broadcast: broadcast, solo: solo, eyeQs: eyeQs, canGuess: canGuess, boardFor: boardFor, drawerOf: drawerOf, drawDur: drawDur, lookDur: lookDur, artAward: artAward, topTeam: topTeam, emo: emo, sendTo: sendTo, startNet: startNet, newRoomCode: newRoomCode, netStatus: function () { return netStatus; },
    whPts: whPts, whCD: whCD, whPool: whPool, whKinds: whKinds, whStats: whStats, whBest: whBest, WH_MODES: WH_MODES, WH_ANCH: WH_ANCH, fdBest: fdBest, fdStats: fdStats, fdLvlName: FD_LV, fdBuckets: FD_BUCKETS, fdHint: fdHint, fdSetup: fdSetup,
    mgView: mgView, mgTitles: mgTitles, mgCount: mgCount, mgStart: mgStart,
    kh: { on: KH, pos: khPos, rank: rankOn, cfg: khCfg, cap: khCap, need: khNeed, due: khDue, board: khBoard, roundEnd: roundEnd, table: khTable, src: khSrc, names: khNames, count: khCount, skip: khSkip, rq: khRq, lateOf: khIsLate, max: khFull },
    hlTitles: hlTitles, viewFor: viewFor, hlReport: hlReport, hlReps: hlReps, hlRepDone: hlRepDone, hlCount: hlCount, hlSureLeft: hlSureLeft, hlIn: hlIn, HL_T: HL_T,
    yrF: yrF, yrPts: yrPts, yrOk: yrOk, yrFail: yrFail, yrItem: yrItem, yrRec: yrRec, yrEnts: yrEnts, yrTurnKey: yrTurnKey, yrTvEnt: yrTvEnt, playOn: playOn, setTvSink: function (f) { tvSink = f; }, yrLib: yrLib, addTv: addTv, canStart: canStart, roundsOf: roundsOf, phoneOn: phoneOn, YR_CURVE: YR_CURVE,
    names: function () { return NAMES_IN; }, setSolo: setSolo, setTName: setTName, locked: function () { return !!(OUT && OUT.fam); }, newer: function () { return newer; }, PROTO: PROTO, outside: function () { return OUT; }, nT: nT, LV: LV, GM: GM, ORDER: ORDER, net: function () { return net; }
  };
  var render = function () { if (window.JW_VIEW) window.JW_VIEW.render(); };
  var renderStatus = function () { if (window.JW_VIEW) window.JW_VIEW.status(); };
  var toast = function (m) { if (window.JW_VIEW) window.JW_VIEW.toast(m); };
  var confetti = function (b) { if (window.JW_VIEW) window.JW_VIEW.confetti(b); };
  var snapSound = function () { if (window.JW_VIEW) window.JW_VIEW.snapSound(); };
  var sfx = {}; // أصوات الشاشة (jw-tv.js) — بدون Proxy عشان متصفحات التلفزيونات القديمة
  ["join", "ready", "whoosh", "board", "start", "stage", "tick", "good", "bad", "pop", "miss", "sug", "reveal", "win"].forEach(function (k) { sfx[k] = function () { if (window.JW_VIEW && window.JW_VIEW.sfx[k]) window.JW_VIEW.sfx[k](); }; });

  /* ---------------- البداية ---------------- */
  ensureTeams();
  S.players.forEach(function (p) { p.online = !!p.tv; }); // لاعبين التلفزيون (1.14) دايم موجودين
  /* (1.13) جلسة محفوظة من قبل التحديث: التقييم بالنجوم و«أدق وصف» القديمة ترجع لبداية الجولة بالشكل الجديد */
  if (S.phase === "rate" || (S.phase === "play" && ((cur() === "draw" && !(S.item && S.item.boards)) || (cur() === "desc" && !(S.item && S.item.st))))) { S.phase = "ready"; setupRound(); setTimer(4); }
  if (S.timer && !S.paused && S.timer.endsAt < Date.now() && S.phase === "play") S.timer.endsAt = Date.now() + 10000;
  khLoad();
  if (S.phase !== "lobby" && S.phase !== "final" && (!S.plan || !S.plan.length)) S.phase = "lobby";
  window.addEventListener("load", function () { startNet(); render(); setInterval(tick, 250); });
})();
