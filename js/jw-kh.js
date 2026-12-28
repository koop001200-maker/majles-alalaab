/* «الخطفة» — المنطق بس (بدون واجهة ولا شبكة): توليد الأفكار، اختيار الفكرة، قبول وقت الجوال، والنتيجة.
 * كل سرعات الخطفة هنا في T (مللي ثانية) — غيّرها هنا بس. */
(function (root, make) { var M = make(); if (typeof module === "object" && module.exports) module.exports = M; else root.JW_KH = M; })(this, function () {
  "use strict";
  var T = { intro: 1000, play: 5000, sigPlay: 3000, sigMin: 2000, sigMax: 4000, max: 12000, reveal: 4000, grace: 700, tol: 400, min: 100, gap: 700, zero: 5000, rule: 1800 };
  /* bad = ألوان ما تجتمع معها بنفس السؤال (الأحمر مع الأخضر ممنوع، والباقي متقاربة على التلفزيون). lt = لون فاتح (كتابته غامقة) */
  var COLORS = [
    { k: "red", n: "أحمر", d: "الأحمر", h: "#dc2626", bad: ["green", "orange", "pink"] }, { k: "blue", n: "أزرق", d: "الأزرق", h: "#1d4ed8", bad: ["purple"] },
    { k: "yellow", n: "أصفر", d: "الأصفر", h: "#facc15", lt: 1, bad: ["orange"] }, { k: "green", n: "أخضر", d: "الأخضر", h: "#15803d", bad: ["red", "orange", "pink"] },
    { k: "orange", n: "برتقالي", d: "البرتقالي", h: "#f97316", lt: 1, bad: ["red", "yellow", "green", "pink"] }, { k: "purple", n: "بنفسجي", d: "البنفسجي", h: "#7e22ce", bad: ["blue", "pink"] },
    { k: "pink", n: "وردي", d: "الوردي", h: "#f472b6", lt: 1, bad: ["red", "green", "orange", "purple"] }, { k: "black", n: "أسود", d: "الأسود", h: "#111827", bad: [] }
  ];
  var DIRS = [{ k: "up", n: "فوق", a: 0 }, { k: "right", n: "يمين", a: 90 }, { k: "down", n: "تحت", a: 180 }, { k: "left", n: "يسار", a: 270 }];
  var SHAPES = [{ k: "circle", n: "دائرة", d: "الدائرة" }, { k: "square", n: "مربع", d: "المربع" }, { k: "tri", n: "مثلث", d: "المثلث" }, { k: "star", n: "نجمة", d: "النجمة" }];
  var ANIMALS = [["cat", "قطة", "🐱"], ["dog", "كلب", "🐶"], ["cow", "بقرة", "🐮"], ["camel", "جمل", "🐪"], ["rabbit", "أرنب", "🐰"], ["horse", "حصان", "🐴"], ["duck", "بطة", "🦆"], ["fish", "سمكة", "🐟"]];
  var SIZES = [[["فيل", "🐘"], ["نملة", "🐜"]], [["حوت", "🐋"], ["نحلة", "🐝"]], [["جمل", "🐪"], ["فار", "🐁"]], [["زرافة", "🦒"], ["ضفدع", "🐸"]], [["حصان", "🐎"], ["حلزون", "🐌"]]];
  var LETTERS = [["واحد", 1], ["اثنين", 2], ["ثلاثة", 3], ["أربعة", 4], ["خمسة", 5], ["ستة", 6], ["سبعة", 7], ["ثمانية", 8], ["تسعة", 9], ["عشرة", 10]];
  var HANDS = [{ k: "rock", n: "حجر", e: "✊", beats: "scissors" }, { k: "paper", n: "ورق", e: "✋", beats: "rock" }, { k: "scissors", n: "مقص", e: "✌️", beats: "paper" }];
  var FACES = [["happy", "يضحك", "😄", "زعلان"], ["sad", "زعلان", "😢", "يضحك"], ["angry", "معصّب", "😠", "نايم"], ["sleep", "نايم", "😴", "معصّب"]];
  var FACTS = [["السمك يعيش في الموية؟", 1], ["النار حارة؟", 1], ["الثلج بارد؟", 1], ["الجمل له أربع رجول؟", 1], ["العسل حلو؟", 1], ["الطيارة تطير؟", 1], ["الفيل يطير؟", 0], ["الملح حلو؟", 0], ["السمكة تمشي برجلين؟", 0], ["الثلج حار؟", 0], ["القطة تنبح؟", 0], ["الشمس تطلع بالليل؟", 0]];
  function int(r, n) { return Math.floor(r() * n); }
  function one(r, a) { return a[int(r, a.length)]; }
  function between(r, a, b) { return a + int(r, b - a + 1); }
  function mix(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = int(r, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function okPair(a, b) { return a.bad.indexOf(b.k) < 0 && b.bad.indexOf(a.k) < 0; }
  function color(k) { return COLORS.filter(function (c) { return c.k === k; })[0]; }
  function palette(r, n, must) { // n ألوان ما فيها أي اثنين متلخبطين (must = لون لازم يكون أولها)
    for (var z = 0; z < 200; z++) { var out = must ? [color(must)] : []; mix(r, COLORS).forEach(function (c) { if (out.length < n && out.indexOf(c) < 0 && out.every(function (o) { return okPair(o, c); })) out.push(c); }); if (out.length === n) return out; }
    return ["red", "blue", "yellow", "black"].slice(0, n).map(color);
  }
  function opt(v, n, x) { var o = { v: v, n: n }; if (x) Object.keys(x).forEach(function (k) { o[k] = x[k]; }); return o; }
  function colBtn(c, n) { return opt(c.k, n == null ? c.n : n, { h: c.h, lt: c.lt ? 1 : 0 }); }
  function dirOpts() { return DIRS.map(function (d) { return opt(d.k, d.n, { a: d.a }); }); }
  function yesNo() { return [opt("yes", "نعم"), opt("no", "لا")]; }
  function numOpts(r, list) { return mix(r, list).map(function (n) { return opt(String(n), String(n)); }); }
  function arrowQ(q, s, i, v) { return { q: q, s: s, o: dirOpts(), ok: DIRS[i].k, lay: "pad", sol: "السهم " + DIRS[i].n }; }
  function cmd(x) { return "اضغط " + x.d; }
  /* كل فكرة: gen(r, صيغة) ← {q: التعليمة, s: وش ينعرض, o: الأزرار, ok: الجواب (أو قائمة), sol: نص الحل, lay: شكل الأزرار,
     ph: تغييرات لاحقة [{at, q?, s?}], sig: لحظة بداية القياس (قبلها خسارة), lock: الأزرار مقفلة قبلها, kind: go|hold|twice|order|zero} */
  var IDEAS = [
    { id: 1, n: "لون الكلمة", g: "color", star: 1, ex: "«أحمر» مكتوبة بالأزرق ← أزرق", gen: function (r, v) {
      var p = palette(r, 4), w = p[0], ink = p[1]; // المعنى دايماً غير اللون
      return { q: v % 2 ? "بأي لون مكتوبة؟" : "وش لون الكلمة؟", s: { t: "word", w: w.n, h: ink.h }, o: mix(r, p).map(function (c) { return opt(c.k, c.n); }), ok: ink.k, sol: ink.n, lay: "g2" };
    } },
    { id: 2, n: "وش مكتوب؟", g: "color", ex: "«أحمر» مكتوبة بالأزرق ← أحمر", gen: function (r, v) {
      var p = palette(r, 4), w = p[0], ink = p[1];
      return { q: v % 2 ? "اقرأ الكلمة، مو لونها" : "وش مكتوب؟", s: { t: "word", w: w.n, h: ink.h }, o: mix(r, p).map(function (c) { return opt(c.k, c.n); }), ok: w.k, sol: w.n, lay: "g2" };
    } },
    { id: 3, n: "الزر الكذاب", g: "color", ex: "زر أزرق مكتوب عليه «أصفر»", gen: function (r, v) {
      var p = palette(r, 2), a = p[0], b = p[1];
      return { q: v % 2 ? "اضغط المكتوب عليه «" + b.n + "»" : "اضغط الزر " + a.d, s: null, o: mix(r, [colBtn(a, b.n), colBtn(b, a.n)].map(function (x, i) { x.t = "الزر " + (i ? b : a).d; return x; })), ok: a.k, sol: "الزر " + a.d + " (مكتوب عليه «" + b.n + "»)", lay: "g2" };
    } },
    { id: 4, n: "الخلفية", g: "color", ex: "«أسود» بالأصفر على أزرق ← أزرق", gen: function (r, v) {
      var p = palette(r, 4), w = p[0], ink = p[1], bg = p[2];
      return { q: v % 2 ? "بأي لون الكلمة نفسها؟" : "وش لون الخلفية؟", s: { t: "word", w: w.n, h: ink.h, bg: bg.h }, o: mix(r, p).map(function (c) { return opt(c.k, c.n); }), ok: (v % 2 ? ink : bg).k, sol: (v % 2 ? ink : bg).n, lay: "g2" };
    } },
    { id: 5, n: "الصادقة", g: "color", ex: "٤ كلمات ملونة، وحدة لونها مثل معناها", gen: function (r, v) {
      var p = palette(r, 4), t = int(r, 4), lie = v % 2, inks;
      do inks = mix(r, p); while (!p.every(function (c, i) { return i === t ? true : inks[i] !== c; }));
      inks = p.map(function (c, i) { return i === t ? c : inks[i]; });
      /* الصيغة الثانية: ثلاث صادقة ووحدة كذابة */
      if (lie) { var other = p[(t + 1 + int(r, 3)) % 4]; inks = p.map(function (c, i) { return i === t ? other : c; }); }
      return { q: lie ? "اضغط الكلمة الكذابة" : "اضغط الكلمة الصادقة", s: null, o: mix(r, p.map(function (c, i) { return opt(c.k, c.n, { fg: inks[i].h }); })), ok: p[t].k, sol: "«" + p[t].n + "»", lay: "g2" };
    } },
    { id: 6, n: "إلا الأزرق", g: "color", ex: "أي زر إلا الأزرق، والأزرق أكبرها", gen: function (r, v) {
      var p = palette(r, 4, v % 2 ? null : "blue"), x = p[0];
      return { q: "اضغط أي زر إلا " + x.d, s: null, o: mix(r, p.map(function (c, i) { var b = colBtn(c); if (!i) b.big = 1; return b; })), ok: p.slice(1).map(function (c) { return c.k; }), sol: "أي زر غير " + x.d, lay: "stack" };
    } },
    { id: 7, n: "عكس السهم", g: "dir", star: 1, ex: "السهم يمين ← يسار", gen: function (r, v) {
      var i = int(r, 4), w = v % 2; return arrowQ(w ? "اضغط مع السهم" : "اضغط عكس السهم", { t: "arrow", a: DIRS[i].a }, w ? i : (i + 2) % 4);
    } },
    { id: 8, n: "عكس العكس", g: "dir", star: 1, ex: "عكس عكس السهم ← نفس اتجاهه", gen: function (r, v) {
      var i = int(r, 4), three = v % 2; return arrowQ(three ? "اضغط عكس عكس عكس السهم" : "اضغط عكس عكس السهم", { t: "arrow", a: DIRS[i].a }, three ? (i + 2) % 4 : i);
    } },
    { id: 9, n: "السهم المتناقض", g: "dir", ex: "سهم يمين وداخله «يسار» ← يمين", gen: function (r, v) {
      var i = int(r, 4), j = (i + 1 + int(r, 3)) % 4, read = v % 2;
      return arrowQ(read ? "وش المكتوب داخل السهم؟" : "وين يأشر السهم؟", { t: "arrow", a: DIRS[i].a, w: DIRS[j].n }, read ? j : i);
    } },
    { id: 10, n: "السهم الوسطاني", g: "dir", ex: "٥ أسهم والأوسط عكسها", gen: function (r, v) {
      var i = int(r, 4), side = (i + 2) % 4, odd = v % 2;
      return arrowQ(odd ? "وين تأشر الأسهم الأربعة؟" : "وين يأشر السهم الأوسط؟", { t: "arrows", l: [side, side, i, side, side].map(function (k) { return DIRS[k].a; }) }, odd ? side : i);
    } },
    { id: 11, n: "لون السهم", g: "dir", ex: "الأزرق امش معه، والبرتقالي اعكسه", gen: function (r, v) {
      var i = int(r, 4), blue = int(r, 2) === 0, withBlue = !(v % 2), go = blue === withBlue;
      return arrowQ(withBlue ? "الأزرق معه، البرتقالي عكسه" : "البرتقالي معه، الأزرق عكسه", { t: "arrow", a: DIRS[i].a, h: color(blue ? "blue" : "orange").h, n: blue ? "أزرق" : "برتقالي" }, go ? i : (i + 2) % 4);
    } },
    { id: 12, n: "مكان الكلمة", g: "dir", ex: "«فوق» مكتوبة تحت ← تحت", gen: function (r, v) {
      var i = int(r, 4), j = (i + 1 + int(r, 3)) % 4, read = v % 2, k = read ? j : i;
      return { q: read ? "وش الكلمة المكتوبة؟" : "وين مكان الكلمة؟", s: { t: "pos", w: DIRS[j].n, at: DIRS[i].k }, o: dirOpts(), ok: DIRS[k].k, sol: DIRS[k].n, lay: "pad" };
    } },
    { id: 13, n: "لا تضغط!", g: "press", star: 1, ex: "اصبر لين يصير «الحين!»", gen: function (r, v) {
      var sig = between(r, T.sigMin, T.sigMax), b = v % 2 ? "اصبر!" : "لا تضغط!", a = v % 2 ? "يلا!" : "الحين!";
      return { q: "اصبر لين تشوف «" + a + "»", s: null, o: [opt("go", b)], ph: [{ at: sig, o: [opt("go", a, { on: 1 })] }], ok: "go", sol: "تضغط بعد «" + a + "»", lay: "one", sig: sig, warn: "قلنا " + b };
    } },
    { id: 14, n: "لمّة تقول", g: "press", star: 1, ex: "نفّذ اللي معه «لمّة تقول» بس", gen: function (r, v) {
      var sh = v % 2, p = sh ? mix(r, SHAPES).slice(0, 3) : palette(r, 3), a = p[0], b = p[1], sig = between(r, 2000, 3000);
      return { q: "نفّذ بعد «لمّة تقول» بس", s: { t: "say", t2: cmd(a) }, o: mix(r, p).map(function (x) { return sh ? opt(x.k, x.n, { sh: x.k }) : colBtn(x); }), ph: [{ at: sig, s: { t: "say", t2: "لمّة تقول: " + cmd(b), on: 1 } }], ok: b.k, sol: "«لمّة تقول: " + cmd(b) + "»", lay: "g3", sig: sig, warn: "ما قلنا لمّة تقول!" };
    } },
    { id: 15, n: "لا تضغطني", g: "press", star: 1, ex: "اضغط المكتوب عليه «لا تضغطني»", gen: function (r, v) {
      var t = v % 2 ? "اضغطني" : "لا تضغطني";
      return { q: "اضغط المكتوب عليه «" + t + "»", s: null, o: mix(r, [opt("no", "لا تضغطني"), opt("yes", "اضغطني")]), ok: v % 2 ? "yes" : "no", sol: "زر «" + t + "»", lay: "g2" };
    } },
    { id: 16, n: "اضغط لا", g: "press", ex: "«نعم» ضخم و«لا» صغير، اضغط لا", gen: function (r, v) {
      var t = v % 2 ? "yes" : "no", o = [opt("yes", "نعم", v % 2 ? { small: 1 } : { big: 1 }), opt("no", "لا", v % 2 ? { big: 1 } : { small: 1 })];
      return { q: v % 2 ? "اضغط «نعم»" : "اضغط «لا»", s: null, o: mix(r, o), ok: t, sol: v % 2 ? "«نعم»" : "«لا»", lay: "stack" };
    } },
    { id: 17, n: "مرتين بالضبط", g: "press", ex: "ضغطتين، لا وحدة ولا ثلاث", gen: function (r, v) {
      var n = v % 2 ? 3 : 2; return { q: n === 2 ? "اضغط مرتين بالضبط" : "اضغط ثلاث مرات بالضبط", s: null, o: [opt("tap", "اضغط")], ok: "n" + n, sol: n === 2 ? "ضغطتين بالضبط" : "ثلاث بالضبط", lay: "one", kind: "twice", times: n };
    } },
    { id: 18, n: "اصبر", g: "press", ex: "اضغط إذا صار أزرق", gen: function (r, v) {
      var t = one(r, v % 2 ? [color("yellow"), color("black"), color("red")] : [color("blue")]), others = mix(r, palette(r, 4, t.k).slice(1)), n = between(r, 2, 3), at = 0, ph = [], first = others[0];
      for (var i = 1; i < n; i++) { at += between(r, 800, 1200); ph.push({ at: at, s: { t: "block", h: others[i % others.length].h, n: others[i % others.length].n } }); }
      at += between(r, 800, 1300); ph.push({ at: at, s: { t: "block", h: t.h, n: t.n, lt: t.lt ? 1 : 0 } });
      return { q: "اضغط إذا صار " + t.n, s: { t: "block", h: first.h, n: first.n, lt: first.lt ? 1 : 0 }, o: [opt("go", "اضغط")], ph: ph, ok: "go", sol: "تضغط لما يصير " + t.n, lay: "one", sig: at, warn: "لسا ما صار " + t.n + "!" };
    } },
    { id: 19, n: "آخر كلام", g: "press", star: 1, ex: "نفّذ آخر أمر يظهر", gen: function (r, v) {
      var sh = !(v % 2), p = sh ? mix(r, SHAPES).slice(0, 3) : palette(r, 3), a = p[0], b = p[1], sig = between(r, 1000, 1400);
      return { q: "نفّذ آخر كلام", s: { t: "say", t2: cmd(a) }, o: mix(r, p).map(function (x) { return sh ? opt(x.k, x.n, { sh: x.k }) : colBtn(x); }), ph: [{ at: sig, s: { t: "say", t2: "لا… " + cmd(b), on: 1 } }], ok: b.k, sol: cmd(b), lay: "g3", sig: sig, lock: 1 };
    } },
    { id: 20, n: "الزر الهادي", g: "press", moving: 1, ex: "كلها تهتز إلا واحد", gen: function (r, v) {
      var n = v % 2 ? 6 : 4, calm = int(r, n), o = []; for (var i = 0; i < n; i++) o.push(opt(String(i + 1), String(i + 1), i === calm ? {} : { shake: 1 + int(r, 3) }));
      return { q: "اضغط الزر الهادي", s: null, o: o, ok: String(calm + 1), sol: "الزر " + (calm + 1), lay: n === 6 ? "g3" : "g2" };
    } },
    { id: 21, n: "الزر الهارب", g: "press", moving: 1, ex: "المس الزر وهو يتحرك", gen: function (r) {
      var path = [[50, 50]], i; for (i = 0; i < 6; i++) { var last = path[path.length - 1], x, y, z = 0; do { x = between(r, 0, 100); y = between(r, 0, 100); } while (++z < 20 && Math.abs(x - last[0]) + Math.abs(y - last[1]) < 60); path.push([x, y]); }
      return { q: "المس الزر الهارب", s: null, o: [opt("go", "امسكني")], ok: "go", sol: "تلمس الزر", lay: "move", path: path };
    } },
    { id: 22, n: "عند الصفر", g: "press", ex: "عدّ يختفي، والأقرب للصفر يفوز", gen: function (r, v) {
      var from = v % 2 ? 6 : 5, hide = 3, zero = from * 1000, ph = [], i; for (i = from - 1; i >= hide; i--) ph.push({ at: (from - i) * 1000, s: { t: "count", n: String(i) } }); ph.push({ at: (from - hide) * 1000 + 700, s: { t: "count", n: "؟" } });
      return { q: "اضغط عند الصفر", s: { t: "count", n: String(from) }, o: [opt("go", "صفر!")], ph: ph, ok: "go", sol: "الأقرب للصفر", lay: "one", kind: "zero", zero: zero };
    } },
    { id: 23, n: "لا ترفع إصبعك", g: "press", star: 1, ex: "اضغط مطوّل لين تطلع «ارفع»", gen: function (r, v) {
      var sig = between(r, 2800, 4500), fake = sig - between(r, 900, 1300);
      return { q: "خلّك ضاغط لين «ارفع»", s: { t: "say", t2: "اضغط مطوّل" }, o: [opt("up", "اضغط وخلّك")], ph: [{ at: fake, s: { t: "say", t2: v % 2 ? "ارفـق" : "ارقع", on: 1 } }, { at: sig, s: { t: "say", t2: "ارفع", on: 1 } }], ok: "up", sol: "ترفع بعد «ارفع»", lay: "one", kind: "hold", sig: sig, warn: "رفعت بدري!" };
    } },
    { id: 24, n: "الرقم الأكبر", g: "num", star: 1, ex: "3 بخط ضخم و9 بخط صغير ← 9", gen: function (r, v) {
      var a = 1 + int(r, 9), b = 1 + int(r, 8); if (b >= a) b++; var hi = Math.max(a, b), lo = Math.min(a, b), small = v % 2; // الخط الضخم دايماً للجواب الغلط
      return { q: small ? "وش الرقم الأصغر؟" : "وش الرقم الأكبر؟", s: { t: "nums", l: mix(r, [{ n: small ? hi : lo, big: 1 }, { n: small ? lo : hi }]) }, o: numOpts(r, [hi, lo]), ok: String(small ? lo : hi), sol: String(small ? lo : hi), lay: "g2" };
    } },
    { id: 25, n: "الخط الأكبر", g: "num", ex: "أي رقم خطه أكبر؟", gen: function (r, v) {
      var a = 1 + int(r, 9), b = 1 + int(r, 8); if (b >= a) b++; var hi = Math.max(a, b), lo = Math.min(a, b), small = v % 2, big = small ? hi : lo, little = small ? lo : hi;
      return { q: small ? "أي رقم خطه أصغر؟" : "أي رقم خطه أكبر؟", s: { t: "nums", l: mix(r, [{ n: big, big: 1 }, { n: little }]) }, o: numOpts(r, [hi, lo]), ok: String(small ? little : big), sol: String(small ? little : big), lay: "g2" };
    } },
    { id: 26, n: "كم مرة؟", g: "num", ex: "4 4 4 — كم مرة تكرر؟ ← 3", gen: function (r) {
      var k = between(r, 2, 5), d; do d = between(r, 2, 9); while (d === k); var l = []; for (var i = 0; i < k; i++) l.push(d); var x = [k + 1, k - 1, k + 2].filter(function (n) { return n !== d; })[0];
      return { q: "كم مرة تكرر الرقم؟", s: { t: "row", l: l }, o: numOpts(r, [k, d, x]), ok: String(k), sol: String(k), lay: "g3" };
    } },
    { id: 27, n: "كم حرف؟", g: "num", star: 1, ex: "كم حرف في «سبعة»؟ ← 4", gen: function (r) {
      var w = one(r, LETTERS), n = w[0].length, val = w[1], x = n + 1; if (x === val || x === n) x = n + 2; if (val === n) { val = n - 1; }
      return { q: "كم حرف في الكلمة؟", s: { t: "say", t2: w[0] }, o: numOpts(r, [n, val, x]), ok: String(n), sol: n + " حروف", lay: "g3" };
    } },
    { id: 28, n: "الفيل والنملة", g: "num", star: 1, ex: "نملة ضخمة وفيل صغير ← الفيل", gen: function (r, v) {
      var p = one(r, SIZES), big = p[0], sm = p[1], ask = v % 2, t = ask ? sm : big;
      return { q: ask ? "مين أصغر بالحقيقة؟" : "مين أكبر بالحقيقة؟", s: { t: "pics", l: mix(r, [{ e: ask ? big[1] : sm[1], big: 1 }, { e: ask ? sm[1] : big[1] }]) }, o: mix(r, [opt("big", big[0]), opt("small", sm[0])]), ok: ask ? "small" : "big", sol: t[0], lay: "g2" };
    } },
    { id: 29, n: "بالمقلوب", g: "num", ex: "اضغط من الكبير للصغير", gen: function (r, v) {
      var up = v % 2, all = mix(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3), seq = all.slice().sort(function (a, b) { return up ? a - b : b - a; });
      return { q: up ? "اضغط من الصغير للكبير" : "اضغط من الكبير للصغير", s: null, o: numOpts(r, all), ok: "done", up: up ? 1 : 0, sol: seq.join(" ثم "), lay: "g3", kind: "order" };
    } },
    { id: 30, n: "الشكل الكذاب", g: "talk", ex: "دائرة مكتوب فيها «مربع» ← دائرة", gen: function (r, v) {
      var p = mix(r, SHAPES), a = p[0], b = p[1], read = v % 2, t = read ? b : a;
      return { q: read ? "وش المكتوب داخل الشكل؟" : "وش الشكل؟", s: { t: "shape", k: a.k, w: b.n }, o: mix(r, p.slice(0, 3)).map(function (x) { return opt(x.k, x.n); }), ok: t.k, sol: t.n, lay: "g3" };
    } },
    { id: 31, n: "الوجه الكذاب", g: "talk", ex: "وجه يضحك ومكتوب «زعلان» ← يضحك", gen: function (r, v) {
      var f = one(r, FACES), other = FACES.filter(function (x) { return x[1] === f[3]; })[0], read = v % 2, t = read ? other : f;
      return { q: read ? "وش المكتوب؟" : "وش تعبير الوجه؟", s: { t: "pic", e: f[2], w: f[3] }, o: mix(r, [f, other]).map(function (x) { return opt(x[0], x[1]); }), ok: t[0], sol: t[1], lay: "g2" };
    } },
    { id: 32, n: "الحيوان الكذاب", g: "talk", ex: "صورة قطة ومكتوب «كلب» ← قطة", gen: function (r, v) {
      var p = mix(r, ANIMALS), a = p[0], b = p[1], read = v % 2, t = read ? b : a;
      return { q: read ? "وش المكتوب؟" : "وش اللي بالصورة؟", s: { t: "pic", e: a[2], w: b[1] }, o: mix(r, [a, b, p[2]]).map(function (x) { return opt(x[0], x[1]); }), ok: t[0], sol: t[1], lay: "g3" };
    } },
    { id: 33, n: "شمس وقمر", g: "talk", ex: "«الشمس = ليل» ثم يظهر واحد", gen: function (r) {
      var flip = int(r, 2) === 0, sun = int(r, 2) === 0, rule = flip ? "الشمس = ليل، القمر = نهار" : "الشمس = نهار، القمر = ليل", night = flip ? sun : !sun;
      return { q: rule, s: { t: "say", t2: "استعد…" }, o: [opt("day", "نهار"), opt("night", "ليل")], ph: [{ at: T.rule, s: { t: "pic", e: sun ? "☀️" : "🌙", w: "" } }], ok: night ? "night" : "day", sol: night ? "ليل" : "نهار", lay: "g2", sig: T.rule, lock: 1 };
    } },
    { id: 34, n: "اخسر!", g: "talk", star: 1, ex: "يظهر حجر، والمطلوب تخسر ← مقص", gen: function (r, v) {
      var h = one(r, HANDS), win = v % 2, t = win ? HANDS.filter(function (x) { return x.beats === h.k; })[0] : HANDS.filter(function (x) { return x.k === h.beats; })[0];
      return { q: win ? "فوز عليه!" : "اخسر قدامه!", s: { t: "pic", e: h.e, w: h.n }, o: mix(r, HANDS).map(function (x) { return opt(x.k, x.n, { e: x.e }); }), ok: t.k, sol: t.n, lay: "g3" };
    } },
    { id: 35, n: "جاوب بالعكس", g: "talk", ex: "«السمك يعيش في الموية؟» ← لا", gen: function (r) {
      var f = one(r, FACTS), ans = f[1] ? "no" : "yes";
      return { q: "جاوب بالعكس!", s: { t: "say", t2: f[0] }, o: yesNo(), ok: ans, sol: ans === "yes" ? "نعم" : "لا", lay: "g2" };
    } },
    { id: 36, n: "ترتيب كذاب", g: "talk", ex: "الزر الثاني من فوق ومكتوب عليه «الأول»", gen: function (r) {
      var W = ["الأول", "الثاني", "الثالث"], at = int(r, 3), l; do l = mix(r, W); while (l[at] === W[at]);
      return { q: "اضغط الزر " + W[at] + " من فوق", s: null, o: l.map(function (w, i) { return opt("p" + i, w); }), ok: "p" + at, sol: "الزر " + W[at] + " من فوق (مكتوب عليه «" + l[at] + "»)", lay: "stack" };
    } }
  ];
  function idea(id) { return IDEAS.filter(function (x) { return x.id === +id; })[0] || null; }
  function make(id, v, r) {
    var d = idea(id), q = d.gen(r || Math.random, v || 0); q.id = d.id; q.g = d.g; q.v = v || 0;
    q.play = Math.min(T.max, q.zero ? q.zero + 2000 : q.sig ? q.sig + T.sigPlay : q.kind === "twice" || q.kind === "order" || d.moving ? T.play + 1000 : T.play);
    return q;
  }
  function right(q, v) { return Array.isArray(q.ok) ? q.ok.indexOf(v) >= 0 : v === q.ok; }
  function valid(q, v) { // الجواب المقبول من الجوال لهالفكرة
    if (q.kind === "twice") return v === "n" + q.times || v === "x";
    if (q.kind === "order") return v === "done" || v === "x";
    return q.o.some(function (o) { return o.v === v; });
  }
  /* الاختيار: ما تتكرر فكرة لين تخلص كل المفعّلة، وما تجي نفس المجموعة مرتين ورا بعض ما دام فيه غيرها، و⭐ أول.
     mem = {done:[ids], last:group, cnt:{id:n}} — ينحفظ مع الغرفة. يرجّع {id, v} أو null لو كلها مطفية */
  function pick(mem, off, r) {
    r = r || Math.random; mem.done = mem.done || []; mem.cnt = mem.cnt || {};
    var on = IDEAS.filter(function (x) { return !(off || {})[x.id]; }); if (!on.length) return null;
    var pool = on.filter(function (x) { return mem.done.indexOf(x.id) < 0; }); if (!pool.length) { mem.done = []; pool = on; }
    var c = pool.filter(function (x) { return x.g !== mem.last; }); if (!c.length) c = pool;
    /* مجموعة صارت نص الباقي أو أكثر: ناخذ منها الحين عشان ما تتجمع ورا بعض آخر الدورة */
    var n = {}, big = ""; pool.forEach(function (x) { n[x.g] = (n[x.g] || 0) + 1; if (!big || n[x.g] > n[big]) big = x.g; });
    if (big !== mem.last && 2 * n[big] >= pool.length) c = c.filter(function (x) { return x.g === big; });
    var st = c.filter(function (x) { return x.star; }); if (st.length) c = st;
    var d = c[int(r, c.length)], v = mem.cnt[d.id] || 0; mem.cnt[d.id] = v + 1; mem.done.push(d.id); mem.last = d.g; return { id: d.id, v: v };
  }
  /* قبول جواب الجوال. at = وقت البداية بساعة المضيف، now = وقت الوصول، lag = تأخير شبكة هاللاعب (مقيوس).
     m.ms = من ظهور السؤال (أو الإشارة) لحد الضغطة الأخيرة، m.w = انتظار الجوال بعدها (مرتين بالضبط).
     يرجّع null (يُهمل ويقدر يضغط بعده) أو {v, ms, ok, early} */
  function judge(q, m, at, now, lag) {
    var from = at + (q.sig || 0), el = now - from, ms = +m.ms, w = q.kind === "twice" ? Math.max(0, Math.min(T.gap, +m.w || 0)) : 0, v = String(m.v), net = T.tol + Math.max(0, Math.min(1500, +lag || 0));
    if (m.early) return q.sig && !q.lock ? { v: "", ms: 0, ok: false, early: 1 } : null;
    if (!valid(q, v) || !isFinite(ms)) return null;
    if (q.sig ? ms < 0 : ms < T.min) return null;
    if (q.sig && el < -T.tol) return q.lock ? null : { v: v, ms: 0, ok: false, early: 1 }; // وصل قبل الإشارة أصلاً
    var floor = el - w - net; // ما يقدر يدّعي أسرع من اللي يسمح به وقت الوصول
    if (q.kind === "zero") { // «عند الصفر»: ms = من البداية، والترتيب بالبعد عن الصفر (قبله أو بعده)
      var t = Math.max(floor, Math.min(ms, el + T.tol)); if (t > q.play) return null;
      return { v: v, ms: Math.round(Math.abs(t - q.zero)), ok: true, early: 0 };
    }
    ms = Math.round(Math.max(ms, floor, q.sig ? 0 : T.min));
    return { v: v, ms: ms, ok: right(q, v), early: 0 };
  }
  return { T: T, COLORS: COLORS, DIRS: DIRS, SHAPES: SHAPES, HANDS: HANDS, ANIMALS: ANIMALS, FACTS: FACTS, SIZES: SIZES, FACES: FACES, LETTERS: LETTERS, IDEAS: IDEAS, right: right, idea: idea, make: make, pick: pick, judge: judge };
});
