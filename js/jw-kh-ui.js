/* واجهة «النقاط والجولات» و«الخطفة»: التلفزيون (الخطفة، نهاية الجولة، الإعدادات) والجوال (الخطفة، نهاية الجولة). المنطق بـjw-kh.js وjw-score.js والمضيف. */
(function () {
  "use strict";
  var U = window.JW_UI, esc = U.esc, SC = window.JW_SCORE, KH = window.JW_KH;
  function sec(ms) { return (ms / 1000).toFixed(2) + " ث"; }
  function av(x) { return x.av && String(x.av).charAt(0) === "@" ? U.AV(x.av) : x.icon || ""; }
  function g(name, m, f) { try { return window.MAJLIS_G ? MAJLIS_G.t(name, false, m, f, m, f) : m; } catch (e) { return m; } }
  function arrow(a, cls) { return '<svg viewBox="0 0 100 100" class="' + (cls || "kh-arr") + '" aria-hidden="true"><path d="M50 6 88 48H66v46H34V48H12z" transform="rotate(' + a + ' 50 50)"/></svg>'; }
  /* اللي ينعرض: كلمة ملونة / سهم / زر الانتظار / أرقام */
  function stim(s, on) {
    if (s.t === "word") return '<div class="kh-card"><b class="kh-word" style="color:' + s.h + '">' + esc(s.w) + "</b></div>";
    if (s.t === "arrow") return '<div class="kh-card" dir="ltr">' + arrow(s.a) + "</div>";
    if (s.t === "nums") return '<div class="kh-card kh-nums">' + s.l.map(function (x) { return "<b" + (x.big ? ' class="big"' : "") + ">" + x.n + "</b>"; }).join("") + "</div>";
    if (s.t === "wait") return '<div class="kh-wait' + (on ? " on" : "") + '"><b>' + esc(on ? s.a : s.b) + "</b></div>";
    return "";
  }
  function optText(q, v) { var o = q.o.filter(function (x) { return x.v === v; })[0]; return o ? (o.a != null ? "السهم " : "") + o.n : ""; }
  function solution(q) { return q.sig ? "تضغط بعد «" + q.s.a + "»" : optText(q, q.ok); }

  /* ================= التلفزيون ================= */
  var tvT = 0;
  function tv(C) {
    var s = C.S(), t = s.trap, now = Date.now(); clearTimeout(tvT); if (!t) return "";
    if (t.st === "intro") return '<section class="stage khx kh-in"><h2 class="kh-big">الخطفة!</h2><p class="kh-sub">الأسرع ياخذ أكثر · عيونكم على الجوال 📱</p></section>';
    var q = t.q, on = !!q.sig && now >= t.at + q.sig;
    if (t.st === "play") {
      if (q.sig && !on && !s.paused) tvT = setTimeout(function () { if (window.JW_VIEW) JW_VIEW.render(); }, t.at + q.sig - now + 5);
      var c = C.kh.count(), left = Math.max(0, t.at + q.play - now);
      return '<section class="stage khx"><h2 class="kh-q">' + esc(q.q) + "</h2>" + stim(q.s, on) + (q.sig ? "" : '<div class="kh-tvo ' + q.lay + '">' + q.o.map(function (o) { return "<span>" + (o.a != null ? arrow(o.a, "kh-ar2") + " " : "") + esc(o.n) + "</span>"; }).join("") + "</div>") +
        (q.sig ? "" : '<div class="kh-bar"><i style="animation-duration:' + q.play + "ms;animation-delay:-" + (q.play - left) + 'ms"></i></div>') + '<p class="kh-sub" id="khgot">جاوب ' + c[0] + " من " + c[1] + "</p></section>";
    }
    return tvReveal(C, t);
  }
  function tvReveal(C, t) {
    var q = t.q, solo = C.solo(), rows = t.ros.map(function (id) { var p = C.player(id), a = t.a[id], r = t.res[id] || { place: 0, pts: 0 }; return p ? { p: p, a: a, r: r } : null; }).filter(Boolean);
    rows.sort(function (x, y) { return (y.r.place > 0) - (x.r.place > 0) || x.r.place - y.r.place; });
    var win = rows.filter(function (x) { return x.r.place === 1; }).map(function (x) { return x.p.name; }), bad = rows.filter(function (x) { return !x.r.place; }).length, n = rows.length, tricked = rows.filter(function (x) { return x.a && !x.a.ok; }).length;
    var title = !win.length ? "محد خطفها!" : win.length > 1 ? "خطفوها " + win.map(esc).join(" و") : g(win[0], "خطفها ", "خطفتها ") + esc(win[0]);
    var line = !bad ? "ما انخدع أحد! 👏" : !tricked ? bad + " من " + n + " ما لحقوا" : tricked === n ? "كلكم انخدعتوا! 😂" : tricked + " من " + n + (tricked === 1 ? " انخدع 😂" : " انخدعوا 😂");
    return '<section class="stage khx kh-rv"><h2 class="kh-big sm">' + title + '</h2><div class="kh-sol">' + stim(q.s, true) + '<p class="kh-ans"><small>' + esc(q.q) + "</small><b>✓ " + esc(solution(q)) + "</b></p></div>" +
      '<ol class="kh-list' + (n > 5 ? " two" : "") + '" style="--rows:' + (n > 5 ? Math.ceil(n / 2) : n) + '">' + rows.map(function (x) {
        var a = x.a, st = x.r.place ? sec(a.ms) : !a ? "ما جاوب" : a.early ? "ضغط بدري ✗" : "✗ " + esc(optText(q, a.v));
        return '<li class="' + (x.r.place ? "ok" : "no") + '" style="--c:' + x.p.color + '"><span class="rk">' + (x.r.place ? ["🥇", "🥈", "🥉"][x.r.place - 1] || x.r.place : "✗") + '</span><b class="nm">' + av(x.p) + " " + esc(x.p.name) + '</b><span class="tm">' + st + '</span><b class="pt">' + (x.r.pts ? "+" + x.r.pts : "0") + "</b></li>";
      }).join("") + '</ol><p class="kh-sub kh-laugh">' + line + (solo ? "" : ' <small>· نقاط الفريق = متوسط لاعبيه: ' + Object.keys(t.pts).map(function (i) { return esc(C.tInfo(+i).name) + " +" + t.pts[i]; }).join(" · ") + "</small>") + "</p></section>";
  }
  function medal(p) { return ["🥇", "🥈", "🥉"][p - 1] || p; }
  /* نهاية الجولة بـ«بالمراكز»: نقاط الجولة ← نقاط المركز ← ترتيب الجلسة (ونفس الشاشة بين الأسئلة بدون التحويل) */
  var STEPS = ["", "نقاط الجولة", "نقاط المركز", "ترتيب الجلسة"];
  function src(C, i) { var x = C.kh.src(i); return x.t || x.a ? "<small class=\"kh-src\" title=\"🎮 من الجولات · ⚡ من الخطفات\">🎮 " + x.g + (x.t ? " · ⚡ " + x.t : "") + (x.a ? " · ✏️ " + x.a : "") + "</small>" : ""; }
  function board(C, o) {
    var b = C.kh.board(), s = C.S(), st = b.step, rows = b.rows, top = Math.max.apply(null, [1].concat(rows.map(function (r) { return st === 3 ? r.tot : r.raw; }))), num = 0, last = null;
    var h = st ? "🏁 " + STEPS[st] + (st < 3 ? " — " + esc(o.game) : "") : "نقاط الجولة — " + esc(o.game);
    return '<section class="stage scores kh-bd st' + st + '"><h2 class="stitle">' + h + "</h2>" + (st ? '<ol class="kh-steps">' + [1, 2, 3].map(function (n) { return "<li" + (n === st ? ' class="on"' : n < st ? ' class="done"' : "") + ">" + STEPS[n] + "</li>"; }).join("") + "</ol>" : "") +
      '<div class="board' + (rows.length > 6 ? " two" : "") + '" style="--n:' + rows.length + ";--rows:" + (rows.length > 6 ? Math.ceil(rows.length / 2) : rows.length) + '">' + rows.map(function (r, i) {
        var t = C.tInfo(r.i), val = st === 3 ? r.tot : r.raw; num = val === last ? num : i + 1; last = val;
        var right = st === 2 ? '<span class="kh-mv"><s>' + r.raw + '</s><i>←</i><b>' + r.pts + "</b></span>" : st === 3 ? '<span class="gain' + (r.pts > 0 ? " up" : "") + '">+' + r.pts + '</span><span class="sc">' + r.tot + "</span>" : '<span class="sc">' + r.raw + "</span>";
        return '<div class="srow jw-srow kh-r' + (r.late ? " late" : "") + '" style="--c:' + t.color + ";--w:" + (Math.max(0, val) / top * 100).toFixed(1) + "%;--w0:" + (st === 2 ? (Math.max(0, val) / top * 100).toFixed(1) : 0) + "%;--d:" + (i * 0.06).toFixed(2) + 's"><span class="rk">' + (r.late ? "🆕" : medal(st === 2 || st === 1 ? r.place || i + 1 : num)) + '</span><span class="nm">' + av(t) + " " + esc(t.name) + (st === 3 ? src(C, r.i) : "") + '</span><span class="track"><span class="fill"></span></span>' + (r.late && st < 3 ? "<small>يبدأ من الجولة الجاية</small>" : right) + "</div>";
      }).join("") + "</div>" + (st === 3 || !st ? '<div class="jw-next">' + o.ring + '<p class="note">' + esc(o.next) + "<small>تبدأ تلقائياً بعد لحظات</small></p></div>" : '<p class="kh-note">' + (st === 1 ? "هذي نقاط الجولة… الحين تتحول حسب المركز" : "نقاط الجولة انمسحت، واللي ينحسب نقاط المركز") + "</p>") + "</section>";
  }

  /* ================= الإعدادات ================= */
  var WHENS = { 0: "مطفأة", 1: "بعد كل لعبة", 2: "كل لعبتين", 3: "كل ٣ ألعاب" };
  function nPlay(C) { var n = C.liveTeams().length; return n >= 2 ? n : 4; }
  var ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"];
  function nth(i) { return ORD[i] || "الـ" + (i + 1); }
  function ptsLine(tb, full) { return tb.map(function (p, i) { return nth(i) + " " + SC.round(p * full / 100); }).join("، "); }
  function settings(C, chip, field) {
    var c = C.kh.cfg(), s = C.S(), lock = s.phase !== "lobby" && s.phase !== "final", mode = lock ? s.sm || "cum" : c.mode, n = nPlay(C), tb = SC.tableFor(n, c), h = function (t, cls) { return '<p class="kh-h' + (cls ? " " + cls : "") + '">' + t + "</p>"; }, dis = " disabled";
    var need = null, lim = 0, chips = ""; for (var i = 1; i <= 10; i++) { var bad = C.kh.need(i); if (bad && !need) { need = bad; lim = i; } chips += chip("kh-rq", i, c.rq === i, i, bad ? dis : ""); }
    var trap = c.every > 0, full = mode === "rank" ? c.first : c.rq * 100, tr = SC.tableFor(n, c).t.map(function (p) { return SC.round(p * full * c.pct / 10000); });
    return (lock ? '<p class="kh-h kh-lock">🔒 طريقة الحساب مقفلة لين تخلص الجلسة، وباقي التغييرات تسري من الجولة الجاية</p>' : "") +
      field("طريقة الحساب", '<div class="chips">' + chip("kh-mode", "cum", mode === "cum", "➕ تراكمي", lock ? dis : "") + chip("kh-mode", "rank", mode === "rank", "🏅 بالمراكز", lock ? dis : "") + "</div>" +
        h("<b>تراكمي:</b> كل سؤال تنضاف نقاطه على طول. مثال: ٨٠ ثم ٦٠ = ١٤٠") + h("<b>بالمراكز:</b> آخر الجولة تتحول نقاطها لنقاط مركز. مثال: " + ptsLine(SC.auto(4), c.first)) + (s.settings.duel ? h("⚔️ «المواجهة» مفعّلة: " + (mode === "rank" ? "ما تشتغل مع «بالمراكز»" : "الخطفة ما تطلع معها"), "warn") : ""), "wide") +
      field("أسئلة الجولة", '<div class="chips">' + chips + "</div>" + h("مثال: " + c.rq + " من «وش الأكلة؟» ثم تبدأ لعبة ثانية. «فوق ولا تحت؟» و«وين هذي؟» تبقى ٥") + (need ? h("⛔ " + lim + " وأكثر: «" + esc(C.GM[need.k].name) + "» فيها " + need.have + " بس", "warn") : ""), "wide") +
      field("قيمة المركز الأول", '<div class="chips kh-step">' + '<button class="chip" data-a="kh-first" data-v="-50" aria-label="نقّص"' + (c.first <= 50 ? dis : "") + ">−</button><b>" + c.first + '</b><button class="chip" data-a="kh-first" data-v="50" aria-label="زوّد"' + (c.first >= 1000 ? dis : "") + ">+</button></div>" + h("مع «بالمراكز» بس. مثال بـ" + n + " لاعبين: " + ptsLine(tb.t, c.first))) +
      field("جدول المراكز", '<div class="chips">' + chip("kh-tbl", "auto", c.tbl === "auto", "تلقائي") + chip("kh-tbl", "custom", c.tbl === "custom", "مخصص") + "</div>" + (c.tbl === "auto" ? h("تلقائي: " + tb.t.map(function (x) { return Math.round(x) + "٪"; }).join("، ") + " (لعدد " + n + ")") :
        '<div class="kh-tb">' + tb.t.map(function (x, k) { return '<span><small>' + nth(k) + '</small><button class="chip" data-a="kh-cell" data-v="' + k + ':-5" aria-label="نقّص ' + nth(k) + '">−</button><b>' + Math.round(x) + '٪</b><button class="chip" data-a="kh-cell" data-v="' + k + ':5" aria-label="زوّد ' + nth(k) + '">+</button></span>'; }).join("") + "</div>" + h("لعدد " + n + (tb.miss ? " — ما عدّلتوه للحين فينحسب بالتلقائي" : "") + ". ما يزيد مركز عن اللي قبله")), "wide") +
      field("⚡ الخطفة", '<div class="chips">' + [1, 2, 3, 0].map(function (x) { return chip("kh-every", x, c.every === x, WHENS[x]); }).join("") + "</div>" + h(trap ? "سؤال خاطف للكل بنفس اللحظة. مثال: " + (c.every === 1 ? "بعد الأولى والثانية والثالثة" : c.every === 2 ? "بعد الثانية والرابعة" : "بعد الثالثة والسادسة") + "، ومو بعد الأخيرة. للي معه جوال" : "ما تطلع خطفة")) +
      field("قيمة الخطفة", '<div class="chips">' + [25, 50, 75, 100].map(function (x) { return chip("kh-pct", x, c.pct === x, x + "٪", trap ? "" : dis); }).join("") + "</div>" + h("من قيمة اللعبة. مثال (لعبة بـ" + full + "): " + tr.map(function (x, k) { return nth(k) + " " + x; }).join("، "))) +
      field("أفكار الخطفة", '<div class="kh-ids">' + KH.IDEAS.map(function (d) { return "<div>" + chip("kh-idea", d.id, !c.off[d.id], (d.star ? "⭐ " : "") + d.n, trap ? "" : dis) + "<small>" + esc(d.ex) + "</small></div>"; }).join("") + "</div>", "wide") +
      '<div class="row kh-rst"><button class="btn sm" data-a="kh-reset">↩️ رجّع الافتراضي</button></div>';
  }
  function act(C, a, v) {
    var st = C.S().settings, c = st.kh, lock = C.S().phase !== "lobby" && C.S().phase !== "final";
    if (a === "kh-mode") { if (lock) return; c.mode = v; } else if (a === "kh-rq") c.rq = +v; else if (a === "kh-first") c.first = Math.max(50, Math.min(1000, c.first + +v)); else if (a === "kh-tbl") c.tbl = v;
    else if (a === "kh-every") c.every = +v; else if (a === "kh-pct") c.pct = +v; else if (a === "kh-idea") { if (c.off[v]) delete c.off[v]; else c.off[v] = 1; }
    else if (a === "kh-cell") { var n = nPlay(C), pr = String(v).split(":"); c.custom[n] = SC.nudge(SC.tableFor(n, c).t.map(Math.round), +pr[0], +pr[1]); }
    else if (a === "kh-reset") { var m = c.mode; c = {}; if (lock) c.mode = m; }
    st.kh = SC.cfg(c); C.save(); if (window.JW_VIEW) JW_VIEW.render();
  }

  /* ================= الجوال ================= */
  var P = { k: "", shown: 0, sig: 0, pend: null, out: 0, over: 0 }, tm = [], H = null, sent = 0, open = false;
  function clr() { tm.forEach(clearTimeout); tm = []; }
  function later(f, ms) { var k = P.k; tm.push(setTimeout(function () { if (P.k === k && open) f(); }, Math.max(0, ms))); }
  function box() { return document.getElementById("khp"); }
  function face(big, small, cls) { return '<div class="kh-face ' + (cls || "") + '"><b>' + big + "</b>" + (small ? "<small>" + small + "</small>" : "") + "</div>"; }
  function draw() {
    var el = box(), V = H && H.V, t = V && V.kh; if (!el || !t) return; var q = t.q, m = P.pend || t.mine;
    if (t.st === "reveal") { el.innerHTML = reveal(t, V); return; }
    if (!t.inn) { el.innerHTML = face("⚡ خطفة!", "تدخلون معنا بالجولة الجاية"); return; }
    if (m) { el.innerHTML = m.early ? face(q.sig ? "قلنا " + (q.s.b === "اصبر!" ? "اصبر!" : "لا تضغط!") : "استعجلت!", "ضغطت قبل «" + esc(q.s.a || "") + "»", "bad") : face("وصلت! ⚡", sec(m.ms) + " — نشوف…"); return; }
    if (!P.shown) { el.innerHTML = face("الخطفة!", "", "in"); return; }
    if (P.over) { el.innerHTML = face("⏰ خلص الوقت"); return; }
    el.innerHTML = '<p class="kh-pq">' + esc(q.q) + "</p>" + (q.lay === "one" ? '<button class="kh-wait' + (P.sig ? " on" : "") + '" data-kh="go"><b>' + esc(P.sig ? q.s.a : q.s.b) + "</b></button>" :
      stim(q.s) + '<div class="kh-o ' + q.lay + '"' + (q.lay === "pad" ? ' dir="ltr"' : "") + ">" + q.o.map(function (o) { return '<button data-kh="' + esc(o.v) + '" class="k-' + esc(o.v) + '">' + (o.a != null ? arrow(o.a, "kh-ar2") : "") + "<span>" + esc(o.n) + "</span></button>"; }).join("") + "</div>");
  }
  function reveal(t, V) {
    var r = t.r, q = t.q, me = r.me, m = t.mine, nm = r.first.map(esc).join(" و"); q.ok = r.ok;
    var top = !me ? face("⚡", nm ? "خطفها " + nm : "محد خطفها") : me.right ? face(me.place === 1 ? "خطفتها! 🥇" : "المركز " + me.place, (me.pts ? "+" + me.pts : "0") + " · " + sec(m.ms), "ok") : face(!m ? "ما لحقت!" : m.early ? g(V.me.name, "استعجلت!", "استعجلتي!") : g(V.me.name, "لخمتك!", "لخمتك!"), "صفر نقاط، بدون خصم", "bad");
    return top + '<div class="kh-sol">' + (q.lay === "one" ? "" : stim(q.s, true)) + '<p class="kh-ans"><small>' + esc(q.q) + "</small><b>✓ " + esc(solution(q)) + "</b></p></div>" + (nm && !(me && me.place === 1) ? '<p class="kh-l">⚡ ' + (r.first.length > 1 ? "خطفوها " : g(r.first[0], "خطفها ", "خطفتها ")) + nm + "</p>" : "") + '<p class="kh-l">' + (r.bad ? r.bad + " من " + r.n + " ما ضبطت معهم 😂" : "ما انخدع أحد! 👏") + "</p>" + (V.solo ? "" : '<p class="kh-l">نقاط فريقك من الخطفة: +' + r.tp + "</p>");
  }
  /* بعد كل رسم لصفحة الجوال: الخطفة لها عدّادها ووقتها الخاص (الوقت ينقاس من لحظة ظهور السؤال أو الإشارة على هالجوال) */
  function mount(h) {
    H = h; var V = h.V, t = V && V.phase === "trap" && !V.paused ? V.kh : null, was = open; open = !!t; document.body.classList.toggle("khon", open);
    if (!t) { if (was) { clr(); P.k = ""; } return; }
    if (P.k !== t.k) { clr(); P = { k: t.k, shown: 0, sig: 0, pend: null, out: 0, over: 0 }; if (t.st !== "reveal" && t.inn && !t.mine) later(show, t.at - h.now()); }
    if (t.mine) P.pend = null; draw();
  }
  function show() {
    var t = H.V.kh, q = t.q; P.shown = -1; draw(); if (H.buzz) H.buzz();
    requestAnimationFrame(function () { P.shown = performance.now(); });
    if (q.sig) later(function () { P.sig = -1; draw(); requestAnimationFrame(function () { P.sig = performance.now(); }); }, Math.max(500, t.at + q.sig - H.now()));
    later(function () { if (!P.pend && !H.V.kh.mine) { P.over = 1; draw(); } }, t.at + q.play - H.now());
  }
  function push() { if (!P.pend || !open || !H) return; sent = Date.now(); H.send({ t: "tr", k: P.k, v: P.pend.v, ms: P.pend.ms, early: P.pend.early }); }
  function press(v) {
    var V = H && H.V, t = V && V.kh; if (!open || !t || t.st === "reveal" || !t.inn || t.mine || P.pend || !P.shown || P.over) return;
    var q = t.q, n = performance.now();
    if (q.sig) P.pend = P.sig ? { v: v, ms: Math.max(0, Math.round(n - Math.max(P.sig, 0) || 0)), early: 0 } : { v: v, ms: 0, early: 1 };
    else { var ms = P.shown > 0 ? n - P.shown : 0; if (ms < KH.T.min) return; P.pend = { v: v, ms: Math.round(ms), early: 0 }; }
    if (P.sig === -1) P.pend.ms = 0; if (H.buzz) H.buzz(); if (H.beep) H.beep(P.pend.early ? "lose" : "ok"); push(); draw();
  }
  setInterval(function () { if (P.pend && open && Date.now() - sent > 450) push(); }, 200);
  function hit(e) { return e.target && e.target.closest ? e.target.closest("[data-kh]") : null; }
  document.addEventListener(window.PointerEvent ? "pointerdown" : "touchstart", function (e) { var b = hit(e); if (!b) return; if (e.cancelable) e.preventDefault(); press(b.getAttribute("data-kh")); }, { passive: false });
  document.addEventListener("click", function (e) { var b = hit(e); if (b && e.detail === 0) press(b.getAttribute("data-kh")); }); // لوحة المفاتيح وقارئ الشاشة
  ["contextmenu", "dblclick", "gesturestart", "selectstart"].forEach(function (n) { document.addEventListener(n, function (e) { if (open && e.cancelable) e.preventDefault(); }, { passive: false }); });
  /* نهاية الجولة بالجوال */
  function phBoard(V) {
    var b = V.kb, me = b.rows.filter(function (r) { return r.i === V.me.team; })[0], st = b.step, top = "";
    if (me && me.late && st < 3) top = face("🆕 أهلاً!", "نقاطك تبدأ من الجولة الجاية");
    else if (me && st === 1) top = face(String(me.raw), (V.solo ? "نقاطك" : "نقاط فريقك") + " بهالجولة", "ok");
    else if (me && st === 2) top = face('<s>' + me.raw + "</s> ← " + me.pts, me.pts || me.raw > 0 ? "المركز " + me.place : "بدون نقاط بهالجولة", "ok");
    return '<h2 class="pq sm">' + (st ? STEPS[st] : "نقاط الجولة للحين") + "</h2>" + top + '<div class="kh-pb">' + b.rows.map(function (r, i) { return '<div class="' + (r.i === V.me.team ? "me2" : "") + '" style="--c:' + r.color + '"><span>' + (st && st < 3 ? r.place || "–" : i + 1) + "</span><b>" + av(r) + " " + esc(r.name) + "</b><i>" + (st === 3 ? r.tot : st === 2 ? r.pts : r.raw) + "</i></div>"; }).join("") + "</div>";
  }
  window.JW_KH_UI = { tv: tv, board: board, settings: settings, act: act, src: src, mount: mount, phBoard: phBoard, state: function () { return P; } };
})();
