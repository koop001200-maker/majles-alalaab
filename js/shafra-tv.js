/* «شفرة المجلس» — الصفحة الأولى وشاشة العرض. الشاشة ما يوصلها المفتاح أبداً، حتى وهي المضيف: يولد ويبقى بجوالات الكباتن. */
(function () {
  "use strict";
  var U = window.SHAFRA_UI; if (!U || U.params.has("room") && U.params.get("tv") !== "1") return;
  var E = window.SHAFRA, N = window.MAFIA_NET, RM = window.SHAFRA_ROOM, esc = U.esc, $ = function (s) { return document.querySelector(s); };
  var watch = U.params.get("tv") === "1" && U.params.has("room") ? String(U.params.get("room")).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4) : "";
  var room = null, R = null, cl = null, WV = null, sheet = "", armed = "", busy = false, cerr = "", atHome = !watch, last = null, late = 0, endsAt = 0, draft = RM.fresh(), gone = "";
  var small = window.matchMedia && matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820, hub = U.fresh(), dev = small ? "phone" : "tv", net = "connecting";
  try { var dv = localStorage.getItem("majlis_cn_dev"); if (dv === "tv" || dv === "phone") dev = dv; } catch (e) {}
  document.body.classList.add("s-tv");
  function view() { return room ? room.pub() : WV; }
  function live(v) { return v && ["DEAL", "CLUE", "GUESS", "PEN", "LAST"].indexOf(v.phase) >= 0; }
  function btn(a, t, cls, dis) { return '<button type="button" class="btn ' + (cls || "") + '" data-a="' + a + '"' + (dis ? " disabled" : "") + ">" + t + "</button>"; }
  function open(rec) {
    R = rec; room = RM.make(R, { onChange: render, onErr: function (m) { U.toast(m); }, onStatus: function (s) { net = s; var e = $("#s-st"); if (e) e.textContent = U.stat(s); }, onWake: function (gap) { if (gap > 20000) check(); } }); window.SHAFRA_TV.room = room; atHome = false; render();
  }
  function check() { // الشاشة كانت طافية: يمكن جوال استلم الغرفة، فترجع شاشة عرض بس
    var me = { pid: N.rid(16) }, r = R; room.setHold(true); N.newKeys().then(function (k) { me.pub = k.pub; return RM.superseded(r.code, me, r.gen); }).then(function (g) { if (!room) return; if (!g) { room.setHold(false); return; } room.close(); RM.drop(); location.replace(location.pathname + "?room=" + r.code + "&tv=1" + U.keep()); });
  }
  function create() {
    if (busy) return; busy = true; if (room) { room.close(true); room = null; }
    RM.create(dev).then(function (rec) { busy = false; if (dev === "tv") { open(rec); return; } RM.save(rec); location.href = location.pathname + "?room=" + rec.code + "&host=1" + U.keep(); });
  }
  function goOn() {
    if (room) { atHome = false; sheet = ""; if (room.state().paused) room.act({ a: "resume" }); render(); return; }
    var o = RM.load(); if (!o) { U.toast("الغرفة السابقة ما عاد موجودة — ابدؤوا غرفة جديدة"); render(); return; } // (2.07) انمسحت بعد ما انرسم زر «كمّل»
    if (o.mode === "phone") { location.href = location.pathname + "?room=" + o.code + "&host=1" + U.keep(); return; }
    open(RM.resume(o)); if (o.S.paused) room.act({ a: "resume" });
  }
  function toHome() { if (watch) { location.href = location.pathname + (U.keep() ? "?" + U.keep().slice(1) : ""); return; } atHome = true; sheet = ""; if (room && live(room.pub())) room.act({ a: "pause" }); render(); }

  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  /* الصفحة الأولى والباركود بنفس تنسيق لمّة (1.82): شريط فوق، ثم المحتوى، والإعدادات نافذة بتبويبات */
  function bar(code) {
    return '<header class="bar s-bar"><div class="bar-r"><span class="logo-s">' + U.cfg.name + '</span></div><div class="bar-l">' + (code ? '<span class="pill code" title="رمز الغرفة" dir="ltr">🔑 ' + esc(code) + "</span>" : "") + (!atHome && room ? '<button type="button" class="btn sm" data-a="set" aria-label="الإعدادات">⚙️</button>' : "") +
      '<button type="button" class="btn sm" data-a="mute" aria-label="الصوت" aria-pressed="' + !U.muted() + '">' + (U.muted() ? "🔇" : "🔊") + '</button><button type="button" class="btn sm s-fs" data-a="fs" aria-pressed="' + isFs() + '">' + (isFs() ? "✕ خروج" : "⛶ شاشة كاملة") + "</button></div></header>";
  }
  function setModal(v) {
    if (sheet !== "set") return ""; var T = window.MAJLIS_TABS, chip = function (k, t) { return '<button type="button" class="chip" data-dev="' + k + '" aria-pressed="' + (dev === k) + '">' + t + "</button>"; };
    return '<div class="modal-back" data-back><div class="modal tabbed s-set" role="dialog" aria-modal="true" aria-label="الإعدادات"><h2>⚙️ إعدادات ' + U.cfg.name + "</h2>" + (atHome ? T.bar("cn", [["play", "<i>🎮</i> اللعب"], ["room", "<i>🔗</i> الجهاز<span class=\"mj-long\"> والغرفة</span>"]]) : "") + '<div class="wsh-panes"><div ' + (atHome ? T.pane("cn", "play", "s-pane") : 'class="s-pane"') + ">" + U.settings(v) + "</div>" +
      (atHome ? "<div " + T.pane("cn", "room", "s-pane") + '><div class="s-f"><span>هذا الجهاز</span><div class="chips">' + chip("tv", "📺 شاشة عرض") + chip("phone", "📱 جوالي وألعب منه") + '</div></div><div class="s-f"><span>ما معكم جوالات؟<small>شاشة وحدة تدور بينكم</small></span><div class="chips"><button type="button" class="chip" data-a="solo">🖥️ بدون جوالات</button></div></div>' +
        '<form id="s-code" class="s-f"><label for="s-cc">عندك رمز غرفة؟</label><div class="chips"><input id="s-cc" maxlength="4" dir="ltr" autocapitalize="characters" autocomplete="off" placeholder="K7WD"><button class="btn sm" type="submit">ادخل</button><button class="btn sm" type="button" data-a="screen">اعرضها هنا</button></div></form>' + (cerr ? '<p class="s-err" role="alert">' + cerr + "</p>" : "") + "</div>" : "") +
      '</div><div class="row s-ok">' + btn("close", "تم ✓", "go") + "</div></div></div>";
  }
  /* (1.94) الباركود وسط اللعب: للي يبي يدخل متأخر أو طلع من الغرفة */
  function qrPop(v) { return sheet !== "qr" ? "" : '<div class="modal-back" data-back><div class="modal s-qrm" role="dialog" aria-modal="true" aria-label="باركود الغرفة">' + U.joinCard(v.code, v.k, room ? net : "online", '<button type="button" class="btn go" data-a="close" data-nav-first>تم ✓</button>') + "</div></div>"; }
  function qrBtn() { return btn("qr", "🔳 الباركود"); }
  function saved() { return room ? R : RM.load(); }
  /* غرفة بالانتظار ما بدأت: «ابدأ اللعب» يرجّع لها على طول، و«كمّل» تطلع بس لو فيه جولة */
  function waiting(o) { return !!o && o.S.phase === "LOBBY" && o.mode === dev && Date.now() - o.at < 6 * 36e5; }
  function vHome() {
    var old = saved(), st = room ? room.state() : draft;
    return bar("") + '<section class="home mj-home s-home" data-mjhome="cn"><div class="emoji-row mj-emb" aria-hidden="true"><span>🧭</span><span>🗝️</span><span>✖️</span></div><h1 class="title mj-title">' + U.cfg.name + '</h1><p class="subtitle mj-sub">كلمة وحدة من الكابتن، والباقي عليكم.</p>' +
      (N.ok ? MAJLIS_HOME.acts({ key: "cn", wrap: "home-stack", resume: old && !waiting(old) ? { a: 'data-a="resume"', t: "كمّل غرفة " + old.code } : null, start: { a: 'data-a="play"' }, more: [{ a: 'data-a="set"', t: "⚙️ الإعدادات" }] }) : '<p class="s-err">افتحوا الموقع برابط https</p>') + "</section>" + setModal({ set: st.set, custom: st.custom });
  }
  function side(v, t) {
    var c = U.team(v, t, function (p) { return p.cap; })[0], g = U.team(v, t, function (p) { return !p.cap; }), man = function (p) { return '<span class="s-man' + (p.on ? "" : " off") + '"><i>' + p.av + "</i>" + esc(p.name) + "</span>"; };
    if (v.set.mode === "duo") return '<div class="s-side ' + t + '"><h3><i>' + U.TEAM[t].s + "</i>الطرف " + U.TEAM[t].n + '</h3><div class="s-slot">' + (U.team(v, t).map(man).join("") || '<span class="s-none">ينتظر لاعب</span>') + "</div></div>";
    return '<div class="s-side ' + t + '"><h3><i>' + U.TEAM[t].s + "</i>" + U.TEAM[t].n + '</h3><div class="s-slot"><small>الكابتن</small>' + (c ? man(c) : '<span class="s-none">ينتظر كابتن</span>') + '</div><div class="s-slot"><small>المخمّنون</small>' + (g.length ? g.map(man).join("") : '<span class="s-none">ينتظر مخمّنين</span>') + "</div></div>";
  }
  function vLobby(v) {
    var free = v.players.filter(function (p) { return !p.team; }), n = v.players.length;
    return bar(v.code) + '<section class="lobby s-tl" data-mjhome="cn" data-mjback>' + U.joinCard(v.code, v.k, room ? net : "online", room ? '<button type="button" class="btn sm" data-a="newroom">' + (armed === "newroom" ? "متأكدين؟ يطلع الكل" : "🔑 غرفة جديدة") + "</button>" : "") +
      '<div class="plist s-tr"><h2>الفرق <span>' + n + "</span>" + (v.score.r + v.score.b ? U.score(v) : "") + (room && n > 1 ? btn("shuffle", "🔀 خلط", "sm") : "") + '</h2><div class="s-sides">' + side(v, "r") + side(v, "b") + "</div>" + (free.length ? '<div class="s-free"><small>يختارون مكانهم من الجوال</small>' + free.map(function (p) { return '<span class="s-man"><i>' + p.av + "</i>" + esc(p.name) + "</span>"; }).join("") + "</div>" : "") +
      (room && v.set.mode !== "duo" && n >= 2 && n < E.MIN ? '<button type="button" class="btn s-two" data-set="mode" data-v="duo">🤝 أنتم ' + (n === 2 ? "اثنين" : "ثلاثة") + "؟ العبوا الثنائي سوا</button>" : "") + '<p class="empty s-why">' + (!n ? "امسحوا الرمز بالجوال وادخلوا بأسمائكم 📱" : v.why ? esc(v.why) : "جاهزين! 🎉") + "</p></div>" +
      (room ? '<div class="lfoot"><button type="button" class="btn go big mj-cta" data-a="start"' + (v.why ? " disabled" : " data-nav-first") + ">ابدأ اللعب 🎮</button></div>" : "") + "</section>" + (room ? setModal(v) : "");
  }
  /* (1.95) شريط الفريق فوق اللوحة مثل سين جيم: اللي عليه الدور يتلوّن كله، والرقم الكبير = كم كلمة باقية له */
  function lst(v, t) {
    var duo = v.set.mode === "duo", on = v.turn === t && !(duo && v.phase === "LAST"), T = U.TEAM[t];
    return '<div class="s-crew ' + t + (on ? " on" : "") + '"><i class="s-fc" aria-hidden="true">' + T.s + '</i><div class="s-nm"><b>' + (duo ? "الطرف " : "") + T.n + (duo ? " <small>" + (v.phase === "LAST" ? "يخمّن" : v.turn === t ? "يلمّح" : "يخمّن") + (v.fin[t] ? " · كملت كلماته" : "") + "</small>" : "") + '</b><div class="s-ppl">' + U.team(v, t).map(function (p) { return "<span" + (p.on ? "" : ' class="off"') + ">" + p.av + " " + esc(p.name) + (p.cap && !duo ? " 🧭" : "") + "</span>"; }).join("") + "</div></div>" + (duo ? "" : '<b class="s-big">' + v.rem[t] + "<small>" + (v.rem[t] === 1 ? "كلمة باقية" : "كلمات باقية") + "</small></b>") + "</div>";
  }
  function say(v) { return '<div class="s-say ' + v.turn + '"><small>التلميح</small>' + (v.clue ? U.clueBox(v) : '<p>' + (v.phase === "LAST" ? "بدون تلميح" : v.phase === "PEN" ? "مخالف" : "🧭 يفكر…") + "</p>") + "</div>"; }
  function vGame(v) {
    var d = v.disp, e = v.log.slice(-4).reverse();
    return '<section class="s-tg"><header class="s-th ' + v.turn + '"><div class="bar-r"></div><h2 role="status">' + esc(v.set.mode !== "duo" && v.phase === "GUESS" && !v.pend && !d && !v.stall && !v.paused ? "دور " + U.TEAM[v.turn].n + " يخمّن" : U.turnText(v)) + "</h2>" + (v.total ? '<b class="s-time" id="s-time">' + U.clock(endsAt - Date.now()) + "</b>" : "") + '</header><div class="s-crews">' + lst(v, "r") + lst(v, "b") + '</div><div class="s-tm"><div class="s-bw">' + U.board(v, { size: 3 }) + '</div><aside>' + say(v) + (v.set.mode === "duo" ? U.duoBar(v) : "") + '<div class="s-last"><small>آخر التلميحات</small>' + (e.length ? U.log({ log: e, words: v.words }) : '<p class="s-dim">للحين ما بدأت</p>') + "</div></aside></div>" +
      (room ? '<footer class="s-tf">' + (d && d.st === "host" ? "<span>التلميح «" + esc(v.clue.w) + '» مخالف؟</span><button type="button" class="btn bad" data-bad="1">مخالف</button><button type="button" class="btn go" data-bad="0" data-nav-first>سليم</button>' : btn(v.paused ? "resume" : "pause", v.paused ? "▶ كمّل" : "⏸ وقّف") + btn("mute", U.muted() ? "🔇 الصوت" : "🔊 الصوت") + qrBtn() + btn("abort", armed === "abort" ? "متأكدين؟ تنتهي الجولة" : "إنهاء الجولة")) + '<span class="s-rc">الغرفة <b dir="ltr">' + esc(v.code) + "</b></span></footer>" : '<footer class="s-tf">' + qrBtn() + '<span class="s-rc">الغرفة <b dir="ltr">' + esc(v.code) + "</b></span></footer>") + "</section>" + qrPop(v);
  }
  function vOver(v) {
    var w = U.winText(v);
    return '<section class="s-tg over"><header class="s-win ' + v.win.team + '"><div class="bar-r"></div><h2>' + U.winIcon(v) + " " + w.h + "</h2><p>" + w.p + (w.best ? " · " + w.best : "") + "</p>" + U.score(v) + '</header><div class="s-tm"><div class="s-bw">' + U.board(v, { size: 3 }) + '</div><aside><div class="s-last"><small>كل التلميحات</small>' + U.log(v) + "</div></aside></div>" + (room ? '<footer class="s-tf"><button type="button" class="btn go big" data-a="again"' + (sheet === "qr" ? "" : " data-nav-first") + ">جولة ثانية</button>" + qrBtn() + "</footer>" : '<footer class="s-tf">' + qrBtn() + "</footer>") + "</section>" + qrPop(v);
  }
  function render() {
    var v = atHome ? null : view(), h, key;
    if (v) { if (last && last !== v) { U.sounds(last, v); if (room && last.phase !== "OVER") U.honor(v); if (v.phase === "OVER" && last.phase !== "OVER" && last.phase !== "LOBBY") { late = Date.now() + (v.win.why === "black" ? 2600 : 1400); setTimeout(render, late - Date.now() + 20); } } last = v; endsAt = Date.now() + (v.rest || 0); }
    if (gone) h = '<section class="s-msg"><div>🚪</div><h2>' + gone + "</h2>" + btn("tohome", "الصفحة الأولى", "go") + "</section>";
    else if (atHome) h = vHome(); else if (!v) h = '<section class="s-msg"><div>🔑</div><h2>ندخل الغرفة ' + esc(watch) + "…</h2></section>"; else h = v.phase === "LOBBY" ? vLobby(v) : v.phase === "OVER" && Date.now() >= late ? vOver(v) : vGame(v);
    key = atHome ? "home" + sheet : v ? (v.phase === "LOBBY" ? "L" + sheet : v.phase === "OVER" && Date.now() >= late ? "O" : "G" + v.round) : "w"; document.body.setAttribute("data-ph", v ? v.phase : "home");
    window.MAJLIS_PAINT($("#app"), h, key); U.fit(); if (window.MAJLIS) MAJLIS.refit();
  }
  setInterval(function () { var t = $("#s-time"), v = last; if (!t || !v || v.hold) return; t.textContent = U.clock(endsAt - Date.now()); t.classList.toggle("hot", endsAt - Date.now() < 11000); }, 250);
  function arm(k, fn) { if (armed === k) { armed = ""; fn(); } else { armed = k; setTimeout(function () { if (armed === k) { armed = ""; render(); } }, 4000); } render(); }
  function enter(tv) { var c = $("#s-cc").value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 4) { cerr = "الرمز 4 خانات"; render(); return; } location.href = location.pathname + "?room=" + c + (tv ? "&tv=1" : "") + U.keep(); }
  document.addEventListener("click", function (e) {
    if (e.target.hasAttribute && e.target.hasAttribute("data-back") && e.target.classList.contains("modal-back")) { closeSheet(); return; } var b = e.target.closest && e.target.closest("button"); if (!b) return; var d = b.dataset;
    if (d.set) { if (room) room.act(U.setMsg(b)); else { E.act(draft, "@tv", U.setMsg(b), Date.now()); RM.keepSet(draft); render(); } return; }
    if (d.dev) { dev = d.dev; try { localStorage.setItem("majlis_cn_dev", dev); } catch (x) {} render(); return; } if (d.bad && room) { room.act({ a: "verdict", bad: d.bad === "1" }); return; }
    switch (d.a) {
      case "play": var w = saved(); if (waiting(w)) goOn(); else if (w) { U.toast(armed === "play" ? "نفتح غرفة جديدة" : "غرفتكم الحالية تنقفل. اضغط مرة ثانية"); arm("play", create); } else create(); break;
      case "resume": goOn(); break; case "newroom": if (room && !room.state().players.length) create(); else arm("newroom", create); break;
      case "fs": try { if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { var fe = document.documentElement, fp = (fe.requestFullscreen || fe.webkitRequestFullscreen).call(fe); if (fp && fp.catch) fp.catch(function () { U.toast("الشاشة الكاملة ما تشتغل بهذا الجهاز"); }); } } catch (x) { U.toast("الشاشة الكاملة ما تشتغل بهذا الجهاز"); } break;
      case "pause": case "shuffle": case "start": case "again": room.act({ a: d.a }); break; case "abort": arm("abort", function () { room.act({ a: "abort" }); }); break;
      case "solo": location.href = location.pathname + "?cn=solo"; break;
      case "set": sheet = "set"; render(); break; case "qr": sheet = "qr"; render(); var cb = $(".s-qrm [data-a=close]"); if (cb) cb.focus(); break; case "close": closeSheet(); break; case "mute": U.setMute(!U.muted()); render(); break; case "tohome": case "home": toHome(); break; case "screen": enter(true); break;
    }
  });
  function closeSheet() { var q = sheet === "qr"; sheet = ""; render(); if (q) { var b = $('[data-a="qr"]'); if (b) b.focus(); } }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet) { e.preventDefault(); closeSheet(); } });
  document.addEventListener("submit", function (e) { if (e.target.id === "s-code") { e.preventDefault(); enter(false); } });
  ["fullscreenchange", "webkitfullscreenchange"].forEach(function (n) { document.addEventListener(n, function () { if (atHome || last && last.phase === "LOBBY") render(); }); });
  window.SHAFRA_TV = { room: null, view: view };
  render(); U.wake();
  if (watch) { if (N.ok) N.newKeys().then(function (k) { cl = RM.client(watch, { pid: N.rid(16), priv: k.priv, pub: k.pub }, U.params.get("k") || "", { hello: { t: "watch" }, onStatus: function () {}, onMsg: function (m) { if (m.t === "state") { if (WV && m.seq < WV.seq) return; WV = m; render(); } else if (m.t === "closed") { gone = "انقفلت الغرفة"; render(); } } }); }); }
  else { var old = N.ok && RM.load(); if (old && old.mode === "tv" && Date.now() - old.at < 6 * 36e5 && !old.S.paused) { var away = Date.now() - old.at; open(RM.resume(old)); if (away > 20000) check(); if (hub) toHome(); } }
})();
