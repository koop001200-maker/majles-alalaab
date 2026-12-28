/* «وين هذي؟» داخل لمّة (1.86) — رسم التلفزيون والجوال والإعدادات. المنطق بـjw-host.js (الدوال mg*) والمحرّك js/jw-mp.js والخرائط js/mp-map.js.
   h = مساعدات jw-tv.js (esc, ring, avatar, chip, field, C, U, AV). */
(function () {
  "use strict";
  var K = { mp: 1 }, ROUNDS = { 1: "جولة (٥ أسئلة)", 2: "جولتين", 3: "٣ جولات" }, M = window.JW_MP, MAP = window.MP_MAP, CATS = { country: "🌍 شكل الدولة", cap: "🛣️ شوارع عاصمتها", region: "🗺️ مناطق المملكة" };
  function opt(o, r, mine, tag, attr, who) {
    var c = r ? (o.k === r.c ? " ok" : o.k === mine ? " no" : " dim") : o.k === mine ? " mine" : "";
    return "<" + tag + ' class="mp-o' + c + '"' + (attr || "") + "><b>" + (r ? (o.k === r.c ? "✓ " : o.k === mine ? "✗ " : "") : "") + o.n + "</b>" + (who || "") + "</" + tag + ">";
  }
  /* ================= التلفزيون ================= */
  function tvPlay(k, s, h) {
    var v = h.C.mgView(null), e = h.esc; if (!v) return '<section class="stage"><p class="kicker">⏳ ما قدرنا نحمّل الخرائط، نكمل اللعبة الجاية</p></section>';
    var r = v.r, who = function (i) { return r ? '<span class="mp-who">' + r.who[i].map(function (id) { var p = h.C.player(id); return p ? '<i title="' + e(p.name) + '">' + h.AV(p.av) + "</i>" : ""; }).join("") + "</span>" : ""; };
    return '<section class="stage mpj mp-tv"><div class="mp-g q"><header class="mp-h"><b>السؤال ' + (v.i + 1) + "<small>/" + v.n + "</small></b>" + (v.dbl ? '<span class="mp-x2">الأخير: النقاط دبل</span>' : "") + (!r && v.q ? '<span class="mp-cnt">📱 جاوب ' + v.cnt[0] + " من " + v.cnt[1] + "</span>" : "") + (r || v.wait ? "" : h.ring("sm")) + "</header>" +
      MAP.html(v) + '<div class="mp-side"><h2 class="mp-ask">' + (v.q ? e(v.q.ask) : "نجهّز الخريطة…") + "</h2>" + (v.q ? '<div class="mp-op">' + v.q.o.map(function (o) { return opt({ k: o.k, n: e(o.n) }, r, null, "div", "", who(o.k)); }).join("") + "</div>" : "") +
      '<p class="mp-say">' + (r ? "هذي " + e(r.n) + ". " + e(r.f) : "&nbsp;") + "</p></div></div></section>";
  }
  function tvReveal(k, s, h) {
    var e = h.esc, R = (s.mgRes || {})[s.gi + "." + s.ri]; if (!R || !R.st.length) return '<h2 class="stitle">⏭ نكمل اللعبة الجاية</h2>';
    var P = s.players.filter(function (p) { return R.p[p.id]; }).sort(function (a, b) { return R.p[b.id].add - R.p[a.id].add; });
    return '<h2 class="stitle">🗺️ وين هذي؟</h2><div class="hl-rev"><ol class="hl-sum">' + R.st.map(function (q) { return "<li><div><b>" + e(q.n) + "</b><small>" + e(q.f) + "</small></div><u>" + (q.off ? "ما انحسب" : q.of ? "جابها " + q.ok + " من " + q.of : "محد جاوب") + "</u></li>"; }).join("") + '</ol><ol class="hl-rk' + (P.length > 8 ? " two" : "") + '">' +
      (P.map(function (p) { var t = R.p[p.id]; return '<li style="--c:' + h.C.tInfo(p.team).color + '"><span>' + h.AV(p.av) + " " + e(p.name) + '</span><i dir="ltr">' + t.m.slice().reverse().join("") + "</i>" + (t.run >= 3 ? "<small>🔥" + t.run + "</small>" : "") + "<b>" + (t.add ? "+" + t.add : 0) + "</b></li>"; }).join("") || "<li><span>محد لعب</span></li>") + "</ol></div>";
  }
  function settings(st, h) {
    return h.field("🗺️ وين هذي؟ <small>(بدون اختيار = منوّع)</small>", '<div class="chips">' + M.TYPES.map(function (t) { return h.chip("mpCat", t, st.mpCats.indexOf(t) >= 0, CATS[t]); }).join("") + '</div><div class="chips">' + (window.JW_KH_ON ? "" : [1, 2, 3].map(function (n) { return h.chip("mpN", n, st.mpN === n, ROUNDS[n]); }).join("")) + h.chip("mpRot", 1, st.mpRot, "🌀 تحدي المحترفين: الخريطة ملفوفة") + '<button class="chip ghost" data-a="mpsrc">📚 مصادر الخرائط</button></div>', "wide");
  }
  function sources(e) { return '<div class="mp-src"><h2>📚 مصادر الخرائط</h2><ul>' + window.MP_CFG.src.map(function (x) { return "<li><b>" + e(x[0]) + "</b><small>" + e(x[2]) + ' · <span dir="ltr">' + e(x[1].replace(/^https:\/\/(www\.)?/, "").split("/")[0]) + "</span></small></li>"; }).join("") + '</ul><button class="btn go" data-a="settings">تم ✓</button></div>'; }

  /* ================= الجوال ================= */
  var st = { k: "", pend: null, n: 0 };
  function sync(V) { var p = (V && V.p) || {}, k = V && V.g === "mp" && V.phase === "play" ? p.k || "" : ""; if (st.k !== k) st = { k: k, pend: null, n: 0 }; if (st.pend != null && (p.r || p.mine != null)) st.pend = null; }
  /* خريطة السؤال، والجاية بدري (رقمها عشوائي ما يدل على شي) */
  function load(V, paint) { if (!V || V.g !== "mp") return; ((V.p && V.p.map ? [[V.p.map, V.p.mc]] : []).concat(V.pm ? [V.pm] : [])).forEach(function (x) { if (!MAP.ready(x[0])) MAP.load(x[0], x[1], function (m, ok) { if (ok) paint(); }); }); if (V.p && V.p.r) MAP.wide(V.p.r.m, paint); }
  function phone(V, p, h) {
    sync(V); var e = h.esc, r = p.r, mine = st.pend != null ? st.pend : p.mine, lock = r || mine != null || p.late || V.paused, m = r && r.me, say;
    if (r) say = (p.late ? "" : "<b>" + (m && m.ok ? "✓ جبتها! +" + m.pts + (m.bn ? " · سلسلة " + m.run : "") + "." : m && m.near ? "✗ قريبة… جارتها." : mine != null ? "✗ غلط." : "ما جاوبت.") + "</b> ") + "هذي " + e(r.n) + ". " + e(r.f);
    else say = p.late ? "👋 حياك! تدخل من السؤال الجاي" : mine != null ? "وصل جوابك، ننتظر الباقين" : "&nbsp;";
    return '<div class="mpj mp-ph"><div class="mp-g q"><header class="mp-h"><h2 class="mp-ask">' + (p.q ? e(p.q.ask) : "نجهّز الخريطة…") + '</h2><small class="mp-cnt"><span dir="ltr">' + (p.i + 1) + "/" + p.n + '</span> <span id="mpgot">' + (!r && p.q ? got(V) : "") + "</span></small></header>" + (p.dbl ? '<span class="mp-x2">الأخير: دبل</span>' : "") + MAP.html(p) +
      '<div class="mp-side">' + (p.q ? '<div class="mp-op">' + p.q.o.map(function (o) { return opt({ k: o.k, n: e(o.n) }, r, mine, "button", ' type="button" data-p="mpgo" data-k="' + o.k + '"' + (lock ? " disabled" : "")); }).join("") + "</div>" : "") + '<p class="mp-say" role="status">' + say + "</p></div></div></div>";
  }
  function got(V) { return V.of ? "· جاوب " + (V.got || 0) + " من " + V.of : ""; }
  function push(c) { if (st.pend != null) c.send({ t: "ans", q: st.k, k: st.pend }); }
  function tap(a, b, c) { var p = (c.V && c.V.p) || {}; sync(c.V); if (!st.k || !p.q || p.r || p.late || p.mine != null || st.pend != null) return; st.pend = +b.getAttribute("data-k"); push(c); c.buzz(); c.paint(); } // أول ضغطة نهائية
  function retry(c) { sync(c.V); if (st.pend != null && st.n < 6) { st.n++; push(c); } }
  function tick(V) { var g = document.getElementById("mpgot"); if (g && V) { var t = V.p && V.p.q && !V.p.r ? got(V) : ""; if (g.textContent !== t) g.textContent = t; } }
  window.MP_UI = { K: K, tvPlay: tvPlay, tvReveal: tvReveal, settings: settings, sources: sources, phone: phone, load: load, tap: tap, retry: retry, tick: tick, anim: MAP.run };
})();
