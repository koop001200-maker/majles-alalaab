/* «وين هذي؟» — محرّك مستقل عن الواجهة والشبكة: اختيار الأسئلة والخيارات والنقاط والترتيب. يشتغل بـNode للاختبار.
   البيانات بـjs/jw-mp-data.js (جهاز المضيف بس)، والأشكال بـmp/<رقم عشوائي>.js.
   المكان: {id, t نوعه, n اسمه, al أسماء ثانية, l صعوبته, a {cont القارة, sub الإقليم}, f معلومة, s مصدرها, v موثّق, nb جيرانه, cap {n عاصمتها, m خريطة شوارعها}}
   (1.93، طلب المستخدم) بدون تلميحات، وبدون «خريطة كبيرة ونقطة: وش هالمدينة؟» — أسماء المدن بالملف ما تنستعمل. */
(function (root) {
  "use strict";
  /* أنواع الأسئلة: country = شكل الدولة · cap = شوارع عاصمتها بدون اسمها والجواب الدولة (طلب المستخدم) · region = منطقة سعودية */
  var TYPES = ["country", "cap", "region"], ASK = { country: "وش هالدولة؟", cap: "عاصمة أي دولة؟", region: "وش هالمنطقة؟" };
  var LATE = 500, P = { early: 15, late: 10, streak: 5, from: 3, last: 2 };

  function norm(s) { return String(s).replace(/[ً-ْـ\s]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي"); }
  function names(x) { return [x.n].concat(x.al || []).map(norm); }
  function same(a, b) { var B = names(b); return a.id === b.id || names(a).some(function (n) { return B.indexOf(n) >= 0; }); }
  function mix(a, R) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* ---------- الأسئلة ---------- */
  function engine(D, dev) {
    var by = {}, pool = { country: [], region: [] }, SM = {};
    D.items.forEach(function (x) { if ((!x.v && !dev) || !pool[x.t]) return; by[x.id] = x; pool[x.t].push(x); });
    Object.keys(D.sim || {}).forEach(function (t) { var at = {}; D.sim[t].ids.forEach(function (id, i) { at[id] = i; }); SM[t] = { at: at, m: D.sim[t].m }; });
    /* (1.86، طلب المستخدم: بدون أسئلة سهلة) الدول المعروفة ما تجي بشكلها، تجي بشوارع عاصمتها */
    var src = { country: pool.country.filter(function (x) { return x.l > 1; }), cap: pool.country.filter(function (x) { return x.l === 1 && x.cap; }), region: pool.region };
    function sim(a, b) { var s = SM[a.t]; return s && s.at[a.id] != null && s.at[b.id] != null ? s.m[s.at[a.id]][s.at[b.id]] : 0; }
    /* ٣ خيارات غلط من القائمة بدون تكرار اسم */
    function three(x, L, R) {
      var out = [x]; mix(L, R).some(function (c) { if (!out.some(function (o) { return same(o, c); })) out.push(c); return out.length === 4; });
      return out.length === 4 ? out.slice(1) : null;
    }
    /* المتوسط من نفس الإقليم أو القارة، والصعب (والمناطق دايم) أقرب الأشكال والجيران */
    function choices(x, lvl, R, used) {
      var all = pool[x.t].filter(function (c) { return !same(c, x); }), fresh = all.filter(function (c) { return !(used || {})[c.id]; }), r = null;
      [fresh, all].some(function (L) {
        var sc = L.filter(function (c) { return c.a.cont === x.a.cont; });
        r = x.t === "country" && lvl < 3 ? three(x, sc.filter(function (c) { return x.a.sub && c.a.sub === x.a.sub; }), R) || three(x, sc, R) :
          three(x, L.map(function (c) { return { c: c, v: -sim(x, c) }; }).sort(function (a, b) { return a.v - b.v; }).slice(0, 4).map(function (y) { return y.c; }), R);
        return r;
      });
      return r;
    }

    /* ---------- الجولة ----------
     * o = {n, cats: من TYPES ([] = منوّع), lvls: [٢ أو ٣ لكل سؤال], seen: {id: رقم الترتيب} من ألعاب قبل, used: {id:1} باللعبة, rot: كل الخرائط ملفوفة, rnd}
     * المنوّع (٥): شكل دولة، شوارع عاصمة، منطقة سعودية، ودولتين زيادة من قارات ثانية وحدة منهم خريطتها ملفوفة — وما يجي نوع ورا نفسه.
     * يرجّع أسئلة، ولو المحتوى ما يكفي بدون تكرار يرجّع أقل من n */
    function build(o) {
      var R = o.rnd || Math.random, used = {}, seen = o.seen || {}, n = o.n || 5, k, cats = TYPES.filter(function (t) { return !o.cats || !o.cats.length || o.cats.indexOf(t) >= 0; }), cont = {}, out = [], slots = [];
      for (k in o.used || {}) used[k] = 1;
      var ty = [], oth = mix(cats.filter(function (t) { return t !== "country"; }), R); // الدول (المحتوى الأكبر) بين كل نوعين
      for (var i = 0; i < n; i++) ty.push(cats[0] === "country" && (i % 2 === 0 || !oth.length) ? "country" : oth[(cats[0] === "country" ? (i - 1) / 2 : i) % oth.length]);
      var tw = ty.map(function (t, i) { return t === "country" ? i : -1; }).filter(function (i) { return i >= 0; }); tw = tw.length > 1 ? tw[Math.floor(R() * tw.length)] : -1; // دولة وحدة ملفوفة
      ty.forEach(function (t, i) {
        var lvl = (o.lvls || [])[i] || (i < n / 2 ? 2 : 3), rank = {}, L = src[t].filter(function (x) { return !used[x.id]; });
        L.forEach(function (x) { rank[x.id] = (seen[x.id] ? 1000 + seen[x.id] : 0) + (cont[x.a.cont] || 0) * 100 + (t === "country" ? Math.abs(x.l - lvl) * 10 : 0) + R(); }); // الجديد أول، ثم قارة ما جات، ثم المناسب للصعوبة، ثم الأقدم
        L.sort(function (a, b) { return rank[a.id] - rank[b.id]; });
        L.some(function (x) {
          var w = choices(x, lvl, R, used); if (!w) return false;
          if (!slots.length) slots = mix([0, 1, 2, 3], R); // مكان الصح: كل ٤ أسئلة تمر على الأماكن الأربعة
          var c = slots.pop(), ch = mix(w, R); ch.splice(c, 0, x); used[x.id] = 1; if (x.a.cont) cont[x.a.cont] = (cont[x.a.cont] || 0) + 1;
          out.push({ x: x, kd: t === "cap" ? "cap" : "", ch: ch, c: c, lvl: lvl, rot: t !== "cap" && (o.rot || i === tw || t === "region" && x.l === 1) ? [90, 180, 270][Math.floor(R() * 3)] : 0 }); return true;
        });
      });
      return out;
    }
    return { by: by, pool: pool, src: src, sim: sim, choices: choices, build: build };
  }
  /* ترتيب الخيارات لجوال واحد: أرقام الخيارات (٠–٣) بترتيب خاص فيه */
  function order(R) { return mix([0, 1, 2, 3], R || Math.random); }
  /* اللي يطلع للجوالات قبل الكشف — المكان الوحيد. ما فيه رقم المكان ولا اسمه ولا نوع الصح */
  function ask(q, ord) {
    var o = { ask: ASK[q.kd || q.x.t], m: q.kd === "cap" ? q.x.cap.m : q.x.id, o: ord.map(function (k) { return { k: k, n: q.ch[k].n }; }) };
    if (q.kd === "cap") o.cap = 1; // صورة شوارع، واسم العاصمة ما ينرسل قبل الكشف
    if (q.rot) o.rot = q.rot; return o;
  }
  /* جارتها؟ (لعبارة «قريبة… جارتها») */
  function near(q, k) { var y = q.ch[k]; return !!y && k !== q.c && (q.x.nb || []).indexOf(y.id) >= 0; }

  /* ---------- النقاط ----------
   * ans = {k: رقم الخيار, t: ملي ثانية من بداية السؤال بساعة المضيف}. النص الأول من الوقت ١٥ وبعده ١٠. السماح ٥٠٠ ملي للشبكة عند النص وعند النهاية */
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
  /* ألقاب النهاية: L نتائج اللاعبين، qs الأسئلة */
  function titles(L, qs) {
    var out = {}, max = L.reduce(function (a, s) { return Math.max(a, s.n); }, 0);
    var top = function (f, g) { var v = 0, w = 0, w2 = []; L.forEach(function (s) { var a = f(s), b = g(s); if (!(a > 0)) return; if (a > v + 1e-9 || (Math.abs(a - v) < 1e-9 && b > w)) { v = a; w = b; w2 = [s.id]; } else if (Math.abs(a - v) < 1e-9 && b === w) w2.push(s.id); }); return w2.length ? { ids: w2, v: v, ok: w } : null; };
    var sa = function (s) { return s.t.region || { n: 0, ok: 0 }; }, maxSa = L.reduce(function (a, s) { return Math.max(a, sa(s).n); }, 0);
    out.traveler = top(function (s) { return s.n >= max / 2 ? s.ok / s.n : 0; }, function (s) { return s.ok; });
    out.local = top(function (s) { var g = sa(s); return g.n && g.n >= maxSa / 2 ? g.ok / g.n : 0; }, function (s) { return sa(s).ok; });
    out.hard = null; qs.forEach(function (q, i) { var n = 0, ok = 0; if (q.off) return; L.forEach(function (s) { var r = s.st[i]; if (r) { n++; ok += r.ok; } }); if (n && ok < n && (!out.hard || ok / n < out.hard.ok / out.hard.n)) out.hard = { i: i, ok: ok, n: n }; });
    return out;
  }
  var MP = { TYPES: TYPES, ASK: ASK, P: P, LATE: LATE, same: same, engine: engine, order: order, ask: ask, near: near, valid: valid, score: score, tally: tally, rank: rank, teams: teams, titles: titles };
  root.JW_MP = MP; if (typeof module === "object" && module.exports) module.exports = MP;
})(typeof window !== "undefined" ? window : globalThis);
