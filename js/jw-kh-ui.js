/* واجهة «النقاط والجولات» و«الخطفة»: التلفزيون (الخطفة، نهاية الجولة، الإعدادات) والجوال (الخطفة، نهاية الجولة). المنطق بـjw-kh.js وjw-score.js والمضيف. */
(function () {
  "use strict";
  var U = window.JW_UI, esc = U.esc, SC = window.JW_SCORE, KH = window.JW_KH;
  function sec(ms) { return (ms / 1000).toFixed(2) + " ث"; }
  function av(x) { return x.av && String(x.av).charAt(0) === "@" ? U.AV(x.av) : x.icon || ""; }
  function g(name, m, f) { try { return window.MAJLIS_G ? MAJLIS_G.t(name, false, m, f, m, f) : m; } catch (e) { return m; } }
  function arrow(a, cls) { return '<svg viewBox="0 0 100 100" class="' + (cls || "kh-arr") + '" aria-hidden="true"><path d="M50 6 88 48H66v46H34V48H12z" transform="rotate(' + a + ' 50 50)"/></svg>'; }
  var SHP = { circle: '<circle cx="50" cy="50" r="46"/>', square: '<rect x="6" y="6" width="88" height="88" rx="6"/>', tri: '<path d="M50 4 98 94H2z"/>', star: '<path d="M50 3 62 36h35L69 58l11 37-30-22-30 22 11-37L3 36h35z"/>' };
  function shape(k, cls) { return '<svg viewBox="0 0 100 100" class="' + (cls || "kh-shp") + '" aria-hidden="true">' + SHP[k] + "</svg>"; }
  /* الأشياء اللي تتغير مع الوقت (ph) */
  function cur(q, step) { var s = q.s, o = q.o; (q.ph || []).slice(0, step).forEach(function (p) { if (p.s) s = p.s; if (p.o) o = p.o; }); return { s: s, o: o }; }
  function lastS(q) { return cur(q, (q.ph || []).length).s; }
  function card(inner, cls, style) { return '<div class="kh-card' + (cls ? " " + cls : "") + '"' + (style ? ' style="' + style + '"' : "") + ">" + inner + "</div>"; }
  /* اللي ينعرض فوق الأزرار */
  function stim(s) {
    if (!s) return "";
    if (s.t === "word") return card('<b class="kh-word" style="color:' + s.h + '">' + esc(s.w) + "</b>", s.bg ? "onbg" : "", s.bg ? "background:" + s.bg : "");
    if (s.t === "arrow") return '<div class="kh-card" dir="ltr">' + '<span class="kh-aw">' + arrow(s.a, "kh-arr" + (s.w ? " big" : "")) + (s.w ? "<i>" + esc(s.w) + "</i>" : "") + "</span>" + (s.n ? '<small class="kh-an">' + esc(s.n) + "</small>" : "") + "</div>";
    if (s.t === "arrows") return '<div class="kh-card kh-five" dir="ltr">' + s.l.map(function (a) { return arrow(a); }).join("") + "</div>";
    if (s.t === "nums") return card(s.l.map(function (x) { return "<b" + (x.big ? ' class="big"' : "") + ">" + x.n + "</b>"; }).join(""), "kh-nums");
    if (s.t === "row") return card(s.l.map(function (x) { return "<b>" + x + "</b>"; }).join(""), "kh-row");
    if (s.t === "say") return card("<b>" + esc(s.t2) + "</b>", "kh-say" + (s.on ? " on" : ""));
    if (s.t === "block") return '<div class="kh-card kh-blk" style="background:' + s.h + '"></div>';
    if (s.t === "count") return card("<b>" + esc(s.n) + "</b>", "kh-cnt");
    if (s.t === "pos") return '<div class="kh-card kh-pos" dir="ltr"><b class="at-' + s.at + '">' + esc(s.w) + "</b></div>";
    if (s.t === "pics") return card(s.l.map(function (x) { return "<span" + (x.big ? ' class="big"' : "") + ">" + x.e + "</span>"; }).join(""), "kh-pics");
    if (s.t === "pic") return card("<span>" + s.e + "</span>" + (s.w ? "<b>" + esc(s.w) + "</b>" : ""), "kh-pic");
    if (s.t === "shape") return card('<span class="kh-sw">' + shape(s.k) + "<i>" + esc(s.w) + "</i></span>");
    return "";
  }
  /* محتوى الزر (جوال وتلفزيون) */
  function face_o(o) { return (o.a != null ? arrow(o.a, "kh-ar2") : "") + (o.sh ? shape(o.sh, "kh-ar2") : "") + (o.e ? '<em aria-hidden="true">' + o.e + "</em>" : "") + "<span" + (o.fg ? ' class="ink" style="color:' + o.fg + '"' : "") + ">" + esc(o.n) + "</span>"; }
  function cls_o(o) { return "k-" + esc(o.v) + (o.h ? " col" + (o.lt ? " lt" : "") : "") + (o.big ? " big" : "") + (o.small ? " small" : "") + (o.shake ? " shake s" + o.shake : "") + (o.on ? " on" : ""); }
  function sty_o(o) { return o.h ? ' style="background:' + o.h + '"' : ""; }
  function optText(q, v) {
    if (v === "x") return q.kind === "twice" ? "عدد الضغطات غلط" : "ترتيب غلط";
    var o = q.o.filter(function (x) { return x.v === v; })[0]; return o ? o.t || (o.a != null ? "السهم " : "") + o.n : "";
  }

  /* ================= التلفزيون ================= */
  var tvT = 0;
  function tv(C) {
    var s = C.S(), t = s.trap, now = Date.now(); clearTimeout(tvT); if (!t) return "";
    if (t.st === "intro") return '<section class="stage khx kh-in"><h2 class="kh-big">الخطفة!</h2><p class="kh-sub">الأسرع ياخذ أكثر · عيونكم على الجوال 📱</p></section>';
    var q = t.q, step = (q.ph || []).filter(function (p) { return now >= t.at + p.at; }).length, c2 = cur(q, step);
    if (t.st === "play") {
      var nx = (q.ph || [])[step]; if (nx && !s.paused) tvT = setTimeout(function () { if (window.JW_VIEW) JW_VIEW.render(); }, t.at + nx.at - now + 5);
      var c = C.kh.count(), left = Math.max(0, t.at + q.play - now), bar = !q.sig && !q.kind, opts = !q.sig && q.kind !== "twice" && q.lay !== "one" && q.lay !== "move" && q.id !== 20;
      var mid = stim(c2.s) || (q.lay === "one" ? '<div class="kh-wait' + (c2.o[0].on ? " on" : "") + '"><b>' + esc(c2.o[0].n) + "</b></div>" : q.lay === "move" || q.id === 20 ? '<p class="kh-phone">📱</p>' : "");
      return '<section class="stage khx"><h2 class="kh-q">' + esc(q.q) + "</h2>" + mid + (opts ? '<div class="kh-tvo ' + q.lay + '">' + c2.o.map(function (o) { return '<span class="' + cls_o(o) + '"' + sty_o(o) + ">" + face_o(o) + "</span>"; }).join("") + "</div>" : "") +
        (bar ? '<div class="kh-bar"><i style="animation-duration:' + q.play + "ms;animation-delay:-" + (q.play - left) + 'ms"></i></div>' : "") + '<p class="kh-sub" id="khgot">جاوب ' + c[0] + " من " + c[1] + "</p>" + (s.players.some(function (p) { return p.online && !p.tv; }) ? "" : '<p class="kh-sub">📱 ما فيه جوال متصل — افتحوا الجوال عشان تجاوبون</p>') + (t.duel ? '<p class="kh-sub">⚔️ بالمواجهة: للتحدي بس، بدون نقاط</p>' : "") + "</section>";
    }
    return tvReveal(C, t);
  }
  function tvReveal(C, t) {
    var q = t.q, solo = C.solo(), rows = t.ros.map(function (id) { var p = C.player(id), a = t.a[id], r = t.res[id] || { place: 0, pts: 0 }; return p ? { p: p, a: a, r: r } : null; }).filter(Boolean);
    rows.sort(function (x, y) { return (y.r.place > 0) - (x.r.place > 0) || x.r.place - y.r.place; });
    var win = rows.filter(function (x) { return x.r.place === 1; }).map(function (x) { return x.p.name; }), bad = rows.filter(function (x) { return !x.r.place; }).length, n = rows.length, tricked = rows.filter(function (x) { return x.a && !x.a.ok; }).length;
    var title = !win.length ? "محد خطفها!" : win.length > 1 ? "خطفوها " + win.map(esc).join(" و") : g(win[0], "خطفها ", "خطفتها ") + esc(win[0]);
    var line = !bad ? "ما انخدع أحد! 👏" : !tricked ? bad + " من " + n + " ما لحقوا" : tricked === n ? "كلكم انخدعتوا! 😂" : tricked + " من " + n + (tricked === 1 ? " انخدع 😂" : " انخدعوا 😂");
    return '<section class="stage khx kh-rv"><h2 class="kh-big sm">' + title + '</h2><div class="kh-sol">' + (q.kind === "zero" ? "" : stim(lastS(q))) + '<p class="kh-ans"><small>' + esc(q.q) + "</small><b>✓ " + esc(q.sol) + "</b></p></div>" +
      '<ol class="kh-list' + (n > 5 ? " two" : "") + '" style="--rows:' + (n > 5 ? Math.ceil(n / 2) : n) + '">' + rows.map(function (x) {
        var a = x.a, st = x.r.place ? (q.kind === "zero" ? "±" : "") + sec(a.ms) : !a ? "ما جاوب" : a.early ? "ضغط بدري ✗" : "✗ " + esc(optText(q, a.v));
        return '<li class="' + (x.r.place ? "ok" : "no") + '" style="--c:' + x.p.color + '"><span class="rk">' + (x.r.place ? ["🥇", "🥈", "🥉"][x.r.place - 1] || x.r.place : "✗") + '</span><b class="nm">' + av(x.p) + " " + esc(x.p.name) + '</b><span class="tm">' + st + '</span><b class="pt">' + (x.r.pts ? "+" + x.r.pts : "0") + "</b></li>";
      }).join("") + '</ol><p class="kh-sub kh-laugh">' + line + (solo ? "" : ' <small>· نقاط الفريق = متوسط لاعبيه: ' + Object.keys(t.pts).map(function (i) { return esc(C.tInfo(+i).name) + " +" + t.pts[i]; }).join(" · ") + "</small>") + "</p></section>";
  }
  function medal(p) { return ["🥇", "🥈", "🥉"][p - 1] || p; }
  /* نهاية الجولة بـ«بالمراكز»: نقاط الجولة ← نقاط المركز ← ترتيب الجلسة (ونفس الشاشة بين الأسئلة بدون التحويل) */
  var STEPS = ["", "نقاط اللعبة", "نقاط المركز", "ترتيب الجلسة"];
  function src(C, i) { var x = C.kh.src(i); return x.t || x.a ? "<small class=\"kh-src\" title=\"🎮 من الألعاب · ⚡ من الخطفات\">🎮 " + x.g + (x.t ? " · ⚡ " + x.t : "") + (x.a ? " · ✏️ " + x.a : "") + "</small>" : ""; }
  function board(C, o) {
    var b = C.kh.board(), s = C.S(), st = b.step, rows = b.rows, top = Math.max.apply(null, [1].concat(rows.map(function (r) { return st === 3 ? r.tot : r.raw; }))), num = 0, last = null;
    var h = st ? "🏁 " + STEPS[st] + (st < 3 ? " — " + esc(o.game) : "") : "نقاط اللعبة — " + esc(o.game);
    return '<section class="stage scores kh-bd st' + st + '"><h2 class="stitle">' + h + "</h2>" + (st ? '<ol class="kh-steps">' + [1, 2, 3].map(function (n) { return "<li" + (n === st ? ' class="on"' : n < st ? ' class="done"' : "") + ">" + STEPS[n] + "</li>"; }).join("") + "</ol>" : "") +
      '<div class="board' + (rows.length > 6 ? " two" : "") + '" style="--n:' + rows.length + ";--rows:" + (rows.length > 6 ? Math.ceil(rows.length / 2) : rows.length) + '">' + rows.map(function (r, i) {
        var t = C.tInfo(r.i), val = st === 3 ? r.tot : r.raw; num = val === last ? num : i + 1; last = val;
        var right = st === 2 ? '<span class="kh-mv"><s>' + r.raw + '</s><i>←</i><b>' + r.pts + "</b></span>" : st === 3 ? '<span class="gain' + (r.pts > 0 ? " up" : "") + '">+' + r.pts + '</span><span class="sc">' + r.tot + "</span>" : '<span class="sc">' + r.raw + "</span>";
        return '<div class="srow jw-srow kh-r' + (r.late ? " late" : "") + '" style="--c:' + t.color + ";--w:" + (Math.max(0, val) / top * 100).toFixed(1) + "%;--w0:" + (st === 2 ? (Math.max(0, val) / top * 100).toFixed(1) : 0) + "%;--d:" + (i * 0.06).toFixed(2) + 's"><span class="rk">' + (r.late ? "👋" : medal(st === 2 || st === 1 ? r.place || i + 1 : num)) + '</span><span class="nm">' + av(t) + " " + esc(t.name) + (st === 3 ? src(C, r.i) : "") + '</span><span class="track"><span class="fill"></span></span>' + (r.late && st < 3 ? "<small>يبدأ من اللعبة الجاية</small>" : right) + "</div>";
      }).join("") + "</div>" + (st === 3 || !st ? '<div class="jw-next">' + o.ring + '<p class="note">' + esc(o.next) + "<small>تبدأ تلقائياً بعد لحظات</small></p></div>" : '<p class="kh-note">' + (st === 1 ? "هذي نقاط اللعبة… الحين تتحول حسب المركز" : "نقاط اللعبة انمسحت، واللي ينحسب نقاط المركز") + "</p>") + "</section>";
  }

  /* ================= الإعدادات ================= */
  var WHENS = { 0: "مطفأة", 1: "بعد كل لعبة", 2: "بعد كل لعبتين", 3: "بعد كل ٣ ألعاب", 4: "بعد كل ٤ ألعاب" };
  var RN = { 1: "جولة (٣ أسئلة)", 2: "جولتين (٦)", 3: "٣ جولات (٩)", 4: "٤ جولات (١٢)" };
  function nPlay(C) { var n = C.liveTeams().length; return n >= 2 ? n : 4; }
  var ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"];
  function nth(i) { return ORD[i] || "الـ" + (i + 1); }
  function ptsLine(tb, full) { return tb.map(function (p, i) { return nth(i) + " " + SC.round(p * full / 100); }).join("، "); }
  function settings(C, chip, field) {
    var c = C.kh.cfg(), s = C.S(), lock = s.phase !== "lobby" && s.phase !== "final", mode = lock ? s.sm || "cum" : c.mode, n = nPlay(C), tb = SC.tableFor(n, c), h = function (t, cls) { return '<p class="kh-h' + (cls ? " " + cls : "") + '">' + t + "</p>"; }, dis = " disabled";
    var need = null, lim = 0, chips = ""; for (var i = 1; i <= 4; i++) { var bad = C.kh.need(i * 3); if (bad && !need) { need = bad; lim = i; } chips += chip("kh-rq", i * 3, c.rq === i * 3, RN[i], bad ? dis : ""); }
    var trap = c.every > 0, full = mode === "rank" ? c.first : c.rq * 100, tr = SC.tableFor(n, c).t.map(function (p) { return SC.round(p * full * c.pct / 10000); });
    return (lock ? '<p class="kh-h kh-lock">🔒 طريقة الحساب مقفلة لين تخلص الجلسة، وباقي التغييرات تسري من اللعبة الجاية</p>' : "") +
      field("طريقة الحساب", '<div class="chips">' + chip("kh-mode", "cum", mode === "cum", "➕ تراكمي", lock ? dis : "") + chip("kh-mode", "rank", mode === "rank", "🏅 بالمراكز", lock ? dis : "") + "</div>" +
        h("<b>تراكمي:</b> كل سؤال تنضاف نقاطه على طول. مثال: ٨٠ ثم ٦٠ = ١٤٠") + h("<b>بالمراكز:</b> آخر اللعبة تتحول نقاطها لنقاط مركز. مثال: " + ptsLine(SC.auto(4), c.first)) + (s.settings.duel ? h("⚔️ «المواجهة» مفعّلة: " + (mode === "rank" ? "ما تشتغل مع «بالمراكز»" : "الخطفة تطلع معها للتحدي بس، بدون نقاط"), "warn") : ""), "wide") +
      field("الجولات بكل لعبة", '<div class="chips">' + chips + "</div>" + h("الجولة ٣ أسئلة بكل الألعاب. جولتين = ٦ أسئلة ورا بعض ثم اللعبة اللي بعدها") + (need ? h("⛔ " + RN[lim] + " وأكثر: «" + esc(C.GM[need.k].name) + "» فيها " + need.have + " بس", "warn") : ""), "wide") +
      field("قيمة المركز الأول", '<div class="chips kh-step">' + '<button class="chip" data-a="kh-first" data-v="-50" aria-label="نقّص"' + (c.first <= 50 ? dis : "") + ">−</button><b>" + c.first + '</b><button class="chip" data-a="kh-first" data-v="50" aria-label="زوّد"' + (c.first >= 1000 ? dis : "") + ">+</button></div>" + h("مع «بالمراكز» بس. مثال بـ" + n + " لاعبين: " + ptsLine(tb.t, c.first))) +
      field("جدول المراكز", '<div class="chips">' + chip("kh-tbl", "auto", c.tbl === "auto", "تلقائي") + chip("kh-tbl", "custom", c.tbl === "custom", "مخصص") + "</div>" + (c.tbl === "auto" ? h("تلقائي: " + tb.t.map(function (x) { return Math.round(x) + "٪"; }).join("، ") + " (لعدد " + n + ")") :
        '<div class="kh-tb">' + tb.t.map(function (x, k) { return '<span><small>' + nth(k) + '</small><button class="chip" data-a="kh-cell" data-v="' + k + ':-5" aria-label="نقّص ' + nth(k) + '">−</button><b>' + Math.round(x) + '٪</b><button class="chip" data-a="kh-cell" data-v="' + k + ':5" aria-label="زوّد ' + nth(k) + '">+</button></span>'; }).join("") + "</div>" + h("لعدد " + n + (tb.miss ? " — ما عدّلتوه للحين فينحسب بالتلقائي" : "") + ". ما يزيد مركز عن اللي قبله")), "wide") +
      field("⚡ الخطفة", '<div class="chips">' + [1, 2, 3, 4, 0].map(function (x) { return chip("kh-every", x, c.every === x, WHENS[x]); }).join("") + "</div>" + h(trap ? "سؤال خاطف للكل بنفس اللحظة. مثال: " + ["", "بعد الأولى والثانية والثالثة", "بعد الثانية والرابعة", "بعد الثالثة والسادسة", "بعد الرابعة والثامنة"][c.every] + "، ومو بعد الأخيرة. للي معه جوال" : "ما تطلع خطفة")) +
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
  var P = { k: "" }, tm = [], H = null, sent = 0, open = false;
  function fresh(k) { return { k: k, shown: 0, sig: 0, pend: null, over: 0, step: 0, n: 0, held: 0, at: 0, gap: 0 }; }
  function clr() { tm.forEach(clearTimeout); tm = []; }
  function later(f, ms) { var k = P.k, id = setTimeout(function () { if (P.k === k && open) f(); }, Math.max(0, ms)); tm.push(id); return id; }
  function box() { return document.getElementById("khp"); }
  function face(big, small, cls) { return '<div class="kh-face ' + (cls || "") + '"><b>' + big + "</b>" + (small ? "<small>" + small + "</small>" : "") + "</div>"; }
  function put(el, html) { if (el._h !== html) { el._h = html; el.innerHTML = html; return true; } return false; }
  function orderNeed(q) { return q.o.map(function (o) { return +o.v; }).sort(function (a, b) { return q.up ? a - b : b - a; }).map(String); }
  function play(q) {
    var c = cur(q, P.step), head = '<p class="kh-pq">' + esc(q.q) + "</p>", st = stim(c.s);
    var btn = function (o, extra) { return '<button data-kh="' + esc(o.v) + '" class="' + cls_o(o) + (extra || "") + '"' + sty_o(o) + (q.lock && !P.sig ? " disabled" : "") + ">" + face_o(o) + "</button>"; };
    if (q.lay === "one") { var o = c.o[0]; return head + st + '<button data-kh="' + esc(o.v) + '" class="kh-wait' + (o.on ? " on" : "") + (st ? " low" : "") + (P.held ? " held" : "") + '"><b>' + esc(P.held ? "خلّك ضاغط…" : o.n) + "</b></button>"; }
    if (q.lay === "move") return head + '<div class="kh-field" dir="ltr"><div class="kh-run">' + btn(c.o[0], " kh-runner") + "</div></div>";
    return head + st + '<div class="kh-o ' + q.lay + '"' + (q.lay === "pad" ? ' dir="ltr"' : "") + ">" + c.o.map(function (o) { return btn(o, q.kind === "order" && P.n && orderNeed(q).indexOf(o.v) < P.n ? " done" : ""); }).join("") + "</div>";
  }
  /* الزر الهارب: نفس المسار والتوقيت لكل الجوالات (بساعة المضيف) */
  function run(el, t) {
    var b = el.querySelector(".kh-runner"), q = t.q; if (!b || !b.animate) return;
    var a = b.animate(q.path.map(function (p) { return { left: p[0] + "%", top: p[1] + "%" }; }), { duration: q.play, fill: "forwards" }); a.currentTime = Math.max(0, H.now() - t.at);
  }
  function draw() {
    var el = box(), V = H && H.V, t = V && V.kh; if (!el || !t) return; var q = t.q, m = P.pend || t.mine;
    if (t.st === "reveal") { put(el, reveal(t, V)); return; }
    if (!t.inn) { put(el, face("⚡ خطفة!", "تدخلون معنا باللعبة الجاية")); return; }
    if (m) { put(el, m.early ? face(esc(q.warn || "استعجلت!"), "ضغطت بدري", "bad") : face("وصلت! ⚡", q.kind === "zero" || m.v === "x" ? "نشوف…" : sec(m.ms) + " — نشوف…")); return; }
    if (!P.shown) { put(el, face("الخطفة!", "", "in")); return; }
    if (P.over) { put(el, face("⏰ خلص الوقت")); return; }
    if (put(el, play(q)) && q.lay === "move") run(el, t);
  }
  function reveal(t, V) {
    var r = t.r, q = t.q, me = r.me, m = t.mine, nm = r.first.map(esc).join(" و"), dist = q.kind === "zero" ? "±" : ""; q.sol = r.sol;
    var top = !me ? face("⚡", nm ? "خطفها " + nm : "محد خطفها") : me.right ? face(me.place === 1 ? "خطفتها! 🥇" : "المركز " + me.place, (me.pts ? "+" + me.pts : "0") + " · " + dist + sec(m.ms), "ok") : face(!m ? "ما لحقت!" : m.early ? g(V.me.name, "استعجلت!", "استعجلتي!") : "لخمتك!", "صفر نقاط، بدون خصم", "bad");
    return top + '<div class="kh-sol">' + (q.kind === "zero" ? "" : stim(lastS(q))) + '<p class="kh-ans"><small>' + esc(q.q) + "</small><b>✓ " + esc(q.sol) + "</b></p></div>" + (nm && !(me && me.place === 1) ? '<p class="kh-l">⚡ ' + (r.first.length > 1 ? "خطفوها " : g(r.first[0], "خطفها ", "خطفتها ")) + nm + "</p>" : "") + '<p class="kh-l">' + (r.bad ? r.bad + " من " + r.n + " ما ضبطت معهم 😂" : "ما انخدع أحد! 👏") + "</p>" + (V.solo ? "" : '<p class="kh-l">نقاط فريقك من الخطفة: +' + r.tp + "</p>");
  }
  /* بعد كل رسم لصفحة الجوال: الخطفة لها عدّادها ووقتها الخاص (الوقت ينقاس من لحظة ظهور السؤال أو الإشارة على هالجوال) */
  function mount(h) {
    H = h; var V = h.V, t = V && V.phase === "trap" && !V.paused ? V.kh : null, was = open; open = !!t; document.body.classList.toggle("khon", open);
    if (!t) { if (was) { clr(); P = { k: "" }; } return; }
    if (P.k !== t.k) { clr(); P = fresh(t.k); if (t.st !== "reveal" && t.inn && !t.mine) later(show, t.at - h.now()); }
    if (t.mine) P.pend = null; draw();
  }
  function show() {
    var t = H.V.kh, q = t.q; P.shown = -1; draw(); if (H.buzz) H.buzz();
    requestAnimationFrame(function () { P.shown = performance.now(); });
    (q.ph || []).forEach(function (p, i) {
      later(function () { var isSig = !!q.sig && p.at === q.sig; P.step = i + 1; if (isSig) P.sig = -1; draw(); if (isSig) requestAnimationFrame(function () { P.sig = performance.now(); }); }, Math.max(q.kind === "zero" ? 0 : 400 * (i + 1), t.at + p.at - H.now()));
    });
    later(function () { if (!P.pend && !P.gap && !H.V.kh.mine) { P.over = 1; P.held = 0; draw(); } }, t.at + q.play - H.now());
  }
  function push() { if (!P.pend || !open || !H) return; sent = Date.now(); H.send({ t: "tr", k: P.k, v: P.pend.v, ms: P.pend.ms, early: P.pend.early, w: P.pend.w }); }
  function done(a) { P.gap = 0; P.held = 0; P.pend = { v: a.v, ms: Math.max(0, Math.round(a.ms) || 0), early: a.early || 0, w: a.w || 0 }; if (H.buzz) H.buzz(); if (H.beep) H.beep(a.early ? "lose" : "ok"); push(); draw(); }
  function ready() { var t = H && H.V && H.V.kh; return open && t && t.st !== "reveal" && t.inn && !t.mine && !P.pend && P.shown && !P.over ? t : null; }
  function since(from) { return from > 0 ? performance.now() - from : 0; }
  function press(v) {
    var t = ready(); if (!t) return; var q = t.q;
    if (q.kind === "hold") { if (!P.sig && !P.held) { P.held = 1; draw(); } return; } // لازم يبدأ الضغط قبل «ارفع»
    if (q.kind === "twice") {
      var el = since(P.shown); P.n++; clearTimeout(P.gap);
      if (P.n > q.times) done({ v: "x", ms: el });
      else if (P.n === q.times) { P.at = el; P.gap = later(function () { done({ v: "n" + q.times, ms: P.at, w: KH.T.gap }); }, KH.T.gap); }
      return;
    }
    if (q.kind === "order") { if (v !== orderNeed(q)[P.n]) return orderNeed(q).indexOf(v) < P.n ? undefined : done({ v: "x", ms: since(P.shown) }); P.n++; if (P.n === q.o.length) done({ v: "done", ms: since(P.shown) }); else draw(); return; }
    if (q.kind === "zero") return done({ v: v, ms: H.now() - t.at });
    if (q.sig) { if (q.lock && !P.sig) return; return done(P.sig ? { v: v, ms: since(Math.max(P.sig, 0)) } : { v: v, ms: 0, early: 1 }); }
    var ms = since(P.shown); if (ms < KH.T.min) return; done({ v: v, ms: ms });
  }
  function release() {
    var t = ready(); if (!t || t.q.kind !== "hold" || !P.held) return;
    done(P.sig ? { v: "up", ms: since(Math.max(P.sig, 0)) } : { v: "up", ms: 0, early: 1 });
  }
  setInterval(function () { if (P.pend && open && Date.now() - sent > 450) push(); }, 200);
  function hit(e) { return e.target && e.target.closest ? e.target.closest("[data-kh]") : null; }
  document.addEventListener(window.PointerEvent ? "pointerdown" : "touchstart", function (e) { var b = hit(e); if (!b) return; if (e.cancelable) e.preventDefault(); press(b.getAttribute("data-kh")); }, { passive: false });
  ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach(function (n) { document.addEventListener(n, release); });
  document.addEventListener("click", function (e) { var b = hit(e); if (b && e.detail === 0) { press(b.getAttribute("data-kh")); release(); } }); // لوحة المفاتيح وقارئ الشاشة
  ["contextmenu", "dblclick", "gesturestart", "selectstart"].forEach(function (n) { document.addEventListener(n, function (e) { if (open && e.cancelable) e.preventDefault(); }, { passive: false }); });
  /* نهاية الجولة بالجوال */
  function phBoard(V) {
    var b = V.kb, me = b.rows.filter(function (r) { return r.i === V.me.team; })[0], st = b.step, top = "";
    if (me && me.late && st < 3) top = face("👋 أهلاً!", "نقاطك تبدأ من اللعبة الجاية");
    else if (me && st === 1) top = face(String(me.raw), (V.solo ? "نقاطك" : "نقاط فريقك") + " بهاللعبة", "ok");
    else if (me && st === 2) top = face('<s>' + me.raw + "</s> ← " + me.pts, me.pts || me.raw > 0 ? "المركز " + me.place : "بدون نقاط بهاللعبة", "ok");
    return '<h2 class="pq sm">' + (st ? STEPS[st] : "نقاط اللعبة للحين") + "</h2>" + top + '<div class="kh-pb">' + b.rows.map(function (r, i) { return '<div class="' + (r.i === V.me.team ? "me2" : "") + '" style="--c:' + r.color + '"><span>' + (st && st < 3 ? r.place || "–" : i + 1) + "</span><b>" + av(r) + " " + esc(r.name) + "</b><i>" + (st === 3 ? r.tot : st === 2 ? r.pts : r.raw) + "</i></div>"; }).join("") + "</div>";
  }
  window.JW_KH_UI = { tv: tv, board: board, settings: settings, act: act, src: src, mount: mount, phBoard: phBoard, state: function () { return P; } };
})();
