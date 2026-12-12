/* «سفرة حول العالم» (1.22) — شاشات التلفزيون والجوال للأنماط الثلاثة (fd1 من وين هالطبق؟ · fd2 أكلة هذا البلد · fd3 تحدي الطبقين).
   المنطق كله بـjw-host.js؛ هنا رسم بس. h = مساعدات jw-tv.js (esc, ring, avatar, chip, field, C, U, AV). */
(function () {
  "use strict";
  var K = { fd1: 1, fd2: 1, fd3: 1 };
  function M() { return window.FD_COUNTRIES || {}; }
  function flag(c) { return window.FD_GEO && M()[c] ? FD_GEO.flag(c) : ""; }
  function cn(c) { return (M()[c] || {}).n || c; }
  function credit(it, h) {
    var e = h.esc; if (!it || !it.lic) return "";
    return '<p class="fd-cred">📷 ' + (it.by ? e(it.by) + " · " : "") + (it.page ? '<span dir="ltr">' + e(it.lic) + "</span>" : e(it.lic)) + " — ويكيميديا كومنز · المعلومات: ويكيبيديا</p>";
  }
  function pips(a) { var n = a ? a.tries.length : 0, o = ""; for (var i = 0; i < 3; i++) o += i < n ? "●" : "○"; return '<small class="fd-pip">' + o + "</small>"; }
  function who(s, h, done) { return '<div class="who">' + s.players.map(function (p) { return '<span class="fd-w">' + h.avatar(p, done(p) ? " done" : "") + (s.item && s.item.c && s.phase === "play" && K[s.plan[s.gi]] && s.plan[s.gi] === "fd1" ? pips(s.ans[p.id]) : "") + "</span>"; }).join("") + "</div>"; }
  function cards(it, h, o) {
    o = o || {};
    return '<div class="fd-cards c' + it.opts.length + '">' + it.opts.map(function (c, i) {
      var cls = o.rev ? (i === it.ok ? " truth" : " jw-no") : "", vs = o.rev ? h.s.players.filter(function (p) { return h.s.ans[p.id] && h.s.ans[p.id].i === i; }) : [];
      return '<div class="fd-card' + cls + '" style="--i:' + i + '"><span class="num">' + (i + 1) + '</span><figure><img src="' + h.esc(c.img) + '" alt="' + (o.rev || it.opts.length === 2 ? h.esc(c.ar) : "طبق " + (i + 1)) + '" loading="eager"></figure><b>' + h.esc(c.ar) + "</b>" +
        (o.rev && it.opts.length === 2 ? '<em class="fd-rate">' + c.r + '<small>/100</small></em>' : "") +
        (vs.length ? '<span class="voters">' + vs.map(function (p) { return '<i style="--c:' + h.C.tInfo(p.team).color + '" title="' + h.esc(p.name) + '">' + h.AV(p.av) + "</i>"; }).join("") + "</span>" : "") + "</div>";
    }).join(it.opts.length === 2 ? '<span class="fd-vs">ضد</span>' : "") + "</div>";
  }
  function tvPlay(k, s, h) {
    var it = s.item || {}, g = h.GM[k], head = '<div class="fd-top"><p class="kicker">' + g.icon + " " + h.esc(g.name) + " · الجولة " + (s.ri + 1) + " من " + h.C.roundsOf(k) + (it.d ? " · " + h.C.fdLvlName[it.d] : "") + "</p>" + (s.timer ? h.ring("sm") : "") + "</div>";
    if (k === "fd1") {
      return '<section class="stage jw-play fd fd1" style="--g:' + g.color + '">' + head + '<div class="fd-body"><figure class="fd-photo"><img src="' + h.esc(it.img) + '" alt="صورة الطبق"></figure><div class="fd-info">' +
        '<h2 class="fd-q">من أي دولة ينحدر هذا الطبق؟ 🌍</h2><p class="fd-lbl">🧂 المكونات</p><ul class="fd-ing">' + (it.ing || []).map(function (x) { return "<li>" + h.esc(x) + "</li>"; }).join("") + "</ul>" +
        '<p class="fd-desc">' + h.esc(it.desc) + '</p><p class="fd-tip">📱 اختاروا الدولة من جوالاتكم — ٣ محاولات، وكل غلطة تجيكم بوصلة ومسافة</p></div></div>' +
        who(s, h, function (p) { return s.ans[p.id] && s.ans[p.id].done; }) + "</section>";
    }
    if (k === "fd2") {
      return '<section class="stage jw-play fd fd2" style="--g:' + g.color + '">' + head + '<div class="fd-country"><span class="fd-flag">' + flag(it.c) + "</span><h2>" + h.esc(it.cn) + '</h2></div><p class="fd-q">أي طبق يرتبط بمطبخ هالدولة؟</p>' + cards(it, { esc: h.esc, s: s, C: h.C, AV: h.AV }) +
        who(s, h, function (p) { return s.ans[p.id]; }) + "</section>";
    }
    return '<section class="stage jw-play fd fd3" style="--g:' + g.color + '">' + head + '<p class="fd-q">أي الطبقين تتوقعون أنه صاحب التقييم المرجعي الأعلى؟ ⚖️</p>' + cards(it, { esc: h.esc, s: s, C: h.C, AV: h.AV }) +
      who(s, h, function (p) { return s.ans[p.id]; }) + "</section>";
  }
  function tvReveal(k, s, h) {
    var it = s.item || {}, R = s.res || { t: {}, p: {} }, e = h.esc, U = h.U;
    if (k === "fd1") {
      var pins = [{ lat: M()[it.c].lat, lon: M()[it.c].lon, k: "true", t: "🍽️ " + cn(it.c) }], rows = s.players.filter(function (p) { return s.ans[p.id] && s.ans[p.id].tries.length; });
      rows.forEach(function (p) { var a = s.ans[p.id], l = a.tries[a.tries.length - 1], c = l.ok ? it.c : a.tries.slice().sort(function (x, y) { return x.km - y.km; })[0].c; if (!l.ok && M()[c]) pins.push({ lat: M()[c].lat, lon: M()[c].lon, c: h.C.tInfo(p.team).color, k: "team", t: p.name }); });
      var vb = U.box((window.JW_VIEWS || {}).world || [-170, -58, 180, 80]);
      return '<div class="fd-rev fd1r"><figure class="fd-photo sm"><img src="' + e(it.img) + '" alt="' + e(it.ar) + '"><figcaption>' + e(it.ar) + (it.orig ? " <small dir=\"auto\">" + e(it.orig) + "</small>" : "") + "</figcaption></figure>" +
        '<div class="fd-rinfo"><h2 class="fd-ans">' + flag(it.c) + " " + e(cn(it.c)) + (it.also && it.also.length ? " <small>· تُنسب أيضاً: " + it.also.map(function (c) { return flag(c) + " " + e(cn(c)); }).join("، ") + "</small>" : "") + '</h2><p class="fd-lbl">🧂 ' + (it.ing || []).map(e).join("، ") + '</p><p class="fd-hist">📜 ' + e(it.hist) + '</p><p class="fd-fact">💡 ' + e(it.fact) + "</p>" + credit(it, h) +
        '<div class="fd-map">' + U.mapSvg(vb, pins, { grid: true }) + '</div></div><ol class="fd-res">' + (rows.length ? rows.map(function (p) { var a = s.ans[p.id], pt = R.p[p.id] != null ? R.p[p.id] : 0;
          return '<li style="--c:' + h.C.tInfo(p.team).color + '"><span>' + h.AV(p.av) + " " + e(p.name) + '</span><span class="fd-tries">' + a.tries.map(function (t) { return '<i class="' + (t.ok ? "ok" : "") + '" title="' + e(t.n) + '">' + flag(t.c) + (t.ok ? "✅" : "") + "</i>"; }).join("") + "</span><b>" + pt + "</b></li>"; }).join("") : "<li><span>ما أحد خمّن 😅</span></li>") + "</ol></div>";
    }
    var t = it.t || {}, d = k === "fd2" ? t : null;
    if (k === "fd2") {
      return '<div class="fd-rev fd2r"><div class="fd-rl"><div class="fd-country sm"><span class="fd-flag">' + flag(it.c) + "</span><h2>" + e(it.cn) + "</h2></div>" + cards(it, { esc: e, s: s, C: h.C, AV: h.AV }, { rev: 1 }) + "</div>" +
        '<div class="fd-rinfo"><h2 class="fd-ans">' + e(t.ar) + (t.orig ? " <small dir=\"auto\">" + e(t.orig) + "</small>" : "") + '</h2><p class="fd-lbl">🧂 ' + (t.ing || []).map(e).join("، ") + '</p><p class="fd-hist">📜 ' + e(t.hist) + '</p><p class="fd-fact">💡 ' + e(t.fact) + "</p>" + credit(t, h) + "</div></div>";
    }
    var inf = it.info || [];
    return '<div class="fd-rev fd3r"><p class="fd-note">⭐ التقييم المرجعي تقدير تحريري من اللعبة — مو تصويت جمهور</p>' + cards(it, { esc: e, s: s, C: h.C, AV: h.AV }, { rev: 1 }) +
      '<div class="fd-pair">' + inf.map(function (x, i) { return '<div class="fd-pi' + (i === it.ok ? " win" : "") + '"><b>' + flag(x.c) + " " + e(x.ar) + '</b><p>📜 ' + e(x.hist) + '</p><p>💡 ' + e(x.fact) + "</p></div>"; }).join("") + "</div>" +
      '<p class="fd-diff">الفرق بين التقييمين: <b>' + Math.abs(it.opts[0].r - it.opts[1].r) + "</b> نقطة</p></div>";
  }
  function lobby(s, h) {
    var st = s.settings, on = h.C.plan(), all = ["fd1", "fd2", "fd3"], sel = on.length === 3 && all.every(function (k) { return on.indexOf(k) >= 0; }) ? "all" : on.length === 1 && K[on[0]] ? on[0] : "", e = h.esc, n = (window.FD_DISHES || []).length;
    var best = h.C.fdBest();
    var card = function (k, ic, nm, ds) { return '<button class="fd-mc' + (sel === k ? " on" : "") + '" data-a="fdplan" data-v="' + k + '" aria-pressed="' + (sel === k) + '"><i>' + ic + "</i><b>" + nm + "</b><small>" + ds + "</small></button>"; };
    return '<div class="fd-lob"><h3>🌍 سفرة حول العالم 🍽️</h3><p>اختبروا معرفتكم بمأكولات العالم! هل تعرفون أصل الأطباق؟ <small>(' + n + ' طبق بصور حقيقية)</small></p><div class="fd-modes">' +
      card("fd1", "🍽️", "من وين هالطبق؟", "صورة طبق ← الدولة، وتلميحات بوصلة") + card("fd2", "🌮", "أكلة هذا البلد", "دولة ← الطبق من ٤ صور") + card("fd3", "⚖️", "تحدي الطبقين", "أي طبق تقييمه أعلى؟") + card("all", "🏆", "تحدي شامل", "الثلاثة بسلسلة وحدة") + "</div>" +
      (best.length ? '<p class="fd-best">🏅 أفضل النتائج بهالجهاز: ' + best.map(function (b, i) { return (i + 1) + ". " + e(b.n) + " " + b.pts; }).join(" · ") + "</p>" : "") + "</div>";
  }
  function settings(st, h) {
    var c = h.chip, C = h.C;
    return h.field("🌍 سفرة حول العالم", '<div class="chips">' + [1, 2, 3, 4].map(function (n) { return c("fdLvl", n, st.fdLvl === n, C.fdLvlName[n]); }).join("") + "</div>" +
      '<div class="chips">' + [[15, "١٥ ث"], [20, "٢٠ ث"], [30, "٣٠ ث"], [0, "بدون وقت"]].map(function (x) { return c("fdSec", x[0], st.fdSec === x[0], x[1]); }).join("") + "</div>" +
      '<div class="chips">' + [[0, "قصيرة ٣·٥·٣"], [1, "عادية ٥·٨·٥"], [2, "طويلة ٨·١٢·٨"]].map(function (x) { return c("fdLen", x[0], st.fdLen === x[0], x[1]); }).join("") + "</div>", "wide");
  }
  function finalAw(h) {
    var f = h.C.fdStats(), e = h.esc, aw = []; if (!f.n) return { aw: aw, tbl: "" };
    if (f.geo) aw.push(["🧭", "أفضل جغرافي", f.geo.n, "متوسط " + Math.round(f.geo.v) + " نقطة بالجولة"]);
    if (f.cu) aw.push(["🍜", "خبير المطابخ", f.cu.n, f.cu.v + " صح"]);
    if (f.pl) aw.push(["⚖️", "عين الذواقة", f.pl.n, f.pl.v + " صح بالمقارنات"]);
    if (f.run) aw.push(["🔥", "أطول سلسلة", f.run.n, f.run.v + " صح ورا بعض"]);
    var names = Object.keys(f.all), tbl = names.length ? '<table class="jw-bt fd-st"><thead><tr><th>سفرة حول العالم</th><th>✅</th><th>❌</th></tr></thead><tbody>' + names.map(function (n) { return "<tr><td>" + e(n) + "</td><td>" + f.all[n].ok + "</td><td>" + f.all[n].bad + "</td></tr>"; }).join("") + "</tbody></table>" : "";
    return { aw: aw, tbl: tbl };
  }
  /* ---------- الجوال ---------- */
  function phone(V, p, ctx) {
    var e = ctx.esc, g = V.g;
    if (g === "fd1") {
      var tr = (p.tries || []).map(function (t) {
        return '<div class="fd-try' + (t.ok ? " ok" : "") + '"><b>' + flag(t.c) + " " + e(t.n) + (t.ok ? " ✅" : " ❌") + "</b>" + (t.ok ? "" : "<span>" + t.ar + " " + e(t.dir) + " · " + ctx.fmt(t.km) + " كم · " + e(t.near) + " · " + e(t.reg) + "</span>") + "</div>";
      }).join("");
      var head = '<p class="pq sm">🍽️ من أي دولة هالطبق؟ <small>(' + Math.min(3, (p.tries || []).length + (p.done ? 0 : 1)) + "/3)</small></p>" + (p.name ? '<p class="fd-pname">💡 اسم الطبق: <b>«' + e(p.name) + "»</b></p>" : "");
      if (p.done) { var okc = p.okc; return head + tr + '<div class="msg ' + (okc ? "ok" : "") + '">' + (okc ? "🎯 عرفتها! " + flag(okc) + " " + e(cn(okc)) : "خلصت محاولاتك — شوفوا التلفزيون") + "</div>"; }
      var q = ctx.q || "", tried = (p.tries || []).map(function (t) { return t.c; }), list = (window.FD_GEO ? FD_GEO.search(q) : []).filter(function (c) { return tried.indexOf(c) < 0; });
      return head + tr + '<input id="fdq" class="fd-q-in" type="search" autocomplete="off" placeholder="🔍 ابحث عن الدولة (عربي أو English)" value="' + e(q) + '"><div class="fd-list" id="fdl">' + listHtml(list, e) + "</div>";
    }
    var mine = p.mine;
    var btn = function (o, i) { return '<button class="popt fd-opt jw-o' + i + (mine === i ? " sent" : mine != null ? " dim" : "") + '" data-p="opt" data-i="' + i + '"' + (mine != null ? " disabled" : "") + ' aria-pressed="' + (mine === i) + '"><img src="' + e(o.img) + '" alt=""><span><i class="pn">' + (i + 1) + "</i>" + e(o.t) + "</span></button>"; };
    return (g === "fd2" ? '<p class="pq sm">' + flag(p.c) + " " + e(p.cn) + "<br><small>أي طبق من مطبخها؟</small></p>" : '<p class="pq sm">⚖️ أي طبق تقييمه المرجعي أعلى؟</p>') + '<div class="popts fd-opts c' + p.opts.length + '">' + p.opts.map(btn).join("") + "</div>" + (mine != null ? '<p class="hint2">✅ وصل جوابك — انتظروا الباقين</p>' : "");
  }
  function listHtml(list, e) { return list.length ? list.map(function (c) { return '<button class="fd-c" data-p="fdc" data-c="' + c + '">' + flag(c) + " " + e(cn(c)) + "</button>"; }).join("") : '<p class="hint2">ما لقينا دولة بهالاسم</p>'; }
  window.FD_UI = { K: K, tvPlay: tvPlay, tvReveal: tvReveal, lobby: lobby, settings: settings, finalAw: finalAw, phone: phone, listHtml: listHtml, flag: flag, cn: cn };
})();
