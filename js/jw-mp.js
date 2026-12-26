/* «وين هذي؟» — محرّك مستقل عن الواجهة والشبكة: اختيار الأسئلة والخيارات والتلميح والنقاط والترتيب. يشتغل بـNode للاختبار.
   البيانات بـjs/jw-mp-data.js (جهاز المضيف بس)، والأشكال بـmp/<رقم عشوائي>.js.
   المكان: {id, t نوعه, n اسمه, al أسماء ثانية, l صعوبته, a صفات للتلميح, f معلومة, s مصدرها, v موثّق, nb جيرانه, b خريطته, p نقطته, ll إحداثياته (للمضيف), c دولته, cap {n عاصمتها, m خريطة شوارعها}, seat {n مقر الإمارة, cs مدن المنطقة}} */
(function (root) {
  "use strict";
  var TYPES = ["country", "region", "city_sa", "city_world"], WEIGHT = { country: 60, region: 15, city_sa: 15, city_world: 10 };
  var ASK = { country: "وش هالدولة؟", region: "وش هالمنطقة؟", city_sa: "وش هالمدينة؟", city_world: "وش هالمدينة؟" };
  /* أنواع خاصة للمستوى السهل: cap = خريطة شوارع العاصمة بدون اسمها (طلب المستخدم)، والجواب الدولة · seat = المنطقة ومدنها، والجواب مقر الإمارة */
  var ASK2 = { cap: "عاصمة أي دولة؟", seat: "وين مقر إمارة هالمنطقة؟" };
  var RATIO = [5 / 15, 6 / 15, 4 / 15], RATIO2 = [0, 7 / 15, 8 / 15], COUNTS = [10, 15, 20], TIMES = [12, 16, 24], FAR = 100, LATE = 500;
  var P = { early: 15, late: 10, streak: 5, from: 3, last: 2, hearts: 3 };

  function km(a, b) { var r = Math.PI / 180, s = Math.pow(Math.sin(r * (a[1] - b[1]) / 2), 2) + Math.cos(r * a[1]) * Math.cos(r * b[1]) * Math.pow(Math.sin(r * (a[0] - b[0]) / 2), 2); return 12742 * Math.asin(Math.sqrt(s)); }
  function norm(s) { return String(s).replace(/[ً-ْـ\s]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي"); }
  function names(x) { return [x.n].concat(x.al || []).map(norm); }
  function same(a, b) { var B = names(b); return a.id === b.id || names(a).some(function (n) { return B.indexOf(n) >= 0; }); }
  function mix(a, R) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* توزيع عدد على أوزان: الأكبر باقي ياخذ أول، والمتساوين بالقرعة */
  function split(n, w, R) {
    var sum = w.reduce(function (a, b) { return a + b; }, 0), out = w.map(function (x) { return sum ? Math.floor(n * x / sum + 1e-9) : 0; }), left = n - out.reduce(function (a, b) { return a + b; }, 0);
    w.map(function (x, i) { return { i: i, r: sum ? n * x / sum - out[i] : 0, z: R() }; }).sort(function (a, b) { return Math.abs(b.r - a.r) > 1e-9 ? b.r - a.r : a.z - b.z; }).slice(0, left).forEach(function (x) { out[x.i]++; });
    return out;
  }

  /* ---------- التلميح ----------
   * لازم يصح على الجواب وعلى خيار ثاني على الأقل، ويطيّح خيار على الأقل. صفة فاضية = مو أكيدة: ما نقولها، ونحسبها ممكنة للخيارات.
   * (1.86، طلب المستخدم: ما يدل على الجواب) خيار ثاني على الأقل ينطبق عليه أكيد (مو صفة فاضية)، وما فيه اسم أي خيار، ونفضّل اللي يبقّي ٣ خيارات.
   * ما فيه صفة تنفع؟ نشيل خيار غلط بالاسم. */
  var POP = { b: "سكانها أكثر من 50 مليون", m: "سكانها بين 10 و50 مليون", s: "سكانها أقل من 10 ملايين" }, CPOP = { b: "سكانها أكثر من 5 ملايين", m: "سكانها بين مليون و5 ملايين", s: "سكانها أقل من مليون" };
  var inn = function (v) { return "في " + v; }, arab = function (v) { return v ? "دولة عربية" : "مو دولة عربية"; };
  var HINTS = {
    country: [["sub", inn], ["cont", inn], ["arab", arab], ["pop", function (v) { return POP[v]; }]],
    region: [["side", function (v) { return v + " المملكة"; }], ["sea", function (v) { return v ? "لها ساحل على البحر" : "ما لها ساحل"; }]],
    city_sa: [["side", function (v) { return v + " المملكة"; }], ["seat", function (v) { return v ? "فيها مقر إمارة منطقتها" : "مو مقر إمارة منطقة"; }], ["sea", function (v) { return v ? "على البحر أو قريبة منه" : "مو على البحر"; }]],
    city_world: [["cap", function (v) { return v ? "عاصمة دولتها" : "مو عاصمة"; }], ["cont", inn], ["arab", function (v) { return v ? "في دولة عربية" : "مو في دولة عربية"; }], ["pop", function (v) { return CPOP[v]; }]]
  };
  function hintOf(x, ch, R) {
    var L = (HINTS[x.t] || []).map(function (h) {
      var v = x.a[h[0]]; if (v == null) return null;
      var k = ch.filter(function (c) { return c.a[h[0]] == null || c.a[h[0]] === v; }).length;
      var sure = ch.some(function (c) { return c !== x && c.a[h[0]] === v; }), t = h[1](v), named = ch.some(function (c) { return t.indexOf(c.n) >= 0; });
      return sure && !named && k >= 2 && k < ch.length ? { k: h[0], x: h[1](v), left: k } : null;
    }).filter(Boolean);
    if (L.length) return L.filter(function (h) { return h.left > 2; })[0] || L[0];
    var bad = ch.filter(function (c) { return c !== x; }), b = bad[Math.floor(R() * bad.length)]; return { k: "not", x: "مو " + b.n, left: ch.length - 1 };
  }

  /* أسماء المدن على الخريطة: يمين أو يسار كل نقطة بدون ما تتراكب (١٦ احتمال). يرجّع {s: [1 يمين / -1 يسار], bad: كم تراكب} */
  function sides(L, view) {
    var best = null, w = L.map(function (d) { return d.n.length * 27 + 14; }), hit = function (a, b) { return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; };
    for (var m = 0; m < 1 << L.length; m++) {
      var s = L.map(function (d, i) { return m >> i & 1 ? 1 : -1; }), bad = 0, B = L.map(function (d, i) { var x = s[i] > 0 ? d.p[0] + 24 : d.p[0] - 24 - w[i]; return [x, d.p[1] - 28, x + w[i], d.p[1] + 28]; });
      for (var i = 0; i < L.length; i++) { if (view && (B[i][0] < view[0] || B[i][2] > view[0] + view[2])) bad++; for (var j = 0; j < L.length; j++) if (i !== j) { if (j > i && hit(B[i], B[j])) bad++; if (hit(B[i], [L[j].p[0] - 18, L[j].p[1] - 18, L[j].p[0] + 18, L[j].p[1] + 18])) bad++; } }
      if (!best || bad < best.bad) best = { s: s, bad: bad }; if (!bad) break;
    }
    return best;
  }

  /* ---------- الخيارات ---------- */
  function engine(D, dev) {
    var by = {}, pool = {}, SM = {}; TYPES.forEach(function (t) { pool[t] = []; });
    D.items.forEach(function (x) { if (!x.v && !dev) return; by[x.id] = x; if (pool[x.t]) pool[x.t].push(x); });
    Object.keys(D.sim || {}).forEach(function (t) { var at = {}; D.sim[t].ids.forEach(function (id, i) { at[id] = i; }); SM[t] = { at: at, m: D.sim[t].m }; });
    function sim(a, b) { var s = SM[a.t]; return s && s.at[a.id] != null && s.at[b.id] != null ? s.m[s.at[a.id]][s.at[b.id]] : 0; }
    /* ٣ من القائمة يعدّون الشروط: ok(المختارين، المرشح)، وend شرط على الأربعة */
    function three(x, L, R, ok, end) {
      for (var z = 0; z < 40; z++) {
        var out = [x]; mix(L, R).some(function (c) { if (!out.some(function (o) { return same(o, c); }) && (!ok || ok(out, c))) out.push(c); return out.length === 4; });
        if (out.length === 4 && (!end || end(out))) return out.slice(1);
      }
      return null;
    }
    function choices(x, lvl, R, used) {
      var all = pool[x.t].filter(function (c) { return !same(c, x); }), fresh = all.filter(function (c) { return !(used || {})[c.id]; }), r = null;
      [fresh, all].some(function (L) {
        var top = function (n, f) { return L.map(function (c) { return { c: c, v: f(c) }; }).sort(function (a, b) { return a.v - b.v; }).slice(0, n).map(function (y) { return y.c; }); };
        var like = function (c) { return -sim(x, c); }, dist = function (c) { return km(x.ll, c.ll); };
        /* (طلب المستخدم: أصعب) السهل من نفس القارة، والمتوسط من نفس الإقليم، والصعب أقرب الأشكال والجيران */
        if (x.t === "country") {
          var sc = L.filter(function (c) { return c.a.cont === x.a.cont; }), sb = sc.filter(function (c) { return x.a.sub && c.a.sub === x.a.sub; });
          if (lvl === 1) r = three(x, sc.filter(function (c) { return c.l < 3; }), R) || three(x, sc, R);
          else if (lvl === 2) r = three(x, sb, R) || three(x, sc, R);
          else r = three(x, top(4, like), R);
        } else if (x.t === "region") r = lvl === 1 ? three(x, L, R) : three(x, top(lvl === 2 ? 6 : 4, like), R);
        else if (x.t === "city_sa") {
          var apart = function (o, c) { return o.every(function (y) { return km(y.ll, c.ll) >= FAR; }); }, kn = L.filter(function (c) { return c.l <= lvl; }), near2 = function (n) { return three(x, top(n, dist), R, apart); };
          r = lvl === 3 ? near2(8) || near2(12) || three(x, L, R, apart) : (lvl === 2 && near2(14)) || three(x, kn, R, apart) || three(x, L, R, apart);
        } else {
          var pair = function (o) { return o.some(function (a, i) { return o.some(function (b, j) { return j > i && a.c === b.c; }); }); };
          if (lvl === 1) r = three(x, L.filter(function (c) { return c.a.cont === x.a.cont && c.l < 3; }), R) || three(x, top(10, dist), R);
          else [lvl === 2 ? 8 : 5, 12, 18, L.length].some(function (n) { r = three(x, top(n, dist), R, null, pair); return r; });
        }
        return r;
      });
      return r;
    }

    /* مدن المنطقة: مقر الإمارة + ٣ ما تتراكب أسماءهم على الخريطة */
    function seatQ(x, R) {
      var cs = x.seat.cs.map(function (c, i) { return { id: x.id + ":" + i, n: c.n, p: c.p, t: "seat", a: {}, l: 1 }; }), y = cs.filter(function (c) { return c.n === x.seat.n; })[0], oth = cs.filter(function (c) { return c !== y; });
      var w = three(y, oth, R, null, function (o) { return !sides(o, x.seat.v).bad; }) || three(y, oth, R);
      return w && { y: y, w: w };
    }

    /* ---------- بناء اللعبة ----------
     * o = {n, cats: [] = منوّع, level: "easy"|"mix"|"hard", seen: {id: رقم الترتيب} من جولات قبل بنفس الغرفة, used: {id:1}, rot, plain: 1 = بدون أسئلة العواصم, lvls: [..] بدل التدرّج, rnd}
     * (1.86، طلب المستخدم: بدون أسئلة سهلة) الافتراضي متوسط وصعب بس: الدول المعروفة ما تجي بشكلها، تجي بشوارع عاصمتها · المدن المعروفة ما تجي · المنطقة المعروفة خريطتها ملفوفة · بدون سؤال «مقر الإمارة». o.easy = 1 يرجّع السهل القديم
     * يرجّع أسئلة، ولو المحتوى ما يكفي بدون تكرار يرجّع أقل من n (مثلاً المناطق ١٣ بس) */
    function build(o) {
      var hard = !o.easy, src = {}; TYPES.forEach(function (t) { src[t] = hard ? pool[t].filter(function (x) { return x.l > 1 || t === "region" || t === "country" && x.cap && !o.plain; }) : pool[t]; });
      var R = o.rnd || Math.random, used = {}, seen = o.seen || {}, n = o.n || 15, k; for (k in o.used || {}) used[k] = 1;
      var cats = TYPES.filter(function (t) { return (!o.cats || !o.cats.length || o.cats.indexOf(t) >= 0) && src[t].length >= 4; }); if (!cats.length) return [];
      var free = function (t) { return src[t].filter(function (x) { return !used[x.id]; }).length; };
      n = Math.min(n, cats.reduce(function (a, t) { return a + free(t); }, 0));
      var lv = o.lvls ? o.lvls.slice(0, n) : []; if (!o.lvls) { var g = o.level === "easy" ? [n, 0, 0] : o.level === "hard" ? [0, 0, n] : split(n, hard ? RATIO2 : RATIO, R); if (hard) { g[1] += g[0]; g[0] = 0; } g.forEach(function (c, i) { while (c--) lv.push(i + 1); }); }
      if (hard) lv = lv.map(function (l) { return Math.max(2, l); });
      var q = split(n, cats.map(function (t) { return WEIGHT[t]; }), R), ty = [], over = 0;
      cats.forEach(function (t, i) { var m = Math.min(q[i], free(t)); over += q[i] - m; q[i] = m; }); // فئة ما تكفي: الباقي للفئات الثانية
      while (over > 0) { cats.forEach(function (t, i) { if (over > 0 && q[i] < free(t)) { q[i]++; over--; } }); }
      cats.forEach(function (t, i) { for (var c = 0; c < q[i]; c++) ty.push(t); });
      var best = null; for (var z = 0; z < 12; z++) { var m = mix(ty, R), rep = m.reduce(function (a, t, i) { return a + (i && t === m[i - 1] ? (t === "country" ? 1 : 3) : 0); }, 0); if (!best || rep < best.r) best = { r: rep, m: m }; }
      ty = best ? best.m : [];
      var out = [], slots = [], nc = Math.floor(R() * 3), turn = { country: R() < 0.5, region: R() < 0.5 }; for (var i = 0; i < n; i++) {
        var t0 = ty[i], lvl = lv[i], L = src[t0].filter(function (x) { return !used[x.id]; }), rank = {}, wc = hard && t0 === "country" ? (nc++ % 3 === 2 ? 1 : 0) : -1; // ثلث الدول بالعاصمة
        L.forEach(function (x) { rank[x.id] = (seen[x.id] ? 1000 + seen[x.id] : 0) + (wc < 0 ? Math.abs(x.l - lvl) * 10 : (x.l === 1 ? 1 : 0) !== wc ? 100 : wc ? 0 : Math.abs(x.l - lvl) * 10) + R(); }); // الجديد أول، ثم المناسب للصعوبة، ثم الأقدم
        L.sort(function (a, b) { return rank[a.id] - rank[b.id]; });
        for (var j = 0; j < L.length; j++) { var x = L[j], kd = hard ? (t0 === "country" && x.l === 1 ? "cap" : "") : lvl === 1 && !o.plain && turn[t0] ? (x.cap ? "cap" : x.seat ? "seat" : "") : "", y = x, w = null, sq;
          if (kd === "seat") { sq = seatQ(x, R); if (sq) { y = sq.y; w = sq.w; } else kd = ""; }
          if (!w) w = choices(x, hard && t0 === "region" ? 3 : lvl, R, used); if (!w) continue;
          if (lvl === 1 && t0 in turn) turn[t0] = !kd; // سؤال عاصمة ثم سؤال شكل بالتناوب
          if (!slots.length) slots = mix([0, 1, 2, 3], R); // مكان الصح: كل ٤ أسئلة تمر على الأماكن الأربعة
          var c = slots.pop(), ch = mix(w, R); ch.splice(c, 0, y); used[x.id] = 1;
          out.push({ x: x, kd: kd, ch: ch, c: c, lvl: lvl, h: hintOf(y, ch, R), rot: (o.rot || hard && t0 === "region" && x.l === 1) && !kd ? [90, 180, 270][Math.floor(R() * 3)] : 0 }); break; }
      }
      return out;
    }
    return { by: by, pool: pool, sim: sim, choices: choices, build: build, count: function () { var c = {}; TYPES.forEach(function (t) { c[t] = pool[t].length; }); return c; } };
  }
  /* ترتيب الخيارات لجوال واحد: أرقام الخيارات (٠–٣) بترتيب خاص فيه */
  function order(R) { return mix([0, 1, 2, 3], R || Math.random); }
  /* اللي يطلع للجوالات قبل الكشف — المكان الوحيد. ما فيه رقم المكان ولا اسمه ولا نوع الصح */
  function ask(q, ord, hint) {
    var o = { ask: ASK2[q.kd] || ASK[q.x.t], m: q.kd === "cap" ? q.x.cap.m : q.x.b || q.x.id, o: ord.map(function (k) { return { k: k, n: q.ch[k].n }; }) };
    if (q.kd === "cap") o.cap = 1; // صورة شوارع، واسم العاصمة ما ينرسل قبل الكشف
    if (q.kd === "seat") o.dots = q.ch.map(function (c) { return { n: c.n, p: c.p }; });
    if (q.x.p) o.p = q.x.p; if (q.rot) o.rot = q.rot; if (hint) o.h = q.h.x; return o;
  }
  /* جارتها؟ (لعبارة «قريبة… جارتها») */
  function near(q, k) { var y = q.ch[k], x = q.x; return !!y && k !== q.c && q.kd !== "seat" && (x.ll ? km(x.ll, y.ll) < 200 : (x.nb || []).indexOf(y.id) >= 0); }

  /* ---------- النقاط ----------
   * ans = {k: رقم الخيار, t: ملي ثانية من بداية السؤال بساعة المضيف}. half = لحظة التلميح. السماح ٥٠٠ ملي للشبكة عند التلميح وعند النهاية */
  function valid(ans, len) { return !!ans && ans.k >= 0 && ans.k < 4 && ans.t >= 0 && ans.t <= len + LATE; }
  function score(q, ans, len, run, dbl) {
    var in_ = valid(ans, len), ok = in_ && ans.k === q.c, r = ok ? (run || 0) + 1 : 0, bn = r >= P.from ? P.streak : 0, b = ok ? (ans.t <= len / 2 + LATE ? P.early : P.late) : 0;
    return { ok: ok ? 1 : 0, k: in_ ? ans.k : -1, t: in_ ? Math.min(ans.t, len) : null, base: b, bn: bn, x: dbl ? P.last : 1, pts: (b + bn) * (dbl ? P.last : 1), run: r };
  }
  /* مجموع لاعب من الصفر كل مرة (فما ينحسب شي مرتين). qs أسئلة اللعبة اللي انكشفت، log[i] = {id: ans}، from أول سؤال له، len بالملي، n عدد أسئلة اللعبة */
  function tally(qs, log, id, o) {
    var s = { id: id, pts: 0, ok: 0, n: 0, run: 0, best: 0, tm: 0, avg: null, st: [], t: {} };
    qs.forEach(function (q, i) {
      if (q.off || i < (o.from || 0)) { s.st.push(null); return; } // سؤال انلغى (الشكل ما تحمّل) أو قبل دخوله: ما ينحسب ولا يقطع السلسلة
      var r = score(q, (log[i] || {})[id], o.len, s.run, i === o.n - 1), g = s.t[q.x.t] = s.t[q.x.t] || { n: 0, ok: 0 };
      s.n++; g.n++; s.run = r.run; s.best = Math.max(s.best, r.run); s.pts += r.pts; if (r.ok) { s.ok++; g.ok++; s.tm += r.t; } s.st.push(r);
    });
    if (s.ok) s.avg = s.tm / s.ok; return s;
  }
  function cmp(a, b) { return b.pts - a.pts || b.ok - a.ok || (a.avg == null ? 1e9 : a.avg) - (b.avg == null ? 1e9 : b.avg); }
  /* الأعلى نقاط، ثم الأكثر صح، ثم الأسرع بالصح، ثم يتشاركون المركز (١، ٢، ٢، ٤) */
  function rank(L) { L = L.slice().sort(cmp); L.forEach(function (x, i) { x.rk = i && cmp(L[i - 1], x) === 0 ? L[i - 1].rk : i + 1; }); return L; }
  /* الفريق = متوسط نقاط أعضائه (اللي لعبوا سؤال على الأقل) */
  function teams(L, of) {
    var g = {}; L.forEach(function (s) { var k = of(s.id); if (k == null) return; g[k] = g[k] || { id: k, pts: 0, ok: 0, tm: 0, m: 0, sum: 0, oks: 0 }; if (!s.n) return; g[k].m++; g[k].sum += s.pts; g[k].oks += s.ok; g[k].tm += s.tm; });
    return rank(Object.keys(g).map(function (k) { var x = g[k]; x.pts = x.m ? x.sum / x.m : 0; x.ok = x.m ? x.oks / x.m : 0; x.avg = x.oks ? x.tm / x.oks : null; return x; }));
  }
  /* لحالك: ٣ قلوب، والأفضل ينحفظ بالجهاز */
  function solo() { return { h: P.hearts, n: 0, ok: 0, run: 0, best: 0, over: false }; }
  function soloAdd(s, ok) { if (s.over) return s; var r = { h: s.h - (ok ? 0 : 1), n: s.n + 1, ok: s.ok + (ok ? 1 : 0), run: ok ? s.run + 1 : 0, best: 0, over: false }; r.best = Math.max(s.best, r.run); r.over = r.h <= 0; return r; }
  function soloLvl(i) { return i < 5 ? 1 : i < 11 ? 2 : 3; }
  function soloBest(a, b) { a = a || { ok: 0, best: 0 }; return { ok: Math.max(a.ok || 0, b.ok), best: Math.max(a.best || 0, b.best) }; }
  /* ألقاب النهاية: L نتائج اللاعبين، qs الأسئلة */
  function titles(L, qs) {
    var out = {}, max = L.reduce(function (a, s) { return Math.max(a, s.n); }, 0);
    var top = function (f, g) { var v = 0, w = 0, w2 = []; L.forEach(function (s) { var a = f(s), b = g(s); if (!(a > 0)) return; if (a > v + 1e-9 || (Math.abs(a - v) < 1e-9 && b > w)) { v = a; w = b; w2 = [s.id]; } else if (Math.abs(a - v) < 1e-9 && b === w) w2.push(s.id); }); return w2.length ? { ids: w2, v: v, ok: w } : null; };
    var sa = function (s) { var a = s.t.region || { n: 0, ok: 0 }, b = s.t.city_sa || { n: 0, ok: 0 }; return { n: a.n + b.n, ok: a.ok + b.ok }; }, maxSa = L.reduce(function (a, s) { return Math.max(a, sa(s).n); }, 0);
    out.traveler = top(function (s) { return s.n >= max / 2 ? s.ok / s.n : 0; }, function (s) { return s.ok; });
    out.local = top(function (s) { var g = sa(s); return g.n && g.n >= maxSa / 2 ? g.ok / g.n : 0; }, function (s) { return sa(s).ok; });
    out.hard = null; qs.forEach(function (q, i) { var n = 0, ok = 0; if (q.off) return; L.forEach(function (s) { var r = s.st[i]; if (r) { n++; ok += r.ok; } }); if (n && ok < n && (!out.hard || ok / n < out.hard.ok / out.hard.n)) out.hard = { i: i, ok: ok, n: n }; });
    return out;
  }
  var MP = { TYPES: TYPES, WEIGHT: WEIGHT, ASK: ASK, P: P, COUNTS: COUNTS, TIMES: TIMES, FAR: FAR, LATE: LATE, km: km, same: same, split: split, engine: engine, hintOf: hintOf, HINTS: HINTS, order: order, sides: sides, ask: ask, near: near, valid: valid, score: score, tally: tally, rank: rank, teams: teams, solo: solo, soloAdd: soloAdd, soloLvl: soloLvl, soloBest: soloBest, titles: titles };
  root.JW_MP = MP; if (typeof module === "object" && module.exports) module.exports = MP;
})(typeof window !== "undefined" ? window : globalThis);
