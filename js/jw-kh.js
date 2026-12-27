/* «الخطفة» — المنطق بس (بدون واجهة ولا شبكة): توليد الأفكار، اختيار الفكرة، قبول وقت الجوال، والنتيجة.
 * كل سرعات الخطفة هنا في T (مللي ثانية) — غيّرها هنا بس. */
(function (root, make) { var M = make(); if (typeof module === "object" && module.exports) module.exports = M; else root.JW_KH = M; })(this, function () {
  "use strict";
  var T = { intro: 1000, play: 5000, sigPlay: 3000, sigMin: 2000, sigMax: 4000, max: 12000, reveal: 4000, grace: 700, tol: 400, min: 100 };
  /* bad = ألوان ما تجتمع معها بنفس السؤال (الأحمر مع الأخضر ممنوع، والباقي متقاربة على التلفزيون) */
  var COLORS = [
    { k: "red", n: "أحمر", h: "#dc2626", bad: ["green", "orange", "pink"] }, { k: "blue", n: "أزرق", h: "#1d4ed8", bad: ["purple"] },
    { k: "yellow", n: "أصفر", h: "#facc15", bad: ["orange"] }, { k: "green", n: "أخضر", h: "#15803d", bad: ["red", "orange", "pink"] },
    { k: "orange", n: "برتقالي", h: "#f97316", bad: ["red", "yellow", "green", "pink"] }, { k: "purple", n: "بنفسجي", h: "#7e22ce", bad: ["blue", "pink"] },
    { k: "pink", n: "وردي", h: "#f472b6", bad: ["red", "green", "orange", "purple"] }, { k: "black", n: "أسود", h: "#111827", bad: [] }
  ];
  var DIRS = [{ k: "up", n: "فوق", a: 0 }, { k: "right", n: "يمين", a: 90 }, { k: "down", n: "تحت", a: 180 }, { k: "left", n: "يسار", a: 270 }];
  function int(r, n) { return Math.floor(r() * n); }
  function mix(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = int(r, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function palette(r, n) { // n ألوان ما فيها أي اثنين متلخبطين
    for (var z = 0; z < 200; z++) { var out = []; mix(r, COLORS).forEach(function (c) { if (out.length < n && out.every(function (o) { return o.bad.indexOf(c.k) < 0 && c.bad.indexOf(o.k) < 0; })) out.push(c); }); if (out.length === n) return out; }
    return ["red", "blue", "yellow", "black"].slice(0, n).map(function (k) { return COLORS.filter(function (c) { return c.k === k; })[0]; });
  }
  function opt(v, n, x) { var o = { v: v, n: n }; if (x) Object.keys(x).forEach(function (k) { o[k] = x[k]; }); return o; }
  /* كل فكرة: gen(r, صيغة) ← {q: التعليمة, s: وش ينعرض, o: الخيارات, ok: الجواب, lay: شكل الأزرار, sig?: فيها إشارة} */
  var IDEAS = [
    { id: 1, n: "لون الكلمة", g: "color", star: 1, ex: "«أحمر» مكتوبة بالأزرق ← أزرق", gen: function (r, v) {
      var p = palette(r, 4), w = p[0], ink = p[1]; // المعنى دايماً غير اللون
      return { q: v % 2 ? "بأي لون مكتوبة؟" : "وش لون الكلمة؟", s: { t: "word", w: w.n, h: ink.h }, o: mix(r, p).map(function (c) { return opt(c.k, c.n); }), ok: ink.k, lay: "g2" };
    } },
    { id: 7, n: "عكس السهم", g: "dir", star: 1, ex: "السهم يمين ← يسار", gen: function (r, v) {
      var i = int(r, 4), w = v % 2; return { q: w ? "اضغط مع السهم" : "اضغط عكس السهم", s: { t: "arrow", a: DIRS[i].a }, o: DIRS.map(function (d) { return opt(d.k, d.n, { a: d.a }); }), ok: DIRS[w ? i : (i + 2) % 4].k, lay: "pad" };
    } },
    { id: 13, n: "لا تضغط!", g: "press", star: 1, ex: "اصبر لين يصير «الحين!»", gen: function (r, v) {
      return { q: v % 2 ? "اصبر لين تشوف «يلا!»" : "اصبر لين تشوف «الحين!»", s: { t: "wait", b: v % 2 ? "اصبر!" : "لا تضغط!", a: v % 2 ? "يلا!" : "الحين!" }, o: [opt("go", "")], ok: "go", lay: "one", sig: T.sigMin + int(r, T.sigMax - T.sigMin + 1) };
    } },
    { id: 24, n: "الرقم الأكبر", g: "num", star: 1, ex: "3 بخط ضخم و9 بخط صغير ← 9", gen: function (r, v) {
      var a = 1 + int(r, 9), b = 1 + int(r, 8); if (b >= a) b++; var hi = Math.max(a, b), lo = Math.min(a, b), small = v % 2; // الخط الضخم دايماً للجواب الغلط
      return { q: small ? "وش الرقم الأصغر؟" : "وش الرقم الأكبر؟", s: { t: "nums", l: mix(r, [{ n: small ? hi : lo, big: 1 }, { n: small ? lo : hi }]) }, o: mix(r, [hi, lo]).map(function (n) { return opt(String(n), String(n)); }), ok: String(small ? lo : hi), lay: "g2" };
    } }
  ];
  function idea(id) { return IDEAS.filter(function (x) { return x.id === +id; })[0] || null; }
  function make(id, v, r) { var d = idea(id), q = d.gen(r || Math.random, v || 0); q.id = d.id; q.g = d.g; q.v = v || 0; q.play = q.sig ? Math.min(T.max, q.sig + T.sigPlay) : T.play; return q; }
  /* الاختيار: ما تتكرر فكرة لين تخلص كل المفعّلة، وما تجي نفس المجموعة مرتين ورا بعض ما دام فيه غيرها، و⭐ أول.
     mem = {done:[ids], last:group, cnt:{id:n}} — ينحفظ مع الغرفة. يرجّع {id, v} أو null لو كلها مطفية */
  function pick(mem, off, r) {
    r = r || Math.random; mem.done = mem.done || []; mem.cnt = mem.cnt || {};
    var on = IDEAS.filter(function (x) { return !(off || {})[x.id]; }); if (!on.length) return null;
    var pool = on.filter(function (x) { return mem.done.indexOf(x.id) < 0; }); if (!pool.length) { mem.done = []; pool = on; }
    var c = pool.filter(function (x) { return x.g !== mem.last; }); if (!c.length) c = pool;
    var st = c.filter(function (x) { return x.star; }); if (st.length) c = st;
    var d = c[int(r, c.length)], v = mem.cnt[d.id] || 0; mem.cnt[d.id] = v + 1; mem.done.push(d.id); mem.last = d.g; return { id: d.id, v: v };
  }
  /* قبول جواب الجوال. at = وقت البداية بساعة المضيف، now = وقت الوصول، lag = تأخير شبكة هاللاعب (مقيوس).
     يرجّع null (يُهمل ويقدر يضغط بعده) أو {v, ms, ok, early} */
  function judge(q, m, at, now, lag) {
    var from = at + (q.sig || 0), el = now - from, ms = +m.ms;
    if (m.early) return q.sig ? { v: "", ms: 0, ok: false, early: 1 } : null;
    if (!q.o.some(function (o) { return o.v === String(m.v); }) || !isFinite(ms)) return null;
    if (q.sig ? ms < 0 : ms < T.min) return null;
    if (q.sig && el < -T.tol) return { v: String(m.v), ms: 0, ok: false, early: 1 }; // وصل قبل الإشارة أصلاً
    var floor = el - T.tol - Math.max(0, Math.min(1500, +lag || 0)); // ما يقدر يدّعي أسرع من اللي يسمح به وقت الوصول
    ms = Math.round(Math.max(ms, floor, q.sig ? 0 : T.min));
    return { v: String(m.v), ms: ms, ok: String(m.v) === q.ok, early: 0 };
  }
  return { T: T, COLORS: COLORS, DIRS: DIRS, IDEAS: IDEAS, idea: idea, make: make, pick: pick, judge: judge };
});
