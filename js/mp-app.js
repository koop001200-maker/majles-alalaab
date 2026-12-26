/* «وين هذي؟» — الصفحة الأولى، الردهة، شاشة العرض، وجوال اللاعب (المضيف أو غيره). المنطق بـmp-game.js والغرفة بـmp-room.js.
 * wayn.html = الصفحة الأولى/شاشة المضيف · ?room=الرمز&k=البصمة = لاعب · &host=1 = جوال المضيف · &tv=1 = شاشة عرض بس */
(function () {
  "use strict";
  var C = window.MP_CFG, G = window.MP_GAME, M = window.JW_MP, N = window.MAFIA_NET, RM = window.MP_ROOM, MAP = window.MP_MAP, params = new URLSearchParams(location.search), $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var code = String(params.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4), watch = !!code && params.get("tv") === "1", phone = !!code && !watch, P = params.get("p") ? "_" + String(params.get("p")).replace(/\W/g, "") : "";
  document.body.classList.toggle("phone", phone); document.body.classList.add(phone ? "mp-ph" : "mp-tv");

  /* ---------------- حالة الصفحة ---------------- */
  var V = null, room = null, cl = null, seat = null, snap = null, taking = null, mode = "wait", err = "", busy = false, sheet = "", armed = "", endsAt = 0, net = "connecting", atHome = !code, pick = null, draft = !code && N.ok ? RM.fresh() : null, fails = 0;
  var small = window.matchMedia && matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820, dev = small ? "phone" : "tv"; try { var dv = localStorage.getItem("mp_dev"); if (dv === "tv" || dv === "phone") dev = dv; } catch (e) {}
  var ME = "mp_me_v1" + P, me = {}; try { me = JSON.parse(localStorage.getItem(ME) || "{}") || {}; } catch (e) {}
  if (typeof me !== "object" || Array.isArray(me)) me = {}; if (!me.rooms || typeof me.rooms !== "object" || Array.isArray(me.rooms)) me.rooms = {}; if (typeof me.name !== "string") me.name = ""; if (G.AV.indexOf(me.av) < 0) me.av = G.AV[Math.floor(Math.random() * G.AV.length)];
  function saveMe() { var k = Object.keys(me.rooms); if (k.length > 6) k.slice(0, k.length - 6).forEach(function (c) { if (c !== code) delete me.rooms[c]; }); try { localStorage.setItem(ME, JSON.stringify(me)); } catch (e) {} }
  function keep() { var s = ""; ["ps", "mq", "local", "p"].forEach(function (k) { if (params.get(k)) s += "&" + k + "=" + encodeURIComponent(params.get(k)); }); return s; }
  function link(c, k) { return location.origin.replace(/^null$/, "file://") + location.pathname + "?room=" + c + (k ? "&k=" + k : "") + keep().replace(/&p=[^&]*/, ""); }
  function to(q) { location.href = location.pathname + q + (q ? keep() : keep() ? "?" + keep().slice(1) : ""); }
  function toast(t) { var el = $("#toast"); if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); } el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 2600); }

  /* ---------------- الاستقبال والإرسال ---------------- */
  function send(o) { if (room) room.local(o); else if (cl) cl.send(o); }
  function act(m) { if (room && !phone) room.act(m); else send({ t: "act", m: m }); }
  function got(m) {
    if (m.t === "state") {
      if (V && (m.gen < V.gen || m.gen === V.gen && (m.up < V.up || m.up === V.up && m.seq < V.seq))) return; // نسخة قديمة وصلت متأخرة
      var old = V; V = m; hello.t = "ping"; hello.g = m.gen; mode = "in"; busy = false; err = ""; endsAt = Date.now() + (m.rest || 0); if (!old || old.phase !== m.phase) { armed = ""; if (m.phase !== "LOBBY") sheet = ""; }
      if (!m.tok || pick && (pick.tok !== m.tok || m.mine != null || m.phase !== "QUESTION")) pick = null; maps(); far(); render();
    } else if (m.t === "nojoin") { if (mode === "kicked") return; mode = "join"; V = null; render(); }
    else if (m.t === "err") { busy = false; if (mode === "in") toast(m.m); else { err = m.m; mode = "join"; render(); } }
    else if (m.t === "kicked" || m.t === "closed") { mode = m.t; V = null; snap = null; render(); } else if (m.t === "bak") snap = m.snap;
  }
  function maps() { // خريطة السؤال، والجاي بدري. والنتيجة توصل المضيف
    if (!V) return; [[V.map, V.mc], [V.pre, V.pc]].forEach(function (x) { if (!x[0]) return; var id = x[0], told = V.me && maps.t[V.tok + id + V.up]; if (told) return; MAP.load(id, x[1], function (m, ok) { if (V && V.me && (V.map === m || V.pre === m)) { if (ok) maps.t[V.tok + m + V.up] = 1; send({ t: "ld", m: m, ok: ok ? 1 : 0 }); } if (V && V.map === m) render(); }); });
  }
  maps.t = {};
  function far() { if (V && V.r) MAP.wide(V.r.m, function () { render(); }); }

  /* ---------------- التشغيل ---------------- */
  function status(s) { net = s; line(); }
  function boot() {
    if (!N.ok) { mode = "nocrypto"; render(); return; }
    if (watch) { N.newKeys().then(function (k) { cl = RM.client(code, { pid: N.rid(16), priv: k.priv, pub: k.pub }, params.get("k") || "", { hello: { t: "watch" }, onMsg: got, onStatus: status }); }); render(); return; }
    if (phone) {
      var go = function () { var R = RM.load(); if (params.get("host") === "1" && R && R.code === code && R.mode === "phone") hostHere(R); else joinHere(); }; render();
      if (me.rooms[code] && me.rooms[code].priv) { seat = me.rooms[code]; go(); return; }
      N.newKeys().then(function (k) { seat = { pid: N.rid(16), priv: k.priv, pub: k.pub }; me.rooms[code] = seat; saveMe(); go(); }); return;
    }
    var o = RM.load(); if (o && o.mode === "tv" && Date.now() - o.at < 6 * 36e5) open(o, Date.now() - o.at > 15000); else render(); // الشاشة تحدّثت: ترجع لنفس الغرفة
  }
  var hello = { t: "hello", g: 0 }; // g = رقم المضيف اللي نتبعه: لو رجع المضيف القديم يعرف إن الغرفة انتقلت
  function joinHere() { cl = RM.client(code, seat, params.get("k") || "", { hello: hello, onMsg: got, onStatus: status }); }
  function hostHere(R) { R.local = R.local || seat.pid; if (Date.now() - R.at > 15000 && R.seats[R.local]) { mode = "check"; render(); RM.superseded(code, seat, R.gen).then(function (g) { if (g) lost(); else open(R); }); } else open(R); }
  function open(R, check) {
    RM.engine().then(function (eng) {
      room = RM.make(R, eng, { onLocal: got, onStatus: status, onErr: toast, onChange: function () { if (!phone) { got(room.pub()); } else if (V && V.k !== room.print()) send({ t: "hello" }); else if (mode === "join") render(); }, onWake: function (gap) { if (gap > RM.T.away) verify(R); } });
      window.MP_APP.room = room; atHome = false; if (phone) send({ t: "hello" }); else got(room.pub()); if (check) verify(R);
    }, function () { mode = "nodata"; render(); if (++fails < 6) setTimeout(function () { mode = "wait"; open(R, check); }, 2500); });
  }
  /* كنت مضيف ونمت أو انقطع نتي: يمكن جوال ثاني استلم الغرفة، فأرجع له بدل ما يصير فيه مضيفين */
  function verify(R) {
    if (!room || verify.on) return; verify.on = true; var r = room, ask = seat ? Promise.resolve(seat) : N.newKeys().then(function (k) { return { pid: N.rid(16), pub: k.pub }; }); r.setHold(true);
    ask.then(function (s) { return RM.superseded(R.code, s, R.gen); }).then(function (g) { verify.on = false; if (room !== r) return; if (g) lost(R); else r.setHold(false); });
  }
  function lost(R) { if (room) { room.close(); room = window.MP_APP.room = null; } RM.drop(); V = null; if (!phone) { location.replace(location.pathname + "?room=" + R.code + "&tv=1" + keep()); return; } mode = "wait"; render(); joinHere(); }
  setInterval(function () { // المضيف ساكت ٣٠ ثانية، ونسخة الغرفة عندي: أستلمها
    if (room || !cl || !phone || mode !== "in" || !V || !cl.last()) return; var q = Date.now() - cl.last(); line(); if (q > 8000) hello.t = "hello";
    if (snap && q > RM.take.take && !taking && !document.hidden) taking = RM.takeover(code, { pid: seat.pid, priv: seat.priv, pub: seat.pub }, snap, function () { cl.close(); location.replace(location.pathname + "?room=" + code + "&host=1" + keep()); });
    if (taking && q < 5000) { taking.close(); taking = null; }
  }, 1000);
  function create() { if (busy) return; busy = true; if (room) { room.close(true); room = null; V = null; } RM.create(dev).then(function (R) { busy = false; if (dev === "tv") open(R); else { RM.save(R); to("?room=" + R.code + "&host=1"); } }); }

  /* ---------------- قطع الواجهة ---------------- */
  function btn(a, t, cls, dis) { return '<button type="button" class="btn ' + (cls || "") + '" data-a="' + a + '"' + (dis ? " disabled" : "") + ">" + t + "</button>"; }
  function man(id) { return V.players.filter(function (p) { return p.id === id; })[0] || { name: "لاعب", av: "🙂" }; }
  function stat() { return { online: "🟢 الغرفة جاهزة", local: "🟢 الغرفة جاهزة", offline: "🔴 ما فيه إنترنت، نحاول من جديد…" }[net] || "🟡 نجهّز الغرفة…"; }
  function trouble() { if (net === "offline") return "🔴 ما فيه إنترنت، نحاول من جديد…"; if (net === "badkey") return "🔴 الرمز قديم. امسح الباركود من جديد"; return !room && cl && cl.last() && Date.now() - cl.last() > 12000 ? "🟡 انقطع المضيف، ننتظره شوي…" : ""; }
  function line() { var a = $("#mp-st"), b = $("#mp-net"); if (a) a.textContent = stat(); if (b) { b.textContent = trouble(); b.hidden = !b.textContent; } }
  function qr(t) { try { var q = window.qrcode(0, "M"); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { return ""; } }
  function card(v, extra) { return '<div class="join s-inv mp-join"><h2>📱 ادخلوا بجوالاتكم</h2><div class="qr">' + (v.k ? qr(link(v.code, v.k)) : "") + '</div><div class="codebig" dir="ltr">' + v.code.split("").map(function (c) { return "<i>" + esc(c) + "</i>"; }).join("") + '</div><p class="net" id="mp-st">' + stat() + "</p>" + (extra || "") + "</div>"; }
  function chip(p, x) { return '<span class="mp-man' + (p.on ? "" : " off") + (V.me && p.id === V.me.id ? " me" : "") + '"><i>' + p.av + "</i>" + esc(p.name) + (p.id === V.host ? " 👑" : "") + (p.on ? "" : " <small>منقطع</small>") + (x || "") + "</span>"; }
  function men(h) { return '<div class="mp-men">' + V.players.map(function (p) { return chip(p, h && p.id !== V.host ? '<button type="button" data-kick="' + p.id + '" aria-label="أخرج ' + esc(p.name) + '">×</button>' : ""); }).join("") + "</div>"; }
  var CAT = { country: "دول العالم", region: "مناطق المملكة", city_sa: "مدن سعودية", city_world: "مدن العالم" };
  function settings(s) {
    var c = function (k, v, t, on) { return '<button type="button" class="chip" data-set="' + k + '" data-v="' + v + '" aria-pressed="' + !!on + '">' + t + "</button>"; }, row = function (t, sm, b) { return '<div class="field"><span class="label">' + t + (sm ? " <small>" + sm + "</small>" : "") + '</span><div class="chips">' + b + "</div></div>"; };
    return row("وش نسأل عنه؟", "", c("cat", "", "🎲 منوّع", !s.cats.length) + M.TYPES.map(function (t) { return c("cat", t, CAT[t], s.cats.indexOf(t) >= 0); }).join("")) + row("الصعوبة", "", c("level", "mix", "متدرج", s.level === "mix") + c("level", "hard", "صعب", s.level === "hard")) +
      row("عدد الأسئلة", "", M.COUNTS.map(function (x) { return c("n", x, x, s.n === x); }).join("")) + row("وقت السؤال", "", M.TIMES.map(function (x) { return c("len", x, x + " ث", s.len === x); }).join("")) + row("التلميح", "يطلع بنص الوقت", c("hints", 1, "إيه", s.hints) + c("hints", 0, "لا", !s.hints)) + row("تحدي المحترفين", "الخريطة ملفوفة", c("rot", 1, "إيه", s.rot) + c("rot", 0, "لا", !s.rot));
  }
  function modal(s) {
    if (sheet === "src") return '<div class="modal-back" data-back><div class="modal mp-set mp-src" role="dialog" aria-modal="true" aria-label="المصادر"><h2>📚 مصادر الخرائط</h2><ul>' + C.src.map(function (x) { return "<li><b>" + esc(x[0]) + "</b><small>" + esc(x[2]) + ' · <span dir="ltr">' + esc(x[1].replace(/^https:\/\/(www\.)?/, "").split("/")[0]) + "</span></small></li>"; }).join("") + "</ul>" + btn("close", "تم ✓", "go") + "</div></div>";
    if (sheet !== "set") return ""; var d = function (k, t) { return '<button type="button" class="chip" data-dev="' + k + '" aria-pressed="' + (dev === k) + '">' + t + "</button>"; };
    return '<div class="modal-back" data-back><div class="modal mp-set" role="dialog" aria-modal="true" aria-label="الإعدادات"><h2>⚙️ إعدادات ' + C.name + '</h2><div class="sgrid">' + settings(s) + (atHome ? '<div class="field"><span class="label">هذا الجهاز</span><div class="chips">' + d("tv", "📺 شاشة عرض") + d("phone", "📱 جوالي وألعب منه") + '</div></div><form id="mp-code" class="field"><label class="label" for="mp-cc">عندك رمز غرفة؟</label><div class="chips"><input id="mp-cc" maxlength="4" dir="ltr" autocapitalize="characters" autocomplete="off" placeholder="K7WD"><button class="btn sm" type="submit">ادخل</button><button class="btn sm" type="button" data-a="screen">اعرضها هنا</button></div></form>' : "") + "</div>" + btn("close", "تم ✓", "go") + "</div></div>";
  }
  function bar() { return phone ? "" : '<header class="bar"><div class="bar-r"><span class="logo-s">' + C.name + '</span></div><div class="bar-l">' + (V && !atHome ? '<span class="pill code" dir="ltr">🔑 ' + esc(V.code) + "</span>" : "") + (room && !atHome && V && V.phase === "LOBBY" ? btn("set", "⚙️", "sm") : "") + (room && V && live() ? btn(V.paused ? "resume" : "pause", V.paused ? "▶ كمّل" : "⏸ وقّف", "sm") + btn("abort", armed === "abort" ? "متأكدين؟" : "إنهاء", "sm") : "") + "</div></header>"; }
  function live() { return !!V && ["QUESTION", "REVEAL", "SCORES"].indexOf(V.phase) >= 0; }

  /* ---------------- الشاشات ---------------- */
  function vHome() {
    var o = room ? { code: room.code() } : N.ok && RM.load(); if (o && !room && Date.now() - o.at > 6 * 36e5) o = null;
    return bar() + '<section class="home mj-home" data-mjhome="mp" data-mjback><div class="emoji-row mj-emb" aria-hidden="true"><span>🗺️</span><span>📍</span><span>🧭</span></div><h1 class="title mj-title">' + C.name + '</h1><p class="subtitle mj-sub">' + C.sub + "</p>" + (N.ok ? MAJLIS_HOME.acts({ key: "mp", wrap: "home-stack", resume: o ? { a: 'data-a="goon"', t: "كمّل غرفة " + o.code } : null, start: { a: 'data-a="play"' }, more: [{ a: 'data-a="set"', t: "⚙️ الإعدادات" }, { a: 'data-a="src"', t: "📚 المصادر" }] }) : '<p class="error">افتحوا الموقع برابط https</p>') + "</section>" + modal((room ? room.state() : draft || G).set || G.DEF);
  }
  function vJoin() {
    var h = params.get("host") === "1" && room; return (h ? '<div class="mf-nav"></div>' : "") + '<section class="mp-jn"' + (h ? ' data-mjhome="mp" data-mjback' : "") + ">" + (h ? card({ code: code, k: room.print() }) : "<h1>" + C.name + '</h1><p>غرفة <b dir="ltr">' + esc(code) + "</b></p>") + '<form id="mp-jf" autocomplete="off"><button type="button" class="mp-av" data-a="face" aria-label="غيّر وجهك">' + me.av + '</button><label class="label" for="mp-jn">اسمك</label><input id="mp-jn" maxlength="14" enterkeyhint="go" value="' + esc(me.name) + '" placeholder="مثلاً: أبو فهد">' + (err ? '<p class="error" role="alert">' + esc(err) + "</p>" : "") + '<button class="btn go big" type="submit"' + (busy ? " disabled" : "") + ">ادخل</button></form></section>";
  }
  function vLobby() {
    var n = V.players.length, h = phone ? V.me && V.me.host : !!room, st = h ? '<div class="lfoot">' + (phone ? btn("set", "⚙️ الإعدادات") : "") + '<button type="button" class="btn go big mj-cta" data-a="start"' + (V.why ? " disabled" : " data-nav-first") + ">" + (phone && V.why ? V.why : "ابدأ اللعب 🎮") + "</button></div>" : phone ? '<p class="mp-wait">' + (V.why || "جاهزين! المضيف يبدأ اللعبة") + "</p>" : "";
    var box = '<div class="plist mp-pl"><h2>اللاعبين <span>' + n + "</span></h2>" + (n ? men(h) : "") + '<p class="empty">' + (!n ? "امسحوا الرمز بالجوال وادخلوا بأسمائكم 📱" : V.why || "جاهزين! 🎉") + "</p></div>";
    if (phone) return (room ? '<div class="mf-nav"></div>' : "") + '<section class="mp-lob"' + (room ? ' data-mjhome="mp" data-mjback' : "") + ">" + (V.me.host ? card(V, btn("copy", "📋 انسخ الرابط", "sm")) : '<p class="mp-hi"><b>' + V.me.av + " هلا " + esc(V.me.name) + '</b> · غرفة <span dir="ltr">' + V.code + "</span></p>") + box + "</section>" + st + modal(V.set);
    return bar() + '<section class="lobby mp-tl" data-mjhome="mp" data-mjback>' + card(V, room ? btn("newroom", armed === "newroom" ? "متأكدين؟ يطلع الكل" : "🔑 غرفة جديدة", "sm") : "") + box + st + "</section>" + modal(V.set);
  }
  function head() { return '<header class="mp-h"><b>السؤال ' + (V.i + 1) + "<small>/" + V.n + "</small></b>" + (V.dbl ? '<span class="mp-x2">الأخير: النقاط دبل</span>' : "") + (V.phase === "QUESTION" && V.q ? '<span class="mp-cnt">جاوب ' + V.cnt[0] + " من " + V.cnt[1] + "</span>" : "") + (V.total ? '<b class="mp-time" id="mp-time" aria-hidden="true">' + left() + "</b>" : "") + "</header>"; }
  function left() { return Math.max(0, Math.ceil((V.paused ? V.rest : endsAt - Date.now()) / 1000)); }
  function opts() {
    var r = V.r, mine = pick ? pick.k : V.mine; return '<div class="mp-op">' + V.q.o.map(function (o) {
      var c = r ? (o.k === r.c ? " ok" : o.k === mine ? " no" : " dim") : o.k === mine ? " mine" : "", t = "<b>" + (r ? o.k === r.c ? "✓ " : o.k === mine ? "✗ " : "" : "") + esc(o.n) + "</b>" + (r && r.who[o.k].length ? '<span class="mp-who">' + r.who[o.k].map(function (id) { var p = man(id); return '<i title="' + esc(p.name) + '">' + p.av + "</i>"; }).join("") + "</span>" : "");
      return phone ? '<button type="button" class="mp-o' + c + '" data-k="' + o.k + '"' + (r || mine != null || V.me.late || V.paused ? " disabled" : "") + ">" + t + "</button>" : '<div class="mp-o' + c + '">' + t + "</div>"; }).join("") + "</div>";
  }
  function say() { // السطر اللي تحت السؤال
    var r = V.r, m = r && r.me; if (V.paused) return "⏸ وقفنا شوي"; if (r) { var t = phone && !V.me.late ? m && m.ok ? "✓ جبتها! +" + m.pts + (m.bn ? " · سلسلة " + m.run : "") + "." : m && m.near ? "✗ قريبة… جارتها." : V.mine != null ? "✗ غلط." : "ما جاوبت." : ""; return (t ? "<b>" + t + "</b> " : "") + "<span>هذي " + esc(r.n) + ". " + esc(r.f) + "</span>"; }
    if (phone && V.me.late) return "تدخل معهم من السؤال الجاي"; return V.q.h ? "💡 تلميح: " + esc(V.q.h) : phone && (pick || V.mine != null) ? "وصل جوابك، ننتظر الباقين" : "&nbsp;";
  }
  function vPlay() {
    var lob = !phone ? bar() : "", ctl = phone && V.me.host ? '<div class="mp-ctl">' + btn(V.paused ? "resume" : "pause", V.paused ? "▶ كمّل" : "⏸ وقّف", "sm") + btn("abort", armed === "abort" ? "متأكد؟" : "إنهاء اللعبة", "sm") + "</div>" : "";
    if (V.phase === "SCORES") return lob + '<section class="mp-g">' + head() + '<h2 class="stitle">الترتيب</h2>' + table() + (V.soon ? '<p class="mp-soon">الجاي آخر سؤال، ونقاطه دبل!</p>' : "") + ctl + "</section>";
    return lob + '<section class="mp-g q">' + head() + MAP.html(V) + '<div class="mp-side"><h2 class="mp-ask">' + (V.q ? esc(V.q.ask) : "&nbsp;") + "</h2>" + (V.q ? opts() + '<p class="mp-say" role="status">' + say() + "</p>" : '<p class="mp-say">نبدأ أول ما توصل الخريطة للكل…</p>') + ctl + "</div></section>";
  }
  function table() { return '<ol class="mp-tb' + (V.board.length > 8 ? " two" : "") + '">' + V.board.map(function (b) { var p = man(b.id); return '<li class="' + (V.me && b.id === V.me.id ? "me" : "") + (p.on ? "" : " off") + '"><b>' + b.rk + "</b><i>" + p.av + "</i><span>" + esc(p.name) + "</span><em>" + (live() ? (b.up > 0 ? "▲" + b.up : b.up < 0 ? "▼" + -b.up : "") + (b.add ? ' <bdi dir="ltr">+' + b.add + "</bdi>" : "") : b.ok + " صح") + "</em><strong>" + b.pts + "</strong></li>"; }).join("") + "</ol>"; }
  function vOver() {
    var t = V.titles, nm = function (x) { var L = x.ids.map(function (i) { return esc(man(i).name); }), n = L.length; return n > 3 ? L.slice(0, 2).join(" و") + " و" + (n - 2) + " معهم" : L.join(" و"); }, w = V.board.filter(function (b) { return b.rk === 1 && b.pts > 0; }), h = phone ? V.me && V.me.host : !!room;
    return bar() + '<section class="mp-g"><h2 class="stitle">' + (w.length ? "🏆 " + w.map(function (b) { return esc(man(b.id).name); }).join(" و") : "خلصت اللعبة") + "</h2>" + table() + '<div class="mp-ti">' + (t.traveler ? "<p><b>الرحّالة</b> " + nm(t.traveler) + "</p>" : "") + (t.local ? "<p><b>ولد الديرة</b> " + nm(t.local) + "</p>" : "") + (t.hard ? "<p><b>أصعب شكل</b> " + esc(t.hard.n) + "</p>" : "") + "</div>" + (h ? '<div class="lfoot"><button type="button" class="btn go big" data-a="again" data-nav-first' + (V.why ? " disabled" : "") + ">جولة ثانية</button>" + btn("lobby", "الغرفة والإعدادات") + "</div>" : '<p class="mp-wait">المضيف يبدأ جولة ثانية</p>') + "</section>";
  }
  var MSG = { wait: ["🗺️", "ندخل الغرفة…"], check: ["🗺️", "نرجّع الغرفة…"], kicked: ["🚪", "المضيف طلّعك من الغرفة"], closed: ["🚪", "انقفلت الغرفة"], nocrypto: ["🔒", "افتح الموقع برابط https"], nodata: ["📡", "ما قدرنا نحمّل الأسئلة. تأكد من النت"] };
  function render() {
    var h, k; if (atHome) { h = vHome(); k = "home" + sheet; } else if (mode === "join") { h = vJoin(); k = "join"; } else if (mode === "in" && V) { h = V.phase === "LOBBY" ? vLobby() : V.phase === "GAME_OVER" ? vOver() : vPlay(); k = V.phase === "LOBBY" ? "L" + sheet : V.phase === "GAME_OVER" || V.phase === "SCORES" ? V.phase : "Q" + V.tok + MAP.ready(V.map); }
    else { var m = MSG[mode] || MSG.wait; h = bar() + '<section class="mp-msg"><div>' + m[0] + "</div><h2>" + m[1] + "</h2>" + (mode === "kicked" || mode === "closed" ? btn("home", "الصفحة الأولى", "go") : "") + "</section>"; k = "m" + mode; }
    var f = document.activeElement && document.activeElement.id === "mp-jn" && k === "join" ? document.activeElement.value : null; document.body.setAttribute("data-ph", V && !atHome ? V.phase : atHome ? "home" : mode);
    window.MAJLIS_PAINT($("#app"), h + '<p id="mp-net" role="status"' + (trouble() && !atHome ? ">" + trouble() : " hidden>") + "</p>", k); if (f !== null && $("#mp-jn").value !== f) $("#mp-jn").value = f; if (window.MAJLIS && MAJLIS.refit) MAJLIS.refit(); MAP.run();
  }
  setInterval(function () { var t = $("#mp-time"); if (t && V) { t.textContent = left(); t.classList.toggle("hot", V.phase === "QUESTION" && left() <= 3); } }, 200);

  /* ---------------- الأزرار ---------------- */
  function arm(k, fn) { if (armed === k) { armed = ""; fn(); } else { armed = k; setTimeout(function () { if (armed === k) { armed = ""; render(); } }, 4000); render(); } }
  function set(m) { if (room && !atHome || phone) act(m); else { var S = room ? room.state() : draft, e = G.act(S, "@tv", m, Date.now()); if (e) toast(e); RM.keepSet(S); render(); } }
  function enter(tv) { var c = $("#mp-cc").value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 4) { toast("الرمز 4 خانات"); return; } to("?room=" + c + (tv ? "&tv=1" : "")); }
  document.addEventListener("click", function (e) {
    if (e.target.classList && e.target.classList.contains("modal-back")) { sheet = ""; render(); return; } var b = e.target.closest && e.target.closest("button"); if (!b || b.disabled) return; var d = b.dataset;
    if (d.set) { var v = d.v; set({ a: "set", k: d.set, v: d.set === "hints" || d.set === "rot" ? v === "1" : d.set === "n" || d.set === "len" ? +v : v }); return; } if (d.dev) { dev = d.dev; try { localStorage.setItem("mp_dev", dev); } catch (x) {} render(); return; } if (d.kick) { act({ a: "kick", id: d.kick }); return; }
    if (d.k && V && V.phase === "QUESTION" && !pick && V.mine == null) { pick = { tok: V.tok, k: +d.k }; act({ a: "ans", q: V.tok, k: +d.k }); render(); return; }
    switch (d.a) {
      case "play": var o = room || RM.load(); if (o && !room && Date.now() - o.at > 6 * 36e5) o = null; if (o) { if (armed !== "play") toast("غرفتكم الحالية تنقفل. اضغط مرة ثانية"); arm("play", create); } else create(); break;
      case "goon": if (room) { atHome = false; got(room.pub()); if (V.paused) act({ a: "resume" }); } else { var R = RM.load(); if (R.mode === "phone") to("?room=" + R.code + "&host=1"); else open(R, true); } break;
      case "newroom": arm("newroom", create); break; case "set": case "src": sheet = d.a; render(); break; case "close": sheet = ""; render(); break; case "screen": enter(true); break;
      case "start": case "again": case "pause": case "resume": case "lobby": act({ a: d.a }); break; case "abort": arm("abort", function () { act({ a: "abort" }); }); break;
      case "face": me.av = G.AV[(G.AV.indexOf(me.av) + 1) % G.AV.length]; me.name = $("#mp-jn").value; saveMe(); render(); break;
      case "copy": try { navigator.clipboard.writeText(link(V.code, V.k)).then(function () { toast("انتسخ الرابط"); }, function () { toast("ما قدرت أنسخ"); }); } catch (x) { toast("ما قدرت أنسخ"); } break;
      case "home": if (atHome) { try { sessionStorage.setItem("majlis_fresh", "jw"); } catch (x) {} location.href = "jawlat.html"; break; } if (phone || watch) { if (room && live() && !V.paused) { act({ a: "pause" }); setTimeout(function () { to(""); }, 300); } else to(""); } else { atHome = true; sheet = ""; if (room && live() && !V.paused) act({ a: "pause" }); render(); } break;
    }
  });
  document.addEventListener("submit", function (e) {
    e.preventDefault(); if (e.target.id === "mp-code") { enter(false); return; } if (e.target.id !== "mp-jf") return; var n = $("#mp-jn").value.trim(); if (!n) { err = "اكتب اسمك"; render(); return; }
    me.name = n; saveMe(); busy = true; err = ""; send({ t: "join", name: n, av: me.av, pub: seat.pub }); render(); setTimeout(function () { if (busy) { busy = false; render(); } }, 6000);
  });
  if (window.MAJLIS_HOWTO) MAJLIS_HOWTO.add("mp", { name: C.name, icon: C.icon, color: "#2f6b5a", btn: "كيف نلعب؟", peek: ["🗺️", "📍", "⏱️"], start: '[data-a="play"]', slides: function () { var h = MAJLIS_HOWTO.h; return [
    { t: "ادخلوا بجوالاتكم", p: "كل واحد يمسح الباركود ويكتب اسمه. من لاعبين إلى 16، والتلفزيون اختياري.", art: h.r(h.tv(h.e("🔳", "", 0) + "<b>K7WD</b>") + h.ph(h.e("📍", "sm") + "<b>اسمك</b>", "", .6)) },
    { t: "شف الشكل واختر", p: "تطلع خريطة وأربع خيارات. أول ضغطة نهائية.", tip: "قبل التلميح 15 نقطة، وبعده 10.", art: h.v(h.e("🗺️", "", 0) + h.r(h.c("مصر", "a", .5) + h.c("عُمان", "", .7))) },
    { t: "السلسلة تزيدك", p: "من ثالث جواب صح ورا بعض لك 5 زيادة، وآخر سؤال نقاطه دبل.", art: h.r(h.c("✓", "a", 0) + h.c("✓", "a", .4) + h.c("✓ +5", "a big", .8)) }]; } });
  (function () { var lock = null, ask = function () { if (document.hidden || !navigator.wakeLock || lock && !lock.released) return; try { navigator.wakeLock.request("screen").then(function (l) { lock = l; }).catch(function () {}); } catch (e) {} }; ask(); document.addEventListener("visibilitychange", ask); document.addEventListener("pointerdown", ask); })();
  window.MP_APP = { room: null, view: function () { return V; }, link: function () { return V && link(V.code, V.k); }, snap: function () { return snap; } };
  boot();
})();
