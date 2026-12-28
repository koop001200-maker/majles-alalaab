/* حساب النقاط بالمراكز — وحدة مستقلة عن الواجهة (المتصفح: window.JW_SCORE، والاختبار: require).
 * الجدول هنا بس، ويستخدمه أسلوب «بالمراكز» و«الخطفة» مع بعض. القيم نسبة من القيمة الكاملة (١٠٠). */
(function (root, make) { var M = make(); if (typeof module === "object" && module.exports) module.exports = M; else root.JW_SCORE = M; })(this, function () {
  "use strict";
  var TABLE = {
    2: [100, 0], 3: [100, 50, 0], 4: [100, 70, 25, 0], 5: [100, 80, 50, 20, 0], 6: [100, 80, 60, 35, 15, 0], 7: [100, 85, 70, 50, 25, 15, 0],
    8: [100, 85, 75, 55, 40, 20, 10, 0], 9: [100, 90, 80, 65, 50, 30, 20, 10, 0], 10: [100, 90, 80, 70, 55, 40, 25, 15, 10, 0],
    11: [100, 90, 80, 75, 60, 50, 35, 25, 15, 10, 0], 12: [100, 90, 85, 75, 65, 55, 40, 30, 20, 15, 5, 0], 13: [100, 95, 85, 80, 70, 60, 50, 35, 25, 20, 15, 5, 0],
    14: [100, 95, 85, 80, 70, 65, 55, 40, 30, 25, 15, 10, 5, 0], 15: [100, 95, 85, 80, 75, 65, 55, 50, 40, 30, 20, 15, 10, 5, 0],
    16: [100, 95, 90, 80, 75, 70, 60, 50, 45, 35, 25, 20, 15, 10, 5, 0]
  };
  var CURVE = [[0, 100], [1 / 3, 70], [2 / 3, 25], [1, 0]]; // أكثر من ١٦: خطوط بين هالنقاط، بدون تقريب إلى ٥
  function auto(n) {
    n = Math.floor(n); if (!(n >= 1)) return []; if (n === 1) return [100]; if (TABLE[n]) return TABLE[n].slice();
    var out = [];
    for (var p = 0; p < n; p++) { var x = p / (n - 1), i = 1; while (i < CURVE.length - 1 && x > CURVE[i][0]) i++; var a = CURVE[i - 1], b = CURVE[i]; out.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); }
    return out;
  }
  /* جدول المضيف مقبول لو: بعدد اللاعبين، كل قيمة ٠–١٠٠، وما يزيد مركز عن اللي قبله */
  function okTable(t, n) { return Array.isArray(t) && t.length === n && t.every(function (v, i) { return typeof v === "number" && v >= 0 && v <= 100 && (!i || v <= t[i - 1]); }); }
  /* cfg = {tbl:"auto"|"custom", custom:{"4":[…]}} ← {t: الجدول, miss: مخصص بس ما فيه جدول لهالعدد} */
  function tableFor(n, cfg) {
    if (cfg && cfg.tbl === "custom") { var c = (cfg.custom || {})[n]; if (okTable(c, n)) return { t: c.slice(), miss: false }; return { t: auto(n), miss: true }; }
    return { t: auto(n), miss: false };
  }
  function round(x) { return Math.floor(x + 0.5 + 1e-9); } // النصف للأعلى
  /* الترتيب: المتعادلين ياخذون المركز الأعلى ويُتخطى اللي بعدهم */
  function rank(list, better) { return list.map(function (x) { var p = 1; list.forEach(function (y) { if (better(y, x)) p++; }); return p; }); }
  /* نهاية الجولة: [{i, raw}] ← [{i, raw, place, pct, pts}] مرتبة من الأول. اللي نقاطه صفر (أو أقل) ياخذ ٠ مهما كان مركزه */
  function places(list, first, table) {
    var pl = rank(list, function (y, x) { return y.raw > x.raw; });
    return list.map(function (x, k) { var pct = x.raw > 0 ? table[pl[k] - 1] || 0 : 0; return { i: x.i, raw: x.raw, place: pl[k], pct: pct, pts: round(pct * first / 100) }; }).sort(function (a, b) { return a.place - b.place; });
  }
  /* الخطفة: [{i, ok, ms}] — يترتب اللي جاوب صح بس، والجدول بعدد المتصلين عند البداية n */
  function snatch(list, n, full, pct, table) {
    var right = list.filter(function (x) { return x.ok; }), pl = rank(right, function (y, x) { return y.ms < x.ms; }), out = {};
    list.forEach(function (x) { out[x.i] = { place: 0, pts: 0 }; });
    right.forEach(function (x, k) { out[x.i] = { place: pl[k], pts: round((table[pl[k] - 1] || 0) * full * pct / 10000) }; });
    return out;
  }
  function avg(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  var DEF = { mode: "cum", rq: 3, first: 100, tbl: "auto", custom: {}, every: 1, pct: 50, off: {} };
  function cfg(o) {
    o = o && typeof o === "object" ? o : {}; var c = {}, cu = {}, inn = function (v, L, d) { return L.indexOf(+v) >= 0 ? +v : d; };
    c.mode = o.mode === "rank" ? "rank" : "cum"; c.rq = inn(o.rq, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12], DEF.rq); c.first = +o.first >= 50 && +o.first <= 1000 ? Math.round(+o.first / 50) * 50 : DEF.first;
    c.tbl = o.tbl === "custom" ? "custom" : "auto"; c.every = o.every == null ? DEF.every : inn(o.every, [0, 1, 2, 3, 4], DEF.every); c.pct = inn(o.pct, [25, 50, 75, 100], DEF.pct);
    if (o.custom && typeof o.custom === "object") Object.keys(o.custom).forEach(function (n) { if (okTable(o.custom[n], +n)) cu[n] = o.custom[n].slice(); });
    c.custom = cu; c.off = {}; if (o.off && typeof o.off === "object") Object.keys(o.off).forEach(function (k) { if (o.off[k]) c.off[k] = 1; });
    return c;
  }
  /* تعديل خانة بالجدول المخصص: ما تطلع عن ٠–١٠٠ ولا تزيد عن اللي قبلها ولا تنقص عن اللي بعدها */
  function nudge(t, p, d) { var o = t.slice(), hi = p ? o[p - 1] : 100, lo = p < o.length - 1 ? o[p + 1] : 0; o[p] = Math.max(lo, Math.min(hi, Math.round(o[p] + d))); return o; }
  return { TABLE: TABLE, auto: auto, okTable: okTable, tableFor: tableFor, places: places, snatch: snatch, round: round, avg: avg, cfg: cfg, nudge: nudge, DEF: DEF };
});
